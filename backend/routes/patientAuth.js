const {
    createPatientRefreshToken
} = require("../services/refreshTokenService");

const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { rateLimit } = require("express-rate-limit");
const { z } = require("zod");
const db = require("../db");

const router = express.Router();

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many login attempts."
    }
});

const loginSchema = z.object({
    mobileNumber: z.string().regex(/^[6-9][0-9]{9}$/),
    password: z.string().min(1).max(72)
});

router.post("/patient/login", loginLimiter, async (req, res) => {
    try {
        const validation = loginSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid login details."
            });
        }

        const { mobileNumber, password } = validation.data;

        if (Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({
                success: false,
                message: "Invalid password format."
            });
        }

        const [rows] = await db.execute(
            `SELECT id, patient_code, full_name,
             mobile_number, password_hash,
             must_change_password
             FROM patients
             WHERE mobile_number = ?
             AND is_active = TRUE
             LIMIT 1`,
            [mobileNumber]
        );

        if (rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid mobile number or password."
            });
        }

        const patient = rows[0];

        const validPassword = await bcrypt.compare(
            password,
            patient.password_hash
        );

        if (!validPassword) {
            return res.status(401).json({
                success: false,
                message: "Invalid mobile number or password."
            });
        }

        const mustChangePassword =
            Boolean(patient.must_change_password);

        const accessToken = jwt.sign(
            {
                sub: String(patient.id),
                role: mustChangePassword
                    ? "patient_password_change"
                    : "patient"
            },
            process.env.JWT_SECRET,
            {
                algorithm: "HS256",
                expiresIn: mustChangePassword
                    ? "5m"
                    : (process.env.JWT_EXPIRES_IN || "15m")
            }
        );

        let refreshSession = null;

        if (!mustChangePassword) {
            refreshSession = await createPatientRefreshToken(
                patient.id
            );
        }

        res.set("Cache-Control", "no-store");

        return res.json({
            success: true,
            message: "Patient login successful.",
            accessToken,
            refreshToken: refreshSession?.refreshToken || null,
            refreshTokenExpiresInDays: refreshSession?.expiresInDays || null,
            mustChangePassword,
            patient: {
                id: patient.id,
                patientCode: patient.patient_code,
                fullName: patient.full_name,
                mobileNumber: patient.mobile_number
            }
        });

    } catch (error) {
        console.error(
            "Patient login error:",
            error.code || error.name
        );

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
});

const { requireAuth } = require("../middleware/auth");

const changePasswordSchema = z.object({
    currentPassword: z.string().min(1).max(72),
    newPassword: z.string()
        .min(8)
        .max(72)
        .regex(/[A-Z]/)
        .regex(/[a-z]/)
        .regex(/[0-9]/)
        .regex(/[^A-Za-z0-9]/)
});

router.post(
    "/patient/change-password",
    loginLimiter,
    requireAuth("patient_password_change"),
    async (req, res) => {
        try {
            const validation =
                changePasswordSchema.safeParse(req.body);

            if (!validation.success) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid password format."
                });
            }

            const { currentPassword, newPassword } =
                validation.data;

            if (
                Buffer.byteLength(newPassword, "utf8") > 72 ||
                Buffer.byteLength(currentPassword, "utf8") > 72 ||
                currentPassword === newPassword
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Choose a valid new password."
                });
            }

            const [rows] = await db.execute(
                `SELECT id, password_hash
                 FROM patients
                 WHERE id = ?
                 AND is_active = TRUE
                 AND must_change_password = TRUE`,
                [req.user.id]
            );

            if (rows.length === 0) {
                return res.status(403).json({
                    success: false,
                    message: "Password change unavailable."
                });
            }

            const validPassword = await bcrypt.compare(
                currentPassword,
                rows[0].password_hash
            );

            if (!validPassword) {
                return res.status(401).json({
                    success: false,
                    message: "Incorrect current password."
                });
            }

            const newHash = await bcrypt.hash(
                newPassword,
                12
            );

            const [result] = await db.execute(
                `UPDATE patients
                 SET password_hash = ?,
                     must_change_password = FALSE
                 WHERE id = ?
                 AND is_active = TRUE
                 AND must_change_password = TRUE
                 AND password_hash = ?`,
                [
                    newHash,
                    req.user.id,
                    rows[0].password_hash
                ]
            );

            if (result.affectedRows !== 1) {
                return res.status(409).json({
                    success: false,
                    message: "Password already changed."
                });
            }

            return res.json({
                success: true,
                message: "Password changed successfully. Please login again.",
                mustChangePassword: false
            });

        } catch (error) {
            console.error(
                "Password change error:",
                error.code || error.name
            );

            return res.status(500).json({
                success: false,
                message: "Internal server error."
            });
        }
    }
);

const {
    generateRefreshToken,
    hashRefreshToken
} = require("../services/refreshTokenService");

const refreshSchema = z.object({
    refreshToken: z.string().regex(/^[a-f0-9]{96}$/)
});

const refreshLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many session renewal attempts."
    }
});

router.post(
    "/patient/refresh",
    refreshLimiter,
    async (req, res) => {

        res.set("Cache-Control", "no-store");

        const validation = refreshSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid refresh token."
            });
        }

        const tokenHash = hashRefreshToken(
            validation.data.refreshToken
        );

        let connection;

        try {
            connection = await db.getConnection();

            await connection.beginTransaction();

            const [rows] = await connection.execute(
                `SELECT
                    rt.id AS session_id,
                    rt.device_name,
                    p.id AS patient_id,
                    p.patient_code,
                    p.full_name,
                    p.mobile_number
                 FROM refresh_tokens rt
                 INNER JOIN patients p
                    ON p.id = rt.patient_id
                 WHERE rt.token_hash = ?
                 AND rt.revoked_at IS NULL
                 AND rt.expires_at > NOW()
                 AND p.is_active = TRUE
                 AND p.must_change_password = FALSE
                 FOR UPDATE`,
                [tokenHash]
            );

            if (rows.length !== 1) {

                await connection.rollback();

                return res.status(401).json({
                    success: false,
                    message: "Session expired. Please login again."
                });
            }

            const patient = rows[0];

            const newRefreshToken = generateRefreshToken();

            const newTokenHash = hashRefreshToken(
                newRefreshToken
            );

            const accessToken = jwt.sign(
                {
                    sub: String(patient.patient_id),
                    role: "patient"
                },
                process.env.JWT_SECRET,
                {
                    algorithm: "HS256",
                    expiresIn:
                        process.env.JWT_EXPIRES_IN || "15m"
                }
            );

            await connection.execute(
                `UPDATE refresh_tokens
                 SET revoked_at = NOW(),
                     last_used_at = NOW()
                 WHERE id = ?`,
                [patient.session_id]
            );

            await connection.execute(
                `INSERT INTO refresh_tokens (
                    patient_id,
                    token_hash,
                    device_name,
                    expires_at
                 )
                 VALUES (
                    ?, ?, ?,
                    DATE_ADD(NOW(), INTERVAL 30 DAY)
                 )`,
                [
                    patient.patient_id,
                    newTokenHash,
                    patient.device_name
                ]
            );

            await connection.commit();

            return res.json({
                success: true,
                message: "Session renewed.",
                accessToken,
                refreshToken: newRefreshToken,
                refreshTokenExpiresInDays: 30,
                mustChangePassword: false,
                patient: {
                    id: patient.patient_id,
                    patientCode: patient.patient_code,
                    fullName: patient.full_name,
                    mobileNumber: patient.mobile_number
                }
            });

        } catch (error) {

            if (connection) {
                await connection.rollback().catch(() => {});
            }

            console.error(
                "Patient refresh error:",
                error.code || error.name
            );

            return res.status(500).json({
                success: false,
                message: "Session renewal failed."
            });

        } finally {

            if (connection) {
                connection.release();
            }
        }
    }
);

const {
    revokePatientRefreshToken
} = require("../services/refreshTokenService");

router.post(
    "/patient/logout",
    refreshLimiter,
    async (req, res) => {

        res.set("Cache-Control", "no-store");

        const validation = refreshSchema.safeParse(req.body);

        if (!validation.success) {

            return res.status(400).json({
                success: false,
                message: "Invalid refresh token."
            });

        }

        try {

            await revokePatientRefreshToken(
                validation.data.refreshToken
            );

            return res.json({
                success: true,
                message: "Patient logged out successfully."
            });

        } catch (error) {

            console.error(
                "Patient logout error:",
                error.code || error.name
            );

            return res.status(500).json({
                success: false,
                message: "Logout failed."
            });

        }
    }
);

module.exports = router;