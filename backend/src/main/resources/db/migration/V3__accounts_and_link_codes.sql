ALTER TABLE users ADD COLUMN email VARCHAR(254);
ALTER TABLE users ADD COLUMN password_hash VARCHAR(100);
ALTER TABLE users ADD COLUMN avatar_color VARCHAR(7);
CREATE UNIQUE INDEX uq_users_email_lower ON users (LOWER(email)) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX uq_users_username_lower ON users (LOWER(username));

CREATE TABLE telegram_link_codes (
    code_hash CHAR(64) PRIMARY KEY,
    username VARCHAR(50) NOT NULL REFERENCES users(username) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_telegram_link_codes_username ON telegram_link_codes (username);

-- Old bindings were selected by username without verification. Require relinking.
ALTER TABLE telegram_chat_bindings ADD COLUMN verified BOOLEAN NOT NULL DEFAULT FALSE;
