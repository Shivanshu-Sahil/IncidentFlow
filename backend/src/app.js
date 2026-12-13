const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const incidentRoutes = require("./routes/incidentRoutes");
const authRoutes = require("./routes/authRoutes");

const authenticateToken = require("./middleware/authMiddleware");

const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// Trust the first proxy hop (e.g., Render) so rate limiting uses client IP.
app.set("trust proxy", 1);

// Security headers
app.use(helmet());

// CORS configuration
const allowedOrigins = [
    "http://localhost:5173",
    process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error("Origin not allowed by CORS."));
    }
}));

// Parse JSON request bodies with a size limit
app.use(express.json({ limit: "100kb" }));

// Public health check
app.get("/health", (req, res) => {
    res.status(200).json({
        status: "ok"
    });
});

// Public authentication routes
app.use("/api/auth", authRoutes);

// Protected incident routes
app.use("/api/incidents", authenticateToken, incidentRoutes);

// 404 middleware
app.use(notFound);

// Error handler must be last
app.use(errorHandler);

module.exports = app;