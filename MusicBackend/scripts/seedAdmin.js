// =====================================================================
// scripts/seedAdmin.js: creates your FIRST ADMIN account.
// Why do we need it? Nobody can register as an admin (for safety), so
// we need one way to make the very first admin. Run it ONCE with:
//     npm run seed:admin
// It reads the admin details from your .env file.
// If that email already exists, it simply promotes that account to admin.
// =====================================================================

// Read the .env file (so we can use MONGO_URI and the ADMIN_ values).
require("dotenv").config();
// Mongoose: connects to the database.
const mongoose = require("mongoose");
// The User model.
const User = require("../models/User");

// "(async () => { ... })();" means: create a function and run it right away.
(async () => {
  // Attempt the whole process. If anything fails, jump to "catch".
  try {
    // Take the settings we need out of .env.
    const { MONGO_URI, ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

    // If any of them is missing, tell the developer and stop.
    if (!MONGO_URI || !ADMIN_USERNAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error("Set MONGO_URI, ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD in .env");
    }

    // Connect to the database.
    await mongoose.connect(MONGO_URI);

    // Look for an account that already uses the admin email.
    let user = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });

    // CASE 1: that account already exists.
    if (user) {
      // Make it an admin.
      user.role = "admin";
      // Save the change.
      await user.save();
      // Tell the developer what happened.
      console.log(`Existing user ${user.email} promoted to admin`);

      // CASE 2: no such account, so create a brand new admin.
    } else {
      user = await User.create({
        username: ADMIN_USERNAME, // username from .env
        email: ADMIN_EMAIL, // email from .env
        password: ADMIN_PASSWORD, // password from .env (scrambled automatically)
        role: "admin", // make them an admin
      });
      // Tell the developer what happened.
      console.log(`Admin created: ${user.email}`);
    }
  } catch (err) {
    // Something went wrong. Show the reason.
    console.error("Seed failed:", err.message);
    // Mark the script as failed.
    process.exitCode = 1;
  } finally {
    // This ALWAYS runs at the end, success or failure.
    // Close the database connection. Without this, the script would hang open.
    await mongoose.disconnect();
  }
})();