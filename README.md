<p align="center"><strong><a href="https://web03-mmcs.sfedu.ru/">Открыть TravelSplit</a></strong></p>

<p align="center">
  <img src="assets/travelsplit-banner-v4.svg" alt="TravelSplit — plan together, travel together, split fairly" width="100%" />
</p>

<p align="center">
  <strong>Умный веб-сервис для совместного планирования путешествий и разделения расходов</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/github/commit-activity/t/An4ooys/TravelSplit?style=for-the-badge&logo=git&logoColor=white&color=6366f1&label=commits" alt="Commits" />
  <img src="https://img.shields.io/github/last-commit/An4ooys/TravelSplit?style=for-the-badge&logo=github&logoColor=white&color=10b981&label=last%20commit" alt="Last Commit" />
</p>

<p align="center">
  <a href="#-о-проекте">О проекте</a> •
  <a href="#-ключевые-возможности">Возможности</a> •
  <a href="#-технологический-стек">Стек технологий</a> • <a href="#-локальный-запуск">Локальный запуск</a> • <a href="deploy/README.md">Развёртывание</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Java-17%2B-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white" alt="Java" />
  <img src="https://img.shields.io/badge/Spring_Boot-3.x-6DB33F?style=for-the-badge&logo=springboot&logoColor=white" alt="Spring Boot" />
  <img src="https://img.shields.io/badge/React-18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/JavaScript-ES6%2B-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript" />
  <img src="https://img.shields.io/badge/Node.js-LTS-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/CSS3-Styling-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3" />
</p>

<p align="center">
  <img src="https://skillicons.dev/icons?i=java,spring,react,js,nodejs,css,html&theme=light" alt="Tech Stack Icons" />
</p>

---

## 📖 О проекте

**TravelSplit** решает главную головную боль любых групповых поездок: хаос в чатах, потерянные чеки, споры «кто кому сколько должен» и забытые билеты.

Цель проекта — собрать в одном месте маршрут, бронирования, общие расходы и фотографии поездки.

> 💡 *Путешествуйте с друзьями и делитесь впечатлениями, а не головной болью от подсчёта расходов!*

---

## ✨ Ключевые возможности

| Раздел | Что доступно сейчас |
| --- | --- |
| Поездки и участники | Создание поездки и команды, список своих поездок, общие заметки и удаление организатором работают через API и PostgreSQL. Приглашения по username пока работают в локальном режиме. |
| Маршрут и атлас | План по дням, карта, собственные точки маршрута, избранное и слои Esri. Точки и избранное сохраняются в браузере. |
| Бронирования и расходы | Билеты, проживание и расходы можно записывать в интерфейсе. Эти данные сохраняются в браузере. |
| Фотоальбомы | Папки и фотографии поездок сохраняются в браузере. Для файлов используется IndexedDB. |
| Уведомления и Telegram | События для напоминаний, колокольчик на сайте, привязка аккаунта Telegram и уведомления от бота. Эти данные хранятся на сервере. |
| Оформление | Адаптивный интерфейс, светлая и тёмная темы, настройки цветов, фонов, шрифтов и анимаций. В разделе «Атмосфера» доступны 16 дополнительных фонов Марии для телефона. |

Серверные приглашения, совместное хранение маршрутов, броней, расходов и фото, списки вещей и расчёт взаиморасчётов описаны в [плане проекта](docs/architecture-v0.md). Текущие границы хранения показаны на [схеме архитектуры](docs/architecture.md).

---

## 🛠️ Технологический стек

### **Backend**

- **Язык** — [Java 17](https://www.java.com/).
- **Фреймворк** — [Spring Boot](https://spring.io/projects/spring-boot) 3.2, Spring MVC, Spring Data JPA, JDBC и Spring Security Crypto.
- **API** — REST и Server-Sent Events (SSE) для уведомлений. Вход использует HTTP-сессии.

### **Frontend**

- **Библиотека** — [React 18](https://react.dev/).
- **Код и сборка** — TypeScript, JavaScript и Vite. Для сборки нужны [Node.js LTS](https://nodejs.org/) и npm.
- **Стилизация** — CSS3, Flexbox, Grid и адаптивная вёрстка.

### **Данные и инфраструктура**

- **Данные** — PostgreSQL 16 и Flyway. Для локального профиля и тестов используется H2.
- **Бот** — Python, pyTelegramBotAPI, aiohttp и asyncpg.
- **Развёртывание** — Linux LXC, Nginx и systemd. Для локального запуска PostgreSQL есть Docker Compose.

---

## 📐 Архитектура

- [Схемы C4 и диаграммы последовательности](docs/architecture.md).
- [Схема базы данных и миграции](docs/database.md).
- [Подготовка, развёртывание и обновление сервиса на Linux](deploy/README.md).

## 🚀 Локальный запуск

Из корня репозитория в PowerShell. Нужны **JDK 17**, **Maven** и **Node.js LTS**. Проверьте `java -version`, `mvn -v` и `node --version`. В выводе `mvn -v` должна быть Java 17. Если PowerShell не находит Maven, добавьте папку `bin` Maven в `PATH` или используйте полный путь до `mvn.cmd`.

### PostgreSQL и API

Для запуска с PostgreSQL откройте Docker Desktop. Выполните команды из корня проекта в первом терминале.

```powershell
docker compose up -d --wait postgres
docker compose ps postgres
Set-Location backend
if (-not (Test-Path .env)) { Copy-Item .env-example .env }
mvn spring-boot:run
```

Для PostgreSQL оставьте `SPRING_PROFILES_ACTIVE` незаданным, в том числе в `backend/.env`. База готова, когда Compose показывает `healthy`. Бэкенд слушает `127.0.0.1:8080` и сам запускает миграции Flyway.

**Вариант с H2.** Для локальной проверки без PostgreSQL запустите в `backend` команду `mvn "-Dspring-boot.run.profiles=local" spring-boot:run`. Этот профиль хранит данные в `backend/target`.

**Демо-вход.** Для локальной сессии задайте `TRAVELSPLIT_TEST_ACCOUNT_ENABLED=true` и `TRAVELSPLIT_TEST_ACCOUNT_PASSWORD` с выбранным тестовым паролем в `backend/.env`. После перезапуска появятся локальные тестовые профили `admin` и `demo`, а кнопка «Войти в демо» позволит открыть примеры поездок. Для публичного сервера используйте зарегистрированный тестовый аккаунт согласно [инструкции развёртывания](deploy/README.md).

### Фронтенд

Во втором терминале из корня проекта выполните:

```powershell
Set-Location frontend
if (-not (Test-Path .env)) { Copy-Item .env-example .env }
npm.cmd ci
npm.cmd run dev
```

Откройте <http://127.0.0.1:5173/>. `frontend/.env` задаёт `VITE_PORT` и `VITE_API_TARGET`. По умолчанию Vite перенаправляет `/api` на `http://127.0.0.1:8080`. [Настройка фронтенда](frontend/README.md)

### Telegram-бот

Для бота запустите бэкенд с PostgreSQL. В `bot/.env` задайте `BOT_TOKEN`, параметры базы и одинаковый `WEBHOOK_SECRET` для бота и бэкенда. В третьем терминале выполните из корня проекта:

```powershell
Set-Location bot
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
# Заполните .env перед запуском бота.
python -m pip install -r requirements.txt
python bot.py
```

После входа в TravelSplit откройте профиль и привяжите Telegram с помощью одноразового кода. Команды и режимы запуска описаны в [README бота](bot/README.md).

## ⚙️ Переменные окружения

Шаблоны содержат локальные значения или пустые поля для секретов. При локальном запуске скопируйте нужный шаблон с именем `.env` в папку соответствующей части проекта. На LXC рабочие файлы устанавливаются в `/etc/travelsplit` и читаются systemd. Пароли, токен бота и общий секрет задавайте в рабочих файлах окружения. Значения `VITE_*`, которые читает приложение, доступны в браузере.

| Компонент | Шаблон | Рабочий файл |
| --- | --- | --- |
| API локально | [backend/.env-example](backend/.env-example) | `backend/.env` |
| Фронтенд локально | [frontend/.env-example](frontend/.env-example) | `frontend/.env` |
| Бот локально | [bot/.env.example](bot/.env.example) | `bot/.env` |
| API на LXC | [deploy/env/backend.env.example](deploy/env/backend.env.example) | `/etc/travelsplit/backend.env` |
| Бот на LXC | [deploy/env/bot.env.example](deploy/env/bot.env.example) | `/etc/travelsplit/bot.env` |

Порядок установки рабочих файлов на сервере описан в [инструкции развёртывания](deploy/README.md#3-разместите-файлы-и-задайте-настройки).

### Бэкенд

| Переменная | Назначение |
| --- | --- |
| `SERVER_ADDRESS` | Адрес, на котором слушает Spring Boot. `127.0.0.1` оставляет API доступным внутри машины или LXC. На сервере публичные запросы передаёт Nginx. |
| `SERVER_PORT` | Порт API. По умолчанию `8080`. При смене обновите адрес в Vite, Nginx и настройках бота. |
| `SESSION_COOKIE_SECURE` | При `true` браузер отправляет cookie сессии по HTTPS. Локально по HTTP используется `false`, в шаблоне LXC — `true`. |
| `SPRING_DATASOURCE_URL` | JDBC-адрес PostgreSQL. Пример для локального запуска — `jdbc:postgresql://127.0.0.1:5432/travelsplit`. |
| `SPRING_DATASOURCE_USERNAME` | Имя роли PostgreSQL, от которой API выполняет запросы и миграции. |
| `SPRING_DATASOURCE_PASSWORD` | Пароль этой роли. Шаблон LXC оставляет поле пустым для пароля, заданного при создании базы. |
| `SPRING_PROFILES_ACTIVE` | Необязательный выбор профиля. `local` включает H2. Для PostgreSQL оставьте переменную незаданной. |
| `TRAVELSPLIT_TEST_ACCOUNT_ENABLED` | Включает локальные аккаунты `admin` и `demo` и разрешает вход через кнопку «Войти в демо». Значение для LXC — `false`. |
| `TRAVELSPLIT_TEST_ACCOUNT_PASSWORD` | Пароль локальных тестовых аккаунтов. Задайте его, когда включаете `TRAVELSPLIT_TEST_ACCOUNT_ENABLED`. |
| `TRAVELSPLIT_DEMO_MODE` | Включает демонстрационные события и уведомления для встроенных профилей. Для публичной установки используется `false`. |
| `BOT_WEBHOOK_URL` | Необязательный адрес HTTP-уведомлений от бэкенда к боту. Локальный пример — `http://127.0.0.1:8081/webhook/notifications`. Пустое значение оставляет доставку через PostgreSQL LISTEN/NOTIFY. |
| `WEBHOOK_SECRET` | Общий секрет для запросов между API и ботом. При включённом боте укажите одно и то же непустое значение в обоих рабочих файлах. |
| `FLYWAY_BASELINE_ON_MIGRATE` | Включает постановку базовой отметки Flyway для уже заполненной схемы без истории миграций. Для новой базы и обычного запуска оставьте `false`. [Документация БД](docs/database.md) |

### PostgreSQL и Docker Compose

| Переменная | Назначение |
| --- | --- |
| `POSTGRES_HOST` | Адрес PostgreSQL для бота при подключении по отдельным параметрам. В LXC база находится на `127.0.0.1`. |
| `POSTGRES_PORT` | Для бота — порт PostgreSQL, обычно `5432`. Для Docker Compose — порт на компьютере, который перенаправляется в контейнер. Значение для Compose задаётся в корневом `.env` или окружении терминала. |
| `POSTGRES_DB` | Имя базы для подключения бота по отдельным параметрам. В текущем Compose имя базы в конфигурации сервиса — `travelsplit`. |
| `POSTGRES_USER` | Роль PostgreSQL для бота. При запуске через текущий Compose используется роль `travelsplit`. |
| `POSTGRES_PASSWORD` | Пароль роли для бота. На LXC согласуйте его с `SPRING_DATASOURCE_PASSWORD`, если API и бот используют одну роль. В локальном Compose исходный пароль задан в `docker-compose.yml`. |

У Compose и Spring Boot разные файлы окружения. Если меняете проброшенный порт в корневом `.env`, укажите такой же порт в `SPRING_DATASOURCE_URL` и в настройках подключения бота. Имя базы, роль и пароль контейнера определены в `docker-compose.yml`.

### Фронтенд

| Переменная | Назначение |
| --- | --- |
| `VITE_PORT` | Порт локального Vite. По умолчанию `5173`. |
| `VITE_API_TARGET` | Куда локальный Vite проксирует `/api`. По умолчанию `http://127.0.0.1:8080`. На LXC маршрутизацию API задаёт Nginx. |
| `VITE_DEMO_NOTIFICATIONS` | Включает интерфейс демонстрационных уведомлений для встроенных профилей. Для работы этого режима нужен `TRAVELSPLIT_DEMO_MODE=true` на бэкенде. |
| `VITE_APP_TITLE` | Справочное поле в шаблоне. В текущей сборке заголовок задан в HTML. |
| `VITE_DEFAULT_TIME` | Справочное поле в шаблоне. Тема в текущем интерфейсе задаётся настройками оформления. |
| `VITE_DEFAULT_BACKGROUND` | Справочное поле в шаблоне. Фон в текущем интерфейсе задаётся настройками оформления. |

### Telegram-бот

| Переменная | Назначение |
| --- | --- |
| `BOT_TOKEN` | Токен бота, полученный в BotFather. Нужен для запуска и отправки сообщений через Telegram Bot API. |
| `DATABASE_URL` | Полная строка подключения бота к PostgreSQL. Если она задана, бот использует её. Если поле пустое, бот собирает адрес из пяти параметров `POSTGRES_*`, описанных выше. |
| `BACKEND_URL` | Внутренний адрес Spring Boot для запросов бота, например `http://127.0.0.1:8080`. |
| `BOT_WEBHOOK_HOST` | Адрес сервера вебхуков бота. В конфигурации LXC это `127.0.0.1`. |
| `BOT_WEBHOOK_PORT` | Порт сервера вебхуков бота. По умолчанию `8081`. |
| `WEBHOOK_SECRET` | Тот же секрет, что и у бэкенда. Он проверяется при внутренних HTTP-запросах, а в режиме Telegram webhook используется также для проверки входящих событий. |
| `TELEGRAM_WEBHOOK_URL` | Публичный HTTPS-адрес для входящих событий Telegram при webhook-развёртывании. Оставьте поле пустым для long polling, который используется в шаблоне LXC. |

## 🧪 Проверка

Из корня проекта выполните:

```powershell
mvn -f backend/pom.xml test
npm.cmd --prefix frontend test
npm.cmd --prefix frontend/travelsplit test
npm.cmd --prefix frontend run build
```

Для проверки всей связки запустите PostgreSQL, войдите под тестовым аккаунтом, создайте поездку и сохраните заметку. После повторного входа проверьте, что поездка и заметка доступны создателю. Отдельно проверьте доступ второго аккаунта и удаление тестовой поездки. Для проверки уведомлений добавьте ближайшее событие, проверьте колокольчик и, если бот настроен, доставку в Telegram.

## 🌐 Развёртывание

Пошаговая инструкция описывает сборку, подготовку LXC, настройку PostgreSQL и Nginx, запуск systemd, проверку публичного HTTPS-адреса и откат версии. [Инструкция для развёртывания](deploy/README.md)

---


<p align="center">
  Сделано с ❤️ для путешественников и лёгких поездок
</p>
