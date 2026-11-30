#!/usr/bin/env python3
from __future__ import annotations

import os
import sys

_venv_site = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "venv",
    "lib",
    f"python{sys.version_info.major}.{sys.version_info.minor}",
    "site-packages",
)
if os.path.exists(_venv_site) and _venv_site not in sys.path:
    sys.path.insert(0, _venv_site)

import asyncio
import hmac
import html
import json
import logging
import re
from datetime import datetime, timedelta, timezone
from typing import Any, Optional
from urllib.parse import quote_plus

import aiohttp
from aiohttp import web
import asyncpg
from telebot import types
from telebot.async_telebot import AsyncTeleBot

logging.basicConfig(
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    level=logging.INFO,
)
logger = logging.getLogger("TravelSplitBot")

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ENV_PATH = os.path.join(SCRIPT_DIR, ".env")


def load_env(path: str) -> None:
    if not os.path.exists(path):
        return
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            val = v.strip()
            if len(val) >= 2 and val[0] == val[-1] and val[0] in ('"', "'"):
                val = val[1:-1]
            os.environ.setdefault(k.strip(), val)


load_env(ENV_PATH)


def build_database_url() -> str:
    explicit = os.getenv("DATABASE_URL", "").strip()
    if explicit:
        return explicit
    host = os.getenv("POSTGRES_HOST", "127.0.0.1").strip()
    port = os.getenv("POSTGRES_PORT", "5432").strip()
    db_name = os.getenv("POSTGRES_DB", "travelsplit").strip()
    user = quote_plus(os.getenv("POSTGRES_USER", "travelsplit").strip())
    password = quote_plus(os.getenv("POSTGRES_PASSWORD", "travelsplit").strip())
    return f"postgresql://{user}:{password}@{host}:{port}/{db_name}"


BOT_TOKEN = os.getenv("BOT_TOKEN", "").strip()
DATABASE_URL = build_database_url()
BACKEND_URL = os.getenv("BACKEND_URL", "http://127.0.0.1:8080").rstrip("/")
BOT_WEBHOOK_HOST = os.getenv("BOT_WEBHOOK_HOST", "127.0.0.1").strip()
BOT_WEBHOOK_PORT = int(os.getenv("BOT_WEBHOOK_PORT") or "8081")
WEBHOOK_SECRET = os.getenv("WEBHOOK_SECRET", "").strip()
TELEGRAM_WEBHOOK_URL = os.getenv("TELEGRAM_WEBHOOK_URL", "").strip()

VALID_USER_RE = re.compile(r"^[a-z0-9._-]{1,64}$")
MAX_REMINDER_MINUTES = 525600
MSK_TZ = timezone(timedelta(hours=3))
LOOPBACK_HOSTS = {"127.0.0.1", "localhost", "::1"}
DEFAULT_PROFILES = [
    ("Анна", "anna"),
    ("Мария", "maria"),
    ("Дмитрий", "dmitry"),
    ("Иван", "ivan"),
]
NOTIFICATION_ICONS = {
    "TRIP_START": "📅",
    "TRANSPORT_DEPARTURE": "✈️",
    "ACCOMMODATION_CHECKIN": "🏨",
    "ACCOMMODATION_CHECKOUT": "🏨",
    "ITINERARY_EVENT": "📍",
}

bot = AsyncTeleBot(BOT_TOKEN or "0:missing", parse_mode="HTML")

db_pool: Optional[asyncpg.Pool] = None
http_session: Optional[aiohttp.ClientSession] = None
notify_queue: Optional[asyncio.Queue[int]] = None
pending_chat_actions: dict[int, dict[str, Any]] = {}


def get_pool() -> asyncpg.Pool:
    if db_pool is None:
        raise RuntimeError("PostgreSQL pool is not initialized")
    return db_pool


async def get_http() -> aiohttp.ClientSession:
    global http_session
    if http_session is None or http_session.closed:
        http_session = aiohttp.ClientSession(connector=aiohttp.TCPConnector(limit=20))
    return http_session



def redact_dsn(dsn: str) -> str:
    return re.sub(r"://([^:/@]+):[^@]+@", r"://\1:***@", dsn)


def redact_secrets(value: Any) -> str:
    text = redact_dsn(str(value or ""))
    if BOT_TOKEN:
        text = text.replace(BOT_TOKEN, "***")
    if WEBHOOK_SECRET:
        text = text.replace(WEBHOOK_SECRET, "***")
    return text


async def init_db() -> None:
    global db_pool
    delay = 1
    while True:
        try:
            db_pool = await asyncpg.create_pool(
                dsn=DATABASE_URL,
                min_size=1,
                max_size=10,
                command_timeout=15,
            )
            async with db_pool.acquire() as conn:
                tables_ready = await conn.fetchval("""
                    SELECT to_regclass('public.notifications') IS NOT NULL
                       AND to_regclass('public.telegram_chat_bindings') IS NOT NULL
                       AND to_regclass('public.telegram_reminders') IS NOT NULL
                       AND to_regclass('public.telegram_delivered_notifications') IS NOT NULL
                """)
                if not tables_ready:
                    raise RuntimeError("Start the backend to apply the Flyway migrations first.")
            logger.info("Connected to PostgreSQL: %s", redact_dsn(DATABASE_URL))
            return
        except asyncio.CancelledError:
            raise
        except Exception as e:
            if db_pool is not None:
                await db_pool.close()
                db_pool = None
            logger.warning(
                "PostgreSQL unavailable (%s): %s. Retrying in %ss...",
                redact_dsn(DATABASE_URL),
                redact_secrets(e),
                delay,
            )
            await asyncio.sleep(delay)
            delay = min(15, delay * 2)


async def get_binding(chat_id: int) -> Optional[dict[str, Any]]:
    async with get_pool().acquire() as conn:
        row = await conn.fetchrow(
            "SELECT user_id, telegram_username FROM telegram_chat_bindings WHERE chat_id = $1",
            chat_id,
        )
        return dict(row) if row else None


async def save_binding(chat_id: int, user_id: str, username: Optional[str]) -> None:
    now_dt = datetime.now(timezone.utc)
    normalized_user = user_id.strip().lower()
    async with get_pool().acquire() as conn:
        await conn.execute(
            """
            INSERT INTO telegram_chat_bindings (chat_id, user_id, telegram_username, created_at)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (chat_id) DO UPDATE SET
                user_id = EXCLUDED.user_id,
                telegram_username = EXCLUDED.telegram_username,
                created_at = EXCLUDED.created_at
            """,
            chat_id,
            normalized_user,
            username,
            now_dt,
        )


async def get_chats_by_user(user_id: str) -> list[int]:
    async with get_pool().acquire() as conn:
        rows = await conn.fetch(
            "SELECT chat_id FROM telegram_chat_bindings WHERE LOWER(user_id) = LOWER($1)",
            user_id.strip(),
        )
        return [int(r["chat_id"]) for r in rows]


async def get_available_profiles() -> list[tuple[str, str]]:
    try:
        async with get_pool().acquire() as conn:
            rows = await conn.fetch(
                "SELECT username, display_name FROM users ORDER BY LOWER(username) ASC LIMIT 12"
            )
        profiles: list[tuple[str, str]] = []
        for row in rows:
            uname = str(row["username"] or "").strip().lower()
            if is_valid_user_id(uname):
                label = str(row["display_name"] or uname).strip() or uname
                profiles.append((label, uname))
        if profiles:
            return profiles
    except asyncpg.UndefinedTableError:
        pass
    except Exception as e:
        logger.debug("Could not load users from PostgreSQL: %s", redact_secrets(e))
    return list(DEFAULT_PROFILES)


async def insert_reminder(
    chat_id: int,
    user_id: str,
    title: str,
    remind_at: datetime,
    status: str = "PENDING",
    notification_id: Optional[int] = None,
    description: Optional[str] = None,
) -> int:
    now_dt = datetime.now(timezone.utc)
    remind_dt = ensure_utc_dt(remind_at)
    async with get_pool().acquire() as conn:
        rem_id = await conn.fetchval(
            """
            INSERT INTO telegram_reminders
                (chat_id, user_id, title, description, remind_at, status, snooze_count, notification_id, created_at, updated_at)
            VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $8, $8)
            RETURNING id
            """,
            chat_id,
            user_id.strip().lower(),
            title[:255],
            description[:1000] if description else None,
            remind_dt,
            status,
            notification_id,
            now_dt,
        )
        return int(rem_id)


async def get_active_reminders(chat_id: int) -> list[dict[str, Any]]:
    async with get_pool().acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT id, chat_id, user_id, title, description, remind_at, status, notification_id, snooze_count
            FROM telegram_reminders
            WHERE chat_id = $1
              AND notification_id IS NULL
              AND status IN ('PENDING', 'SNOOZED', 'DELIVERED')
            ORDER BY remind_at ASC
            LIMIT 50
            """,
            chat_id,
        )
        return [dict(r) for r in rows]


async def get_reminder_by_id(reminder_id: int) -> Optional[dict[str, Any]]:
    async with get_pool().acquire() as conn:
        row = await conn.fetchrow(
            "SELECT * FROM telegram_reminders WHERE id = $1",
            reminder_id,
        )
        return dict(row) if row else None


async def update_reminder_snooze(reminder_id: int, new_remind_at: datetime) -> None:
    now_dt = datetime.now(timezone.utc)
    remind_dt = ensure_utc_dt(new_remind_at)
    async with get_pool().acquire() as conn:
        await conn.execute(
            """
            UPDATE telegram_reminders
            SET remind_at = $1, status = 'SNOOZED', snooze_count = snooze_count + 1, updated_at = $2
            WHERE id = $3
            """,
            remind_dt,
            now_dt,
            reminder_id,
        )


async def mark_reminder_status(reminder_id: int, status: str) -> None:
    now_dt = datetime.now(timezone.utc)
    async with get_pool().acquire() as conn:
        await conn.execute(
            "UPDATE telegram_reminders SET status = $1, updated_at = $2 WHERE id = $3",
            status,
            now_dt,
            reminder_id,
        )


async def get_unread_notifications_from_db(user_id: str) -> list[dict[str, Any]]:
    async with get_pool().acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT id, user_id, notification_type, title, message, delivered_at
            FROM notifications
            WHERE LOWER(user_id) = LOWER($1) AND is_read = FALSE
            ORDER BY delivered_at DESC, id DESC
            LIMIT 20
            """,
            user_id.strip().lower(),
        )
        return [dict(r) for r in rows]


async def mark_notification_read_in_db(notif_id: int) -> None:
    async with get_pool().acquire() as conn:
        await conn.execute(
            "UPDATE notifications SET is_read = TRUE WHERE id = $1 AND is_read = FALSE",
            notif_id,
        )


async def mark_all_notifications_read_in_db(user_id: str) -> None:
    async with get_pool().acquire() as conn:
        await conn.execute(
            "UPDATE notifications SET is_read = TRUE WHERE LOWER(user_id) = LOWER($1) AND is_read = FALSE",
            user_id.strip().lower(),
        )


async def try_claim_notification_delivery(
    chat_id: int,
    now_dt: datetime,
    notif_id: Optional[int],
) -> bool:
    if notif_id is None:
        return True
    async with get_pool().acquire() as conn:
        claimed = await conn.fetchval(
            """
            INSERT INTO telegram_delivered_notifications (notification_id, chat_id, delivered_at)
            VALUES ($1, $2, $3)
            ON CONFLICT (notification_id, chat_id) DO NOTHING
            RETURNING notification_id
            """,
            notif_id,
            chat_id,
            now_dt,
        )
        return claimed is not None


async def unclaim_notification_delivery(chat_id: int, notif_id: Optional[int]) -> None:
    if notif_id is None:
        return
    async with get_pool().acquire() as conn:
        await conn.execute(
            "DELETE FROM telegram_delivered_notifications WHERE notification_id = $1 AND chat_id = $2",
            notif_id,
            chat_id,
        )


async def claim_due_reminders(now_dt: datetime) -> list[dict[str, Any]]:
    async with get_pool().acquire() as conn:
        rows = await conn.fetch(
            """
            WITH due AS (
                SELECT id
                FROM telegram_reminders
                WHERE status IN ('PENDING', 'SNOOZED') AND remind_at <= $1
                ORDER BY remind_at ASC
                FOR UPDATE SKIP LOCKED
                LIMIT 100
            )
            UPDATE telegram_reminders r
            SET status = 'DELIVERED', updated_at = $1
            FROM due
            WHERE r.id = due.id
            RETURNING r.id, r.chat_id, r.user_id, r.title, r.description, r.remind_at, r.snooze_count, r.notification_id
            """,
            now_dt,
        )
        return [dict(r) for r in rows]


async def fetch_upcoming_events_from_db(user_id: str) -> list[dict[str, Any]]:
    cutoff = datetime.now(timezone.utc) - timedelta(hours=6)
    try:
        async with get_pool().acquire() as conn:
            rows = await conn.fetch(
                """
                WITH user_trips AS (
                    SELECT tr.id, tr.title, tr.destination, tr.starts_on, tr.ends_on, tr.description
                    FROM trips tr
                    JOIN teams tm_team ON tm_team.id = tr.team_id
                    JOIN users u ON LOWER(u.username) = LOWER($1)
                    WHERE tm_team.owner_user_id = u.id
                       OR EXISTS (
                           SELECT 1 FROM team_memberships tm
                           WHERE tm.team_id = tr.team_id AND tm.user_id = u.id
                       )
                )
                SELECT title, trip_title, event_time, description FROM (
                    SELECT
                        b.title,
                        ut.title AS trip_title,
                        COALESCE(b.starts_at, (ut.starts_on + TIME '09:00') AT TIME ZONE 'Europe/Moscow') AS event_time,
                        COALESCE(
                            NULLIF(b.notes, ''),
                            CASE WHEN b.reference_code IS NOT NULL AND b.reference_code <> ''
                                 THEN 'Бронь №' || b.reference_code
                                 ELSE ut.destination
                            END
                        ) AS description
                    FROM bookings b
                    JOIN user_trips ut ON ut.id = b.trip_id
                    WHERE COALESCE(b.starts_at, (ut.starts_on + TIME '09:00') AT TIME ZONE 'Europe/Moscow') >= $2::timestamptz

                    UNION ALL

                    SELECT
                        ii.title,
                        ut.title AS trip_title,
                        ((ii.item_date + COALESCE(ii.item_time, TIME '09:00')) AT TIME ZONE 'Europe/Moscow') AS event_time,
                        COALESCE(NULLIF(ii.location, ''), NULLIF(ii.notes, ''), ut.destination) AS description
                    FROM itinerary_items ii
                    JOIN user_trips ut ON ut.id = ii.trip_id
                    WHERE ((ii.item_date + COALESCE(ii.item_time, TIME '09:00')) AT TIME ZONE 'Europe/Moscow') >= $2::timestamptz
                ) combined
                ORDER BY event_time ASC
                LIMIT 20
                """,
                user_id,
                cutoff,
            )

            if not rows:
                rows = await conn.fetch(
                    """
                    SELECT
                        'Поездка: ' || tr.title AS title,
                        COALESCE(NULLIF(tr.destination, ''), tr.title) AS trip_title,
                        (tr.starts_on + TIME '09:00') AT TIME ZONE 'Europe/Moscow' AS event_time,
                        COALESCE(tr.description, '') AS description
                    FROM trips tr
                    JOIN teams tm_team ON tm_team.id = tr.team_id
                    JOIN users u ON LOWER(u.username) = LOWER($1)
                    WHERE (
                        tm_team.owner_user_id = u.id
                        OR EXISTS (
                            SELECT 1 FROM team_memberships tm
                            WHERE tm.team_id = tr.team_id AND tm.user_id = u.id
                        )
                    )
                    AND tr.ends_on >= ($2::timestamptz AT TIME ZONE 'Europe/Moscow')::date
                    ORDER BY tr.starts_on ASC
                    LIMIT 20
                    """,
                    user_id,
                    cutoff,
                )

            return [
                {
                    "title": r["title"],
                    "tripTitle": r["trip_title"],
                    "eventTimeUtc": ensure_utc_dt(r["event_time"]).isoformat(),
                    "description": r["description"],
                }
                for r in rows
            ]
    except asyncpg.UndefinedTableError:
        return []
    except Exception as e:
        logger.debug("PostgreSQL trips lookup error for %s: %s", user_id, redact_secrets(e))
        return []


def main_menu_keyboard() -> types.InlineKeyboardMarkup:
    markup = types.InlineKeyboardMarkup(row_width=2)
    markup.add(
        types.InlineKeyboardButton("🔗 Аккаунт", callback_data="nav_link"),
        types.InlineKeyboardButton("🗺 Поездки", callback_data="nav_trips"),
    )
    markup.add(
        types.InlineKeyboardButton("🔔 Уведомления", callback_data="nav_notifications"),
        types.InlineKeyboardButton("📋 Напоминания", callback_data="nav_reminders"),
    )
    return markup


def back_to_menu_keyboard() -> types.InlineKeyboardMarkup:
    markup = types.InlineKeyboardMarkup(row_width=1)
    markup.add(types.InlineKeyboardButton("🏠 В главное меню", callback_data="nav_home"))
    return markup


async def build_quick_link_keyboard(include_home: bool = True) -> types.InlineKeyboardMarkup:
    profiles = await get_available_profiles()
    markup = types.InlineKeyboardMarkup(row_width=2)
    buttons = [
        types.InlineKeyboardButton(label, callback_data=f"link:{u_id}")
        for label, u_id in profiles
    ]
    markup.add(*buttons)
    if include_home:
        markup.row(types.InlineKeyboardButton("🏠 В главное меню", callback_data="nav_home"))
    return markup


def notifications_menu_keyboard(items: list[dict[str, Any]]) -> types.InlineKeyboardMarkup:
    markup = types.InlineKeyboardMarkup(row_width=1)
    for n in items[:8]:
        short_title = (n.get("title") or "Уведомление")[:24]
        markup.add(
            types.InlineKeyboardButton(
                f"✅ Прочитано: {short_title}",
                callback_data=f"notif_read:{n['id']}",
            )
        )
    if len(items) >= 2:
        markup.add(types.InlineKeyboardButton("✅ Прочитать все", callback_data="notif_read_all"))
    markup.add(types.InlineKeyboardButton("🏠 В главное меню", callback_data="nav_home"))
    return markup


def create_reminder_menu_keyboard() -> types.InlineKeyboardMarkup:
    markup = types.InlineKeyboardMarkup(row_width=2)
    markup.add(
        types.InlineKeyboardButton("⬅️ К напоминаниям", callback_data="nav_reminders"),
        types.InlineKeyboardButton("🏠 В главное меню", callback_data="nav_home"),
    )
    return markup


def reminders_list_keyboard(active: list[dict[str, Any]]) -> types.InlineKeyboardMarkup:
    markup = types.InlineKeyboardMarkup()
    for idx, r in enumerate(active[:10], 1):
        dt = ensure_utc_dt(r["remind_at"])
        local_str = format_dt(dt + timedelta(hours=3))
        short_title = (r["title"] or "Напоминание")[:22]
        markup.row(
            types.InlineKeyboardButton(
                f"{idx}. {short_title} · {local_str}",
                callback_data=f"rem_open:{r['id']}",
            ),
            types.InlineKeyboardButton("🗑", callback_data=f"rem_del:{r['id']}"),
        )
    markup.row(types.InlineKeyboardButton("➕ Создать напоминание", callback_data="nav_create_rem"))
    markup.row(types.InlineKeyboardButton("🏠 В главное меню", callback_data="nav_home"))
    return markup


def reminder_detail_keyboard(reminder_id: int) -> types.InlineKeyboardMarkup:
    markup = types.InlineKeyboardMarkup(row_width=2)
    markup.add(types.InlineKeyboardButton("🕒 Перенести время", callback_data=f"reschedule:{reminder_id}"))
    markup.add(
        types.InlineKeyboardButton("✅ Выполнено", callback_data=f"rem_done:{reminder_id}"),
        types.InlineKeyboardButton("🗑 Удалить", callback_data=f"rem_del:{reminder_id}"),
    )
    markup.add(
        types.InlineKeyboardButton("⬅️ К списку", callback_data="nav_reminders"),
        types.InlineKeyboardButton("🏠 В главное меню", callback_data="nav_home"),
    )
    return markup


def state_cancel_keyboard(back_callback: str = "nav_reminders") -> types.InlineKeyboardMarkup:
    markup = types.InlineKeyboardMarkup(row_width=2)
    markup.add(
        types.InlineKeyboardButton("❌ Отмена", callback_data=f"state_cancel:{back_callback}"),
        types.InlineKeyboardButton("🏠 В главное меню", callback_data="nav_home"),
    )
    return markup


def reminder_action_keyboard(reminder_id: int) -> types.InlineKeyboardMarkup:
    markup = types.InlineKeyboardMarkup(row_width=2)
    markup.add(types.InlineKeyboardButton("🕒 Перенести время", callback_data=f"reschedule:{reminder_id}"))
    markup.add(
        types.InlineKeyboardButton("✅ Выполнено", callback_data=f"done:{reminder_id}"),
        types.InlineKeyboardButton("🗑 Удалить", callback_data=f"cancel:{reminder_id}"),
    )
    return markup


def notification_action_keyboard(notif_id: int) -> types.InlineKeyboardMarkup:
    markup = types.InlineKeyboardMarkup(row_width=1)
    markup.add(types.InlineKeyboardButton("✅ Прочитано", callback_data=f"ack:{notif_id}"))
    return markup


def esc(value: Optional[str]) -> str:
    return html.escape(str(value or ""), quote=False)


def strip_command(text: str) -> str:
    return re.sub(r"^/[a-zA-Z0-9_]+(?:@[a-zA-Z0-9_]+)?\s*", "", (text or "").strip()).strip()


def is_valid_user_id(user_id: str) -> bool:
    return bool(VALID_USER_RE.match(user_id))


def verify_secret(provided: str) -> bool:
    if not WEBHOOK_SECRET:
        return True
    return hmac.compare_digest(provided or "", WEBHOOK_SECRET)


def ensure_utc_dt(value: Any) -> datetime:
    if isinstance(value, datetime):
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)
    if isinstance(value, str):
        normalized = re.sub(r"(\.\d{6})\d+", r"\1", value.strip()).replace("Z", "+00:00")
        return datetime.fromisoformat(normalized)
    return datetime.now(timezone.utc)


def extract_retry_after(err: Exception) -> int:
    if hasattr(err, "result_json") and isinstance(err.result_json, dict):
        ra = err.result_json.get("parameters", {}).get("retry_after")
        if ra is not None:
            return int(ra) + 2
    match = re.search(r"retry after (\d+)", str(err), re.IGNORECASE)
    if match:
        return int(match.group(1)) + 2
    return 30


def is_permanent_telegram_error(err: Exception) -> bool:
    msg = str(err).lower()
    if "message is too long" in msg:
        return False
    code = getattr(err, "error_code", None)
    if code in (400, 403):
        return True
    return any(tok in msg for tok in ("blocked", "chat not found", "deactivated", "forbidden"))


def format_notification_message(icon: str, title: str, message: str) -> str:
    safe_title = esc(title[:200])
    header = f"{icon} <b>Уведомление TravelSplit:</b>\n\n<b>{safe_title}</b>"
    if not message:
        return header
    max_body = max(0, 3900 - len(header))
    safe_body = esc(message)
    if len(safe_body) > max_body:
        safe_body = safe_body[: max(0, max_body - 1)] + "…"
    return f"{header}\n{safe_body}"


async def send_telegram_with_retry(
    chat_id: int,
    text: str,
    reply_markup: types.InlineKeyboardMarkup,
) -> tuple[bool, bool]:
    for attempt in range(2):
        try:
            await bot.send_message(chat_id, text, reply_markup=reply_markup)
            return True, False
        except Exception as e:
            if attempt == 0 and ("429" in str(e) or getattr(e, "error_code", None) == 429):
                await asyncio.sleep(extract_retry_after(e))
                continue
            logger.warning("Failed sending Telegram message to chat %s: %s", chat_id, redact_secrets(e))
            return False, is_permanent_telegram_error(e)
    return False, False


async def safe_edit_message(
    text: str,
    chat_id: int,
    message_id: int,
    reply_markup: Optional[types.InlineKeyboardMarkup] = None,
) -> None:
    try:
        await bot.edit_message_text(
            text,
            chat_id=chat_id,
            message_id=message_id,
            reply_markup=reply_markup,
        )
    except Exception as e:
        if "message is not modified" not in str(e).lower():
            logger.debug("edit_message_text ignored error in chat %s: %s", chat_id, redact_secrets(e))


async def safe_delete_message(chat_id: int, message_id: int) -> None:
    try:
        await bot.delete_message(chat_id, message_id)
    except Exception as e:
        logger.debug("delete_message fallback in chat %s: %s", chat_id, redact_secrets(e))
        try:
            await bot.edit_message_reply_markup(chat_id=chat_id, message_id=message_id, reply_markup=None)
        except Exception:
            pass


async def sync_notification_read(
    chat_id: int, notif_id: Optional[int], user_id_override: Optional[str] = None
) -> None:
    if not notif_id or notif_id <= 0:
        return
    try:
        await mark_notification_read_in_db(notif_id)
    except Exception as e:
        logger.warning("Failed marking notification %s read in PostgreSQL: %s", notif_id, redact_secrets(e))

    try:
        user_id = (user_id_override or "").strip().lower()
        if not is_valid_user_id(user_id):
            binding = await get_binding(chat_id)
            user_id = binding["user_id"] if binding else "anna"
        if not is_valid_user_id(user_id):
            user_id = "anna"
        session = await get_http()
        async with session.patch(
            f"{BACKEND_URL}/api/notifications/{notif_id}/read",
            headers={"X-Demo-User-Id": user_id},
            timeout=aiohttp.ClientTimeout(total=3),
        ) as resp:
            await resp.release()
    except Exception:
        pass


async def sync_all_notifications_read(chat_id: int, user_id_override: Optional[str] = None) -> None:
    user_id = (user_id_override or "").strip().lower()
    if not is_valid_user_id(user_id):
        binding = await get_binding(chat_id)
        user_id = binding["user_id"] if binding else "anna"
    if not is_valid_user_id(user_id):
        user_id = "anna"

    try:
        await mark_all_notifications_read_in_db(user_id)
    except Exception as e:
        logger.warning("Failed marking all notifications read in PostgreSQL: %s", redact_secrets(e))

    try:
        session = await get_http()
        async with session.patch(
            f"{BACKEND_URL}/api/me/notifications/read-all",
            headers={"X-Demo-User-Id": user_id},
            timeout=aiohttp.ClientTimeout(total=3),
        ) as resp:
            await resp.release()
    except Exception:
        pass


_TIME_MIN_RE = re.compile(r"^(\d+)(?:m|м|мин|min)$")
_TIME_HR_RE = re.compile(r"^(\d+)(?:h|ч|час|часа|часов)$")
_TIME_DAY_RE = re.compile(r"^(\d+)(?:d|д|дн|дня|дней|день)$")


def parse_reminder_text(payload: str) -> tuple[str, int]:
    parts = payload.strip().split()
    if not parts:
        return "Напоминание", 15
    if len(parts) == 1:
        return parts[0][:255], 15

    last = parts[-1].lower()
    minutes: Optional[int] = None
    consumed = 1

    m_min = _TIME_MIN_RE.match(last)
    m_hr = _TIME_HR_RE.match(last)
    m_day = _TIME_DAY_RE.match(last)

    if m_min:
        minutes = min(MAX_REMINDER_MINUTES, max(1, int(m_min.group(1))))
    elif m_hr:
        minutes = min(MAX_REMINDER_MINUTES, max(1, int(m_hr.group(1))) * 60)
    elif m_day:
        minutes = min(MAX_REMINDER_MINUTES, max(1, int(m_day.group(1))) * 1440)
    elif re.match(r"^\d{1,2}:\d{2}$", last):
        hh, mm = map(int, last.split(":"))
        if 0 <= hh <= 23 and 0 <= mm <= 59:
            now = datetime.now(MSK_TZ)
            target = now.replace(hour=hh, minute=mm, second=0, microsecond=0)
            if target <= now:
                target += timedelta(days=1)
            minutes = max(1, int((target - now).total_seconds() // 60))
    elif len(parts) >= 3 and parts[-2].isdigit():
        qty = int(parts[-2])
        if last in ("m", "м", "мин", "мин.", "минут", "минуту", "минуты", "min"):
            minutes = min(MAX_REMINDER_MINUTES, max(1, qty))
            consumed = 2
        elif last in ("h", "ч", "ч.", "час", "часа", "часов"):
            minutes = min(MAX_REMINDER_MINUTES, max(1, qty) * 60)
            consumed = 2
        elif last in ("d", "д", "дн", "дней", "дня", "день"):
            minutes = min(MAX_REMINDER_MINUTES, max(1, qty) * 1440)
            consumed = 2

    if minutes is not None:
        if len(parts) > consumed + 1 and parts[-consumed - 1].lower() in ("через", "в", "на"):
            consumed += 1
        title = " ".join(parts[:-consumed]).strip()[:255]
        return (title or "Напоминание"), minutes

    return payload.strip()[:255], 15


_CUSTOM_DT_RE = re.compile(
    r"^\s*(\d{1,2}):(\d{2})(?:\s+(\d{1,2})(?:[\s./-]+(\d{1,2})(?:[\s./-]+(\d{4}))?)?)?\s*$"
)


def parse_custom_datetime(text: str) -> Optional[datetime]:
    """Parse 'HH:MM [DD [MM [YYYY]]]' (MSK) with defaults for today/current month/year."""
    m = _CUSTOM_DT_RE.match(text or "")
    if not m:
        return None
    hh = int(m.group(1))
    mm = int(m.group(2))
    now_msk = datetime.now(MSK_TZ)
    day = int(m.group(3)) if m.group(3) is not None else now_msk.day
    month = int(m.group(4)) if m.group(4) is not None else now_msk.month
    year = int(m.group(5)) if m.group(5) is not None else now_msk.year
    try:
        local_dt = datetime(year, month, day, hh, mm, tzinfo=MSK_TZ)
    except ValueError:
        return None
    utc_dt = local_dt.astimezone(timezone.utc)
    if utc_dt <= datetime.now(timezone.utc):
        return None
    return utc_dt


def parse_create_reminder_input(payload: str) -> tuple[str, datetime]:
    """Parse '<text> <HH:MM [DD [MM [YYYY]]]>' or '<text> <15m|2h|1d>' into (title, remind_at_utc)."""
    cleaned = (payload or "").strip()
    m = re.search(
        r"(\d{1,2}:\d{2}(?:\s+\d{1,2}(?:[\s./-]+\d{1,2}(?:[\s./-]+\d{4})?)?)?)\s*$",
        cleaned,
    )
    if m:
        custom_dt = parse_custom_datetime(m.group(1))
        if custom_dt is not None:
            title_part = cleaned[: m.start()].strip()
            title_part = re.sub(r"\s+(?:в|на)\s*$", "", title_part, flags=re.IGNORECASE).strip()
            return (title_part[:255] or "Напоминание"), custom_dt
    title, minutes = parse_reminder_text(cleaned)
    return title, datetime.now(timezone.utc) + timedelta(minutes=minutes)


def format_dt(dt: datetime) -> str:
    return dt.strftime("%d.%m.%Y %H:%M")


async def deliver_notification_to_chats(
    notif_id: Optional[int],
    user_id: str,
    notif_type: str,
    title: str,
    message: str,
    target_chat_ids: Optional[list[int]] = None,
) -> int:
    chat_ids = target_chat_ids if target_chat_ids is not None else await get_chats_by_user(user_id)
    if not chat_ids:
        return 0

    icon = NOTIFICATION_ICONS.get(notif_type, "🔔")
    now_dt = datetime.now(timezone.utc)
    delivered_count = 0

    async def deliver_one(chat_id: int) -> None:
        nonlocal delivered_count
        try:
            claimed = await try_claim_notification_delivery(chat_id, now_dt, notif_id)
            if not claimed:
                return

            msg_text = format_notification_message(icon, title, message)
            ok, permanent = await send_telegram_with_retry(
                chat_id, msg_text, notification_action_keyboard(notif_id or 0)
            )
            if ok:
                delivered_count += 1
            elif not permanent:
                await unclaim_notification_delivery(chat_id, notif_id)
        except Exception as e:
            logger.error("Unexpected error delivering notification %s to chat %s: %s", notif_id, chat_id, redact_secrets(e))

    await asyncio.gather(*(deliver_one(cid) for cid in chat_ids))
    return delivered_count


async def fetch_and_deliver_notification(notif_id: int) -> None:
    async with get_pool().acquire() as conn:
        row = await conn.fetchrow(
            """
            SELECT id, user_id, notification_type, title, message, is_read
            FROM notifications
            WHERE id = $1
            """,
            notif_id,
        )
    if not row or row["is_read"]:
        return

    user_id = str(row["user_id"] or "").strip().lower()
    if not is_valid_user_id(user_id):
        return

    await deliver_notification_to_chats(
        notif_id=int(row["id"]),
        user_id=user_id,
        notif_type=str(row["notification_type"] or ""),
        title=str(row["title"] or "Уведомление TravelSplit")[:255],
        message=str(row["message"] or "")[:1000],
    )


async def sync_undelivered_notifications(lookback_hours: int = 24) -> None:
    cutoff = datetime.now(timezone.utc) - timedelta(hours=lookback_hours)
    async with get_pool().acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT n.id, n.user_id, n.notification_type, n.title, n.message, b.chat_id
            FROM notifications n
            JOIN telegram_chat_bindings b ON LOWER(b.user_id) = LOWER(n.user_id)
            LEFT JOIN telegram_delivered_notifications d
                   ON d.notification_id = n.id AND d.chat_id = b.chat_id
            WHERE n.is_read = FALSE
              AND n.delivered_at >= $1
              AND d.notification_id IS NULL
            ORDER BY n.id ASC
            LIMIT 100
            """,
            cutoff,
        )
    tasks = []
    for r in rows:
        user_id = str(r["user_id"] or "").strip().lower()
        if not is_valid_user_id(user_id):
            continue
        tasks.append(
            deliver_notification_to_chats(
                notif_id=int(r["id"]),
                user_id=user_id,
                notif_type=str(r["notification_type"] or ""),
                title=str(r["title"] or "Уведомление TravelSplit")[:255],
                message=str(r["message"] or "")[:1000],
                target_chat_ids=[int(r["chat_id"])],
            )
        )
    if tasks:
        await asyncio.gather(*tasks, return_exceptions=True)


def schedule_catchup_sync() -> None:
    async def _runner() -> None:
        try:
            await sync_undelivered_notifications()
        except Exception as e:
            logger.debug("Catchup sync skipped: %s", redact_secrets(e))

    asyncio.create_task(_runner())


async def send_or_edit_menu(
    chat_id: int,
    text: str,
    reply_markup: types.InlineKeyboardMarkup,
    edit_message_id: Optional[int] = None,
) -> None:
    if edit_message_id is not None:
        await safe_edit_message(text, chat_id=chat_id, message_id=edit_message_id, reply_markup=reply_markup)
    else:
        await bot.send_message(chat_id, text, reply_markup=reply_markup)


async def send_main_menu(chat_id: int, edit_message_id: Optional[int] = None) -> None:
    pending_chat_actions.pop(chat_id, None)
    binding = await get_binding(chat_id)
    profile = esc(binding["user_id"]) if binding else "не выбран"
    text = f"🏠 <b>Главное меню</b>\nПрофиль: <b>{profile}</b>"
    await send_or_edit_menu(chat_id, text, main_menu_keyboard(), edit_message_id=edit_message_id)


async def send_link_menu(chat_id: int, edit_message_id: Optional[int] = None) -> None:
    pending_chat_actions.pop(chat_id, None)
    binding = await get_binding(chat_id)
    current = f"\nСейчас: <b>{esc(binding['user_id'])}</b>" if binding else ""
    text = f"🔗 <b>Выбор профиля</b>{current}\nНажмите на нужный или напишите <code>/link имя</code>."
    await send_or_edit_menu(
        chat_id,
        text,
        await build_quick_link_keyboard(include_home=True),
        edit_message_id=edit_message_id,
    )


async def send_notifications_menu(chat_id: int, edit_message_id: Optional[int] = None) -> None:
    pending_chat_actions.pop(chat_id, None)
    binding = await get_binding(chat_id)
    user_id = binding["user_id"] if binding and is_valid_user_id(binding["user_id"]) else "anna"

    items: list[dict[str, Any]] = []
    try:
        items = await get_unread_notifications_from_db(user_id)
    except Exception as e:
        logger.debug("Unread notifications DB error: %s", redact_secrets(e))

    if not items:
        try:
            session = await get_http()
            async with session.get(
                f"{BACKEND_URL}/api/me/notifications",
                headers={"X-Demo-User-Id": user_id},
                timeout=aiohttp.ClientTimeout(total=4),
            ) as resp:
                if resp.status == 200:
                    raw = await resp.json()
                    items = [
                        {
                            "id": n.get("id"),
                            "notification_type": n.get("type"),
                            "title": n.get("title"),
                            "message": n.get("message"),
                            "delivered_at": n.get("deliveredAt"),
                        }
                        for n in raw
                        if not n.get("read")
                    ]
        except Exception:
            pass

    if not items:
        text = f"🔔 <b>Новые уведомления ({esc(user_id)})</b>\n\nНепрочитанных уведомлений нет."
        await send_or_edit_menu(chat_id, text, back_to_menu_keyboard(), edit_message_id=edit_message_id)
        return

    text = f"🔔 <b>Новые уведомления ({esc(user_id)})</b>\n\n"
    for n in items[:8]:
        icon = NOTIFICATION_ICONS.get(str(n.get("notification_type") or ""), "🔔")
        dt_str = ""
        if n.get("delivered_at"):
            try:
                dt_str = f" · {format_dt(ensure_utc_dt(n['delivered_at']) + timedelta(hours=3))}"
            except Exception:
                pass
        line = f"{icon} <b>{esc(n.get('title'))}</b>{dt_str}\n"
        if n.get("message"):
            line += f"{esc(n.get('message'))}\n"
        line += "\n"
        if len(text) + len(line) > 3600:
            break
        text += line

    await send_or_edit_menu(
        chat_id,
        text.rstrip(),
        notifications_menu_keyboard(items),
        edit_message_id=edit_message_id,
    )


async def send_create_reminder_menu(chat_id: int, edit_message_id: Optional[int] = None) -> None:
    pending_chat_actions[chat_id] = {"mode": "create_reminder"}
    text = (
        "➕ <b>Новое напоминание</b>\n\n"
        "Формат: <code>текст время [день месяц год]</code>\n"
        "<i>День, месяц и год писать не обязательно — подставятся текущие.</i>"
    )
    await send_or_edit_menu(chat_id, text, create_reminder_menu_keyboard(), edit_message_id=edit_message_id)


@bot.message_handler(commands=["start", "menu"])
async def cmd_start(message: types.Message) -> None:
    chat_id = message.chat.id
    pending_chat_actions.pop(chat_id, None)
    username = message.from_user.username if message.from_user else None

    user_to_link = strip_command(message.text or "").lower()
    if user_to_link:
        if not is_valid_user_id(user_to_link):
            await bot.send_message(
                chat_id,
                "Имя профиля должно быть латиницей, например: <code>anna</code>.",
                reply_markup=await build_quick_link_keyboard(include_home=True),
            )
            return
        await save_binding(chat_id, user_to_link, username)
        await bot.send_message(
            chat_id,
            f"✅ Профиль <b>{esc(user_to_link)}</b> привязан.",
            reply_markup=main_menu_keyboard(),
        )
        schedule_catchup_sync()
        return

    binding = await get_binding(chat_id)
    if binding:
        await send_main_menu(chat_id)
    else:
        await bot.send_message(
            chat_id,
            "Выберите профиль для входа:",
            reply_markup=await build_quick_link_keyboard(include_home=True),
        )


@bot.message_handler(commands=["link"])
async def cmd_link(message: types.Message) -> None:
    chat_id = message.chat.id
    pending_chat_actions.pop(chat_id, None)
    username = message.from_user.username if message.from_user else None
    user_to_link = strip_command(message.text or "").lower()

    if user_to_link:
        if not is_valid_user_id(user_to_link):
            await bot.send_message(
                chat_id,
                "Имя профиля должно быть латиницей, например: <code>/link anna</code>.",
                reply_markup=await build_quick_link_keyboard(include_home=True),
            )
            return
        await save_binding(chat_id, user_to_link, username)
        await bot.send_message(
            chat_id,
            f"✅ Профиль <b>{esc(user_to_link)}</b> привязан.",
            reply_markup=main_menu_keyboard(),
        )
        schedule_catchup_sync()
    else:
        await send_link_menu(chat_id)


@bot.message_handler(commands=["trips"])
async def cmd_trips(message: types.Message) -> None:
    pending_chat_actions.pop(message.chat.id, None)
    await send_trips_info(message.chat.id)


async def send_trips_info(chat_id: int, edit_message_id: Optional[int] = None) -> None:
    pending_chat_actions.pop(chat_id, None)
    binding = await get_binding(chat_id)
    user_id = binding["user_id"] if binding and is_valid_user_id(binding["user_id"]) else "anna"

    events = await fetch_upcoming_events_from_db(user_id)

    if not events:
        try:
            session = await get_http()
            async with session.get(
                f"{BACKEND_URL}/api/me/trips/events",
                headers={"X-Demo-User-Id": user_id},
                timeout=aiohttp.ClientTimeout(total=5),
            ) as resp:
                if resp.status == 200:
                    events = await resp.json()
        except Exception as e:
            logger.debug("Backend offline for trips: %s", redact_secrets(e))

    if not events:
        events = [
            {
                "title": "Отправление поезда до Барнаула",
                "tripTitle": "Алтай",
                "eventTimeUtc": (datetime.now(timezone.utc) + timedelta(hours=2)).isoformat(),
                "description": "Поезд отправляется с Казанского вокзала. Вагон 06, места 12–14.",
            },
            {
                "title": "Заселение в шале Мульта",
                "tripTitle": "Алтай",
                "eventTimeUtc": (datetime.now(timezone.utc) + timedelta(days=1, hours=4)).isoformat(),
                "description": "Чек-ин с 14:00. Бронь №ALT-4921.",
            },
            {
                "title": "Отправление парома по фьордам",
                "tripTitle": "Норвегия",
                "eventTimeUtc": (datetime.now(timezone.utc) + timedelta(days=5)).isoformat(),
                "description": "Причал 3, посадка за 30 минут до отправления.",
            },
        ]

    text = f"🗺 <b>Поездки ({esc(user_id)}):</b>\n\n"
    for ev in events:
        t_raw = ev.get("eventTimeUtc")
        try:
            dt = ensure_utc_dt(t_raw)
            time_str = format_dt(dt + timedelta(hours=3)) + " МСК"
        except Exception:
            time_str = esc(t_raw)

        chunk = f"• <b>{esc(ev.get('title'))}</b>\n"
        chunk += f"  Поездка: {esc(ev.get('tripTitle', 'TravelSplit'))}\n"
        chunk += f"  Время: {time_str}\n"
        if ev.get("description"):
            chunk += f"  <i>{esc(ev.get('description'))}</i>\n"
        chunk += "\n"
        if len(text) + len(chunk) > 3950:
            break
        text += chunk

    await send_or_edit_menu(chat_id, text.rstrip(), back_to_menu_keyboard(), edit_message_id=edit_message_id)


@bot.message_handler(commands=["remind"])
async def cmd_remind(message: types.Message) -> None:
    chat_id = message.chat.id
    pending_chat_actions.pop(chat_id, None)
    payload = strip_command(message.text or "")

    if not payload:
        await send_create_reminder_menu(chat_id)
        return

    title, remind_at = parse_create_reminder_input(payload)
    binding = await get_binding(chat_id)
    user_id = binding["user_id"] if binding else "anna"

    rem_id = await insert_reminder(chat_id, user_id, title, remind_at)
    local_time = format_dt(remind_at + timedelta(hours=3))

    await bot.send_message(
        chat_id,
        f"✅ Напоминание создано: <b>{esc(title)}</b>\n📅 {local_time} МСК",
        reply_markup=reminder_detail_keyboard(rem_id),
    )


@bot.message_handler(commands=["reminders", "list"])
async def cmd_reminders(message: types.Message) -> None:
    pending_chat_actions.pop(message.chat.id, None)
    await send_reminders_list(message.chat.id)


async def send_reminders_list(chat_id: int, edit_message_id: Optional[int] = None) -> None:
    pending_chat_actions.pop(chat_id, None)
    active = await get_active_reminders(chat_id)
    if not active:
        text = "📋 <b>Напоминания</b>\n\nАктивных напоминаний нет."
        await send_or_edit_menu(
            chat_id,
            text,
            reminders_list_keyboard([]),
            edit_message_id=edit_message_id,
        )
        return

    text = "📋 <b>Напоминания:</b>\n\n"
    for idx, r in enumerate(active, 1):
        dt = ensure_utc_dt(r["remind_at"])
        local_str = format_dt(dt + timedelta(hours=3))
        snoozed_info = f" (перенесено: {r['snooze_count']})" if r["snooze_count"] > 0 else ""
        line = f"{idx}. <b>{esc(r['title'])}</b> — {local_str} МСК{snoozed_info}\n"
        if len(text) + len(line) > 3600:
            break
        text += line

    text += "\nНажмите на напоминание, чтобы изменить, или 🗑 для удаления."
    await send_or_edit_menu(
        chat_id,
        text,
        reminders_list_keyboard(active),
        edit_message_id=edit_message_id,
    )


async def send_reminder_detail(chat_id: int, rem_id: int, edit_message_id: Optional[int] = None) -> None:
    rem = await get_reminder_by_id(rem_id)
    if (
        not rem
        or rem["chat_id"] != chat_id
        or rem.get("notification_id") is not None
        or rem.get("status") not in ("PENDING", "SNOOZED", "DELIVERED")
    ):
        await send_reminders_list(chat_id, edit_message_id=edit_message_id)
        return

    dt = ensure_utc_dt(rem["remind_at"])
    local_str = format_dt(dt + timedelta(hours=3))
    snoozed_info = f"\nПеренесено раз: <b>{rem['snooze_count']}</b>" if rem["snooze_count"] > 0 else ""
    text = f"📌 <b>{esc(rem['title'])}</b>\n📅 {local_str} МСК{snoozed_info}"
    await send_or_edit_menu(
        chat_id,
        text,
        reminder_detail_keyboard(rem_id),
        edit_message_id=edit_message_id,
    )


@bot.message_handler(func=lambda m: True)
async def handle_any_text(message: types.Message) -> None:
    chat_id = message.chat.id
    text = (message.text or "").strip()
    lower = text.lower()

    action = pending_chat_actions.get(chat_id)
    if action:
        mode = action.get("mode")
        if mode == "reschedule":
            rem_id = int(action["reminder_id"])
            rem = await get_reminder_by_id(rem_id)
            if not rem or rem["chat_id"] != chat_id:
                pending_chat_actions.pop(chat_id, None)
                await bot.send_message(chat_id, "Напоминание не найдено.", reply_markup=main_menu_keyboard())
                return

            new_utc = parse_custom_datetime(text)
            if new_utc is None:
                await bot.send_message(
                    chat_id,
                    "Укажите будущее время: <code>время [день месяц год]</code>\n"
                    "<i>День, месяц и год писать не обязательно — подставятся текущие.</i>",
                    reply_markup=state_cancel_keyboard(f"rem_open:{rem_id}"),
                )
                return

            await update_reminder_snooze(rem_id, new_utc)
            pending_chat_actions.pop(chat_id, None)
            alert_msg_id = action.get("alert_message_id")
            if alert_msg_id:
                await safe_delete_message(chat_id, int(alert_msg_id))

            local_time = format_dt(new_utc + timedelta(hours=3))
            await bot.send_message(
                chat_id,
                f"🕒 Перенесено: <b>{esc(rem['title'])}</b>\n📅 {local_time} МСК",
                reply_markup=reminder_detail_keyboard(rem_id),
            )
            return

        if mode == "create_reminder":
            if not text:
                await bot.send_message(
                    chat_id,
                    "Формат: <code>текст время [день месяц год]</code>\n"
                    "<i>День, месяц и год писать не обязательно — подставятся текущие.</i>",
                    reply_markup=state_cancel_keyboard("nav_reminders"),
                )
                return

            title, remind_at = parse_create_reminder_input(text)
            binding = await get_binding(chat_id)
            user_id = binding["user_id"] if binding else "anna"
            rem_id = await insert_reminder(chat_id, user_id, title, remind_at)
            pending_chat_actions.pop(chat_id, None)

            local_time = format_dt(remind_at + timedelta(hours=3))
            await bot.send_message(
                chat_id,
                f"✅ Напоминание создано: <b>{esc(title)}</b>\n📅 {local_time} МСК",
                reply_markup=reminder_detail_keyboard(rem_id),
            )
            return

    if lower in ("поездки", "трипы", "расписание"):
        await send_trips_info(chat_id)
    elif lower in ("уведомления",):
        await send_notifications_menu(chat_id)
    elif lower in ("напоминания", "задачи", "список"):
        await send_reminders_list(chat_id)
    elif lower in ("меню", "главное меню", "привет", "старт", "start"):
        await send_main_menu(chat_id)
    else:
        await bot.send_message(
            chat_id,
            "Не понял команду. Выберите раздел в главном меню.",
            reply_markup=main_menu_keyboard(),
        )


@bot.callback_query_handler(func=lambda call: True)
async def handle_callback(call: types.CallbackQuery) -> None:
    if not call.message:
        await bot.answer_callback_query(call.id)
        return

    data = call.data or ""
    chat_id = call.message.chat.id
    message_id = call.message.message_id

    if data == "nav_home":
        await bot.answer_callback_query(call.id)
        await send_main_menu(chat_id, edit_message_id=message_id)
        return

    if data.startswith("state_cancel:"):
        pending_chat_actions.pop(chat_id, None)
        target = data.split(":", 1)[1]
        await bot.answer_callback_query(call.id, "Отменено")
        if target.startswith("rem_open:"):
            try:
                rem_id = int(target.split(":", 1)[1])
                await send_reminder_detail(chat_id, rem_id, edit_message_id=message_id)
                return
            except ValueError:
                pass
        await send_reminders_list(chat_id, edit_message_id=message_id)
        return

    if data.startswith("link:"):
        pending_chat_actions.pop(chat_id, None)
        user_id = data.split(":", 1)[1].strip().lower()
        if not is_valid_user_id(user_id):
            await bot.answer_callback_query(call.id, "Некорректный профиль")
            return
        username = call.from_user.username if call.from_user else None
        await save_binding(chat_id, user_id, username)
        await bot.answer_callback_query(call.id, f"Профиль {user_id} привязан!")
        await safe_edit_message(
            f"✅ Профиль <b>{esc(user_id)}</b> успешно привязан!\n"
            f"Уведомления о ваших поездках будут приходить сюда.",
            chat_id=chat_id,
            message_id=message_id,
            reply_markup=main_menu_keyboard(),
        )
        schedule_catchup_sync()
        return

    if data == "nav_trips":
        await bot.answer_callback_query(call.id)
        await send_trips_info(chat_id, edit_message_id=message_id)
        return

    if data == "nav_notifications":
        await bot.answer_callback_query(call.id)
        await send_notifications_menu(chat_id, edit_message_id=message_id)
        return

    if data == "nav_reminders":
        await bot.answer_callback_query(call.id)
        await send_reminders_list(chat_id, edit_message_id=message_id)
        return

    if data == "nav_create_rem":
        await bot.answer_callback_query(call.id)
        await send_create_reminder_menu(chat_id, edit_message_id=message_id)
        return

    if data == "nav_link":
        await bot.answer_callback_query(call.id)
        await send_link_menu(chat_id, edit_message_id=message_id)
        return

    try:
        if data.startswith("notif_read:"):
            notif_id = int(data.split(":", 1)[1])
            await sync_notification_read(chat_id, notif_id)
            await bot.answer_callback_query(call.id, "Прочитано")
            await send_notifications_menu(chat_id, edit_message_id=message_id)
            return

        if data == "notif_read_all":
            await sync_all_notifications_read(chat_id)
            await bot.answer_callback_query(call.id, "Все прочитаны")
            await send_notifications_menu(chat_id, edit_message_id=message_id)
            return

        if data.startswith("rem_open:"):
            rem_id = int(data.split(":", 1)[1])
            await bot.answer_callback_query(call.id)
            await send_reminder_detail(chat_id, rem_id, edit_message_id=message_id)
            return

        if data.startswith("rem_del:"):
            rem_id = int(data.split(":", 1)[1])
            rem = await get_reminder_by_id(rem_id)
            if rem and rem["chat_id"] == chat_id and rem.get("notification_id") is None:
                await mark_reminder_status(rem_id, "CANCELLED")
            await bot.answer_callback_query(call.id, "Удалено")
            await send_reminders_list(chat_id, edit_message_id=message_id)
            return

        if data.startswith("rem_done:"):
            rem_id = int(data.split(":", 1)[1])
            rem = await get_reminder_by_id(rem_id)
            if rem and rem["chat_id"] == chat_id and rem.get("notification_id") is None:
                await mark_reminder_status(rem_id, "COMPLETED")
            await bot.answer_callback_query(call.id, "Выполнено")
            await send_reminders_list(chat_id, edit_message_id=message_id)
            return

        if data.startswith("reschedule:"):
            rem_id = int(data.split(":", 1)[1])
            rem = await get_reminder_by_id(rem_id)
            if not rem or rem["chat_id"] != chat_id or rem.get("notification_id") is not None:
                await bot.answer_callback_query(call.id, "Напоминание не найдено")
                return
            pending_chat_actions[chat_id] = {
                "mode": "reschedule",
                "reminder_id": rem_id,
                "alert_message_id": message_id,
            }
            await bot.answer_callback_query(call.id)
            await bot.send_message(
                chat_id,
                f"🕒 <b>{esc(rem['title'])}</b>\n\n"
                f"Формат: <code>время [день месяц год]</code>\n"
                f"<i>День, месяц и год писать не обязательно — подставятся текущие.</i>",
                reply_markup=state_cancel_keyboard(f"rem_open:{rem_id}"),
            )
            return

        if data.startswith("done:"):
            rem_id = int(data.split(":", 1)[1])
            rem = await get_reminder_by_id(rem_id)
            if rem and rem["chat_id"] == chat_id:
                await mark_reminder_status(rem_id, "COMPLETED")
            await bot.answer_callback_query(call.id, "Выполнено")
            await safe_delete_message(chat_id, message_id)
            return

        if data.startswith("cancel:"):
            rem_id = int(data.split(":", 1)[1])
            rem = await get_reminder_by_id(rem_id)
            if rem and rem["chat_id"] == chat_id:
                await mark_reminder_status(rem_id, "CANCELLED")
            await bot.answer_callback_query(call.id, "Удалено")
            await safe_delete_message(chat_id, message_id)
            return

        if data.startswith("ack:"):
            notif_id = int(data.split(":", 1)[1])
            if notif_id > 0:
                await sync_notification_read(chat_id, notif_id)
            await bot.answer_callback_query(call.id, "Прочитано")
            await safe_delete_message(chat_id, message_id)
            return
    except (ValueError, IndexError):
        await bot.answer_callback_query(call.id, "Некорректные данные кнопки")


async def handle_health(request: web.Request) -> web.Response:
    return web.json_response({"status": "ok"})


async def handle_backend_notification_webhook(request: web.Request) -> web.Response:
    if not verify_secret(request.headers.get("X-Webhook-Secret", "")):
        return web.json_response({"error": "unauthorized"}, status=401)

    try:
        payload = await request.json()
    except Exception:
        return web.json_response({"error": "invalid_json"}, status=400)

    if not isinstance(payload, dict):
        return web.json_response({"error": "invalid_payload"}, status=400)

    n_id = payload.get("id")
    notif_int: Optional[int] = None
    if n_id is not None:
        try:
            notif_int = int(n_id)
        except (TypeError, ValueError):
            return web.json_response({"error": "invalid_notification_id"}, status=400)
        if notif_int <= 0:
            return web.json_response({"error": "invalid_notification_id"}, status=400)

    user_id = str(payload.get("userId") or "").strip().lower()
    if not is_valid_user_id(user_id):
        return web.json_response({"error": "invalid_userId"}, status=400)

    delivered_count = await deliver_notification_to_chats(
        notif_id=notif_int,
        user_id=user_id,
        notif_type=str(payload.get("type") or ""),
        title=str(payload.get("title") or "Уведомление TravelSplit")[:255],
        message=str(payload.get("description") or payload.get("message") or "")[:1000],
    )
    if delivered_count == 0 and not await get_chats_by_user(user_id):
        return web.json_response({"status": "no_bound_chats", "delivered": 0})
    return web.json_response({"status": "ok", "delivered": delivered_count})


async def handle_telegram_webhook(request: web.Request) -> web.Response:
    if not TELEGRAM_WEBHOOK_URL or not WEBHOOK_SECRET:
        return web.Response(status=403, text="Forbidden")
    if not verify_secret(request.headers.get("X-Telegram-Bot-Api-Secret-Token", "")):
        return web.Response(status=401, text="Unauthorized")

    try:
        data = await request.json()
        update = types.Update.de_json(data)
        if update:
            await bot.process_new_updates([update])
        return web.Response(status=200, text="OK")
    except Exception as e:
        logger.error("Error processing Telegram webhook update: %s", redact_secrets(e))
        return web.Response(status=500, text="Error")


def on_pg_notification(
    _conn: asyncpg.Connection, _pid: int, _channel: str, payload: str
) -> None:
    if notify_queue is None:
        return
    try:
        data = json.loads(payload)
        notif_id = int(data["id"])
        notify_queue.put_nowait(notif_id)
    except Exception as e:
        logger.debug("Ignored malformed pg_notify payload %r: %s", payload, redact_secrets(e))


async def pg_notifications_worker() -> None:
    global notify_queue
    notify_queue = asyncio.Queue()

    while True:
        listener_conn: Optional[asyncpg.Connection] = None
        try:
            listener_conn = await asyncpg.connect(dsn=DATABASE_URL)
            await listener_conn.add_listener("new_notification", on_pg_notification)
            logger.info("Listening on PostgreSQL channel 'new_notification'")

            await sync_undelivered_notifications()

            while True:
                try:
                    notif_id = await asyncio.wait_for(notify_queue.get(), timeout=30.0)
                    await fetch_and_deliver_notification(notif_id)
                except asyncio.TimeoutError:
                    await listener_conn.execute("SELECT 1")
                    await sync_undelivered_notifications()
        except asyncio.CancelledError:
            break
        except Exception as e:
            logger.warning("PostgreSQL listener error: %s. Reconnecting in 5s...", redact_secrets(e))
            await asyncio.sleep(5)
        finally:
            if listener_conn is not None:
                try:
                    await listener_conn.remove_listener("new_notification", on_pg_notification)
                except Exception:
                    pass
                try:
                    await listener_conn.close()
                except Exception:
                    pass


async def deliver_due_reminder(r: dict[str, Any]) -> None:
    chat_id = int(r["chat_id"])
    rem_id = int(r["id"])
    snooze_text = f" (перенесено: {r['snooze_count']} раз)" if r["snooze_count"] > 0 else ""
    msg_text = f"⏰ <b>Напоминание!</b>\n\n📌 <b>{esc(r['title'])}</b>{snooze_text}"
    ok, permanent = await send_telegram_with_retry(
        chat_id, msg_text, reminder_action_keyboard(rem_id)
    )
    if not ok and not permanent:
        fallback_status = "SNOOZED" if r["snooze_count"] > 0 else "PENDING"
        try:
            await mark_reminder_status(rem_id, fallback_status)
        except Exception as e:
            logger.warning("Failed restoring reminder %s after transient error: %s", rem_id, redact_secrets(e))


async def due_reminders_worker() -> None:
    logger.info("Started due_reminders_worker async task")
    while True:
        try:
            due = await claim_due_reminders(datetime.now(timezone.utc))
            if due:
                await asyncio.gather(
                    *(deliver_due_reminder(r) for r in due),
                    return_exceptions=True,
                )
        except asyncio.CancelledError:
            break
        except Exception as e:
            logger.error("Error in due_reminders_worker: %s", redact_secrets(e))

        await asyncio.sleep(2)


async def telegram_polling_loop() -> None:
    logger.info("Checking bot authorization with Telegram...")
    while True:
        try:
            me = await bot.get_me()
            logger.info("Bot connected as @%s (%s)", me.username, me.first_name)
            break
        except asyncio.CancelledError:
            return
        except Exception as e:
            if "429" in str(e) or getattr(e, "error_code", None) == 429:
                wait_sec = extract_retry_after(e)
                logger.warning("Telegram 429 rate limit. Waiting %ss before resuming...", wait_sec)
                await asyncio.sleep(wait_sec)
            else:
                logger.error("Error checking bot auth: %s. Retrying in 5s...", redact_secrets(e))
                await asyncio.sleep(5)

    offset = 0
    logger.info("Starting Telegram long polling (set TELEGRAM_WEBHOOK_URL for Telegram push mode)...")
    while True:
        try:
            updates = await bot.get_updates(offset=offset, timeout=20, request_timeout=25)
            if updates:
                offset = updates[-1].update_id + 1
                await bot.process_new_updates(updates)
        except asyncio.CancelledError:
            break
        except Exception as e:
            if "429" in str(e) or getattr(e, "error_code", None) == 429:
                wait_sec = extract_retry_after(e)
                logger.warning("Telegram 429 rate limit during polling. Sleeping %ss...", wait_sec)
                await asyncio.sleep(wait_sec)
            else:
                logger.warning("Polling network error: %s. Reconnecting in 3s...", redact_secrets(e))
                await asyncio.sleep(3)


async def main() -> None:
    if not BOT_TOKEN:
        raise RuntimeError("BOT_TOKEN is not set. Configure BOT_TOKEN in bot/.env before starting the bot.")
    if TELEGRAM_WEBHOOK_URL and not WEBHOOK_SECRET:
        raise RuntimeError("WEBHOOK_SECRET must be set when TELEGRAM_WEBHOOK_URL is configured.")
    if not WEBHOOK_SECRET and BOT_WEBHOOK_HOST not in LOOPBACK_HOSTS:
        logger.warning(
            "BOT_WEBHOOK_HOST=%s without WEBHOOK_SECRET exposes webhook endpoints beyond localhost",
            BOT_WEBHOOK_HOST,
        )

    await init_db()
    await get_http()

    app = web.Application(client_max_size=256 * 1024)
    app.router.add_get("/health", handle_health)
    app.router.add_post("/webhook/notifications", handle_backend_notification_webhook)
    app.router.add_post("/webhook/telegram", handle_telegram_webhook)

    runner = web.AppRunner(app)
    await runner.setup()
    site = web.TCPSite(runner, BOT_WEBHOOK_HOST, BOT_WEBHOOK_PORT)
    await site.start()
    logger.info("Webhook server listening on http://%s:%s", BOT_WEBHOOK_HOST, BOT_WEBHOOK_PORT)

    pg_listener_task = asyncio.create_task(pg_notifications_worker())
    reminders_task = asyncio.create_task(due_reminders_worker())
    polling_task = None

    try:
        if TELEGRAM_WEBHOOK_URL:
            await bot.set_webhook(url=TELEGRAM_WEBHOOK_URL, secret_token=WEBHOOK_SECRET)
            logger.info("Telegram webhook registered at %s", TELEGRAM_WEBHOOK_URL)
            await asyncio.Event().wait()
        else:
            try:
                await bot.delete_webhook()
            except Exception:
                pass
            polling_task = asyncio.create_task(telegram_polling_loop())
            await polling_task
    finally:
        pg_listener_task.cancel()
        reminders_task.cancel()
        if polling_task:
            polling_task.cancel()
        await runner.cleanup()
        if http_session and not http_session.closed:
            await http_session.close()
        if db_pool is not None:
            await db_pool.close()
        try:
            await bot.close_session()
        except Exception:
            pass


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except (KeyboardInterrupt, SystemExit):
        logger.info("Bot stopped by user.")
