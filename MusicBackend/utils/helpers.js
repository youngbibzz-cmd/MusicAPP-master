// =====================================================================
// utils/helpers.js: small tools used in many different files.
// Instead of rewriting them everywhere, we write them once here.
// =====================================================================

// "fs" lets us work with files (we use it to delete audio files).
const fs = require("fs");
// "path" helps us build file paths.
const path = require("path");

// ---------------------------------------------------------------------
// escapeRegex: makes search text safe.
// In a search, characters like . * + ? ( ) have special meanings.
// If a user types them, they could break or abuse the search.
// This puts a backslash \ in front of each one so they're treated as plain text.
// ---------------------------------------------------------------------
const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ---------------------------------------------------------------------
// pick: copies ONLY the fields we allow from the request data.
// Example: pick({title: "Hi", role: "admin"}, ["title"]) gives {title: "Hi"}.
// This stops sneaky users from sending extra fields like "role" or "uploadedBy".
// ---------------------------------------------------------------------
// obj = the incoming data, keys = the list of fields we allow.
const pick = (obj = {}, keys = []) =>
  // Go through the allowed field names one by one.
  keys.reduce((acc, key) => {
    // If the user actually sent this field, copy it into our result.
    if (obj[key] !== undefined) acc[key] = obj[key];
    // Hand the result to the next round.
    return acc;
    // Start with an empty object {} as the result.
  }, {});

// ---------------------------------------------------------------------
// isOwnerOrAdmin: answers "is this person allowed to change this item?"
// Yes if they are an admin, OR if they are the one who created the item.
// ---------------------------------------------------------------------
const isOwnerOrAdmin = (user, ownerId) =>
  // Admins always pass. Everyone else must have the same ID as the owner.
  // (String(...) turns IDs into text so they can be compared properly.)
  user.role === "admin" || String(ownerId) === String(user._id);

// ---------------------------------------------------------------------
// httpError: makes an error that also carries a status code.
// Example: httpError(404, "Song not found") -> the user sees a 404 message.
// ---------------------------------------------------------------------
const httpError = (statusCode, message) => {
  // Create a normal error with our message.
  const err = new Error(message);
  // Attach the status code (400 = bad request, 403 = forbidden, 404 = not found...).
  err.statusCode = statusCode;
  // Give it back so it can be "thrown".
  return err;
};

// ---------------------------------------------------------------------
// removeFile: deletes an uploaded audio file from the uploads folder.
// Used when a song is deleted or its audio is replaced.
// ---------------------------------------------------------------------
const removeFile = (audioUrl) => {
  // Only continue if there is a path AND it starts with "/uploads/"
  // (this makes sure we only ever delete files that our app stored).
  if (audioUrl && audioUrl.startsWith("/uploads/")) {
    // Delete the file. The empty function () => {} means "ignore errors"
    // (for example, if the file was already gone).
    fs.unlink(path.join(__dirname, "..", audioUrl), () => {});
  }
};

// Share all of these tools with the other files.
module.exports = { escapeRegex, pick, isOwnerOrAdmin, httpError, removeFile };