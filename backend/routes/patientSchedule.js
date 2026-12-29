const mediaStorage = require("../services/mediaStorage");

const express = require("express");
const path = require("path");
const { z } = require("zod");

const db = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const storageRoot = path.resolve(__dirname, "../storage");

// ==========================================
// PATIENT DAILY EXERCISE SCHEDULE
// ==========================================

router.get(
    "/schedule",
    requireAuth("patient"),
    async (req, res) => {
        try {
            const patientId = req.user.id;

            const today = new Intl.DateTimeFormat("en-CA", {
                timeZone: "Asia/Kolkata",
                year: "numeric",
                month: "2-digit",
                day: "2-digit"
            }).format(new Date());

            const date = req.query.date || today;

            if (!z.iso.date().safeParse(date).success) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid schedule date."
                });
            }

            const [rows] = await db.execute(
                `SELECT
                    ea.id AS assignmentId,
                    tp.id AS treatmentPlanId,
                    tp.title AS planTitle,
                    e.id AS exerciseId,
                    e.title,
                    e.description,
                    e.instructions,
                    b.name AS bodyRegion,

                    DATE_FORMAT(
                        ea.scheduled_date, '%Y-%m-%d'
                    ) AS scheduledDate,

                    ea.sets,
                    ea.reps,
                    ea.duration_seconds AS durationSeconds,
                    ea.rest_seconds AS restSeconds,
                    ea.sessions_per_day AS sessionsPerDay,
                    ea.doctor_instructions AS doctorInstructions,
                    e.video_duration_seconds AS videoDurationSeconds,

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

                JOIN body_regions b
                    ON b.id = e.body_region_id

                WHERE tp.patient_id = ?
                    AND tp.doctor_id = p.doctor_id
                    AND e.doctor_id = tp.doctor_id
                    AND p.is_active = TRUE
                    AND p.must_change_password = FALSE
                    AND tp.status = 'active'
                    AND ea.status = 'assigned'
                    AND e.is_active = TRUE
                    AND e.processing_status = 'ready'
                    AND ea.scheduled_date = ?
                    AND ea.scheduled_date BETWEEN
                        tp.start_date AND tp.end_date

                ORDER BY ea.display_order, ea.id`,
                [patientId, date]
            );

            const exercises = rows.map(item => ({
                ...item,

                completedSessions:
                    Number(item.completedSessions),

                isCompleted:
                    Number(item.completedSessions) >=
                    Number(item.sessionsPerDay),

                videoUrl:
                    `/api/patient/assignments/${item.assignmentId}/video`,

                thumbnailUrl:
                    `/api/patient/assignments/${item.assignmentId}/thumbnail`
            }));

            const completed = exercises.filter(
                item => item.isCompleted
            ).length;

            res.set("Cache-Control", "no-store");

            return res.json({
                success: true,
                date,
                totalExercises: exercises.length,
                completedExercises: completed,

                completionPercentage: exercises.length
                    ? Math.round(
                        completed / exercises.length * 100
                    )
                    : 0,

                exercises
            });

        } catch (error) {
            console.error(
                "Patient schedule error:",
                error.code || error.name
            );

            return res.status(500).json({
                success: false,
                message: "Unable to fetch exercise schedule."
            });
        }
    }
);

// ==========================================
// SECURE PATIENT VIDEO AND THUMBNAIL ACCESS
// ==========================================

async function serveAssignedMedia(req, res, mediaType) {
    try {
        const patientId = req.user.id;
        const assignmentId = Number(req.params.id);

        if (
            !Number.isSafeInteger(assignmentId) ||
            assignmentId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignment ID."
            });
        }

        const [rows] = await db.execute(
            `SELECT
                e.video_storage_key AS videoKey,
                e.thumbnail_storage_key AS thumbnailKey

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

            LIMIT 1`,
            [assignmentId, patientId]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Assigned exercise not found."
            });
        }

        const isVideo = mediaType === "video";

        const storageKey = isVideo
            ? rows[0].videoKey
            : rows[0].thumbnailKey;

        const validPattern = isVideo
            ? /^videos\/[a-zA-Z0-9_-]+\.mp4$/
            : /^thumbnails\/[a-zA-Z0-9_-]+\.jpg$/;

        if (
            typeof storageKey !== "string" ||
            !validPattern.test(storageKey)
        ) {
            return res.status(404).json({
                success: false,
                message: "Media file not available."
            });
        }

        res.set({
            "Cache-Control": "private, no-store",
            "Content-Type": isVideo
                ? "video/mp4"
                : "image/jpeg",
            "X-Content-Type-Options": "nosniff"
        });

        if (mediaStorage.cloudEnabled) {
            return await mediaStorage.serveCloudMedia(
                req, res, storageKey
            );
        }

        return res.sendFile(
            storageKey,
            {
                root: storageRoot,
                acceptRanges: true,
                cacheControl: false,
                dotfiles: "deny"
            },
            (error) => {
                if (error) {
                    if (res.headersSent) {
                        return res.destroy(error);
                    }

                    return res.status(
                        error.status === 404
                            ? 404
                            : error.status === 416
                                ? 416
                                : 500
                    ).json({
                        success: false,
                        message: "Unable to load media."
                    });
                }
            }
        );

    } catch (error) {
        console.error(
            "Patient media error:",
            error.code || error.name
        );

        return res.status(500).json({
            success: false,
            message: "Unable to access exercise media."
        });
    }
}

// ==========================================
// PATIENT EXERCISE VIDEO API
// ==========================================

router.get(
    "/assignments/:id/video",
    requireAuth("patient"),
    (req, res) => {
        return serveAssignedMedia(req, res, "video");
    }
);

// ==========================================
// PATIENT EXERCISE THUMBNAIL API
// ==========================================

router.get(
    "/assignments/:id/thumbnail",
    requireAuth("patient"),
    (req, res) => {
        return serveAssignedMedia(req, res, "thumbnail");
    }
);

module.exports = router;
