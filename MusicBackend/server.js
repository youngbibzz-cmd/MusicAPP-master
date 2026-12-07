// =====================================================================
// server.js: the STARTING POINT of the whole app.
// When you run "npm run dev", Node runs this file first.
// It sets up the server, connects the pieces together, and starts listening.
// =====================================================================

// Read the .env file and put its values into process.env
// (so process.env.PORT becomes 8081, and so on).
require("dotenv").config();

// Express is the tool that lets us build a web server easily.
const express = require("express");

// CORS allows other websites/apps (like a frontend) to talk to this API.
// Without it, browsers block those requests.
const cors = require("cors");

// "path" helps us build file/folder paths that work on any computer.
const path = require("path");

// The function that connects to MongoDB Atlas (we wrote it in config/db.js).
const connectDB = require("./config/db");

// The function that catches errors and sends a clean message back.
const errorHandler = require("./middleware/errorHandler");

// Before starting, make sure the two most important settings exist in .env.
for (const key of ["MONGO_URI", "JWT_SECRET"]) {
  // If a setting is missing or empty...
  if (!process.env[key]) {
    // ...tell the developer exactly which one is missing...
    console.error(`Missing ${key} in .env`);
    // ...and stop the app (the 1 means "stopped because of an error").
    process.exit(1);
  }
}

// Create the app. Everything below adds features to this "app" object.
const app = express();

// Turn on CORS so frontends can call this API.
const allowedOrigins = [
  process.env.CLIENT_URL,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
].filter(Boolean);
app.use(cors({ origin: allowedOrigins }));

// Let the server read JSON data sent in requests (e.g. {"title": "Song"}).
app.use(express.json());

// Let the server read form data (the x-www-form-urlencoded option in Postman).
// Without this line, req.body would be EMPTY when you use that Postman option.
app.use(express.urlencoded({ extended: true }));

// Make the "uploads" folder public so audio files can be played by URL,
// e.g. http://localhost:8081/uploads/12345-song.mp3
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Health endpoint used by the hosting platform and local checks.
app.get("/api/health", (req, res) => res.json({ message: "Music API is running" }));

// Connect each group of URLs to the file that handles them.
// Anything starting with /api/auth goes to authRoutes.js (register, login, my account).
app.use("/api/auth", require("./routes/authRoutes"));
// Anything starting with /api/songs goes to songRoutes.js.
app.use("/api/songs", require("./routes/songRoutes"));
// Search the Apple iTunes music catalog through the backend.
app.use("/api/catalog/itunes", require("./routes/itunesRoutes"));
// Anything starting with /api/artists goes to artistRoutes.js.
app.use("/api/artists", require("./routes/artistRoutes"));
// Anything starting with /api/playlists goes to playlistRoutes.js.
app.use("/api/playlists", require("./routes/playlistRoutes"));
// Anything starting with /api/users goes to userRoutes.js (admin only).
app.use("/api/users", require("./routes/userRoutes"));

// Serve the built frontend from this same service in production. API and uploaded
// audio routes stay above this fallback so they are never mistaken for app pages.
const frontendDist = path.join(__dirname, "..", "frontend", "dist");
if (process.env.NODE_ENV === "production") {
  app.use(express.static(frontendDist));
  app.get(/.*/, (req, res, next) => {
    if (req.path.startsWith("/api/") || req.path.startsWith("/uploads/")) return next();
    return res.sendFile(path.join(frontendDist, "index.html"));
  });
}

// If the URL didn't match ANY route above, send a "not found" message.
app.use((req, res) => res.status(404).json({ message: "Route not found" }));

// Catch any error thrown above and send a clean response.
// This MUST stay last, so it can catch errors from everything before it.
app.use(errorHandler);

// Use the port from .env. If it's missing, use 8081 instead.
const PORT = process.env.PORT || 8081;

// First connect to the database...
connectDB().then(() => {
  // ...then start the server. It stays running and waits for requests.
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});