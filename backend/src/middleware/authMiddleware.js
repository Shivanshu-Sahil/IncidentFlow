const jwt = require("jsonwebtoken");

const authenticateToken = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        // Check whether the Authorization header exists.
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Authentication required. Please log in."
            });
        }

        // Extract the token after "Bearer ".
        const token = authHeader.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                message: "Authentication token missing."
            });
        }

        // Verify token signature and expiration.
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Attach authenticated user information to the request.
        req.user = {
            email: decoded.email
        };

        next();

    } catch (error) {

        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                message: "Session expired. Please log in again."
            });
        }

        if (error.name === "JsonWebTokenError") {
            return res.status(401).json({
                message: "Invalid authentication token."
            });
        }

        next(error);
    }
};

module.exports = authenticateToken;