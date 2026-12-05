

const net = require("net");
const readline = require("readline");
const bcrypt = require("bcrypt");

const users = require("./models/userModel");
const sessions = require("./models/chatSessionModel");
const messages = require("./models/messageModel");
const { generateSessionKey, wrapKey, encryptText } = require("./utils/crypto");

function caesar(text, shift) {
  return text.replace(/[a-z]/gi, ch => {
    const base = ch >= "a" && ch <= "z" ? 97 : 65;
    return String.fromCharCode(
      (ch.charCodeAt(0) - base + shift + 26) % 26 + base
    );
  });
}

function start() {
  const bridge = net.createServer(socket => {
    const input = readline.createInterface({ input: socket });

    let step = "command";
    let username = "";
    let user = null;
    let sessionId = null;
    let sessionKey = null;
    let permissions = [];

    const send = text => socket.write(caesar(text, 3) + "\n");

   async function logout() {
        if (sessionId !== null) {
            await sessions.endChatSession(sessionId);
            sessionId = null;
        }

        user = null;
        username = "";
        sessionKey = null;
        permissions = [];
        }

    input.on("line", async raw => {
      try {
        const message = caesar(raw, -3);

        if (step === "username") {
          username = message;
          step = "password";
          send("PASSWORD");
          return;
        }

        if (step === "password") {
          step = "command";

          const account = await users.findUserByUsername(username);
          const valid = account &&
            await bcrypt.compare(message, account.passwordHash);

          if (!valid) {
            send("LOGIN_FAIL");
            send("invalid username or passsword")
            return;
          }

          user = account;

         permissions = await users.getUserPermissions(user.id);

         sessionKey = generateSessionKey();
         const wrappedKey = wrapKey(sessionKey);

          sessionId = await sessions.createChatSession(
            user.id, wrappedKey
          );

          send("LOGIN_OK|" + user.id + "|" +
            user.username + "|" + user.role + "|" +
            permissions.join(","));

          return;
        }

        // Save a message in PostgreSQL
        if (step === "message") {
            step = "command";

            const text = message.trim();

             if (!text || text.length > 500) {
                 send("INVALID_MESSAGE");
                return;
             }

             const encryptedText = encryptText(text, sessionKey);

            const saved = await messages.saveMessage({
                chatSessionId: sessionId,
                senderId: user.id,
            encryptedText
         });

        send("SEND_OK|" + saved.id);
        return;
        }

        else if (message === "SEND") {
            if (!user) {
                 send("LOGIN_REQUIRED");
                 return;
             }
            else if (!permissions.includes("send_message")) {
                send("FORBIDDEN");
                return;
                }
            else {
                step = "message";
                send("MESSAGE_TEXT");
                return;
                }
            }

        if (message === "LOGIN" && !user) {
          step = "username";
          send("USERNAME");
        }
        else if (message === "LOGOUT" && user) {
          await logout();
          send("LOGOUT_OK");
        }
        else if (message === "LOGOUT") {
          send("LOGIN_REQUIRED");
        }
        else if (message === "EXIT") {
          await logout();
          send("BYE");
          socket.end();
        }
        else {
          send("UNKNOWN_COMMAND");
        }
      }
      catch (error) {
        console.error("OS bridge:", error.message);
        send("ERROR");
      }
    });

    socket.on("close", () => {
      logout().catch(console.error);
    });
  });

  bridge.listen(4001, "0.0.0.0", () => {
    console.log("OS bridge listening on port 4001");
  });
}

module.exports = { start };
