
const express = require("express");
const { z } = require("zod");

const db = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const progressSchema = z.object({
    sessionNumber: z.number().int().min(1).max(100),
    completedSets: z.number().int().min(0).max(1000),
    completedReps: z.number().int().min(0).max(100000),
    actualDurationSeconds: z.number().int().min(0).max(86400),
    painLevel: z.number().int().min(0).max(10).optional(),
    patientFeedback: z.string().trim().max(1000).optional()
});

// ==========================================
// COMPLETE EXERCISE
// ==========================================

router.post(
    "/assignments/:id/complete",
    requireAuth("patient"),
    async (req, res) => {

        const assignmentId = Number(req.params.id);
        const patientId = req.user.id;

        if (
            !Number.isSafeInteger(assignmentId) ||
            assignmentId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignment ID."
            });
        }

        const validation = progressSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid progress information.",
                errors: validation.error.issues
            });
        }

        const data = validation.data;
        let connection;

        try {

            connection = await db.getConnection();
            await connection.beginTransaction();

            const [assignments] = await connection.execute(
                `SELECT
                    ea.id,
                    ea.sets,
                    ea.reps,
                    ea.sessions_per_day AS sessionsPerDay,
                    tp.doctor_id AS doctorId,
                    e.title AS exerciseTitle,
                    p.full_name AS patientName

                FROM exercise_assignments ea

                JOIN treatment_plans tp
                    ON tp.id = ea.treatment_plan_id

                JOIN patients p
                    ON p.id = tp.patient_id

                JOIN exercises e
                    ON e.id = ea.exercise_id

                WHERE ea.id = ?
                    AND tp.patient_id = ?
                    AND tp.doctor_id = p.doctor_id
                    AND e.doctor_id = tp.doctor_id
                    AND p.is_active = TRUE
                    AND p.must_change_password = FALSE
                    AND tp.status = 'active'
                    AND ea.status = 'assigned'
                    AND e.is_active = TRUE
                    AND e.processing_status = 'ready'
                    AND ea.scheduled_date BETWEEN
                        tp.start_date AND tp.end_date

                FOR UPDATE`,
                [assignmentId, patientId]
            );

            if (assignments.length === 0) {

                await connection.rollback();

                return res.status(404).json({
                    success: false,
                    message: "Assigned exercise not found."
                });
            }

            const assignment = assignments[0];

            if (
                data.sessionNumber > assignment.sessionsPerDay ||
                data.completedSets > assignment.sets ||
                (
                    assignment.reps !== null &&
                    data.completedReps >
                    assignment.reps * assignment.sets
                )
            ) {

                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "Progress exceeds assigned exercise limits."
                });
            }

            const [existing] = await connection.execute(
                `SELECT id, status
                 FROM exercise_progress
                 WHERE assignment_id = ?
                 AND session_number = ?
                 FOR UPDATE`,
                [assignmentId, data.sessionNumber]
            );

            if (
                existing.length > 0 &&
                existing[0].status === "completed"
            ) {

                await connection.rollback();

                return res.json({
                    success: true,
                    alreadyCompleted: true,
                    message: "Exercise already recorded as completed."
                });
            }

            if (existing.length > 0) {

                await connection.execute(
                    `UPDATE exercise_progress
                     SET status = 'completed',
                         completed_sets = ?,
                         completed_reps = ?,
                         actual_duration_seconds = ?,
                         pain_level = ?,
                         patient_feedback = ?,
                         completed_at = NOW()
                     WHERE id = ?`,
                    [
                        data.completedSets,
                        data.completedReps,
                        data.actualDurationSeconds,
                        data.painLevel ?? null,
                        data.patientFeedback ?? null,
                        existing[0].id
                    ]
                );

            } else {

                await connection.execute(
                    `INSERT INTO exercise_progress
                    (
                        assignment_id,
                        session_number,
                        status,
                        completed_sets,
                        completed_reps,
                        actual_duration_seconds,
                        pain_level,
                        patient_feedback,
                        completed_at
                    )
                    VALUES (?, ?, 'completed', ?, ?, ?, ?, ?, NOW())`,
                    [
                        assignmentId,
                        data.sessionNumber,
                        data.completedSets,
                        data.completedReps,
                        data.actualDurationSeconds,
                        data.painLevel ?? null,
                        data.patientFeedback ?? null
                    ]
                );
            }

            // Notify assigned doctor

            await connection.execute(
                `INSERT INTO notifications
                (
                    doctor_id,
                    title,
                    message,
                    notification_type
                )
                VALUES (?, ?, ?, 'exercise_completed')`,
                [
                    assignment.doctorId,
                    "Exercise Completed",
                    `${assignment.patientName} marked ${assignment.exerciseTitle} as completed.`
                ]
            );

            await connection.commit();

            return res.json({
                success: true,
                assignmentId,
                sessionNumber: data.sessionNumber,
                completedSets: data.completedSets,
                completedReps: data.completedReps,
                status: "completed",
                message: "Exercise progress saved successfully."
            });

        } catch (error) {

            if (connection) {
                await connection.rollback();
            }

            console.error(
                "Progress save error:",
                error.code || error.name
            );

            return res.status(500).json({
                success: false,
                message: "Unable to save exercise progress."
            });

        } finally {

            if (connection) {
                connection.release();
            }
        }
    }
);

module.exports = router;
