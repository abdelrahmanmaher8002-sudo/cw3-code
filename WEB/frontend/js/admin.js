/*
 * admin.js
 * ------------------------------------------------------------
 * YOUR WORK: the admin panel.
 *
 * Steps:
 *   1. On page load call GET /api/admin/users.
 *        401 -> go to index.html     403 -> show "Admins only" in #admin-message
 *   2. For every user, create one <tr> in #users-body (see the example row
 *      in admin.html). Build the elements with document.createElement and
 *      set text with textContent (NEVER innerHTML).
 *   3. In the last cell, add a <select> with the three roles (select the
 *      user's current role) and a "Save" button.
 *   4. On "Save": send
 *        PATCH /api/admin/users/<id>/role   body: { "role": "<chosen role>" }
 *      Then show success or the error message from the server.
 *
 * Look at the api() helper in chat.js: you can copy it here.
 */

const usersBody = document.getElementById("users-body");
const adminMessage = document.getElementById("admin-message");

const ROLES =["user", "moderator", "admin"]

function showMessage(text, type) {
  adminMessage.textContent = text;
  adminMessage.className = "form-message " + type;
}

// Helper function for communicating with the backend
async function api(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json"
    },
    ...options
  });

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.error || "Something went wrong");
    error.status = response.status;
    throw error;
  }

  return data;
}

// Create a table row for one user
function createUserRow(user) {
  const row = document.createElement("tr");

  // Username
  const usernameCell = document.createElement("td");
  usernameCell.textContent = user.username;

  
  const roleCell = document.createElement("td");

  const roleBadge = document.createElement("span");
  roleBadge.className = "role-badge role-" + user.role;
  roleBadge.textContent = user.role;

  roleCell.appendChild(roleBadge);

  // Registration date
  const dateCell = document.createElement("td");
  dateCell.textContent = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString()
    : "Unknown";

  // Role selection
  const changeCell = document.createElement("td");

  const roleSelect = document.createElement("select");

  ROLES.forEach((role) => {
    const option = document.createElement("option");

    option.value = role;
    option.textContent = role;

    if (role === user.role) {
      option.selected = true;
    }

    roleSelect.appendChild(option);
  });

  // Save buttn
  const saveButton = document.createElement("button");
  saveButton.className = "btn btn-small";
  saveButton.textContent = "Save";

  //Save selected role
  saveButton.addEventListener("click", async () => {
    const newRole = roleSelect.value;

    try {
      saveButton.disabled = true;
      saveButton.textContent = "Saving...";

      await api(`/api/admin/users/${user.id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role: newRole })
      });

      // Update the role badge
      roleBadge.className = "role-badge role-" + newRole;
      roleBadge.textContent = newRole;

      user.role = newRole;

      showMessage("User role updated successfully", "success");

    } catch (err) {
      showMessage(err.message, "error");

    } finally {
      saveButton.disabled = false;
      saveButton.textContent = "Save";
    }
  });

  changeCell.appendChild(roleSelect);
  changeCell.appendChild(saveButton);

  // Add all cells to row
  row.appendChild(usernameCell);
  row.appendChild(roleCell);
  row.appendChild(dateCell);
  row.appendChild(changeCell);

  return row;
}

// Load all registered users
async function loadUsers() {
  try {
    const data = await api("/api/admin/users");

    usersBody.replaceChildren();

    data.users.forEach((user) => {
      const row = createUserRow(user);
      usersBody.appendChild(row);
    });

    showMessage("Users loaded successfully", "success");

  } catch (err) {
    if (err.status === 401) {
      window.location.href = "index.html";
      return;
    }

    if (err.status === 403) {
      showMessage("Admins only", "error");
      return;
    }

    showMessage(err.message, "error");
  }
}

loadUsers();