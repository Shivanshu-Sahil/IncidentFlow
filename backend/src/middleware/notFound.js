// Middleware for handling requests to unknown routes
// Responds with a 404 status and a JSON error message

const notFound = (req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

module.exports = notFound;