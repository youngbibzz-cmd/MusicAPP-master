// =====================================================================
// routes/authRoutes.js: the URLs for ACCOUNTS.
// A "route" connects a URL + method (GET, POST...) to the function that
// handles it. All of these start with /api/auth (set in server.js).
// =====================================================================

// A router is a mini-app that holds a group of related routes.
const router = require("express").Router();
// The login check (is the user logged in?).
const auth = require("../middleware/auth");
// The functions that do the work for each route.
const { register, login, getMe, updateMe, deleteMe } = require("../controllers/authController");

// POST /api/auth/register: anyone can create an account.
router.post("/register", register);
// POST /api/auth/login: anyone can log in.
router.post("/login", login);

// GET /api/auth/me: view my profile (must be logged in).
router.get("/me", auth, getMe);
// PUT /api/auth/me: update my account (must be logged in).
router.put("/me", auth, updateMe);
// DELETE /api/auth/me: delete my account (must be logged in).
router.delete("/me", auth, deleteMe);

// Share this router so server.js can attach it.
module.exports = router;