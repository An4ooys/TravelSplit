# TravelSplit Telegram Bot (Python)

Асинхронный Telegram-бот (`AsyncTeleBot`, `aiohttp`, `asyncpg`) для сервиса путешествий TravelSplit, работающий напрямую с общей базой данных PostgreSQL (`travelsplit`).

## Как бот работает с PostgreSQL
- **Единая БД без отдельной SQLite**: бот подключается к общей PostgreSQL через пул соединений `asyncpg` и использует таблицы:
  - `notifications` — читает уведомления и отмечает `is_read = TRUE` при нажатии `✅ Прочитано` (после чего сообщение удаляется из чата);
  - `telegram_chat_bindings` — хранит привязки Telegram `chat_id` к пользователям;
  - `telegram_reminders` — хранит персональные напоминания (`/remind`, перенос времени);
  - `telegram_delivered_notifications` — гарантирует идемпотентную доставку (ровно 1 раз на чат);
  - `telegram_link_codes` — одноразовые коды из профиля на сайте.
  - `reminder_events`, `trips`, `bookings`, `itinerary_items` — данные для `/trips`.
- **Мгновенная доставка (`LISTEN / NOTIFY`)**: при вставке записи в `notifications` срабатывает PostgreSQL-триггер `trg_notifications_after_insert` (`pg_notify('new_notification', ...)`), и бот сразу отправляет сообщение пользователю (плюс догон непрочитанных при старте и реконнекте).
- **Обратная синхронизация с сайтом**: бот отправляет отметку о прочтении в API, чтобы колокольчик обновился по SSE. Если API временно недоступен, бот сохраняет отметку в PostgreSQL.

## Меню, команды и напоминания
- Главное меню (`/start`, `/menu`) в личном чате открывает аккаунт, поездки, уведомления и напоминания.
- После входа на сайте нажмите «Привязать Telegram» в профиле и отправьте боту `/link <код>`. Код действует 10 минут. Привязки из прежней версии нужно подтвердить заново.
- `/trips` показывает предстоящие события из PostgreSQL или через API.
- `/remind [текст] [время]` — создать напоминание (`15m`, `2h`, `18:30` или `18:30 28 11 2026`; без указания дня, месяца или года подставляются текущие).
- `/reminders` — список активных напоминаний, создание новых и управление каждым (`🕒 Перенести время`, `✅ Выполнено`, `🗑 Удалить`).

---

## Установка и запуск

### 1. Поднимите общую базу данных PostgreSQL (из корня репозитория)
```bash
docker compose up -d
```
Запустите Spring Boot из `backend` перед ботом, чтобы Flyway создал и обновил таблицы.

### 2. Установите зависимости бота
```bash
pip install -r requirements.txt
```

### 3. Настройте `.env`
```bash
cp .env.example .env
```
```ini
BOT_TOKEN=your_telegram_bot_token_here
DATABASE_URL=postgresql://travelsplit:travelsplit@127.0.0.1:5432/travelsplit
BACKEND_URL=http://localhost:8080
BOT_WEBHOOK_HOST=127.0.0.1
BOT_WEBHOOK_PORT=8081
WEBHOOK_SECRET=
TELEGRAM_WEBHOOK_URL=
```
Укажите одинаковый `WEBHOOK_SECRET` в `bot/.env` и `backend/.env` для вызовов API между ботом и сайтом. Доставку через PostgreSQL бот получает по `LISTEN/NOTIFY`. Опционально задайте `BOT_WEBHOOK_URL=http://127.0.0.1:8081/webhook/notifications` в бэкенде.

### 4. Запустите бота
```bash
python3 bot.py
```
