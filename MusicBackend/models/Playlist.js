// =====================================================================
// models/Playlist.js: describes what a PLAYLIST looks like in the database.
// =====================================================================

// Mongoose: the tool for defining models.
const mongoose = require("mongoose");

// The blueprint (schema) for a playlist.
const playlistSchema = new mongoose.Schema(
  {
    // The playlist's name. Required.
    name: { type: String, required: [true, "Playlist name is required"], trim: true },

    // Optional: a short description of the playlist.
    description: { type: String, trim: true },

    // The songs inside this playlist.
    // It's a LIST (the square brackets) of song IDs, not copies of the songs.
    songs: [{ type: mongoose.Schema.Types.ObjectId, ref: "Song" }],

    // The user who owns this playlist (stores that user's ID).
    // Only the owner (or an admin) can see or change it.
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  // Automatically add "createdAt" and "updatedAt" dates.
  { timestamps: true }
);

// Create the "Playlist" model and share it with other files.
module.exports = mongoose.model("Playlist", playlistSchema);