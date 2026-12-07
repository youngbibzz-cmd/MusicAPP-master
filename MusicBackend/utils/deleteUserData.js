// =====================================================================
// utils/deleteUserData.js: cleans up everything a user created.
// When an account is deleted, we don't want leftover songs, artists
// or playlists that belong to nobody. This function removes them.
// =====================================================================

// The three "collections" (tables) we need to clean.
const Song = require("../models/Song");
const Artist = require("../models/Artist");
const Playlist = require("../models/Playlist");
// The tool that deletes audio files from the uploads folder.
const { removeFile } = require("./helpers");

// This function receives the ID of the user being deleted.
// Call it BEFORE deleting the user.
module.exports = async (userId) => {
  // Find every song this user uploaded.
  const songs = await Song.find({ uploadedBy: userId });

  // For each of those songs, delete its audio file from the uploads folder.
  songs.forEach((song) => removeFile(song.audioUrl));

  // Make a list of just the song IDs (we need them in a moment).
  const songIds = songs.map((song) => song._id);

  // Delete the three kinds of data at the same time (faster than one by one).
  await Promise.all([
    // Delete all songs uploaded by this user.
    Song.deleteMany({ uploadedBy: userId }),
    // Delete all artists created by this user.
    Artist.deleteMany({ createdBy: userId }),
    // Delete all playlists owned by this user.
    Playlist.deleteMany({ owner: userId }),
  ]);

  // Other people may have put this user's songs in THEIR playlists.
  // Those songs no longer exist, so remove them from those playlists too.
  // (Only do this if the user actually had songs.)
  if (songIds.length) {
    await Playlist.updateMany(
      // Find playlists that contain any of the deleted songs...
      { songs: { $in: songIds } },
      // ...and remove those songs from the playlist's song list.
      { $pull: { songs: { $in: songIds } } }
    );
  }
};