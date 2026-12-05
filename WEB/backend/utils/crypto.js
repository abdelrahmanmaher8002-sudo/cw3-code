/*
 * utils/crypto.js
 * ============================================================
 * YOUR WORK: encrypt every chat session with a unique one-time session key.
 * ============================================================
 *
 * Words you need:
 *   - Key: a secret random value used to lock (encrypt) and unlock (decrypt) data.
 *   - Session key: a NEW key created for ONE chat session only (one-time).
 *     Every message in that session is encrypted with it.
 *   - Master key: one long-term key kept in .env (MASTER_KEY). It is used to
 *     encrypt ("wrap") each session key before the session key is saved in
 *     the database. This is called ENVELOPE ENCRYPTION.
 *     Why? The chat history must stay readable, so session keys must be
 *     stored. Storing them in plain form would let anyone who steals the
 *     database read every message.
 *   - AES-256-GCM: the algorithm we use. 256 = key size in bits (32 bytes).
 *     GCM also creates an AUTH TAG that detects if the data was changed.
 *   - IV (initialisation vector): 12 random bytes, NEW for every encryption.
 *     Never reuse an IV with the same key.
 *
 * Storage format (used everywhere, also by the client/server engine):
 *
 *     "<iv as hex>:<auth tag as hex>:<ciphertext as hex>"
 *
 *   Example: "9f1c...e2:4a7b...10:c3d9...88"
 *
 * The tests in tests/crypto.test.js check your functions. Run them with:
 *     npm test
 */

const crypto = require("crypto");

const ALGORITHM = "aes-256-gcm";

// GIVEN: reads and checks MASTER_KEY from .env
function getMasterKey() {
  const hex = process.env.MASTER_KEY || "";
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) {
    throw new Error("MASTER_KEY in .env must be exactly 64 hex characters");
  }
  return Buffer.from(hex, "hex");
}

/*
 * TODO 1: generateSessionKey()
 *   Return a NEW random 32-byte Buffer.
 *   Hint: crypto.randomBytes(32)
 *   Never use Math.random() for keys: it is predictable.
 */
function generateSessionKey() {
 return crypto.randomBytes(32);
}

/*
 * TODO 2: encryptText(plainText, key)
 *   plainText: a string     key: a 32-byte Buffer
 *   Steps:
 *     1. Create a new random 12-byte IV:     crypto.randomBytes(12)
 *     2. Create a cipher:                     crypto.createCipheriv(ALGORITHM, key, iv)
 *     3. Encrypt:  Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()])
 *     4. Read the auth tag AFTER final():     cipher.getAuthTag()
 *     5. Return the three parts as hex joined with ":"  (iv:tag:ciphertext)
 */
function encryptText(plainText, key) {
   const iv = crypto.randomBytes(12);

  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final()
  ]);

  const tag = cipher.getAuthTag();

  return [
    iv.toString("hex"),
    tag.toString("hex"),
    encrypted.toString("hex")
  ].join(":");
}


/*
 * TODO 3: decryptText(packed, key)
 *   packed: "iv:tag:ciphertext" (hex)     key: a 32-byte Buffer
 *   Steps:
 *     1. Split the string on ":" and turn each part back into a Buffer
 *        with Buffer.from(part, "hex"). If there are not exactly 3 parts,
 *        throw an Error.
 *     2. Create a decipher:   crypto.createDecipheriv(ALGORITHM, key, iv)
 *     3. Give it the tag:     decipher.setAuthTag(tag)
 *     4. Decrypt:  Buffer.concat([decipher.update(ciphertext), decipher.final()])
 *     5. Return the result as a "utf8" string.
 *   If the data or the key is wrong, final() THROWS. Do not hide that error:
 *   it means the message was changed or the wrong key was used.
 */
function decryptText(packed, key) {
  const parts = packed.split(":");

  if (parts.length !== 3) {
    throw new Error("Invalid encrypted message format");
  }

  const iv = Buffer.from(parts[0], "hex");
  const tag = Buffer.from(parts[1], "hex");
  const ciphertext = Buffer.from(parts[2], "hex");

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);

  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final()
  ]);

  return decrypted.toString("utf8");

}

/*
 * TODO 4: wrapKey(sessionKey)
 *   Encrypt the session key with the master key before saving it.
 *   Hint: encryptText(sessionKey.toString("hex"), getMasterKey())
 */
function wrapKey(sessionKey) {
   return encryptText(sessionKey.toString("hex"), getMasterKey());

}

/*
 * TODO 5: unwrapKey(wrappedKey)
 *   The opposite of wrapKey: decrypt with the master key and return the
 *   session key as a 32-byte Buffer.
 *   Hint: Buffer.from(decryptText(wrappedKey, getMasterKey()), "hex")
 */
function unwrapKey(wrappedKey) {
   return Buffer.from(
    decryptText(wrappedKey, getMasterKey()),
    "hex"
  );
}

module.exports = {
  getMasterKey,
  generateSessionKey,
  encryptText,
  decryptText,
  wrapKey,
  unwrapKey
};
