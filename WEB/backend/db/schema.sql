-- ============================================================
-- schema.sql
-- ============================================================
-- YOUR WORK: design and implement the database FROM SCRATCH.
--
-- Run this file in pgAdmin 4:
--   1. Create a database called secure_chat (right click Databases -> Create).
--   2. Select it, open Tools -> Query Tool.
--   3. Open this file (folder icon) or paste it, then press Execute (F5).
--   4. Refresh "Schemas -> public -> Tables" to see your tables.
--
-- Your schema MUST be able to store (Milestone 3 requirements):
--
--   [ ] Users, with a HASHED password (never the plain password).
--   [ ] Roles: exactly three privilege levels: 'user', 'moderator', 'admin'.
--   [ ] Permissions, and which role has which permission.
--       Required permission names (the given code uses these exact names):
--         'read_messages', 'send_message', 'delete_any_message', 'manage_users'
--   [ ] Chat sessions: one row every time a user starts chatting, holding that
--       session's ONE-TIME key in WRAPPED (encrypted) form.
--   [ ] The complete chat history: every message, stored ENCRYPTED.
--   [ ] The date and time of every message.
--
-- Design tips:
--   - Give every table a primary key (SERIAL or GENERATED ALWAYS AS IDENTITY).
--   - Link tables with FOREIGN KEYs (for example a message belongs to a user
--     and to a chat session).
--   - Use UNIQUE where duplicates make no sense (usernames, role names).
--   - Use NOT NULL for columns that must always have a value.
--   - Use TIMESTAMPTZ DEFAULT NOW() for date and time columns.
--   - A role-permission link needs its own table (a "junction" table),
--     because one role has many permissions and one permission belongs to
--     many roles (many-to-many).
--   - Draw an ER diagram first and put it in your report.
--
-- Example of the SQL style only (this is NOT one of your tables):
--
--   CREATE TABLE example_books (
--     id         SERIAL PRIMARY KEY,
--     title      VARCHAR(200) NOT NULL,
--     author_id  INTEGER NOT NULL REFERENCES example_authors(id),
--     created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
--   );

-- TODO: write your CREATE TABLE statements here.
CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE permissions(
    id SERIAL  PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE role_permissions(
    role_id INTEGER NOT NULL REFERENCES roles(id),
    permission_id INTEGER NOT  NULL REFERENCES permissions(id),
    PRIMARY KEY (role_id, permissions_id)
);

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50 ) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role_id INTEGER NOT NULL REFERENCES roles(id),
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE chat_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT  NULL REFERENCES users(id),
    wrapped_key TEXT  NOT NULL,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at TIMESTAMPTZ
);

CREATE TABLE messages (
    id SERIAL PRIMARY KEY,
    chat_session_id INTEGER NOT NULL REFERENCES chat_sessions(id),
    sender_id INTEGER NOT NULL REFERENCES users(id),
    encrypted_text TEXT NOT NULL ,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);