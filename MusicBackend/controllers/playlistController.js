// =====================================================================
// controllers/playlistController.js: the logic for PLAYLISTS.
// Every playlist belongs to one user. Only that user (or an admin)
// can see or change it.
// =====================================================================

// The Playlist model (to read/write playlists).
const Playlist = require("../models/Playlist");
// The Song model (to check that a song exists before adding it).
const Song = require("../models/Song");
// Safety net: sends any error to the error handler.
const asyncHandler = require("../middleware/asyncHandler");
// Our small helper tools.
const { pick, isOwnerOrAdmin, httpError } = require("../utils/helpers");

// The ONLY fields a user is allowed to set on a playlist.
const FIELDS = ["name", "description"];

// ---------------------------------------------------------------------
// getAllowedPlaylist: a shortcut used by most functions below.
// It finds the playlist AND checks the user is allowed to touch it,
// so we don't repeat the same checks in every function.
// ---------------------------------------------------------------------
const getAllowedPlaylist = async (id, user) => {
  // Find the playlist by its ID.
  const playlist = await Playlist.findById(id);
  // If it doesn't exist, stop.
  if (!playlist) throw httpError(404, "Playlist not found");
  // If it isn't theirs (and they aren't an admin), stop.
  if (!isOwnerOrAdmin(user, playlist.owner)) {
    throw httpError(403, "This is not your playlist");
  }
  // All checks passed. Give the playlist back.
  return playlist;
};

// ---------------------------------------------------------------------
// CREATE A PLAYLIST.   POST /api/playlists
// ---------------------------------------------------------------------
exports.createPlaylist = asyncHandler(async (req, res) => {
  // Save the new playlist in the database.
  const playlist = await Playlist.create({
    ...pick(req.body, FIELDS), // only the allowed fields from the form
    owner: req.user._id, // the person creating it becomes the owner
  });
  // 201 = created. Send the new playlist back.
  res.status(201).json(playlist);
});

// ---------------------------------------------------------------------
// LIST MY PLAYLISTS.   GET /api/playlists
// Normal users see only their own. Admins see all of them.
// ---------------------------------------------------------------------
exports.getPlaylists = asyncHandler(async (req, res) => {
  // Admin: empty filter (match everything). Others: only playlists they own.
  const filter = req.user.role === "admin" ? {} : { owner: req.user._id };
  // Find them, newest first.
  const playlists = await Playlist.find(filter).sort("-createdAt");
  // Send them.
  res.json(playlists);
});

// ---------------------------------------------------------------------
// VIEW ONE PLAYLIST.   GET /api/playlists/:id
// ---------------------------------------------------------------------
exports.getPlaylist = asyncHandler(async (req, res) => {
  // First check the playlist exists and the user may see it.
  await getAllowedPlaylist(req.params.id, req.user);
  // Load it again, but replace the song IDs with the full song details.
  const playlist = await Playlist.findById(req.params.id).populate("songs");
  // Send it.
  res.json(playlist);
});

// ---------------------------------------------------------------------
// UPDATE A PLAYLIST (rename, change description).   PUT /api/playlists/:id
// ---------------------------------------------------------------------
exports.updatePlaylist = asyncHandler(async (req, res) => {
  // Find the playlist and check the user is allowed.
  const playlist = await getAllowedPlaylist(req.params.id, req.user);
  // Apply the changes (only the allowed fields).
  Object.assign(playlist, pick(req.body, FIELDS));
  // Save the changes to the database.
  await playlist.save();
  // Send back the updated playlist.
  res.json(playlist);
});

// ---------------------------------------------------------------------
// DELETE A PLAYLIST.   DELETE /api/playlists/:id
// ---------------------------------------------------------------------
exports.deletePlaylist = asyncHandler(async (req, res) => {
  // Find the playlist and check the user is allowed.
  const playlist = await getAllowedPlaylist(req.params.id, req.user);
  // Delete it from the database.
  await playlist.deleteOne();
  // Confirm it's done.
  res.json({ message: "Playlist deleted" });
});

// ---------------------------------------------------------------------
// ADD A SONG TO A PLAYLIST.   POST /api/playlists/:id/songs
// Send the form field "songId".
// ---------------------------------------------------------------------
exports.addSong = asyncHandler(async (req, res) => {
  // Find the playlist and check the user is allowed.
  const playlist = await getAllowedPlaylist(req.params.id, req.user);

  // Read the song's ID from the form.
  const { songId } = req.body;
  // It's required.
  if (!songId) throw httpError(400, "songId is required");

  // Make sure that song really exists.
  const song = await Song.findById(songId);
  if (!song) throw httpError(404, "Song not found");

  // Only add it if it's not already in the playlist (no duplicates).
  if (!playlist.songs.some((s) => String(s) === String(songId))) {
    // Add the song to the list.
    playlist.songs.push(song._id);
    // Save the playlist.
    await playlist.save();
  }

  // Send back the updated playlist.
  res.json(playlist);
});

// ---------------------------------------------------------------------
// REMOVE A SONG FROM A PLAYLIST.   DELETE /api/playlists/:id/songs/:songId
// ---------------------------------------------------------------------
exports.removeSong = asyncHandler(async (req, res) => {
  // Find the playlist and check the user is allowed.
  const playlist = await getAllowedPlaylist(req.params.id, req.user);
  // Keep every song EXCEPT the one whose ID is in the URL.
  playlist.songs = playlist.songs.filter((s) => String(s) !== req.params.songId);
  // Save the playlist.
  await playlist.save();
  // Send back the updated playlist.
  res.json(playlist);
});