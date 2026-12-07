// =====================================================================
// middleware/role.js: the "PERMISSION CHECK".
// auth.js asks "who are you?". This file asks "are you ALLOWED to do this?"
//
// How to use it on a route:
//   authorize("admin")              -> only admins can pass
//   authorize("musician", "admin")  -> musicians AND admins can pass
//
// It must come AFTER auth.js, because it needs req.user to know the role.
// =====================================================================

// First function: receives the list of allowed roles (e.g. "musician", "admin").
module.exports =
  (...allowedRoles) =>
  // Second function: the real middleware that runs on each request.
  (req, res, next) => {
    // If there is no user attached, the login check didn't run or failed.
    if (!req.user) {
      // 401 = not logged in.
      return res.status(401).json({ message: "Not authenticated" });
    }

    // Is this user's role in the allowed list?
    if (!allowedRoles.includes(req.user.role)) {
      // No. 403 = "I know who you are, but you're not allowed here."
      return res.status(403).json({ message: "You do not have permission to do this" });
    }

    // Yes, the role is allowed. Continue to the next step.
    next();
  };