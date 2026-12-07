// =====================================================================
// routes/playlistRoutes.js: the URLs for PLAYLISTS.
// All of these start with /api/playlists (set in server.js).
// =====================================================================

// A router is a mini-app that holds a group of related routes.
const router = require("express").Router();
// The login check (is the user logged in?).
const auth = require("../middleware/auth");
// Checks that the ID in the URL is a valid MongoDB ID.
const validateId = require("../middleware/validateId");
// The functions that do the work for each route.
const {
  createPlaylist, getPlaylists, getPlaylist, updatePlaylist,
  deletePlaylist, addSong, removeSong,
} = require("../controllers/playlistController");

// Playlists are personal, so EVERY route below requires login.
router.use(auth);

// POST /api/playlists: create a playlist.
router.post("/", createPlaylist);
// GET /api/playlists: list my playlists.
router.get("/", getPlaylists);
// GET /api/playlists/:id: view one playlist (with its songs).
router.get("/:id", validateId(), getPlaylist);
// PUT /api/playlists/:id: rename or edit a playlist.
router.put("/:id", validateId(), updatePlaylist);
// DELETE /api/playlists/:id: delete a playlist.
router.delete("/:id", validateId(), deletePlaylist);

// POST /api/playlists/:id/songs: add a song to a playlist.
router.post("/:id/songs", validateId(), addSong);
// DELETE /api/playlists/:id/songs/:songId: remove a song from a playlist.
// Here we check TWO IDs: the playlist's and the song's.
router.delete("/:id/songs/:songId", validateId("id", "songId"), removeSong);

// Share this router so server.js can attach it.
module.exports = router;