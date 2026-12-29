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
        message: "Too many login attempts. Try again later."
    }
});

const loginSchema = z.object({
    email: z.string().email().max(150),
    password: z.string().min(1).max(72)
});

router.post("/doctor/login", loginLimiter, async (req, res) => {
    try {
        const validation = loginSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid email or password format."
            });
        }

        const { email, password } = validation.data;

        if (Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({
                success: false,
                message: "Invalid password format."
            });
        }

        const [rows] = await db.execute(
            `SELECT id, full_name, email,
             password_hash, specialization, clinic_name
             FROM doctors
             WHERE email = ? AND is_active = TRUE
             LIMIT 1`,
            [email.trim().toLowerCase()]
        );

        if (rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const doctor = rows[0];

        const validPassword = await bcrypt.compare(
            password,
            doctor.password_hash
        );

        if (!validPassword) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const accessToken = jwt.sign(
            {
                sub: String(doctor.id),
                role: "doctor"
            },
            process.env.JWT_SECRET,
            {
                algorithm: "HS256",
                expiresIn: process.env.JWT_EXPIRES_IN || "15m"
            }
        );

        res.json({
            success: true,
            message: "Doctor login successful.",
            accessToken,
            doctor: {
                id: doctor.id,
                fullName: doctor.full_name,
                email: doctor.email,
                specialization: doctor.specialization,
                clinicName: doctor.clinic_name
            }
        });

    } catch (error) {
        console.error("Doctor login error:", error.message);

        res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
});

module.exports = router;