// =====================================================================
// controllers/userController.js: ADMIN-ONLY tools for managing users.
// The routes that use these are locked so only admins can reach them.
// (Normal users manage their OWN account in authController.js.)
// =====================================================================

// The User model (to read/write users).
const User = require("../models/User");
// Safety net: sends any error to the error handler.
const asyncHandler = require("../middleware/asyncHandler");
// Helper for making errors with a status code.
const { httpError } = require("../utils/helpers");
// Cleans up a user's songs/artists/playlists when their account is deleted.
const deleteUserData = require("../utils/deleteUserData");

// ---------------------------------------------------------------------
// LIST ALL USERS.   GET /api/users
// ---------------------------------------------------------------------
exports.getUsers = asyncHandler(async (req, res) => {
  // Get every user, newest first. (Passwords are hidden by the model.)
  const users = await User.find().sort("-createdAt");
  // Send them.
  res.json(users);
});

// ---------------------------------------------------------------------
// VIEW ONE USER.   GET /api/users/:id
// ---------------------------------------------------------------------
exports.getUser = asyncHandler(async (req, res) => {
  // Find the user whose ID is in the URL.
  const user = await User.findById(req.params.id);
  // If there's no such user, say so.
  if (!user) throw httpError(404, "User not found");
  // Send the user.
  res.json(user);
});

// ---------------------------------------------------------------------
// CHANGE A USER'S ROLE.   PUT /api/users/:id/role
// Send the form field "role" (user, musician or admin).
// ---------------------------------------------------------------------
exports.updateRole = asyncHandler(async (req, res) => {
  // Read the new role from the form.
  const { role } = req.body;

  // It must be one of the three valid roles.
  if (!["user", "musician", "admin"].includes(role)) {
    throw httpError(400, "role must be user, musician or admin");
  }

  // An admin may not change their own role. This prevents an admin from
  // accidentally removing their own admin power and locking themselves out.
  if (req.params.id === String(req.user._id)) {
    throw httpError(400, "You cannot change your own role");
  }

  // Find the user and update the role in one step.
  const user = await User.findByIdAndUpdate(
    req.params.id, // which user
    { role }, // what to change
    // "new: true" returns the user AFTER the change.
    // "runValidators: true" makes sure the model's rules are still checked.
    { new: true, runValidators: true }
  );

  // If there's no such user, say so.
  if (!user) throw httpError(404, "User not found");
  // Send the updated user.
  res.json(user);
});

// ---------------------------------------------------------------------
// DELETE A USER.   DELETE /api/users/:id
// ---------------------------------------------------------------------
exports.deleteUser = asyncHandler(async (req, res) => {
  // Admins shouldn't delete themselves here. The self-delete route
  // (DELETE /api/auth/me) has extra safety checks, so use that one.
  if (req.params.id === String(req.user._id)) {
    throw httpError(400, "Use DELETE /api/auth/me to delete your own account");
  }

  // Find the user to delete.
  const user = await User.findById(req.params.id);
  // If there's no such user, say so.
  if (!user) throw httpError(404, "User not found");

  // First delete everything that user created (songs, artists, playlists).
  await deleteUserData(user._id);
  // Then delete the account itself.
  await user.deleteOne();
  // Confirm it's done.
  res.json({ message: "User deleted" });
});