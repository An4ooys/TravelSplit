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

CREATE TABLE IF NOT EXISTS teams (
    id UUID PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    owner_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS team_memberships (
    team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL DEFAULT 'MEMBER',
    joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (team_id, user_id),
    CONSTRAINT chk_team_membership_role CHECK (role IN ('ORGANIZER', 'MEMBER'))
);

CREATE TABLE IF NOT EXISTS trips (
    id UUID PRIMARY KEY,
    slug VARCHAR(50) UNIQUE,
    team_id UUID NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
    title VARCHAR(150) NOT NULL,
    destination VARCHAR(255) NOT NULL,
    starts_on DATE NOT NULL,
    ends_on DATE NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'RUB',
    budget_minor BIGINT NOT NULL DEFAULT 0,
    description TEXT,
    cover_image_url VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_trips_dates CHECK (ends_on >= starts_on),
    CONSTRAINT chk_trips_budget CHECK (budget_minor >= 0)
);

CREATE TABLE IF NOT EXISTS itinerary_items (
    id UUID PRIMARY KEY,
    trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    item_date DATE NOT NULL,
    item_time TIME,
    title VARCHAR(200) NOT NULL,
    location VARCHAR(255),
    notes TEXT,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_itinerary_trip_date ON itinerary_items (trip_id, item_date, sort_order);
