const errorHandler = (err, req, res, next) => {

    let statusCode = err.statusCode || 500;
    let message = err.message || "Internal Server Error";

    // Malformed JSON
    if (err.type === "entity.parse.failed") {
        statusCode = 400;
        message = "Invalid JSON request body.";
    }

    // Request body too large
    if (err.type === "entity.too.large") {
        statusCode = 413;
        message = "Request body too large.";
    }

    // Mongoose validation error
    if (err.name === "ValidationError") {
        statusCode = 400;
    }

    // Mongoose invalid ObjectId error
    if (err.name === "CastError") {
        statusCode = 400;
    }

    // CORS rejection
    if (err.message === "Origin not allowed by CORS.") {
        statusCode = 403;
        message = "Origin not allowed.";
    }

    // Log unexpected server errors only
    if (statusCode >= 500) {
        console.error(err);
    }

    const isProduction = process.env.NODE_ENV === "production";

    // Never expose internal server errors in production.
    if (isProduction && statusCode >= 500) {
        message = "Internal Server Error";
    }

    const response = { message };

    // Stack traces are development-only.
    if (!isProduction && process.env.NODE_ENV === "development") {
        response.stack = err.stack;
    }

    res.status(statusCode).json(response);
};

module.exports = errorHandler;