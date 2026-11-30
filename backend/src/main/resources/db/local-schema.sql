CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    email VARCHAR(254) UNIQUE,
    password_hash VARCHAR(100),
    avatar_color VARCHAR(7)
);

CREATE TABLE IF NOT EXISTS telegram_link_codes (
    code_hash CHAR(64) PRIMARY KEY,
    username VARCHAR(50) NOT NULL REFERENCES users(username),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS reminder_events (
    id VARCHAR(64) PRIMARY KEY,
    username VARCHAR(64) NOT NULL,
    trip_id VARCHAR(64) NOT NULL,
    trip_title VARCHAR(150) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description VARCHAR(1000) NOT NULL,
    event_type VARCHAR(50) NOT NULL,
    target_type VARCHAR(50) NOT NULL,
    target_id VARCHAR(64) NOT NULL,
    event_at TIMESTAMP WITH TIME ZONE NOT NULL,
    zone_id VARCHAR(64) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reminder_events_time ON reminder_events (event_at);
