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
  <a href="#-технологический-стек">Стек технологий</a>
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

Сервис объединяет всё необходимое в одном удобном пространстве: от составления пошагового маршрута и бронирований до алгоритмического расчета взаиморасчетов и сохранения общих фотовоспоминаний.

> 💡 *Путешествуйте с друзьями и делитесь впечатлениями, а не головной болью от подсчёта расходов!*

---

## ✨ Ключевые возможности

| Раздел | Описание |
| :--- | :--- |
| 🗺️ **Маршрут и таймлайн** | Создание поездки, подробный план по дням, фиксация локаций и ключевых точек маршрута. |
| 👥 **Коллаборация** | Приглашение друзей в поездку, совместное редактирование и распределение ролей. |
| 💰 **Умный сплит расходов** | Фиксация трат в любой момент, распределение на всех или выбранных участников, автоматический расчёт минимального количества переводов для закрытия долгов. |
| 🎟️ **Билеты и бронирования** | Единое хранилище авиабилетов, отелей, аренд и входных ваучеров — всё под рукой в офлайн/онлайн доступе. |
| 🎒 **Чек-листы и списки вещей** | Общий список сбора багажа с отметкой, кто что берет (аптечка, палатка, зарядные устройства). |
| 📸 **Общий фотоальбом** | Единое облако фото и видео для всей компании участников путешествия. |

---

## 🛠️ Технологический стек

### **Backend**
- **Язык:** [Java](https://www.java.com/)
- **Фреймворк:** [Spring Boot](https://spring.io/projects/spring-boot) (Spring MVC, Spring Data, Spring Security)
- **Архитектура:** RESTful API

### **Frontend**
- **Библиотека:** [React](https://react.dev/)
- **Скрипты:** JavaScript (ES6+)
- **Окружение:** [Node.js](https://nodejs.org/) & npm
- **Стилизация:** Модульный CSS3 / Flexbox & Grid / Responsive UI

---

## ✅ Реализовано в прототипе

- Гостям первым открывается экран входа и регистрации TravelSplit. После входа доступен интерфейс Марго «Живой лес». Авторизация, уведомления и привязка Telegram используют API Spring Boot.
- На главной отображаются поездки пользователя. Тестовому аккаунту доступны примеры поездок. При создании новой поездки для неё формируется отдельная команда.
- Страница поездки: общая информация, исходный план по дням, карта, билеты и бронирования, демонстрационные расходы, участники, общие фотоальбомы и заметки.
- Атлас с демонстрационными маршрутами, картой мира, отметками посещённых мест, своими остановками, избранным и спутниковым/топографическим слоем Esri. Пунктирные линии — схемы между точками, а не навигационные треки.
- Локальные приглашения по username, принятие/отклонение и участие одного пользователя в нескольких командах.
- Общие папки фотоальбомов, загрузка/перетаскивание изображений, просмотр и удаление с проверкой автора или организатора. Файлы сохраняются в IndexedDB, остальные данные — в localStorage.
- Адаптивный редакционный дизайн: светлая/тёмная темы, свои цвета, декоративные фоны, выбор шрифтов и анимированные переходы через горы.

- PostgreSQL хранит аккаунты, события для напоминаний, уведомления и привязки Telegram. Коллекция поездок, приглашения и фотоальбомы пока хранятся в браузере.

## 🚀 Локальный запуск

Установите Node.js LTS. В Windows PowerShell из корня проекта выполните:

```powershell
cd frontend
if (-not (Test-Path .env)) { Copy-Item .env-example .env }
npm.cmd install
npm.cmd run dev
```

Откройте <http://127.0.0.1:5173/>. Для проверки сборки выполните `npm.cmd run build`. Если после установки Node.js терминал VS Code не находит `node`, полностью перезапустите VS Code или обновите `PATH` по инструкции в [README фронтенда](frontend/README.md#запуск-в-windows-powershell). В PowerShell команда `npm.cmd` позволяет запускать npm без изменения политики выполнения сценариев.

Для входа запустите API в отдельном терминале с JDK 17 и Maven. Из корня проекта выполните:

```powershell
cd backend
if (-not (Test-Path .env)) { Copy-Item .env-example .env }
$env:TRAVELSPLIT_TEST_ACCOUNT_ENABLED = 'true'
$env:TRAVELSPLIT_TEST_ACCOUNT_PASSWORD = '123'
mvn "-Dspring-boot.run.profiles=local" spring-boot:run
```

На главной нажмите «Войти в демо», чтобы сразу открыть демонстрационные поездки. В форме входа также доступны тестовые аккаунты `admin` и `demo` с паролем `123`. Профиль `local` использует встроенную базу H2 в `backend/target`, поэтому Docker для этого запуска не нужен. Тестовые аккаунты включаются только на сервере с локальным адресом. Vite перенаправляет `/api` на `127.0.0.1:8080`.

Для запуска с PostgreSQL выполните `docker compose up -d postgres` из корня проекта, затем `mvn spring-boot:run` из `backend` и уберите `SPRING_PROFILES_ACTIVE=local` из `backend/.env`, если он там задан. Flyway применит миграции.

Для Telegram настройте и запустите бота после бэкенда. Инструкции находятся в [README бота](bot/README.md). Схема и параметры PostgreSQL описаны в [документации БД](docs/database.md).

---

<p align="center">
  Сделано с ❤️ для путешественников и лёгких поездок
</p>
