// =====================================================================
// middleware/upload.js: handles AUDIO FILE UPLOADS.
// Multer is a tool that receives files sent with a request and saves them.
// Note: file uploads must use "form-data" in Postman (not urlencoded).
// =====================================================================

// Multer: the file upload tool.
const multer = require("multer");
// "path" builds file paths and reads file extensions (.mp3, .wav).
const path = require("path");
// "fs" lets us create folders.
const fs = require("fs");
// Our helper for making errors with a status code.
const { httpError } = require("../utils/helpers");

// The full path to the "uploads" folder (one level up from this file).
const uploadDir = path.join(__dirname, "..", "uploads");

// Create the "uploads" folder if it doesn't exist yet.
// "recursive: true" means it won't complain if it's already there.
fs.mkdirSync(uploadDir, { recursive: true });

// Tell Multer HOW to save files: on the disk.
const storage = multer.diskStorage({
  // Save them inside the uploads folder.
  destination: uploadDir,
  // Decide the file's saved name. Two users might upload "song.mp3",
  // so we give each file a unique name to avoid overwriting.
  filename: (req, file, cb) =>
    // cb(null, name): "null" means no error, then the new name.
    cb(
      null,
      // Current time + a random number + the original extension.
      // Example result: 1732961234567-482913.mp3
      Date.now() + "-" + Math.round(Math.random() * 1e6) + path.extname(file.originalname)
    ),
});

// Decide which files are allowed.
const fileFilter = (req, file, cb) => {
  // If the file type starts with "audio/" (mp3, wav, etc.), accept it.
  if (file.mimetype.startsWith("audio/")) return cb(null, true);
  // Otherwise reject it with a clear message.
  cb(httpError(400, "Only audio files are allowed"));
};

// Build the uploader with our settings and share it.
module.exports = multer({
  storage, // how/where to save files
  fileFilter, // which files to accept
  limits: { fileSize: 20 * 1024 * 1024 }, // biggest allowed file: 20 megabytes
});