// =====================================================================
// models/User.js: describes what a USER looks like in the database.
// A "model" is like a blueprint/form: it lists the fields each user has
// and the rules those fields must follow.
// =====================================================================

// Mongoose: the tool for defining models and talking to MongoDB.
const mongoose = require("mongoose");
// bcrypt: scrambles (hashes) passwords so they are never stored as plain text.
const bcrypt = require("bcryptjs");

// Define the blueprint (called a "schema") for a user.
const userSchema = new mongoose.Schema(
  {
    // ----- username -----
    username: {
      type: String, // it is text
      required: [true, "Username is required"], // must be provided, else show this message
      unique: true, // no two users may have the same username
      trim: true, // remove extra spaces at the start and end
      minlength: [3, "Username must be at least 3 characters"], // at least 3 letters
    },

    // ----- email -----
    email: {
      type: String, // it is text
      required: [true, "Email is required"], // must be provided
      unique: true, // no two users may share an email
      lowercase: true, // always save in small letters (so A@x.com equals a@x.com)
      trim: true, // remove extra spaces
      // Check it looks like an email: something@something.something
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"],
    },

    // ----- password -----
    password: {
      type: String, // it is text (we store the scrambled version, not the real one)
      required: [true, "Password is required"], // must be provided
      minlength: [6, "Password must be at least 6 characters"], // at least 6 characters
      select: false, // hide it whenever we load a user, unless we specifically ask for it
    },

    // ----- role -----
    // The role decides what the user is allowed to do in the app.
    role: {
      type: String, // it is text
      enum: ["user", "musician", "admin"], // only these 3 values are allowed
      default: "user", // new accounts are normal users unless set otherwise
    },
  },
  // Automatically add "createdAt" and "updatedAt" dates to every user.
  { timestamps: true }
);

// This runs automatically EVERY TIME a user is about to be saved.
userSchema.pre("save", async function () {
  // If the password wasn't changed (e.g. only the username changed), do nothing.
  // This stops us from scrambling an already-scrambled password.
  if (!this.isModified("password")) return;
  // Scramble the password. The 10 is how strong the scrambling is.
  this.password = await bcrypt.hash(this.password, 10);
});

// Adds a handy tool to every user: user.matchPassword("typed password").
userSchema.methods.matchPassword = function (enteredPassword) {
  // Compares the typed password with the stored scrambled one.
  // Gives back true if they match, false if not.
  return bcrypt.compare(enteredPassword, this.password);
};

// Create the "User" model from the blueprint and share it with other files.
module.exports = mongoose.model("User", userSchema);