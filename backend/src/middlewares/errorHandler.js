/**
 * Central error handler + 404 handler.
 */

function errorHandler(err, _req, res, _next) {
  console.error("[Unhandled Error]:", err);
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    error: err.message || "Internal Server Error",
  });
}

function notFoundHandler(req, res) {
  res.status(404).json({ error: `Endpoint not found: ${req.method} ${req.path}` });
}

module.exports = { errorHandler, notFoundHandler };
