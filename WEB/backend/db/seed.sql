-- ============================================================
-- seed.sql
-- ============================================================
-- YOUR WORK: fill the tables that must have data before the app can work.
-- Run it in the pgAdmin Query Tool AFTER schema.sql.
--
-- 1. Insert the three roles: 'user', 'moderator', 'admin'.
--
-- 2. Insert the four permissions:
--      'read_messages', 'send_message', 'delete_any_message', 'manage_users'
--
-- 3. Link roles to permissions (see the RBAC table in the instructions):
--      user       -> read_messages, send_message
--      moderator  -> read_messages, send_message, delete_any_message
--      admin      -> all four permissions
--
-- 4. Do NOT insert users here: their passwords must be hashed by the backend.
--    Sign up through the website, then make yourself admin with an UPDATE
--    query in pgAdmin, for example:
--
--      UPDATE <your users table>
--      SET    <role column> = (SELECT id FROM <your roles table> WHERE name = 'admin')
--      WHERE  username = 'your_username';

-- TODO: write your INSERT statements here.

-- add three roles
INSERT INTO roles (name)
VALUES
    ('user'),
    ( 'moderator'),
    ('admin')
ON CONFLICT (name) DO NOTHING;

-- INSERT THE PERMISSIONS
INSERT INTO permissions (name)
VALUES
    ('read_messages'),
    ('send_message'),
    ('delete_any_message'),
    ('manage_users')
ON CONFLICT (name) DO NOTHING;

-- Link roles to their permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE
    (r.name = 'user'
        AND p.name IN ('read_messages', 'send_message'))

    OR

    (r.name = 'moderator'
        AND p.name IN ('read_messages', 'send_message', 'delete_any_message'))

    OR

    (r.name = 'admin'
        AND p.name IN ('read_messages', 'send_message', 'delete_any_message', 'manage_users'))
ON CONFLICT (role_id, permission_id) DO NOTHING;