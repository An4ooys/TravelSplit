# Развёртывание TravelSplit

Инструкция рассчитана на один LXC с Debian 12 или Ubuntu 24.04, systemd и доступом по SSH с правом установки пакетов. Публичный прокси организатора принимает HTTPS и передаёт HTTP на порт `80` контейнера. Он должен передавать имя сайта в `Host` и поддерживать поток SSE без буферизации. Если организатор назначит другой внутренний порт, измените `listen` в шаблоне Nginx и в локальной проверке ниже.

| Процесс | Где слушает | Назначение |
| --- | --- | --- |
| Nginx | Порт `80` внутри LXC | Отдаёт фронтенд и проксирует `/api/` |
| Spring Boot | `127.0.0.1:8080` | REST API и уведомления SSE |
| PostgreSQL | `127.0.0.1:5432` | Данные и миграции |
| Telegram-бот, по желанию | `127.0.0.1:8081` | Локальные вебхуки. Telegram опрашивается исходящими HTTPS-запросами |

Публично доступен адрес прокси. PostgreSQL, Java API и порт бота остаются внутри LXC. [Архитектура и сценарии](../docs/architecture.md)

## 1. Соберите релиз и передайте его по SSH

На машине сборки нужны JDK 17, Maven, Node.js LTS, Git и клиент SSH. Выполните в Bash из корня репозитория. Под Windows используйте Git Bash или WSL с доступом к этим инструментам. Проверьте, что рабочее дерево чистое и выбран нужный коммит.

```bash
git status --short
git rev-parse HEAD

mvn -f backend/pom.xml clean verify
npm --prefix frontend ci
npm --prefix frontend test
npm --prefix frontend/travelsplit test
npm --prefix frontend run build
```

Соберите пакет после успешного завершения всех команд. Настройки для рабочих сервисов будут созданы отдельно на сервере.

```bash
RELEASE_ID="$(git rev-parse --short=12 HEAD)"
BUNDLE="$(mktemp -d)"
install -m 0644 backend/target/travelsplit-backend-0.0.1-SNAPSHOT.jar "$BUNDLE/backend.jar"
cp -R frontend/dist "$BUNDLE/frontend"
install -D -m 0644 bot/bot.py "$BUNDLE/bot/bot.py"
install -m 0644 bot/requirements.txt "$BUNDLE/bot/requirements.txt"
cp -R deploy "$BUNDLE/deploy"

ARCHIVE="travelsplit-$RELEASE_ID.tar.gz"
tar -C "$BUNDLE" -czf "$ARCHIVE" backend.jar frontend bot deploy
DEPLOY_HOST='пользователь@адрес-lxc'
scp "$ARCHIVE" "$DEPLOY_HOST:~/"
ssh "$DEPLOY_HOST"
```

Проверьте доступность адреса SSH из сети, указанной организатором. Сохраните идентификатор коммита и имя архива для журнала релизов. Для публичной сборки используйте чистую конфигурацию фронтенда без `VITE_DEMO_NOTIFICATIONS=true`. Переменная `VITE_API_TARGET` работает в локальном прокси Vite, а на сервере адрес API задаётся шаблоном Nginx.

## 2. Подготовьте LXC и PostgreSQL

Из SSH-терминала. Установка пакетов и создание пользователей выполняются один раз. Для бота также нужен исходящий HTTPS к Telegram.

```bash
sudo apt update
sudo apt install openjdk-17-jre-headless postgresql nginx python3 python3-venv curl
sudo systemctl enable --now postgresql.service

id -u travelsplit >/dev/null 2>&1 ||
  sudo useradd --system --user-group --no-create-home --shell /usr/sbin/nologin travelsplit
id -u travelsplit-bot >/dev/null 2>&1 ||
  sudo useradd --system --user-group --no-create-home --shell /usr/sbin/nologin travelsplit-bot

sudo install -d -m 0755 /opt/travelsplit /opt/travelsplit/releases
sudo install -d -m 0700 /etc/travelsplit
```

Для новой базы выполните `sudo -u postgres psql`. Внутри `psql` создайте роль и базу. Команда `\password` запросит пароль интерактивно:

```sql
CREATE ROLE travelsplit LOGIN;
\password travelsplit
CREATE DATABASE travelsplit OWNER travelsplit;
\q
```

Проверьте настройки PostgreSQL командой `sudo -u postgres psql -Atc 'SHOW listen_addresses'`. Для этого развёртывания используйте `localhost`. При наличии рабочей базы проверьте владельца и сделайте [резервную копию](#обновление-и-откат). Flyway применяет миграции при старте Java.

## 3. Разместите файлы и задайте настройки

Подставьте идентификатор из имени архива и выполните команды в SSH-терминале. Каждый архив распаковывается в новый каталог.

```bash
RELEASE_ID='идентификатор-из-имени-архива'
RELEASE="/opt/travelsplit/releases/$RELEASE_ID"
sudo mkdir -m 0755 "$RELEASE" &&
  sudo tar --no-same-owner -xzf "$HOME/travelsplit-$RELEASE_ID.tar.gz" -C "$RELEASE"
```

При первом развёртывании скопируйте шаблоны. Если конфигурация уже существует, сохраните рабочие значения и сравните их с шаблоном из нового релиза.

```bash
sudo install -m 0600 "$RELEASE/deploy/env/backend.env.example" /etc/travelsplit/backend.env
sudoedit /etc/travelsplit/backend.env
```

Укажите `SPRING_DATASOURCE_PASSWORD`, заданный через `\password`. Оставьте `SESSION_COOKIE_SECURE=true` и оба деморежима выключенными для публичного сайта. Профиль `local` предназначен для разработки с H2. Файлы `/etc/travelsplit/*.env` читает systemd. Пароли, токены и общий секрет остаются на сервере.

Если нужен Telegram-бот, подготовьте виртуальное окружение и заполните его настройки до включения юнита.

```bash
sudo python3 -m venv "$RELEASE/bot/.venv"
sudo "$RELEASE/bot/.venv/bin/python" -m pip install -r "$RELEASE/bot/requirements.txt"
sudo install -m 0600 "$RELEASE/deploy/env/bot.env.example" /etc/travelsplit/bot.env
sudoedit /etc/travelsplit/bot.env
```

Укажите `BOT_TOKEN`, тот же пароль PostgreSQL в `POSTGRES_PASSWORD` и одинаковый `WEBHOOK_SECRET` в обоих файлах. Оставьте `TELEGRAM_WEBHOOK_URL` пустым для исходящего long polling. Для получения уведомлений бот использует PostgreSQL LISTEN/NOTIFY. [Команды и настройка бота](../bot/README.md)

## 4. Включите systemd и Nginx

Опубликуйте подготовленный релиз и установите юнит API.

```bash
sudo ln -sfn "$RELEASE" /opt/travelsplit/current
sudo install -m 0644 "$RELEASE/deploy/systemd/travelsplit-backend.service" /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now travelsplit-backend.service
sudo journalctl -u travelsplit-backend.service -n 60 --no-pager
```

В журнале проверьте Flyway и строку `Started TravelSplitApplication`. После неё включите бота, если уже заполнили его окружение.

```bash
sudo install -m 0644 "$RELEASE/deploy/systemd/travelsplit-bot.service" /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now travelsplit-bot.service
sudo journalctl -u travelsplit-bot.service -n 60 --no-pager
```

Установите конфигурацию Nginx. Перед включением сайта замените `travelsplit.example.invalid` в `server_name` на имя, которое выдал организатор.

```bash
sudo install -m 0644 "$RELEASE/deploy/nginx/travelsplit.conf" /etc/nginx/sites-available/travelsplit
sudoedit /etc/nginx/sites-available/travelsplit
sudo ln -sfn /etc/nginx/sites-available/travelsplit /etc/nginx/sites-enabled/travelsplit
sudo nginx -t
sudo systemctl enable --now nginx.service
sudo systemctl reload nginx.service
```

## 5. Проверьте развёртывание

```bash
sudo systemctl status postgresql.service travelsplit-backend.service nginx.service --no-pager
PUBLIC_HOST='публичное-имя-от-организатора'
curl -sS -o /dev/null -w 'Фронтенд %{http_code}\n' -H "Host: $PUBLIC_HOST" http://127.0.0.1/
curl -sS -o /dev/null -w 'API %{http_code}\n' -H "Host: $PUBLIC_HOST" http://127.0.0.1/api/auth/me
curl -sS -o /dev/null -w 'Публичный HTTPS %{http_code}\n' "https://$PUBLIC_HOST/"
```

Ожидаемые ответы по порядку — `200`, `401` для запроса без сессии, `200`. Публичный адрес также проверьте в браузере вне сети LXC.

- Зарегистрируйте тестовый аккаунт, войдите и обновите страницу. Сессия должна сохраняться на HTTPS-адресе.
- Создайте тестовую поездку, сохраните заметку, обновите страницу и затем удалите поездку. После повторной загрузки она должна исчезнуть.
- Добавьте ближайшее событие и проверьте колокольчик. В DevTools запрос `/api/me/notifications/stream` должен оставаться открытым. При включённом боте привяжите тестовый чат и проверьте доставку.
- При `502` проверьте `journalctl -u travelsplit-backend.service` и доступность `127.0.0.1:8080`. Если на публичном сайте не сохраняется сессия или зависают уведомления, сверьте HTTPS и настройки прокси с организатором.

## Обновление только фронтенда

Этот вариант подходит для фонов, стилей и других изменений интерфейса при совместимом API. Для действующего LXC публичный прокси направляет запросы `web03-mmcs.sfedu.ru` на порт `5372`. Порядок ниже сохраняет отдельные версии фронтенда для проверки и отката.

### Соберите и передайте статику

Из локального PowerShell в корне проекта. Подставьте имя новой версии. Тесты должны пройти перед упаковкой.

```powershell
npm.cmd --prefix frontend test
npm.cmd --prefix frontend run build
```

```powershell
$releaseId = 'идентификатор-новой-версии'
$archive = Join-Path $env:TEMP "travelsplit-frontend-$releaseId.tar.gz"
tar.exe -czf $archive -C frontend/dist .
scp -o IdentitiesOnly=yes -i "$env:USERPROFILE\.ssh\id_ed25519" $archive "root@10.133.23.13:/root/"
```

На LXC войдите по SSH и распакуйте архив в новый каталог. Продолжайте после проверки `index.html`.

```bash
release_id='идентификатор-новой-версии'
release="/opt/travelsplit/frontend-releases/$release_id"
install -d -m 0755 /opt/travelsplit/frontend-releases
mkdir -m 0755 "$release" &&
  tar --no-same-owner -xzf "/root/travelsplit-frontend-$release_id.tar.gz" -C "$release" &&
  test -s "$release/index.html"
```

### Переключите версию

При первом раздельном обновлении создайте ссылку на нынешний фронтенд. В действующем файле `/etc/nginx/sites-available/travelsplit` установите `root /opt/travelsplit/frontend-current;` и проверьте `nginx -t` перед `systemctl reload nginx`. На этом этапе сайт продолжит обслуживаться из прежнего каталога.

```bash
ln -sT "$(readlink -f /opt/travelsplit/current/frontend)" /opt/travelsplit/frontend-current
```

Запишите путь предыдущей версии из вывода `readlink` для отката. Затем переключите ссылку на новый каталог одной операцией перемещения.

```bash
readlink -f /opt/travelsplit/frontend-current
ln -sT "$release" /opt/travelsplit/.frontend-next &&
  mv -Tf /opt/travelsplit/.frontend-next /opt/travelsplit/frontend-current
```

Откройте публичный адрес в инкогнито, проверьте главную и вход, затем проверьте изменения на телефоне. Чтобы откатить фронтенд, повторите переключение со значением `release`, равным сохранённому предыдущему пути. Для следующих обновлений статики достаточно сборки, передачи архива и переключения ссылки. При полном обновлении сервиса переведите `frontend-current` на фронтенд нового общего релиза.

Для версии, уже отправленной жюри, сохраните её проверяемый адрес и опубликуйте новую сборку отдельно. GitHub Actions можно использовать для сборки и публикации архива. Автоматическую доставку добавляйте после настройки сетевого доступа к SSH, например через runner в сети мехмата. [Правила сдачи версии](https://docs.pd-mmcs.ru/release)

## Обновление и откат

Перед обновлением остановите изменения на время миграций по согласованному окну и сделайте резервную копию. Сохраните текущий путь релиза.

```bash
readlink -f /opt/travelsplit/current
sudo install -d -o postgres -g postgres -m 0700 /var/backups/travelsplit
BACKUP="/var/backups/travelsplit/travelsplit-$(date -u +%Y%m%dT%H%M%SZ).dump"
sudo -u postgres pg_dump -Fc -f "$BACKUP" travelsplit
sudo -u postgres pg_restore --list "$BACKUP" | head
```

Соберите новый архив и распакуйте в новый каталог. Если работает бот, подготовьте его виртуальное окружение в новом релизе. Сравните шаблоны юнитов, окружения и Nginx с установленными файлами. При изменении юнитов после установки выполните `systemctl daemon-reload`. Перед переключением проверьте совместимость миграций с предыдущим релизом.

```bash
sudo ln -sfn "$RELEASE" /opt/travelsplit/current
sudo systemctl restart travelsplit-backend.service
sudo systemctl try-restart travelsplit-bot.service
sudo nginx -t
sudo systemctl reload nginx.service
```

Повторите проверки из предыдущего раздела. Если нужно откатить приложение и схема БД совместима, направьте `current` на сохранённый каталог предыдущего релиза и снова перезапустите сервисы. Если новая миграция несовместима, сначала согласуйте восстановление базы. Проверьте резервную копию восстановлением в отдельную базу до переключения рабочих подключений.

Чтобы проверить дамп на той же машине, восстановите его в отдельную базу с новым именем. Рабочие настройки в `/etc/travelsplit` остаются прежними.

```bash
RESTORE_DB="travelsplit_restore_$(date -u +%Y%m%d%H%M%S)"
sudo -u postgres createdb -O travelsplit "$RESTORE_DB"
sudo -u postgres pg_restore --exit-on-error --no-owner --role=travelsplit -d "$RESTORE_DB" "$BACKUP"
sudo -u postgres psql -d "$RESTORE_DB" -c 'SELECT version, success FROM flyway_schema_history ORDER BY installed_rank'
```

Скопируйте рабочий дамп в согласованное с командой хранилище резервных копий. Объём диска, занятый релизами и дампами, можно проверить командой `sudo du -sh /opt/travelsplit/releases /var/backups/travelsplit`.

Справка по конфигурации сервисов и проксированию. [systemd.service](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html) · [Nginx proxy module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)

