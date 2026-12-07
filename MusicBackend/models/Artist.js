// =====================================================================
// models/Artist.js: describes what an ARTIST looks like in the database.
// =====================================================================

// Mongoose: the tool for defining models.
const mongoose = require("mongoose");

// The blueprint (schema) for an artist.
const artistSchema = new mongoose.Schema(
  {
    // The artist's name. Required.
    name: { type: String, required: [true, "Name is required"], trim: true },

    // Optional: the artist's main genre.
    genre: { type: String, trim: true },

    // Optional: the artist's home country.
    country: { type: String, trim: true },

    // Optional: a short biography.
    bio: { type: String, trim: true },

    // Which user added this artist (stores that user's ID).
    // Used to check who is allowed to edit or delete it.
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  // Automatically add "createdAt" and "updatedAt" dates.
  { timestamps: true }
);

// Create the "Artist" model and share it with other files.
module.exports = mongoose.model("Artist", artistSchema);