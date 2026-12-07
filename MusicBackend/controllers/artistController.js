// =====================================================================
// controllers/artistController.js: the logic for ARTISTS.
// Create, list/search, view, update and delete artists.
// =====================================================================

// The Artist model (to read/write artists in the database).
const Artist = require("../models/Artist");
// Safety net: sends any error to the error handler.
const asyncHandler = require("../middleware/asyncHandler");
// Our small helper tools.
const { escapeRegex, pick, isOwnerOrAdmin, httpError } = require("../utils/helpers");

// The ONLY fields a user is allowed to set on an artist.
const FIELDS = ["name", "genre", "country", "bio"];

// ---------------------------------------------------------------------
// LIST / SEARCH ARTISTS.   GET /api/artists
// Example: /api/artists?search=burna&genre=afrobeats&page=1&limit=10
// ---------------------------------------------------------------------
exports.getArtists = asyncHandler(async (req, res) => {
  // Read the search options from the URL.
  const { search, genre } = req.query;

  // Which page the user wants (default 1, never below 1).
  const page = Math.max(parseInt(req.query.page) || 1, 1);

  // Artists per page (default 10, between 1 and 100).
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);

  // The database filter. Empty = match every artist.
  const query = {};

  // If "search" was given: name must CONTAIN that text (ignoring capitals).
  if (search) query.name = { $regex: escapeRegex(search), $options: "i" };

  // If "genre" was given: genre must match EXACTLY (ignoring capitals).
  if (genre) query.genre = { $regex: `^${escapeRegex(genre)}$`, $options: "i" };

  // Run two queries at the same time.
  const [artists, total] = await Promise.all([
    // Query 1: get the artists for this page.
    Artist.find(query) // find artists matching the filter
      .sort("name") // alphabetical order
      .skip((page - 1) * limit) // skip artists from earlier pages
      .limit(limit), // take only one page worth
    // Query 2: count ALL matching artists (to work out the number of pages).
    Artist.countDocuments(query),
  ]);

  // Send the artists along with paging info.
  res.json({ total, page, pages: Math.ceil(total / limit), artists });
});

// ---------------------------------------------------------------------
// VIEW ONE ARTIST.   GET /api/artists/:id
// ---------------------------------------------------------------------
exports.getArtist = asyncHandler(async (req, res) => {
  // Find the artist whose ID is in the URL.
  const artist = await Artist.findById(req.params.id);
  // If there's no such artist, say so.
  if (!artist) throw httpError(404, "Artist not found");
  // Send the artist.
  res.json(artist);
});

// ---------------------------------------------------------------------
// CREATE AN ARTIST.   POST /api/artists   (musicians and admins only)
// ---------------------------------------------------------------------
exports.createArtist = asyncHandler(async (req, res) => {
  // Save the new artist in the database.
  const artist = await Artist.create({
    ...pick(req.body, FIELDS), // only the allowed fields from the form
    createdBy: req.user._id, // remember who added it (the logged-in user)
  });
  // 201 = created. Send the new artist back.
  res.status(201).json(artist);
});

// ---------------------------------------------------------------------
// UPDATE AN ARTIST.   PUT /api/artists/:id   (the owner or an admin)
// ---------------------------------------------------------------------
exports.updateArtist = asyncHandler(async (req, res) => {
  // Find the artist to update.
  const artist = await Artist.findById(req.params.id);
  // If it doesn't exist, stop.
  if (!artist) throw httpError(404, "Artist not found");

  // Only the owner or an admin may edit it.
  if (!isOwnerOrAdmin(req.user, artist.createdBy)) {
    throw httpError(403, "You can only edit your own artists");
  }

  // Apply the changes (only the allowed fields).
  Object.assign(artist, pick(req.body, FIELDS));
  // Save the changes to the database.
  await artist.save();
  // Send back the updated artist.
  res.json(artist);
});

// ---------------------------------------------------------------------
// DELETE AN ARTIST.   DELETE /api/artists/:id   (the owner or an admin)
// ---------------------------------------------------------------------
exports.deleteArtist = asyncHandler(async (req, res) => {
  // Find the artist to delete.
  const artist = await Artist.findById(req.params.id);
  // If it doesn't exist, stop.
  if (!artist) throw httpError(404, "Artist not found");

  // Only the owner or an admin may delete it.
  if (!isOwnerOrAdmin(req.user, artist.createdBy)) {
    throw httpError(403, "You can only delete your own artists");
  }

  // Delete the artist from the database.
  await artist.deleteOne();
  // Confirm it's done.
  res.json({ message: "Artist deleted" });
});