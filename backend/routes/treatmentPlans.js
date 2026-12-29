const express = require("express");
const { z } = require("zod");

const db = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const planSchema = z.object({
    patientId: z.coerce.number().int().positive(),

    title: z.string().trim().min(2).max(200),

    description: z.string().max(5000).optional(),

    planType: z.enum([
        "daily",
        "weekly",
        "monthly",
        "custom"
    ]),

    startDate: z.iso.date(),
    endDate: z.iso.date(),

    doctorNotes: z.string().max(10000).optional()
});

router.post("/", requireAuth("doctor"), async (req, res) => {
    try {
        const validation = planSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid treatment plan details."
            });
        }

        const plan = validation.data;
        const doctorId = req.user.id;

        if (plan.endDate < plan.startDate) {
            return res.status(400).json({
                success: false,
                message: "End date cannot be before start date."
            });
        }

        // Verify patient belongs to the logged-in doctor
        const [patients] = await db.execute(
            `SELECT id FROM patients
             WHERE id = ?
             AND doctor_id = ?
             AND is_active = TRUE`,
            [plan.patientId, doctorId]
        );

        if (patients.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Patient not found."
            });
        }

        // Create treatment plan
        const [result] = await db.execute(
            `INSERT INTO treatment_plans (
                doctor_id,
                patient_id,
                title,
                description,
                plan_type,
                start_date,
                end_date,
                status,
                doctor_notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                doctorId,
                plan.patientId,
                plan.title,
                plan.description || null,
                plan.planType,
                plan.startDate,
                plan.endDate,
                "draft",
                plan.doctorNotes || null
            ]
        );

        res.set("Cache-Control", "no-store");

        return res.status(201).json({
            success: true,
            message: "Treatment plan created successfully.",
            treatmentPlan: {
                id: result.insertId,
                patientId: plan.patientId,
                title: plan.title,
                planType: plan.planType,
                startDate: plan.startDate,
                endDate: plan.endDate,
                status: "draft"
            }
        });

    } catch (error) {
        console.error(
            "Treatment plan error:",
            error.code || error.name
        );

        return res.status(500).json({
            success: false,
            message: "Unable to create treatment plan."
        });
    }
});

const assignmentSchema = z.object({
    exerciseId: z.number().int().positive(),

    startDate: z.iso.date(),
    endDate: z.iso.date(),

    sets: z.number().int().min(1).max(100),

    reps: z.number().int().min(1).max(500).optional(),

    durationSeconds: z.number()
        .int().min(1).max(7200).optional(),

    restSeconds: z.number()
        .int().min(0).max(3600).default(0),

    sessionsPerDay: z.number()
        .int().min(1).max(10).default(1),

    doctorInstructions: z.string()
        .max(5000).optional()

}).refine(
    data => data.reps !== undefined ||
            data.durationSeconds !== undefined,
    {
        message: "Reps or duration is required."
    }
);

router.post(
    "/:id/assignments",
    requireAuth("doctor"),
    async (req, res) => {

        let connection;

        try {
            const validation =
                assignmentSchema.safeParse(req.body);

            if (!validation.success) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid assignment details."
                });
            }

            const data = validation.data;
            const planId = req.params.id;
            const doctorId = req.user.id;

            if (!/^[1-9][0-9]*$/.test(planId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid plan ID."
                });
            }

            if (data.endDate < data.startDate) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid assignment dates."
                });
            }

            connection = await db.getConnection();
            await connection.beginTransaction();

            // Verify treatment plan ownership
            const [plans] = await connection.execute(
                `SELECT tp.id, tp.status,
                    DATE_FORMAT(tp.start_date, '%Y-%m-%d')
                        AS startDate,
                    DATE_FORMAT(tp.end_date, '%Y-%m-%d')
                        AS endDate
                 FROM treatment_plans tp
                 JOIN patients p ON p.id = tp.patient_id
                 WHERE tp.id = ?
                 AND tp.doctor_id = ?
                 AND p.doctor_id = ?
                 AND p.is_active = TRUE
                 FOR UPDATE`,
                [planId, doctorId, doctorId]
            );

            if (plans.length === 0) {
                await connection.rollback();

                return res.status(404).json({
                    success: false,
                    message: "Treatment plan not found."
                });
            }

            const plan = plans[0];

            if (!["draft", "active"].includes(plan.status)) {
                await connection.rollback();

                return res.status(409).json({
                    success: false,
                    message: "Plan cannot be modified."
                });
            }

            if (
                data.startDate < plan.startDate ||
                data.endDate > plan.endDate
            ) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "Dates must be within treatment plan."
                });
            }

            // Verify exercise belongs to doctor
            const [exercises] = await connection.execute(
                `SELECT id, title FROM exercises
                 WHERE id = ?
                 AND doctor_id = ?
                 AND is_active = TRUE
                 AND processing_status = 'ready'`,
                [data.exerciseId, doctorId]
            );

            if (exercises.length === 0) {
                await connection.rollback();

                return res.status(404).json({
                    success: false,
                    message: "Exercise not available."
                });
            }

            const start = new Date(
                data.startDate + "T00:00:00Z"
            );

            const end = new Date(
                data.endDate + "T00:00:00Z"
            );

            const totalDays =
                Math.round((end - start) / 86400000) + 1;

            if (totalDays < 1 || totalDays > 366) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "Maximum 366 days allowed."
                });
            }

            // Prevent duplicate assignments
            const [existing] = await connection.execute(
                `SELECT id FROM exercise_assignments
                 WHERE treatment_plan_id = ?
                 AND exercise_id = ?
                 AND scheduled_date BETWEEN ? AND ?
                 AND status = 'assigned'
                 LIMIT 1`,
                [
                    planId,
                    data.exerciseId,
                    data.startDate,
                    data.endDate
                ]
            );

            if (existing.length > 0) {
                await connection.rollback();

                return res.status(409).json({
                    success: false,
                    message: "Exercise already assigned for selected dates."
                });
            }

            // Create daily exercise records
            for (
                let day = new Date(start);
                day <= end;
                day.setUTCDate(day.getUTCDate() + 1)
            ) {
                const scheduledDate =
                    day.toISOString().slice(0, 10);

                await connection.execute(
                    `INSERT INTO exercise_assignments (
                        treatment_plan_id,
                        exercise_id,
                        scheduled_date,
                        sets,
                        reps,
                        duration_seconds,
                        rest_seconds,
                        sessions_per_day,
                        doctor_instructions
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        planId,
                        data.exerciseId,
                        scheduledDate,
                        data.sets,
                        data.reps ?? null,
                        data.durationSeconds ?? null,
                        data.restSeconds,
                        data.sessionsPerDay,
                        data.doctorInstructions || null
                    ]
                );
            }

            await connection.commit();

            return res.status(201).json({
                success: true,
                message: "Exercise assigned successfully.",
                exercise: exercises[0].title,
                totalDays,
                assignmentsCreated: totalDays,
                sets: data.sets,
                reps: data.reps ?? null,
                durationSeconds: data.durationSeconds ?? null,
                restSeconds: data.restSeconds,
                sessionsPerDay: data.sessionsPerDay
            });

        } catch (error) {

            if (connection) {
                await connection.rollback().catch(() => {});
            }

            console.error(
                "Exercise assignment error:",
                error.code || error.name
            );

            return res.status(500).json({
                success: false,
                message: "Unable to assign exercise."
            });

        } finally {
            if (connection) {
                connection.release();
            }
        }
    }
);

// Publish treatment plan
router.post(
    "/:id/publish",
    requireAuth("doctor"),
    async (req, res) => {

        let connection;

        try {
            const planId = req.params.id;
            const doctorId = req.user.id;

            if (!/^[1-9][0-9]*$/.test(planId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid treatment plan ID."
                });
            }

            connection = await db.getConnection();
            await connection.beginTransaction();

            const [plans] = await connection.execute(
                `SELECT tp.id, tp.patient_id,
                        tp.title, tp.status
                 FROM treatment_plans tp
                 JOIN patients p ON p.id = tp.patient_id
                 WHERE tp.id = ?
                 AND tp.doctor_id = ?
                 AND p.doctor_id = ?
                 AND p.is_active = TRUE
                 FOR UPDATE`,
                [planId, doctorId, doctorId]
            );

            if (plans.length === 0) {
                await connection.rollback();

                return res.status(404).json({
                    success: false,
                    message: "Treatment plan not found."
                });
            }

            const plan = plans[0];

            if (plan.status !== "draft") {
                await connection.rollback();

                return res.status(409).json({
                    success: false,
                    message: "Only draft plans can be published."
                });
            }

            const [assignments] = await connection.execute(
                `SELECT COUNT(*) AS total
                 FROM exercise_assignments
                 WHERE treatment_plan_id = ?
                 AND status = 'assigned'`,
                [planId]
            );

            if (Number(assignments[0].total) === 0) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "Add exercises before publishing."
                });
            }

            await connection.execute(
                `UPDATE treatment_plans
                 SET status = 'active'
                 WHERE id = ?`,
                [planId]
            );

            // Create patient notification
            await connection.execute(
                `INSERT INTO notifications (
                    patient_id,
                    title,
                    message,
                    notification_type
                ) VALUES (?, ?, ?, ?)`,
                [
                    plan.patient_id,
                    "New Treatment Plan",
                    `Your doctor has published: ${plan.title}`,
                    "exercise_assigned"
                ]
            );

            await connection.commit();

            return res.json({
                success: true,
                message: "Treatment plan published successfully.",
                treatmentPlanId: Number(planId),
                status: "active",
                totalAssignments: Number(
                    assignments[0].total
                ),
                notificationCreated: true
            });

        } catch (error) {

            if (connection) {
                await connection.rollback().catch(() => {});
            }

            console.error(
                "Publish plan error:",
                error.code || error.name
            );

            return res.status(500).json({
                success: false,
                message: "Unable to publish treatment plan."
            });

        } finally {
            if (connection) {
                connection.release();
            }
        }
    }
);


// ==========================================
// LIST TREATMENT PLANS
// ==========================================

router.get("/", requireAuth("doctor"), async (req, res) => {
    try {
        const doctorId = req.user.id;
        const patientId = req.query.patientId;

        let sql = `
            SELECT
                tp.id,
                tp.patient_id AS patientId,
                p.full_name AS patientName,
                tp.title,
                tp.description,
                tp.plan_type AS planType,
                DATE_FORMAT(tp.start_date, '%Y-%m-%d') AS startDate,
                DATE_FORMAT(tp.end_date, '%Y-%m-%d') AS endDate,
                tp.status,
                tp.doctor_notes AS doctorNotes,
                (
                    SELECT COUNT(*)
                    FROM exercise_assignments ea
                    WHERE ea.treatment_plan_id = tp.id
                    AND ea.status = 'assigned'
                ) AS totalAssignments
            FROM treatment_plans tp
            JOIN patients p ON p.id = tp.patient_id
            WHERE tp.doctor_id = ?
            AND p.doctor_id = ?
            AND p.is_active = TRUE
        `;

        const params = [doctorId, doctorId];

        if (patientId !== undefined) {
            if (!/^[1-9][0-9]*$/.test(String(patientId))) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid patient ID."
                });
            }

            sql += " AND tp.patient_id = ?";
            params.push(patientId);
        }

        sql += " ORDER BY tp.id DESC";

        const [plans] = await db.execute(sql, params);

        res.set("Cache-Control", "no-store");

        return res.json({
            success: true,
            total: plans.length,
            treatmentPlans: plans
        });

    } catch (error) {
        console.error("Plan list error:", error.code || error.name);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch treatment plans."
        });
    }
});

// ==========================================
// GET SINGLE PLAN WITH ASSIGNED EXERCISES
// ==========================================

router.get("/:id", requireAuth("doctor"), async (req, res) => {
    try {
        const planId = req.params.id;
        const doctorId = req.user.id;

        if (!/^[1-9][0-9]*$/.test(planId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID."
            });
        }

        const [plans] = await db.execute(
            `SELECT
                tp.id,
                tp.patient_id AS patientId,
                p.full_name AS patientName,
                tp.title,
                tp.description,
                tp.plan_type AS planType,
                DATE_FORMAT(tp.start_date, '%Y-%m-%d') AS startDate,
                DATE_FORMAT(tp.end_date, '%Y-%m-%d') AS endDate,
                tp.status,
                tp.doctor_notes AS doctorNotes
             FROM treatment_plans tp
             JOIN patients p ON p.id = tp.patient_id
             WHERE tp.id = ?
             AND tp.doctor_id = ?
             AND p.doctor_id = ?
             AND p.is_active = TRUE`,
            [planId, doctorId, doctorId]
        );

        if (!plans.length) {
            return res.status(404).json({
                success: false,
                message: "Treatment plan not found."
            });
        }

        const [assignments] = await db.execute(
            `SELECT
                ea.id AS assignmentId,
                ea.exercise_id AS exerciseId,
                e.title AS exerciseTitle,
                DATE_FORMAT(ea.scheduled_date, '%Y-%m-%d') AS scheduledDate,
                ea.sets,
                ea.reps,
                ea.duration_seconds AS durationSeconds,
                ea.rest_seconds AS restSeconds,
                ea.sessions_per_day AS sessionsPerDay,
                ea.doctor_instructions AS doctorInstructions,
                ea.status,
                (
                    SELECT COUNT(*)
                    FROM exercise_progress ep
                    WHERE ep.assignment_id = ea.id
                    AND ep.status = 'completed'
                ) AS completedSessions
             FROM exercise_assignments ea
             JOIN exercises e ON e.id = ea.exercise_id
             JOIN treatment_plans tp ON tp.id = ea.treatment_plan_id
             JOIN patients p ON p.id = tp.patient_id
             WHERE ea.treatment_plan_id = ?
             AND e.doctor_id = ?
             AND tp.doctor_id = ?
             AND p.doctor_id = ?
             AND p.is_active = TRUE
             ORDER BY ea.scheduled_date, ea.display_order, ea.id`,
            [planId, doctorId, doctorId, doctorId]
        );

        res.set("Cache-Control", "no-store");

        return res.json({
            success: true,
            treatmentPlan: plans[0],
            assignments
        });

    } catch (error) {
        console.error("Plan details error:", error.code || error.name);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch treatment plan."
        });
    }
});

// ==========================================
// UPDATE TREATMENT PLAN DETAILS
// ==========================================

const planUpdateSchema = z.object({
    title: z.string().trim().min(2).max(200).optional(),
    description: z.string().max(5000).optional(),
    doctorNotes: z.string().max(10000).optional(),
    endDate: z.iso.date().optional()
}).strict().refine(data => Object.keys(data).length > 0);

router.patch("/:id", requireAuth("doctor"), async (req, res) => {
    let connection;

    try {
        const planId = req.params.id;
        const doctorId = req.user.id;

        if (!/^[1-9][0-9]*$/.test(planId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan ID."
            });
        }

        const validation = planUpdateSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid update details."
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [plans] = await connection.execute(
            `SELECT tp.id, tp.status, tp.patient_id,
                DATE_FORMAT(tp.start_date, '%Y-%m-%d') AS startDate
             FROM treatment_plans tp
             JOIN patients p ON p.id = tp.patient_id
             WHERE tp.id = ?
             AND tp.doctor_id = ?
             AND p.doctor_id = ?
             AND p.is_active = TRUE
             FOR UPDATE`,
            [planId, doctorId, doctorId]
        );

        if (!plans.length) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Treatment plan not found."
            });
        }

        const plan = plans[0];

        if (!["draft", "active"].includes(plan.status)) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: "Plan cannot be modified."
            });
        }

        const data = validation.data;

        if (data.endDate) {
            if (data.endDate < plan.startDate) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "Invalid end date."
                });
            }

            const [outside] = await connection.execute(
                `SELECT id FROM exercise_assignments
                 WHERE treatment_plan_id = ?
                 AND scheduled_date > ?
                 AND status = 'assigned'
                 LIMIT 1`,
                [planId, data.endDate]
            );

            if (outside.length) {
                await connection.rollback();

                return res.status(409).json({
                    success: false,
                    message: "Remove affected assignments before shortening plan."
                });
            }
        }

        const fields = [];
        const values = [];

        const columns = {
            title: "title",
            description: "description",
            doctorNotes: "doctor_notes",
            endDate: "end_date"
        };

        for (const key of Object.keys(data)) {
            fields.push(columns[key] + " = ?");
            values.push(data[key]);
        }

        values.push(planId, doctorId);

        await connection.execute(
            `UPDATE treatment_plans
             SET ${fields.join(", ")}
             WHERE id = ? AND doctor_id = ?`,
            values
        );

        if (plan.status === "active") {
            await connection.execute(
                `INSERT INTO notifications
                 (patient_id, title, message, notification_type)
                 VALUES (?, ?, ?, 'plan_updated')`,
                [
                    plan.patient_id,
                    "Treatment Plan Updated",
                    "Your doctor updated your treatment plan."
                ]
            );
        }

        await connection.commit();

        return res.json({
            success: true,
            message: "Treatment plan updated successfully."
        });

    } catch (error) {
        if (connection) {
            await connection.rollback().catch(() => {});
        }

        console.error("Plan update error:", error.code || error.name);

        return res.status(500).json({
            success: false,
            message: "Unable to update treatment plan."
        });

    } finally {
        if (connection) connection.release();
    }
});

// ==========================================
// REMOVE ASSIGNMENT WITHOUT DELETING HISTORY
// ==========================================

router.delete(
    "/:id/assignments/:assignmentId",
    requireAuth("doctor"),
    async (req, res) => {
        let connection;

        try {
            const doctorId = req.user.id;
            const planId = req.params.id;
            const assignmentId = req.params.assignmentId;

            if (
                !/^[1-9][0-9]*$/.test(planId) ||
                !/^[1-9][0-9]*$/.test(assignmentId)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid ID."
                });
            }

            connection = await db.getConnection();
            await connection.beginTransaction();

            const [plans] = await connection.execute(
                `SELECT tp.id, tp.status, tp.patient_id
                 FROM treatment_plans tp
                 JOIN patients p ON p.id = tp.patient_id
                 WHERE tp.id = ?
                 AND tp.doctor_id = ?
                 AND p.doctor_id = ?
                 AND p.is_active = TRUE
                 FOR UPDATE`,
                [planId, doctorId, doctorId]
            );

            if (!plans.length) {
                await connection.rollback();

                return res.status(404).json({
                    success: false,
                    message: "Treatment plan not found."
                });
            }

            if (!["draft", "active"].includes(plans[0].status)) {
                await connection.rollback();

                return res.status(409).json({
                    success: false,
                    message: "Plan cannot be modified."
                });
            }

            const [assignments] = await connection.execute(
                `SELECT ea.id, ea.status
                 FROM exercise_assignments ea
                 JOIN exercises e ON e.id = ea.exercise_id
                 WHERE ea.id = ?
                 AND ea.treatment_plan_id = ?
                 AND e.doctor_id = ?
                 FOR UPDATE`,
                [assignmentId, planId, doctorId]
            );

            if (!assignments.length) {
                await connection.rollback();

                return res.status(404).json({
                    success: false,
                    message: "Assignment not found."
                });
            }

            if (assignments[0].status === "removed") {
                await connection.rollback();

                return res.json({
                    success: true,
                    alreadyRemoved: true
                });
            }

            const [completed] = await connection.execute(
                `SELECT id FROM exercise_progress
                 WHERE assignment_id = ?
                 AND status IN ('completed', 'in_progress')
                 LIMIT 1`,
                [assignmentId]
            );

            if (completed.length) {
                await connection.rollback();

                return res.status(409).json({
                    success: false,
                    message: "Completed or ongoing exercises cannot be removed."
                });
            }

            await connection.execute(
                `UPDATE exercise_assignments
                 SET status = 'removed', removed_at = NOW()
                 WHERE id = ? AND treatment_plan_id = ?`,
                [assignmentId, planId]
            );

            if (plans[0].status === "active") {
                await connection.execute(
                    `INSERT INTO notifications
                     (patient_id, title, message, notification_type)
                     VALUES (?, ?, ?, 'plan_updated')`,
                    [
                        plans[0].patient_id,
                        "Exercise Schedule Updated",
                        "Your doctor removed an assigned exercise."
                    ]
                );
            }

            await connection.commit();

            return res.json({
                success: true,
                message: "Exercise removed from treatment plan."
            });

        } catch (error) {
            if (connection) {
                await connection.rollback().catch(() => {});
            }

            console.error("Remove assignment error:", error.code || error.name);

            return res.status(500).json({
                success: false,
                message: "Unable to remove assignment."
            });

        } finally {
            if (connection) connection.release();
        }
    }
);

module.exports = router;
