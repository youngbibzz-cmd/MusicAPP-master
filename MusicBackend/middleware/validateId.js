// =====================================================================
// middleware/validateId.js: checks that an ID in the URL is valid.
// Every item in MongoDB has a special ID (24 letters/numbers).
// If someone visits /api/songs/hello, "hello" isn't a valid ID.
// This stops the request early with a clear message instead of a crash.
//
// How to use it:
//   validateId()                 -> checks the ":id" part of the URL
//   validateId("id", "songId")   -> checks both ":id" and ":songId"
// =====================================================================

// Mongoose has a built-in way to test if an ID is valid.
const mongoose = require("mongoose");

// First function: receives the names of the URL parts to check.
module.exports =
  (...names) =>
  // Second function: the real middleware that runs on each request.
  (req, res, next) => {
    // If no names were given, just check "id".
    const params = names.length ? names : ["id"];

    // Check each name one by one.
    for (const name of params) {
      // req.params holds the values from the URL (like the :id part).
      if (!mongoose.isValidObjectId(req.params[name])) {
        // 400 = bad request. Tell them which ID was wrong.
        return res.status(400).json({ message: `Invalid ${name}` });
      }
    }

    // Every ID was fine. Continue to the next step.
    next();
  };