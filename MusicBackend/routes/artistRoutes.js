// =====================================================================
// routes/artistRoutes.js: the URLs for ARTISTS.
// All of these start with /api/artists (set in server.js).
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
const {
  getArtists, getArtist, createArtist, updateArtist, deleteArtist,
} = require("../controllers/artistController");

// GET /api/artists: anyone can list and search artists.
router.get("/", getArtists);
// GET /api/artists/:id: anyone can view one artist.
router.get("/:id", validateId(), getArtist);

// POST /api/artists: only musicians and admins can add artists.
router.post("/", auth, authorize("musician", "admin"), createArtist);
// PUT /api/artists/:id: musicians/admins can edit (the controller checks ownership).
router.put("/:id", auth, authorize("musician", "admin"), validateId(), updateArtist);
// DELETE /api/artists/:id: same rules as editing.
router.delete("/:id", auth, authorize("musician", "admin"), validateId(), deleteArtist);

// Share this router so server.js can attach it.
module.exports = router;