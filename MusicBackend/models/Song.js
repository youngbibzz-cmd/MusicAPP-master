// =====================================================================
// models/Song.js: describes what a SONG looks like in the database.
// =====================================================================

// Mongoose: the tool for defining models.
const mongoose = require("mongoose");

// The blueprint (schema) for a song.
const songSchema = new mongoose.Schema(
  {
    // The song's name. Required, and extra spaces are removed.
    title: { type: String, required: [true, "Title is required"], trim: true },

    // The artist's name as text. Required.
    artist: { type: String, required: [true, "Artist is required"], trim: true },

    // Optional: the album the song belongs to.
    album: { type: String, trim: true },

    // Optional: the genre (pop, afrobeats, rock...).
    genre: { type: String, trim: true },

    // Optional: how long the song is, in SECONDS. Cannot be negative.
    duration: { type: Number, min: [0, "Duration cannot be negative"] },

    // Optional: the year it was released (kept within a sensible range).
    releaseYear: { type: Number, min: 1000, max: 3000 },

    // Optional: where the audio file is saved, e.g. "/uploads/123-song.mp3".
    audioUrl: { type: String },

    // Original artwork URL (iTunes when available; user-overridable).
    coverImage: { type: String, trim: true },

    // Avoid repeating lookups for songs that have already been checked.
    artworkLookupAt: { type: Date },

    // Which user uploaded this song. It stores that user's ID.
    // "ref: User" tells Mongoose it links to the User model.
    // This is how we know who owns the song (for edit/delete permission).
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  // Automatically add "createdAt" and "updatedAt" dates.
  { timestamps: true }
);

// Create the "Song" model and share it with other files.
module.exports = mongoose.model("Song", songSchema);