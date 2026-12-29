const jwt = require("jsonwebtoken");
const db = require("../db");

function requireAuth(allowedRole) {
    return async (req, res, next) => {
        try {
            const header = req.headers.authorization;

            if (!header || !header.startsWith("Bearer ")) {
                return res.status(401).json({
                    success: false,
                    message: "Authentication required."
                });
            }

            const token = header.slice(7);

            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET,
                { algorithms: ["HS256"] }
            );

            if (decoded.role !== allowedRole) {
                return res.status(403).json({
                    success: false,
                    message: "Access denied."
                });
            }

            const table = allowedRole === "doctor"
                ? "doctors"
                : "patients";

            const [rows] = await db.execute(
                `SELECT id FROM ${table}
                 WHERE id = ? AND is_active = TRUE`,
                [decoded.sub]
            );

            if (rows.length === 0) {
                return res.status(401).json({
                    success: false,
                    message: "Account unavailable."
                });
            }

            req.user = {
                id: decoded.sub,
                role: decoded.role
            };

            next();

        } catch (error) {
            if (
                error.name === "JsonWebTokenError" ||
                error.name === "TokenExpiredError" ||
                error.name === "NotBeforeError"
            ) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid or expired session."
                });
            }

            console.error("Authentication error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Internal server error."
            });
        }
    };
}

module.exports = { requireAuth };