// =====================================================================
// controllers/songController.js: the logic for SONGS.
// Create, list/search, view, update and delete songs.
// =====================================================================

// The Song model (to read/write songs in the database).
const Song = require("../models/Song");
// Safety net: sends any error to the error handler.
const asyncHandler = require("../middleware/asyncHandler");
// Our small helper tools.
const { escapeRegex, pick, isOwnerOrAdmin, httpError, removeFile } = require("../utils/helpers");
const { lookupArtwork } = require("../utils/itunesArtwork");
const { getLyricsForSong } = require("../utils/musixmatchLyrics");

// The ONLY fields a user is allowed to set on a song.
// (Anything else they send is ignored, so they can't fake "uploadedBy".)
// CHANGED: "audioUrl" was added so the frontend can send the Cloudinary link.
const FIELDS = ["title", "artist", "album", "genre", "duration", "releaseYear", "audioUrl", "coverImage"];

// The ONLY ways the list may be sorted.
// A "-" at the start means reverse order (e.g. "-title" = Z to A).
const SORTS = ["createdAt", "-createdAt", "title", "-title", "releaseYear", "-releaseYear"];

// ---------------------------------------------------------------------
// LIST / SEARCH SONGS.   GET /api/songs
// Example: /api/songs?search=love&genre=pop&page=2&limit=5
// ---------------------------------------------------------------------
exports.getSongs = asyncHandler(async (req, res) => {
  // Read the search options from the URL (the part after the "?").
  const { search, genre, artist, sort } = req.query;

  // Which page the user wants. If missing or not a number, use page 1.
  // Math.max(..., 1) makes sure it's never below 1.
  const page = Math.max(parseInt(req.query.page) || 1, 1);

  // How many songs per page. Default 10. Never less than 1, never more than 100.
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);

  // We build up the database filter step by step. Empty = match every song.
  const query = {};

  // If "search" was given: title must CONTAIN that text.
  // "$options: 'i'" means ignore capital/small letters.
  if (search) query.title = { $regex: escapeRegex(search), $options: "i" };

  // If "genre" was given: genre must match EXACTLY (^ start, $ end), ignoring case.
  if (genre) query.genre = { $regex: `^${escapeRegex(genre)}$`, $options: "i" };

  // If "artist" was given: artist name must CONTAIN that text.
  if (artist) query.artist = { $regex: escapeRegex(artist), $options: "i" };

  // Use the requested sort only if it's in our allowed list.
  // Otherwise, show the newest songs first.
  const sortBy = SORTS.includes(sort) ? sort : "-createdAt";

  // Run two database queries at the same time (faster than one after another).
  const [songs, total] = await Promise.all([
    // Query 1: get the songs for this page.
    Song.find(query) // find songs matching the filter
      .sort(sortBy) // put them in the chosen order
      .skip((page - 1) * limit) // skip the songs from earlier pages
      .limit(limit) // take only one page worth
      .populate("uploadedBy", "username role"), // replace the uploader's ID with their name and role
    // Query 2: count ALL matching songs (so we can work out the number of pages).
    Song.countDocuments(query),
  ]);

  // Send the songs along with paging info.
  res.json({ total, page, pages: Math.ceil(total / limit), songs });
});

// ---------------------------------------------------------------------
// VIEW ONE SONG.   GET /api/songs/:id
// ---------------------------------------------------------------------
exports.getSong = asyncHandler(async (req, res) => {
  // Find the song whose ID is in the URL, and include the uploader's name.
  const song = await Song.findById(req.params.id).populate("uploadedBy", "username role");
  // If there's no such song, say so (404 = not found).
  if (!song) throw httpError(404, "Song not found");
  // Send the song.
  res.json(song);
});

exports.getSongLyrics = asyncHandler(async (req, res) => {
  const song = await Song.findById(req.params.id);
  if (!song) throw httpError(404, "Song not found");

  try {
    res.json(await getLyricsForSong(song));
  } catch (err) {
    console.error(`Lyrics lookup failed for song ${song._id}:`, err.message);
    throw httpError(503, "Lyrics are temporarily unavailable.");
  }
});

// ---------------------------------------------------------------------
// CREATE A SONG.   POST /api/songs   (musicians and admins only)
// CHANGED: it now accepts an "audioUrl" (a Cloudinary link) from the frontend.
// It uses try/catch (not asyncHandler) because if saving fails and a file
// was uploaded directly to the server, we must delete that file too.
// ---------------------------------------------------------------------
exports.createSong = async (req, res, next) => {
  try {
    // The link the frontend sends after uploading the audio to Cloudinary.
    const { audioUrl } = req.body;

    // Only trust links that really come from Cloudinary. Anything else is rejected.
    if (audioUrl && !String(audioUrl).startsWith("https://res.cloudinary.com/")) {
      throw httpError(400, "audioUrl must be a Cloudinary link");
    }

    if (req.body.coverImage && !isHttpUrl(req.body.coverImage)) {
      throw httpError(400, "coverImage must be an HTTP or HTTPS URL");
    }

    // Build the song data: only the allowed fields, plus who uploaded it.
    const data = { ...pick(req.body, FIELDS), uploadedBy: req.user._id };

    // If an audio file was sent straight to the server (Postman form-data),
    // use that file's path instead of the Cloudinary link.
    if (req.file) data.audioUrl = `/uploads/${req.file.filename}`;

    if (!data.coverImage) {
      data.artworkLookupAt = new Date();
      try {
        data.coverImage = await lookupArtwork(data.title, data.artist) || undefined;
      } catch (err) {
        console.warn("iTunes artwork lookup failed:", err.message);
      }
    }

    // Save the new song in the database.
    const song = await Song.create(data);

    // 201 = created. Send the new song back.
    res.status(201).json(song);
  } catch (err) {
    // Saving failed. If a file was uploaded, delete it so it doesn't pile up unused.
    if (req.file) removeFile(`/uploads/${req.file.filename}`);
    // Pass the error to the error handler.
    next(err);
  }
};

// ---------------------------------------------------------------------
// UPDATE A SONG.   PUT /api/songs/:id   (the owner or an admin)
// ---------------------------------------------------------------------
exports.updateSong = async (req, res, next) => {
  try {
    // Find the song to update.
    const song = await Song.findById(req.params.id);
    // If it doesn't exist, stop.
    if (!song) throw httpError(404, "Song not found");

    // Only the owner or an admin may edit it. Otherwise, refuse (403 = forbidden).
    // This is what stops one musician from editing another musician's songs.
    if (!isOwnerOrAdmin(req.user, song.uploadedBy)) {
      throw httpError(403, "You can only edit your own songs");
    }

    if (req.body.coverImage && !isHttpUrl(req.body.coverImage)) {
      throw httpError(400, "coverImage must be an HTTP or HTTPS URL");
    }

    // Apply the changes (only the allowed fields).
    Object.assign(song, pick(req.body, FIELDS));

    // Remember the old audio file, in case we replace it.
    const oldAudio = song.audioUrl;
    // If a new audio file was uploaded, point the song to it.
    if (req.file) song.audioUrl = `/uploads/${req.file.filename}`;

    // Save the changes to the database.
    await song.save();

    // The new audio is saved, so now it's safe to delete the old audio file.
    if (req.file) removeFile(oldAudio);

    // Send back the updated song.
    res.json(song);
  } catch (err) {
    // Something failed. Delete the newly uploaded file (if any) so it isn't wasted.
    if (req.file) removeFile(`/uploads/${req.file.filename}`);
    // Pass the error to the error handler.
    next(err);
  }
};

exports.fetchMissingArtwork = asyncHandler(async (_req, res) => {
  const songs = await Song.find({
    $or: [{ coverImage: { $exists: false } }, { coverImage: null }, { coverImage: "" }],
  });
  let matched = 0;
  let failed = 0;

  for (const song of songs) {
    song.artworkLookupAt = new Date();
    try {
      const coverImage = await lookupArtwork(song.title, song.artist);
      if (coverImage) {
        song.coverImage = coverImage;
        matched += 1;
      }
    } catch (err) {
      failed += 1;
      console.warn(`iTunes artwork lookup failed for "${song.title}":`, err.message);
    }
    await song.save();
  }

  res.json({ checked: songs.length, matched, missing: songs.length - matched, failed });
});

// ---------------------------------------------------------------------
// DELETE A SONG.   DELETE /api/songs/:id   (the owner or an admin)
// ---------------------------------------------------------------------
exports.deleteSong = asyncHandler(async (req, res) => {
  // Find the song to delete.
  const song = await Song.findById(req.params.id);
  // If it doesn't exist, stop.
  if (!song) throw httpError(404, "Song not found");

  // Only the owner or an admin may delete it.
  if (!isOwnerOrAdmin(req.user, song.uploadedBy)) {
    throw httpError(403, "You can only delete your own songs");
  }

  // Delete the audio file from the uploads folder (does nothing for Cloudinary links).
  removeFile(song.audioUrl);
  // Delete the song from the database.
  await song.deleteOne();
  // Confirm it's done.
  res.json({ message: "Song deleted" });
});

function isHttpUrl(value) {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}