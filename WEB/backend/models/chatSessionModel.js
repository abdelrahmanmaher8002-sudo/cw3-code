/*
 * models/chatSessionModel.js
 * ------------------------------------------------------------
 * YOUR WORK: SQL queries for chat sessions and their one-time keys.
 *
 * A chat session starts the first time a logged in user sends or reads
 * messages after logging in. It ends when they log out. Each session has
 * its OWN key, stored WRAPPED (encrypted with the master key).
 *
 * Read the rules at the top of userModel.js. They apply here too.
 */

const db = require("../db/db");
const { notImplemented } = require("../utils/errors");

/*
 * TODO: createChatSession(userId, wrappedKey)
 *   Insert a new chat session for this user with its wrapped key
 *   (the "iv:tag:ciphertext" string from wrapKey) and the start time.
 *   Return the new session id (a number).
 */
async function createChatSession(userId, wrappedKey) {
  const result = await db.query(
    `INSERT INTO chat_sessions (user_id, wrapped_key)
     VALUES ($1, $2)
     RETURNING id`,
    [userId, wrappedKey]
  );
  return result.rows[0].id
}

/*
 * TODO: endChatSession(sessionId)
 *   Save the date and time the session ended (for example an ended_at column).
 *   Return nothing. Used by: POST /api/auth/logout
 */
async function endChatSession(sessionId) {
   const result = await db.query(
    `UPDATE chat_sessions
     SET ended_at = NOW()
     WHERE id = $1
     RETURNING id`,
    [sessionId]
  );

  return result.rows.length > 0;
}

module.exports = { createChatSession, endChatSession };
