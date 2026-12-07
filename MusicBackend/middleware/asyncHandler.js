// =====================================================================
// middleware/asyncHandler.js: a small safety net for controller functions.
//
// Problem: our controllers use "await" (they wait for the database).
// If one of them fails, the error could get lost and the request would hang.
//
// Solution: wrap the controller with this. If anything inside it fails,
// the error is passed on to errorHandler.js, which sends a clean response.
// This means we don't need a try/catch in every controller.
// =====================================================================

// Receives a controller function (fn) and returns a safer version of it.
module.exports = (fn) => (req, res, next) =>
  // Run the controller. If it throws an error, ".catch(next)" sends the error
  // along to the error handler instead of letting it disappear.
  Promise.resolve(fn(req, res, next)).catch(next);