// =====================================================================
// middleware/auth.js: the "LOGIN CHECK".
// Middleware = a checkpoint that a request passes through BEFORE it reaches
// the real code. This one asks: "Are you logged in with a valid token?"
//
// What is a token? When you log in, the server gives you a long coded text
// (a JWT). You send it back with every request to prove who you are,
// like showing a wristband at an event.
// =====================================================================

// The tool that creates and checks tokens.
const jwt = require("jsonwebtoken");
// The User model, so we can look the person up in the database.
const User = require("../models/User");

// A middleware always receives: req (the request), res (the response we send back),
// and next (a function that says "okay, continue to the next step").
module.exports = async (req, res, next) => {
  // Read the "Authorization" header the user sent. It should look like:
  // "Bearer eyJhbGciOi..." (the word Bearer, a space, then the token).
  const header = req.headers.authorization;

  // If there's no header, or it doesn't start with "Bearer "...
  if (!header || !header.startsWith("Bearer ")) {
    // ...stop here. 401 means "not logged in".
    return res.status(401).json({ message: "Not authorized, no token" });
  }

  // Try to check the token. If anything fails, we jump to "catch".
  try {
    // header.split(" ")[1] takes only the token part (after "Bearer ").
    // jwt.verify checks that it's real, not changed, and not expired.
    // If it's valid, "decoded" holds the user ID that we stored inside it.
    const decoded = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET);

    // Look up that user in the database.
    const user = await User.findById(decoded.id);

    // The token was valid, but the account has since been deleted.
    if (!user) {
      return res.status(401).json({ message: "User no longer exists" });
    }

    // Attach the user to the request so later code knows who is calling.
    // We load the user fresh every time, so if an admin changes their role,
    // it takes effect immediately (no need to log in again).
    req.user = user;

    // All good! Continue to the next step.
    next();
  } catch (err) {
    // The token was fake, damaged, or expired.
    return res.status(401).json({ message: "Token invalid or expired" });
  }
};