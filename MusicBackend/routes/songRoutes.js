// =====================================================================
// routes/songRoutes.js: the URLs for SONGS.
// All of these start with /api/songs (set in server.js).
// In each route, the checks run left to right, then the controller runs.
// =====================================================================

// A router is a mini-app that holds a group of related routes.
const router = require("express").Router();
// The login check (is the user logged in?).
const auth = require("../middleware/auth");
// The permission check (is the user's role allowed?).
const authorize = require("../middleware/role");
// The audio file upload handler.
const upload = require("../middleware/upload");
// Checks that the ID in the URL is a valid MongoDB ID.
const validateId = require("../middleware/validateId");
// The functions that do the work for each route.
const {
  getSongs, getSong, getSongLyrics, createSong, updateSong, deleteSong, fetchMissingArtwork,
} = require("../controllers/songController");

// GET /api/songs: anyone can list and search songs (no login needed).
router.get("/", getSongs);
// POST /api/songs/artwork/backfill: admins can retrieve artwork for existing songs.
router.post("/artwork/backfill", auth, authorize("admin"), fetchMissingArtwork);
// GET /api/songs/:id/lyrics: retrieve licensed lyrics for a song.
router.get("/:id/lyrics", validateId(), getSongLyrics);
// GET /api/songs/:id: anyone can view one song.
router.get("/:id", validateId(), getSong);

// POST /api/songs: only musicians and admins can add songs.
// Checks in order: logged in -> right role -> handle the optional "audio" file -> create.
router.post("/", auth, authorize("musician", "admin"), upload.single("audio"), createSong);

// PUT /api/songs/:id: musicians/admins can edit. The controller then also
// checks that the song really belongs to them (unless they're an admin).
router.put("/:id", auth, authorize("musician", "admin"), validateId(), upload.single("audio"), updateSong);

// DELETE /api/songs/:id: same rules as editing.
router.delete("/:id", auth, authorize("musician", "admin"), validateId(), deleteSong);

// Share this router so server.js can attach it.
module.exports = router;