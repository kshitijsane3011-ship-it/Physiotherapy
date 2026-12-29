require("dotenv").config();

const express = require("express");
const jwt = require("jsonwebtoken");
const db = require("../db");
const crypto = require("crypto");

let bcrypt;

try {
    bcrypt = require("bcrypt");
} catch {
    bcrypt = require("bcryptjs");
}

const router = express.Router();

const secret = process.env.ADMIN_JWT_SECRET;

if (!secret || secret.length < 64) {
    throw new Error("Admin JWT secret is missing.");
}

router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

const attempts = new Map();

function loginLimit(req, res, next) {

    const key = req.ip;
    const now = Date.now();

    for (const [ip, entry] of attempts) {
        if (entry.until <= now) attempts.delete(ip);
    }

    let entry = attempts.get(key);

    if (!entry) {
        entry = { count: 0, until: now + 900000 };
        attempts.set(key, entry);
    }

    if (entry.count >= 10) {
        return res.status(429).json({
            message: "Too many login attempts. Try after 15 minutes."
        });
    }

    entry.count++;
    next();

}

function validPassword(value) {

    return typeof value === "string"
        && value.length >= 12
        && Buffer.byteLength(value, "utf8") <= 72;

}

function validEmail(value) {

    return typeof value === "string"
        && value.length <= 150
        && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

}

function wrap(handler) {

    return (req, res, next) => {

        Promise.resolve(handler(req, res, next))
            .catch(error => {

                if (error.code === "ER_DUP_ENTRY") {
                    return res.status(409).json({
                        message: "Email or mobile number already exists."
                    });
                }

                console.error("Admin API:", error.code || error.name);

                res.status(500).json({
                    message: "Internal server error."
                });

            });

    };

}

// ADMIN LOGIN

router.post("/login", loginLimit, wrap(async (req, res) => {

    const { email, password } = req.body || {};

    if (!validEmail(email) || !validPassword(password)) {
        return res.status(400).json({
            message: "Invalid login credentials."
        });
    }

    const [rows] = await db.execute(
        `SELECT id, full_name, email, password_hash, is_active
         FROM super_admins WHERE email = ?`,
        [email.trim().toLowerCase()]
    );

    const admin = rows[0];

    if (
        !admin ||
        !admin.is_active ||
        !(await bcrypt.compare(password, admin.password_hash))
    ) {
        return res.status(401).json({
            message: "Invalid login credentials."
        });
    }

    const token = jwt.sign(
        {
            role: "super_admin",
            adminId: String(admin.id)
        },
        secret,
        {
            algorithm: "HS256",
            expiresIn: "1h",
            issuer: "physioapp-admin",
            audience: "physioapp-admin-api",
            jwtid: crypto.randomUUID()
        }
    );

    await db.execute(
        "UPDATE super_admins SET last_login_at = NOW() WHERE id = ?",
        [admin.id]
    );

    attempts.delete(req.ip);

    res.json({
        token,
        admin: {
            id: admin.id,
            fullName: admin.full_name,
            email: admin.email
        }
    });

}));

// ADMIN AUTHORIZATION

router.use(wrap(async (req, res, next) => {

    const header = req.headers.authorization || "";

    if (!header.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Authentication required."
        });
    }

    let decoded;

    try {

        decoded = jwt.verify(header.slice(7), secret, {
            algorithms: ["HS256"],
            issuer: "physioapp-admin",
            audience: "physioapp-admin-api"
        });

    } catch {

        return res.status(401).json({
            message: "Invalid or expired session."
        });

    }

    if (decoded.role !== "super_admin") {
        return res.status(403).json({
            message: "Admin access required."
        });
    }

    const [rows] = await db.execute(
        "SELECT id FROM super_admins WHERE id = ? AND is_active = 1",
        [decoded.adminId]
    );

    if (!rows.length) {
        return res.status(403).json({
            message: "Admin account unavailable."
        });
    }

    req.adminId = decoded.adminId;

    next();

}));

// DASHBOARD STATISTICS

router.get("/dashboard", wrap(async (req, res) => {

    const [rows] = await db.execute(`
        SELECT
          (SELECT COUNT(*) FROM doctors) AS totalDoctors,
          (SELECT COUNT(*) FROM doctors WHERE is_active = 1)
            AS activeDoctors,
          (SELECT COUNT(*) FROM doctors WHERE is_active = 0)
            AS inactiveDoctors,
          (SELECT COUNT(*) FROM patients) AS totalPatients,
          (SELECT COUNT(*) FROM exercises) AS totalExercises
    `);

    res.json(rows[0]);

}));

// DOCTOR DIRECTORY

router.get("/doctors", wrap(async (req, res) => {

    const [rows] = await db.execute(`
        SELECT
          d.id,
          d.full_name AS fullName,
          d.email,
          d.mobile_number AS mobileNumber,
          d.specialization,
          d.qualification,
          d.clinic_name AS clinicName,
          d.is_active AS isActive,
          d.created_at AS createdAt,
          (
            SELECT COUNT(*)
            FROM patients p
            WHERE p.doctor_id = d.id
          ) AS patientCount
        FROM doctors d
        ORDER BY d.id DESC
    `);

    res.json(rows);

}));

// CREATE DOCTOR

router.post("/doctors", wrap(async (req, res) => {

    const {
        fullName,
        email,
        password,
        mobileNumber,
        specialization,
        qualification,
        clinicName
    } = req.body || {};

    if (
        typeof fullName !== "string" ||
        !fullName.trim() ||
        fullName.length > 150 ||
        !validEmail(email) ||
        !validPassword(password)
    ) {
        return res.status(400).json({
            message: "Valid name, email and password are required."
        });
    }

    const optionalFields = [
        [mobileNumber, 20],
        [specialization, 150],
        [qualification, 150],
        [clinicName, 200]
    ];

    if (optionalFields.some(([v, max]) =>
        v != null && (typeof v !== "string" || v.length > max)
    )) {
        return res.status(400).json({
            message: "Invalid doctor profile fields."
        });
    }

    const hash = await bcrypt.hash(password, 12);

    const [result] = await db.execute(`
        INSERT INTO doctors
        (
          full_name, email, mobile_number,
          password_hash, specialization,
          qualification, clinic_name, is_active
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `, [
        fullName.trim(),
        email.trim().toLowerCase(),
        mobileNumber?.trim() || null,
        hash,
        specialization?.trim() || null,
        qualification?.trim() || null,
        clinicName?.trim() || null
    ]);

    res.status(201).json({
        message: "Doctor account created.",
        id: result.insertId
    });

}));

// ACTIVATE OR DEACTIVATE DOCTOR

router.patch("/doctors/:id/status", wrap(async (req, res) => {

    const { isActive } = req.body || {};

    if (
        !/^[1-9]\d*$/.test(req.params.id) ||
        typeof isActive !== "boolean"
    ) {
        return res.status(400).json({
            message: "Invalid request."
        });
    }

    const [result] = await db.execute(
        "UPDATE doctors SET is_active = ? WHERE id = ?",
        [isActive ? 1 : 0, req.params.id]
    );

    if (!result.affectedRows) {
        return res.status(404).json({
            message: "Doctor not found."
        });
    }

    res.json({
        message: isActive
            ? "Doctor activated."
            : "Doctor deactivated."
    });

}));

// RESET DOCTOR PASSWORD

router.patch("/doctors/:id/password", wrap(async (req, res) => {

    const { password } = req.body || {};

    if (
        !/^[1-9]\d*$/.test(req.params.id) ||
        !validPassword(password)
    ) {
        return res.status(400).json({
            message: "Password must be at least 12 characters and at most 72 bytes."
        });
    }

    const hash = await bcrypt.hash(password, 12);

    const [result] = await db.execute(
        "UPDATE doctors SET password_hash = ? WHERE id = ?",
        [hash, req.params.id]
    );

    if (!result.affectedRows) {
        return res.status(404).json({
            message: "Doctor not found."
        });
    }

    res.json({
        message: "Doctor password updated."
    });

}));

module.exports = router;
