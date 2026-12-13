const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// @desc    Authenticate administrator
// @route   POST /api/auth/login
// @access  Public

const login = async (req, res, next) => {
    try {
        const { email, password } = req.body || {};

        // Validate required fields.
        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "Please provide a valid email and password."
            });
        }

        const adminEmail = process.env.ADMIN_EMAIL;
        const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH;

        // Ensure administrator credentials are configured.
        if (
            !adminEmail ||
            !adminPasswordHash ||
            !process.env.JWT_SECRET
        ) {
            return res.status(500).json({
                message: "Authentication is not configured."
            });
        }

        // Verify administrator email.
        if (email.trim().toLowerCase() !== adminEmail.trim().toLowerCase()) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        // Compare entered password against stored bcrypt hash.
        const passwordMatches = await bcrypt.compare(
            password,
            adminPasswordHash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        // Generate JWT.
        const token = jwt.sign(
            { email: adminEmail },
            process.env.JWT_SECRET,
            {
                algorithm: "HS256",
                expiresIn: process.env.JWT_EXPIRES_IN || "1d"
            }
        );

        res.status(200).json({
            message: "Login successful.",
            token,
            user: {
                email: adminEmail
            }
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    login
};