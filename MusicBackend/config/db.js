// =====================================================================
// config/db.js: connects our app to the MongoDB Atlas database.
// =====================================================================

// Mongoose is the tool that lets our code talk to MongoDB.
const mongoose = require("mongoose");

// A function that opens the connection to the database.
// "async" means it takes time, so we wait for it with "await".
const connectDB = async () => {
  // "try" means: attempt this, and if it fails, jump to "catch".
  try {
    // Connect using the address stored in .env (MONGO_URI).
    // "await" pauses here until the connection is finished.
    const conn = await mongoose.connect(process.env.MONGO_URI);
    // Success! Print which database server we connected to.
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    // Something went wrong (wrong password? IP not allowed in Atlas?).
    // Print the reason so you can fix it.
    console.error("MongoDB connection failed:", err.message);
    // Stop the app. It can't do anything useful without a database.
    process.exit(1);
  }
};

// Share this function so server.js can use it.
module.exports = connectDB;