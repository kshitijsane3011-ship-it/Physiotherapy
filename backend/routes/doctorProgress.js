
const express = require("express");
const { z } = require("zod");

const db = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// ==========================================
// DOCTOR - PATIENT PROGRESS AND HISTORY
// ==========================================

router.get(
    "/patients/:id/progress",
    requireAuth("doctor"),
    async (req, res) => {
        try {
            const doctorId = req.user.id;
            const patientId = Number(req.params.id);

            if (
                !Number.isSafeInteger(patientId) ||
                patientId <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid patient ID."
                });
            }

            const today = new Intl.DateTimeFormat("en-CA", {
                timeZone: "Asia/Kolkata",
                year: "numeric",
                month: "2-digit",
                day: "2-digit"
            }).format(new Date());

            const from = req.query.from || today;
            const to = req.query.to || today;

            if (
                !z.iso.date().safeParse(from).success ||
                !z.iso.date().safeParse(to).success ||
                from > to ||
                (Date.parse(to) - Date.parse(from)) /
                    86400000 > 365
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid date range."
                });
            }

            // Verify patient belongs to logged-in doctor

            const [patients] = await db.execute(
                `SELECT
                    id,
                    patient_code AS patientCode,
                    full_name AS fullName,
                    diagnosis

                FROM patients

                WHERE id = ?
                    AND doctor_id = ?
                    AND is_active = TRUE`,
                [patientId, doctorId]
            );

            if (patients.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Patient not found."
                });
            }

            // Fetch assigned exercises and completion counts

            const [assignments] = await db.execute(
                `SELECT
                    ea.id AS assignmentId,
                    e.title AS exerciseTitle,
                    tp.title AS planTitle,

                    DATE_FORMAT(
                        ea.scheduled_date, '%Y-%m-%d'
                    ) AS scheduledDate,

                    ea.sets,
                    ea.reps,
                    ea.duration_seconds AS durationSeconds,
                    ea.sessions_per_day AS sessionsPerDay,

                    (
                        SELECT COUNT(*)
                        FROM exercise_progress ep
                        WHERE ep.assignment_id = ea.id
                        AND ep.status = 'completed'
                    ) AS completedSessions

                FROM exercise_assignments ea

                JOIN treatment_plans tp
                    ON tp.id = ea.treatment_plan_id

                JOIN patients p
                    ON p.id = tp.patient_id

                JOIN exercises e
                    ON e.id = ea.exercise_id

                WHERE tp.patient_id = ?
                    AND tp.doctor_id = ?
                    AND p.doctor_id = ?
                    AND e.doctor_id = ?
                    AND ea.status = 'assigned'
                    AND tp.status IN ('active', 'completed')
                    AND ea.scheduled_date BETWEEN ? AND ?

                ORDER BY ea.scheduled_date, ea.display_order`,
                [
                    patientId,
                    doctorId,
                    doctorId,
                    doctorId,
                    from,
                    to
                ]
            );

            const exercises = assignments.map(item => ({
                ...item,
                completedSessions:
                    Number(item.completedSessions),

                isCompleted:
                    Number(item.completedSessions) >=
                    Number(item.sessionsPerDay)
            }));

            const totalExercises = exercises.length;

            const completedExercises = exercises.filter(
                item => item.isCompleted
            ).length;

            const pendingExercises =
                totalExercises - completedExercises;

            const completionPercentage = totalExercises
                ? Math.round(
                    completedExercises / totalExercises * 100
                )
                : 0;

            // Fetch detailed patient-reported exercise history

            const [history] = await db.execute(
                `SELECT
                    ep.id AS progressId,
                    ea.id AS assignmentId,
                    e.title AS exerciseTitle,
                    ep.session_number AS sessionNumber,
                    ep.status,

                    DATE_FORMAT(
                        ea.scheduled_date, '%Y-%m-%d'
                    ) AS scheduledDate,

                    ep.completed_sets AS completedSets,
                    ep.completed_reps AS completedReps,
                    ep.actual_duration_seconds AS actualDurationSeconds,
                    ep.pain_level AS painLevel,
                    ep.patient_feedback AS patientFeedback,
                    ep.completed_at AS completedAt

                FROM exercise_progress ep

                JOIN exercise_assignments ea
                    ON ea.id = ep.assignment_id

                JOIN treatment_plans tp
                    ON tp.id = ea.treatment_plan_id

                JOIN patients p
                    ON p.id = tp.patient_id

                JOIN exercises e
                    ON e.id = ea.exercise_id

                WHERE tp.patient_id = ?
                    AND tp.doctor_id = ?
                    AND p.doctor_id = ?
                    AND e.doctor_id = ?
                    AND ea.scheduled_date BETWEEN ? AND ?

                ORDER BY ep.completed_at DESC`,
                [
                    patientId,
                    doctorId,
                    doctorId,
                    doctorId,
                    from,
                    to
                ]
            );

            res.set("Cache-Control", "no-store");

            return res.json({
                success: true,
                patient: patients[0],
                from,
                to,

                summary: {
                    totalExercises,
                    completedExercises,
                    pendingExercises,
                    completionPercentage
                },

                exercises,
                history
            });

        } catch (error) {
            console.error(
                "Doctor progress error:",
                error.code || error.name
            );

            return res.status(500).json({
                success: false,
                message: "Unable to fetch patient progress."
            });
        }
    }
);

module.exports = router;
