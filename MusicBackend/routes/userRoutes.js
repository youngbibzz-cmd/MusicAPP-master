// =====================================================================
// routes/userRoutes.js: the URLs for ADMINS to manage users.
// All of these start with /api/users (set in server.js).
// =====================================================================

// A router is a mini-app that holds a group of related routes.
const router = require("express").Router();
// The login check (is the user logged in?).
const auth = require("../middleware/auth");
// The permission check (is the user's role allowed?).
const authorize = require("../middleware/role");
// Checks that the ID in the URL is a valid MongoDB ID.
const validateId = require("../middleware/validateId");
// The functions that do the work for each route.
const { getUsers, getUser, updateRole, deleteUser } = require("../controllers/userController");

// Lock EVERY route below: you must be logged in AND be an admin.
router.use(auth, authorize("admin"));

// GET /api/users: list all users.
router.get("/", getUsers);
// GET /api/users/:id: view one user.
router.get("/:id", validateId(), getUser);
// PUT /api/users/:id/role: change a user's role.
router.put("/:id/role", validateId(), updateRole);
// DELETE /api/users/:id: delete a user.
router.delete("/:id", validateId(), deleteUser);

// Share this router so server.js can attach it.
module.exports = router;