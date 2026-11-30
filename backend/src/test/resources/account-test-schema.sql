CREATE TABLE users (
    id UUID PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    email VARCHAR(254) UNIQUE,
    password_hash VARCHAR(100),
    avatar_color VARCHAR(7)
);
CREATE TABLE telegram_link_codes (
    code_hash CHAR(64) PRIMARY KEY,
    username VARCHAR(50) REFERENCES users(username),
    expires_at TIMESTAMP WITH TIME ZONE
);
