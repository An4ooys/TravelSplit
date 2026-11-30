CREATE TABLE reminder_events (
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
CREATE INDEX idx_reminder_events_time ON reminder_events (event_at);
