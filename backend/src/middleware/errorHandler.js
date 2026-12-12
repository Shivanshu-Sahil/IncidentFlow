const errorHandler = (err, req, res, next) => {

    console.error(err);

    let statusCode = err.statusCode || 500;

    // Mongoose validation error
    if (err.name === "ValidationError") {
        statusCode = 400;
    }

    // Mongoose invalid ObjectId error
    if (err.name === "CastError") {
        statusCode = 400;
    }

    const response = {
        message: err.message || "Internal Server Error"
    };

    // Include stack trace only in development
    if (process.env.NODE_ENV === "development") {
        response.stack = err.stack;
    }

    res.status(statusCode).json(response);
};

module.exports = errorHandler;