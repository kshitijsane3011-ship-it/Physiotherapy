const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { z } = require("zod");

const db = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const patientSchema = z.object({
    fullName: z.string().trim().min(2).max(150),
    mobileNumber: z.string().regex(/^[6-9][0-9]{9}$/),
    email: z.string().email().max(150).optional(),
    dateOfBirth: z.iso.date().optional(),
    gender: z.string().max(30).optional(),
    diagnosis: z.string().max(5000).optional(),
    medicalHistory: z.string().max(10000).optional()
});

router.post("/", requireAuth("doctor"), async (req, res) => {
    try {
        const validation = patientSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid patient details."
            });
        }

        const patient = validation.data;
        const doctorId = req.user.id;

        const [existing] = await db.execute(
            "SELECT id FROM patients WHERE mobile_number = ?",
            [patient.mobileNumber]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Mobile number already registered."
            });
        }

        const patientCode =
            "PHY-" + crypto.randomBytes(8)
                .toString("hex").toUpperCase();

        const temporaryPassword =
            crypto.randomBytes(12).toString("base64url") + "A1!";

        const passwordHash = await bcrypt.hash(
            temporaryPassword,
            12
        );

        const [result] = await db.execute(
            `INSERT INTO patients (
                patient_code,
                doctor_id,
                full_name,
                mobile_number,
                email,
                password_hash,
                date_of_birth,
                gender,
                diagnosis,
                medical_history,
                must_change_password
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE)`,
            [
                patientCode,
                doctorId,
                patient.fullName,
                patient.mobileNumber,
                patient.email || null,
                passwordHash,
                patient.dateOfBirth || null,
                patient.gender || null,
                patient.diagnosis || null,
                patient.medicalHistory || null
            ]
        );

        res.set("Cache-Control", "no-store");

        return res.status(201).json({
            success: true,
            message: "Patient registered successfully.",
            patient: {
                id: result.insertId,
                patientCode,
                fullName: patient.fullName,
                mobileNumber: patient.mobileNumber,
                temporaryPassword,
                mustChangePassword: true
            }
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Registration conflict."
            });
        }

        console.error(
            "Patient registration error:",
            error.code || error.name
        );

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
});

// Get registered patients of logged-in doctor
router.get("/", requireAuth("doctor"), async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT
                id,
                patient_code AS patientCode,
                full_name AS fullName,
                mobile_number AS mobileNumber,
                email,
                date_of_birth AS dateOfBirth,
                gender,
                diagnosis,
                is_active AS isActive,
                created_at AS createdAt
             FROM patients
             WHERE doctor_id = ?
             AND is_active = TRUE
             ORDER BY created_at DESC`,
            [req.user.id]
        );

        res.set("Cache-Control", "no-store");

        return res.json({
            success: true,
            total: rows.length,
            patients: rows
        });

    } catch (error) {
        console.error(
            "Patient list error:",
            error.code || error.name
        );

        return res.status(500).json({
            success: false,
            message: "Unable to fetch patients."
        });
    }
});

module.exports = router;