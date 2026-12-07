// =====================================================================
// middleware/errorHandler.js: the "COMPLAINTS DESK".
// Whenever any error happens anywhere in the app, it ends up here.
// This file turns the error into a clear, friendly JSON message.
// It must be registered LAST in server.js.
// =====================================================================

// A function with 4 inputs is how Express knows this is an error handler.
module.exports = (err, req, res, next) => {
  // The status code: use the error's own code if it has one, otherwise 500
  // (500 means "something broke on the server").
  let status = err.statusCode || 500;
  // The message to show: use the error's own message if it has one.
  let message = err.message || "Server error";

  // CASE 1: a model rule failed (e.g. a required field is missing).
  if (err.name === "ValidationError") {
    // 400 = the user sent bad data.
    status = 400;
    // Combine all the broken-rule messages into one sentence.
    message = Object.values(err.errors).map((e) => e.message).join(", ");

    // CASE 2: a value has the wrong format (e.g. a badly formed ID).
  } else if (err.name === "CastError") {
    status = 400;
    // Say which field was wrong.
    message = `Invalid ${err.path}`;

    // CASE 3: a duplicate in a "unique" field (e.g. email already used).
    // 11000 is MongoDB's code for "duplicate".
  } else if (err.code === 11000) {
    status = 400;
    // Name the duplicate field, e.g. "email already exists".
    message = `${Object.keys(err.keyValue)[0]} already exists`;

    // CASE 4: a file upload problem (e.g. file too large).
  } else if (err.name === "MulterError") {
    status = 400;
  }

  // If it's a real unexpected server error (500)...
  if (status === 500) {
    // ...print the full details in YOUR terminal so you can debug it...
    console.error(err);
    // ...but show the user only a vague message (never leak internal details).
    message = "Server error";
  }

  // Send the final response with the status code and message.
  res.status(status).json({ message });
};