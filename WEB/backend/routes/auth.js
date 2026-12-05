/*
 * routes/auth.js
 * ------------------------------------------------------------
 * Signup, login, logout and "who am I".
 *
 *   POST /api/auth/password-strength   YOUR Stage 2 code (copy it here)
 *   POST /api/auth/signup              YOUR Stage 2 code, UPGRADED (TODO)
 *   POST /api/auth/login               YOUR Stage 2 code, UPGRADED (TODO)
 *   POST /api/auth/logout              GIVEN
 *   GET  /api/auth/me                  GIVEN
 *
 * Milestone 3 upgrades:
 *   - Users are read from and saved to the DATABASE (models/userModel.js).
 *   - Passwords are HASHED with bcrypt.
 *   - A successful login creates a LOGIN SESSION (a cookie), so the server
 *     knows who is sending each request.
 *
 * Words you need:
 *   - Hash: a one-way "fingerprint" of the password. You cannot turn it back
 *     into the password. At login you hash what the user typed and compare.
 *   - Salt: random data mixed into the password before hashing, so two users
 *     with the same password get different hashes. bcrypt adds it for you
 *     and stores it inside the hash.
 *   - Cost (salt rounds): how slow bcrypt is on purpose. Slow = hard to
 *     brute force. Use 12.
 */

const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");

const userModel = require("../models/userModel");
const chatSessionModel = require("../models/chatSessionModel");
const { requireLogin } = require("../middleware/auth");
const { checkPasswordStrength } = require("../utils/passwordStrength");

const BCRYPT_COST = 12;

const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

// TODO: POST /api/auth/password-strength  (copy your Stage 2 code)
router.post("/password-strength", (req, res) => {
  const {password}=req.body || {};

  if (typeof password!=="string"){
    return res.status(400).json({
      error:"passowrd must be string"
    });
  }

  const result = checkPasswordStrength(password)
  res.status(200).json(result);
});

/*
 * TODO: POST /api/auth/signup     body: { username, password }
 *   Start from your Stage 2 code, then:
 *     1. Validate username and password (as in Stage 2).
 *     2. Reject weak passwords with checkPasswordStrength (400).
 *     3. If await userModel.findUserByUsername(username) returns a user -> 409 Conflict.
 *     4. Hash the password:
 *          const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
 *     5. const user = await userModel.createUser(username, passwordHash);
 *     6. 201 with { id, username, role }   (NEVER the hash or the password)
 */
router.post("/signup", wrap(async (req, res) => {
  const { username, password } = req.body || {};

  // make sure the input is corect
  if (
    typeof username !== "string" ||
    !username.trim() ||
    username.trim().length > 50 ||
    typeof password !== "string" ||
    !password
  ) {
    return res.status(400).json({
      error: "valid username and password are required"
    });
  }

  // check pass strenght
  const strength = checkPasswordStrength(password);

  if (strength.strength === "weak") {
    return res.status(400).json({
      error: "password is too weak",
      ...strength
    });
  }

  // check if user name exists
 const existingUser = await userModel.findUserByUsername(username.trim());

  if (existingUser) {
    return res.status(409).json({
      error: "username already exists"
    });
  }

  //hash pass
const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

 // Save the new user in the database
const user = await userModel.createUser(username.trim(), passwordHash);

  // return user details
  res.status(201).json({
    id: user.id,
    username: user.username,
    role: user.role
  });
}));

/*
 * TODO: POST /api/auth/login      body: { username, password }
 *     1. Validate the input (400).
 *     2. const user = await userModel.findUserByUsername(username);
 *     3. Compare the password with the stored hash:
 *          const ok = user && await bcrypt.compare(password, user.passwordHash);
 *     4. If !ok -> 401 { error: "invalid username or password" }
 *        (same message for a wrong username AND a wrong password).
 *     5. Start a NEW session to stop "session fixation" attacks, then save
 *        the user in it. Copy this pattern:
 *
 *          req.session.regenerate((err) => {
 *            if (err) return next(err);
 *            const { id, username, role } = user;
 *            req.session.user = { id, username, role };
 *            res.status(200).json({ id, username, role });
 *          });
 *
 *        (Add "next" to the handler parameters: async (req, res, next) => ...)
 *   Your frontend login.js no longer needs localStorage: the browser keeps
 *   the session cookie automatically.
 */
router.post("/login", wrap(async (req, res, next) => {
  const { username, password } = req.body || {};

  // make sure the input is corect
  if (
    typeof username !== "string" ||
    !username.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    return res.status(400).json({
      error: "valid username and password are required"
    });
  }

 //find user in the database
 const user = await userModel.findUserByUsername(username.trim());

 //compare entered pass with the hashed one
   const ok = user && await bcrypt.compare(password, user.passwordHash);

 //reject incorrect logins
  if (!ok) {
    return res.status(401).json({
      error: "invalid username or password"
    });
  }

  // create new login session
  req.session.regenerate((err) => {
    if (err) return next(err);

    const { id, username, role } = user;

    req.session.user = { id, username,role };

    res.status(200).json({ id, username, role });
  });
}));

// Log out the current user
router.post("/logout", requireLogin, wrap(async (req, res) => {
  if (req.session.chatSessionId) {
    await chatSessionModel.endChatSession(req.session.chatSessionId);
  }

  req.session.destroy(() => {
    res.clearCookie("sid");
    res.status(200).json({ message: "logged out" });
  });
}));

/*
 * GIVEN: GET /api/auth/me
 * Tells the frontend who is logged in and what they are allowed to do, so
 * it can show or hide buttons. The SERVER still checks every request:
 * hiding a button is NOT security.
 * 200 -> { id, username, role, permissions: [...] }     401 -> not logged in
 */

// Get the list of registered users
router.get("/users", requireLogin, wrap(async (req, res) => {
  const users = await userModel.listUsers();

  res.status(200).json({ users });
}));

router.get("/me", requireLogin, wrap(async (req, res) => {
  const user = req.session.user;
  const permissions = await userModel.getUserPermissions(user.id);
  res.status(200).json({ ...user, permissions });
}));

module.exports = router;
