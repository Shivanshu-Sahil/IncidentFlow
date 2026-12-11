// Centralized error handling middleware for IncidentFlow
// Returns JSON error responses, with stack trace in development

const errorHandler = (err, req, res, next) => {
  // Log the error for debugging
  console.error(err);

  // Default to 500 if no status code set
  const statusCode = err.statusCode || 500;

  // Build response
  const response = {
    message: err.message || "Internal Server Error",
  };

  // Include stack trace only in development
  if (process.env.NODE_ENV === "development") {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = errorHandler;