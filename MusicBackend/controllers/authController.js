// =====================================================================
// controllers/authController.js: the logic for ACCOUNTS.
// A "controller" holds the code that actually does the work when a
// route is called: register, log in, view/update/delete my account.
// =====================================================================

// The tool that creates login tokens.
const jwt = require("jsonwebtoken");
// The User model (to read/write users in the database).
const User = require("../models/User");
// Safety net: sends any error to the error handler.
const asyncHandler = require("../middleware/asyncHandler");
// Helper for making errors with a status code.
const { httpError } = require("../utils/helpers");
// Cleans up a user's songs/artists/playlists when their account is deleted.
const deleteUserData = require("../utils/deleteUserData");

// ---------------------------------------------------------------------
// makeToken: creates a login token for a user.
// The token has the user's ID hidden inside it, signed with our secret.
// ---------------------------------------------------------------------
const makeToken = (id) =>
  jwt.sign(
    { id }, // what to put inside the token: the user's ID
    process.env.JWT_SECRET, // our secret, used to sign it so it can't be faked
    // How long it's valid. If .env has no value, use 7 days.
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );

// ---------------------------------------------------------------------
// userResponse: the information we send back after register/login/update.
// We pick the fields ourselves, so the password is never included.
// ---------------------------------------------------------------------
const userResponse = (user) => ({
  _id: user._id, // the user's ID
  username: user.username, // their username
  email: user.email, // their email
  role: user.role, // their role (user, musician or admin)
  token: makeToken(user._id), // a fresh login token
});

// ---------------------------------------------------------------------
// REGISTER: create a new account.   POST /api/auth/register
// ---------------------------------------------------------------------
exports.register = asyncHandler(async (req, res) => {
  // Take these four values from the data the user sent.
  const { username, email, password, role } = req.body;

  // The first three are required. If any is missing, stop.
  if (!username || !email || !password) {
    throw httpError(400, "username, email and password are required");
  }

  // SECURITY: people may only sign up as "user" or "musician".
  // If they try "admin" (or anything else), they simply become "user".
  // Only an existing admin can create another admin.
  const safeRole = role === "musician" ? "musician" : "user";

  // Check if someone already uses this email OR this username.
  const exists = await User.findOne({
    $or: [{ email: String(email).toLowerCase() }, { username }],
  });
  // If yes, refuse.
  if (exists) throw httpError(400, "User already exists");

  // Save the new user. The password is scrambled automatically (see User.js).
  const user = await User.create({ username, email, password, role: safeRole });

  // 201 means "created". Send back the user info and a login token.
  res.status(201).json(userResponse(user));
});

// ---------------------------------------------------------------------
// LOGIN: sign in to get a token.   POST /api/auth/login
// ---------------------------------------------------------------------
exports.login = asyncHandler(async (req, res) => {
  // Take the email and password from the data the user sent.
  const { email, password } = req.body;

  // Both are required.
  if (!email || !password) throw httpError(400, "email and password are required");

  // Find the user by email. The password is hidden by default,
  // so ".select('+password')" asks for it just this once (to check it).
  const user = await User.findOne({ email: String(email).toLowerCase() }).select("+password");

  // If no user was found, OR the password doesn't match...
  if (!user || !(await user.matchPassword(password))) {
    // ...refuse. We use the SAME message for both cases, so a hacker
    // can't tell whether an email exists in our system.
    throw httpError(401, "Invalid email or password");
  }

  // Correct! Send back the user info and a login token.
  res.json(userResponse(user));
});

// ---------------------------------------------------------------------
// GET MY PROFILE.   GET /api/auth/me
// ---------------------------------------------------------------------
exports.getMe = asyncHandler(async (req, res) => {
  // auth.js already loaded the logged-in user into req.user. Just send it.
  res.json(req.user);
});

// ---------------------------------------------------------------------
// UPDATE MY ACCOUNT.   PUT /api/auth/me
// Can change: username, email, password (needs currentPassword too).
// ---------------------------------------------------------------------
exports.updateMe = asyncHandler(async (req, res) => {
  // Take the values the user sent.
  const { username, email, password, currentPassword } = req.body;

  // Load the user, including the hidden password (we may need to check it).
  const user = await User.findById(req.user._id).select("+password");

  // Only change the username if a new one was sent.
  if (username) user.username = username;
  // Only change the email if a new one was sent.
  if (email) user.email = email;

  // If they want a NEW password...
  if (password) {
    // ...they must prove it's really them by giving the CURRENT password.
    // (This protects the account if someone steals a logged-in phone/token.)
    if (!currentPassword || !(await user.matchPassword(currentPassword))) {
      throw httpError(401, "Current password is incorrect");
    }
    // Set the new password (it gets scrambled automatically when saved).
    user.password = password;
  }

  // Save the changes. Notice we never touch "role", so users can't
  // make themselves an admin here.
  await user.save();

  // Send back the updated info and a fresh token.
  res.json(userResponse(user));
});

// ---------------------------------------------------------------------
// DELETE MY ACCOUNT.   DELETE /api/auth/me
// Needs the password as confirmation.
// ---------------------------------------------------------------------
exports.deleteMe = asyncHandler(async (req, res) => {
  // Take the password the user sent.
  const { password } = req.body;

  // It's required, as a safety confirmation.
  if (!password) {
    throw httpError(400, "Password is required to delete your account");
  }

  // Load the user, including the hidden password so we can check it.
  const user = await User.findById(req.user._id).select("+password");

  // Wrong password? Refuse.
  if (!(await user.matchPassword(password))) {
    throw httpError(401, "Incorrect password");
  }

  // Extra protection for admins...
  if (user.role === "admin") {
    // ...count how many admins exist.
    const admins = await User.countDocuments({ role: "admin" });
    // If this is the only one, deleting it would leave nobody in charge.
    if (admins <= 1) {
      throw httpError(400, "You are the only admin. Promote another admin first.");
    }
  }

  // Delete everything this user created (songs, artists, playlists).
  await deleteUserData(user._id);
  // Delete the account itself.
  await user.deleteOne();

  // Confirm it's done.
  res.json({ message: "Account deleted" });
});