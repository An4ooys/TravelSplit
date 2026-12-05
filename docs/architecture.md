# Архитектура TravelSplit

Схемы описывают текущее приложение и размещение в Linux-контейнере. Для установки используйте [инструкцию развёртывания](../deploy/README.md).

## C4, уровень 1 — контекст системы

```mermaid
C4Context
    title TravelSplit — контекст системы
    Person(traveler, "Путешественник", "Планирует поездки, ведёт заметки и получает напоминания")
    System(travelsplit, "TravelSplit", "Совместное планирование путешествий")
    System_Ext(edge, "Публичный прокси организатора", "Принимает HTTPS и направляет запросы в LXC")
    System_Ext(telegram, "Telegram", "Личные сообщения, команды и уведомления")
    System_Ext(esri, "Esri", "Спутниковые и топографические слои карты")

    Rel(traveler, edge, "Открывает сайт", "HTTPS")
    Rel(edge, travelsplit, "Передаёт запросы фронтенда и API", "HTTP внутри сети")
    Rel(traveler, telegram, "Пользуется ботом", "Приложение Telegram")
    Rel(travelsplit, telegram, "Читает команды и отправляет сообщения", "Bot API, HTTPS")
    Rel(traveler, esri, "Загружает карты из веб-клиента", "HTTPS")
```

## C4, уровень 2 — контейнеры приложения

```mermaid
C4Container
    title TravelSplit — контейнеры приложения
    Person(traveler, "Путешественник")
    System_Ext(edge, "Публичный прокси организатора", "TLS для публичного адреса")
    System_Ext(telegram, "Telegram Bot API")
    System_Ext(esri, "Слои карты Esri")

    System_Boundary(travelsplit, "TravelSplit") {
        Container(web, "Веб-клиент", "React, TypeScript, JavaScript", "Работает в браузере")
        ContainerDb(browser, "Локальное хранилище", "localStorage и IndexedDB", "Брони, точки карты, приглашения, расходы и фото")
        Container(nginx, "Веб-сервер", "Nginx", "Статика и проксирование API")
        Container(api, "API", "Java 17, Spring Boot", "Аккаунты, поездки, роли, заметки и уведомления")
        ContainerDb(db, "База данных", "PostgreSQL 16", "Аккаунты, поездки, команды, напоминания и привязки Telegram")
        Container(bot, "Telegram-бот", "Python, asyncpg", "Команды, уведомления и персональные напоминания")
    }

    Rel(traveler, web, "Планирует поездку")
    Rel(web, edge, "Получает файлы и вызывает API", "HTTPS")
    Rel(edge, nginx, "Направляет запросы в LXC", "HTTP, порт 80")
    Rel(nginx, api, "Передаёт /api и поток SSE", "HTTP, 127.0.0.1:8080")
    Rel(web, browser, "Хранит локальные данные")
    Rel(web, esri, "Загружает тайлы", "HTTPS")
    Rel(api, db, "Читает и записывает данные", "JDBC, порт 5432")
    Rel(bot, db, "Получает события и работает с данными", "SQL и LISTEN/NOTIFY")
    Rel(bot, api, "Обновляет состояние уведомлений", "HTTP и общий секрет")
    Rel(bot, telegram, "Получает команды и отправляет сообщения", "HTTPS")
```

В LXC запущены Nginx, API, PostgreSQL и, при включении, Telegram-бот. Веб-клиент и его локальное хранилище находятся на устройстве пользователя. В локальной разработке запросы `/api` перенаправляет Vite. При развёртывании их проксирует Nginx по тому же публичному адресу, с которого загружен фронтенд.

## Последовательность — вход, создание поездки и заметки

```mermaid
sequenceDiagram
    actor U as Пользователь
    participant W as Веб-клиент
    participant N as Nginx
    participant A as Spring Boot API
    participant P as PostgreSQL

    U->>W: Вводит данные аккаунта
    W->>N: POST /api/auth/login
    N->>A: Передаёт запрос
    A->>P: Загружает аккаунт
    P-->>A: Аккаунт и хеш пароля
    A->>A: Проверяет пароль и создаёт HTTP-сессию
    A-->>N: 200 и Set-Cookie
    N-->>W: Профиль и cookie сессии
    U->>W: Создаёт поездку
    W->>N: POST /api/trips с cookie
    N->>A: Передаёт запрос
    A->>P: В одной транзакции создаёт команду, членство организатора и поездку
    P-->>A: Транзакция завершена
    A-->>N: 201 и данные поездки
    N-->>W: Новая поездка
    U->>W: Сохраняет заметку
    W->>N: PATCH /api/trips/{id}/notes
    N->>A: Передаёт запрос
    A->>P: Проверяет членство и сохраняет заметку
    A-->>N: 200 и сохранённая заметка
    N-->>W: Обновляет заметку в интерфейсе
```

При следующей загрузке `GET /api/me/trips` возвращает поездки из команд текущего пользователя. При `DELETE /api/trips/{id}` сервер проверяет роль организатора и возвращает `204` после удаления. Копии броней и фото, созданные в другом браузере, находятся в его локальном хранилище.

## Последовательность — напоминание и доставка

```mermaid
sequenceDiagram
    actor U as Пользователь
    participant W as Веб-клиент
    participant A as Spring Boot API
    participant P as PostgreSQL
    participant B as Telegram-бот
    participant T as Telegram

    U->>W: Добавляет событие в поездке
    W->>A: POST /api/trips/{id}/events
    A->>P: Сохраняет событие
    A-->>W: Возвращает событие
    W->>A: GET /api/me/notifications/stream
    Note over W,A: Поток SSE остаётся открытым через Nginx
    A->>P: Планировщик проверяет время и настройки уведомлений
    A->>P: Записывает уведомление с ключом дедупликации
    par Сайт
        A-->>W: Передаёт обновление по SSE
    and Telegram при запущенном боте
        P-->>B: NOTIFY new_notification
        B->>P: Читает уведомление и привязку Telegram
        opt Есть привязанный чат
            B->>T: Отправляет сообщение через Bot API
            T-->>U: Показывает уведомление
        end
    end
```

Состояние и структуру таблиц определяют миграции Flyway в `backend/src/main/resources/db/migration`. [Документация базы данных](database.md)

