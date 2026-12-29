const mediaStorage = require("../services/mediaStorage");
const express = require("express");
const multer = require("multer");
const crypto = require("crypto");
const path = require("path");
const fs = require("fs/promises");
const { z } = require("zod");

const db = require("../db");
const { requireAuth } = require("../middleware/auth");
const { processVideo } = require("../services/videoProcessor");

const router = express.Router();

const storageRoot = path.join(__dirname, "../storage");

const upload = multer({
    storage: multer.diskStorage({
        destination: path.join(storageRoot, "temp"),

        filename: (req, file, cb) => {
            cb(null, crypto.randomUUID() + ".upload");
        }
    }),

    limits: {
        fileSize: mediaStorage.cloudEnabled ? mediaStorage.maxSize : 100 * 1024 * 1024,
        files: 1,
        fields: 10,
        fieldSize: 10000
    },

    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            "video/mp4",
            "video/quicktime",
            "video/webm",
            "video/x-matroska"
        ];

        if (!allowedTypes.includes(file.mimetype)) {
            return cb(new Error("Unsupported video format."));
        }

        cb(null, true);
    }
});

const exerciseSchema = z.object({
    title: z.string().trim().min(2).max(200),

    bodyRegionId: z.coerce.number().int().positive(),

    description: z.string().max(5000).optional(),

    instructions: z.string().max(10000).optional(),

    difficulty: z.enum([
        "beginner",
        "intermediate",
        "advanced"
    ]).default("beginner")
});

let processing = false;

router.post(
    "/upload",
    requireAuth("doctor"),
    upload.single("video"),

    async (req, res) => {
        let processed = null;
        let saved = false;
        let acquired = false;

        try {
            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "Video file is required."
                });
            }

            if (processing) {
                return res.status(503).json({
                    success: false,
                    message: "Another video is processing. Try again."
                });
            }

            processing = true;
            acquired = true;

            const validation =
                exerciseSchema.safeParse(req.body);

            if (!validation.success) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid exercise details."
                });
            }

            const exercise = validation.data;

            const [regions] = await db.execute(
                `SELECT id FROM body_regions
                 WHERE id = ? AND is_active = TRUE`,
                [exercise.bodyRegionId]
            );

            if (regions.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid body region."
                });
            }

            const fileId = crypto.randomUUID();

            processed = await processVideo(
                req.file.path,
                fileId
            );

            if (mediaStorage.cloudEnabled) {
                await mediaStorage.uploadMedia(
                    processed.videoStorageKey
                );

                await mediaStorage.uploadMedia(
                    processed.thumbnailStorageKey
                );
            }

            const [result] = await db.execute(
                `INSERT INTO exercises (
                    doctor_id,
                    body_region_id,
                    title,
                    description,
                    instructions,
                    video_storage_key,
                    thumbnail_storage_key,
                    video_duration_seconds,
                    video_size_bytes,
                    video_mime_type,
                    processing_status,
                    difficulty
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    req.user.id,
                    exercise.bodyRegionId,
                    exercise.title,
                    exercise.description || null,
                    exercise.instructions || null,
                    processed.videoStorageKey,
                    processed.thumbnailStorageKey,
                    processed.durationSeconds,
                    processed.sizeBytes,
                    processed.mimeType,
                    "ready",
                    exercise.difficulty
                ]
            );

            saved = true;

            return res.status(201).json({
                success: true,
                message: "Exercise uploaded successfully.",

                exercise: {
                    id: result.insertId,
                    title: exercise.title,
                    bodyRegionId: exercise.bodyRegionId,
                    durationSeconds: processed.durationSeconds,
                    sizeBytes: processed.sizeBytes,
                    processingStatus: "ready"
                }
            });

        } catch (error) {
            console.error(
                "Exercise upload error:",
                error.code || error.name
            );

            return res.status(500).json({
                success: false,
                message: "Video processing or upload failed."
            });

        } finally {
            if (req.file) {
                await fs.unlink(req.file.path).catch(() => {});
            }

            if (processed && mediaStorage.cloudEnabled) {

                if (!saved) {

                    await mediaStorage.deleteCloudMedia([
                        processed.videoStorageKey,
                        processed.thumbnailStorageKey
                    ]).catch(() => {
                        console.error("Cloud media cleanup failed");
                    });

                }

                await Promise.allSettled([
                    fs.unlink(path.join(
                        storageRoot,
                        processed.videoStorageKey
                    )),
                    fs.unlink(path.join(
                        storageRoot,
                        processed.thumbnailStorageKey
                    ))
                ]);

            }

            if (processed && !saved && !mediaStorage.cloudEnabled) {
                await Promise.allSettled([
                    fs.unlink(path.join(
                        storageRoot,
                        processed.videoStorageKey
                    )),

                    fs.unlink(path.join(
                        storageRoot,
                        processed.thumbnailStorageKey
                    ))
                ]);
            }

            if (acquired) {
                processing = false;
            }
        }
    }
);

router.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        return res.status(
            error.code === "LIMIT_FILE_SIZE" ? 413 : 400
        ).json({
            success: false,
            message: "Upload limit exceeded or invalid file."
        });
    }

    if (error.message === "Unsupported video format.") {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    next(error);
});

// Get body region categories
router.get(
    "/body-regions",
    requireAuth("doctor"),
    async (req, res) => {
        try {
            const [rows] = await db.execute(
                `SELECT id, name, description
                 FROM body_regions
                 WHERE is_active = TRUE
                 ORDER BY name`
            );

            return res.json({
                success: true,
                bodyRegions: rows
            });

        } catch (error) {
            console.error("Body regions error:", error.code);

            return res.status(500).json({
                success: false,
                message: "Unable to fetch body regions."
            });
        }
    }
);

// Get doctor's exercise library
router.get(
    "/",
    requireAuth("doctor"),
    async (req, res) => {
        try {
            const [rows] = await db.execute(
                `SELECT
                    e.id,
                    e.title,
                    e.description,
                    e.instructions,
                    e.body_region_id AS bodyRegionId,
                    b.name AS bodyRegion,
                    e.video_duration_seconds AS durationSeconds,
                    e.video_size_bytes AS sizeBytes,
                    e.difficulty,
                    e.processing_status AS processingStatus,
                    e.created_at AS createdAt
                 FROM exercises e
                 JOIN body_regions b
                    ON e.body_region_id = b.id
                 WHERE e.doctor_id = ?
                    AND e.is_active = TRUE
                 ORDER BY e.created_at DESC`,
                [req.user.id]
            );

            const exercises = rows.map(exercise => ({
                ...exercise,
                videoUrl: `/api/exercises/${exercise.id}/video`,
                thumbnailUrl: `/api/exercises/${exercise.id}/thumbnail`
            }));

            return res.json({
                success: true,
                total: exercises.length,
                exercises
            });

        } catch (error) {
            console.error("Exercise library error:", error.code);

            return res.status(500).json({
                success: false,
                message: "Unable to fetch exercises."
            });
        }
    }
);

// Secure exercise video and thumbnail access
function serveExerciseMedia(mediaType) {
    return async (req, res) => {
        try {
            const exerciseId = req.params.id;

            if (!/^[1-9][0-9]*$/.test(exerciseId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid exercise ID."
                });
            }

            const [rows] = await db.execute(
                `SELECT video_storage_key,
                        thumbnail_storage_key
                 FROM exercises
                 WHERE id = ?
                 AND doctor_id = ?
                 AND is_active = TRUE
                 AND processing_status = 'ready'
                 LIMIT 1`,
                [exerciseId, req.user.id]
            );

            if (rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Exercise not found."
                });
            }

            const storageKey = mediaType === "video"
                ? rows[0].video_storage_key
                : rows[0].thumbnail_storage_key;

            if (!storageKey) {
                return res.status(404).json({
                    success: false,
                    message: "Media not available."
                });
            }

            const validKey = mediaType === "video"
                ? /^videos\/[a-zA-Z0-9-]+\.mp4$/
                : /^thumbnails\/[a-zA-Z0-9-]+\.jpg$/;

            if (!validKey.test(storageKey)) {
                return res.status(500).json({
                    success: false,
                    message: "Invalid media location."
                });
            }

            res.set("Cache-Control", "private, no-store");

            res.type(
                mediaType === "video"
                    ? "video/mp4"
                    : "image/jpeg"
            );

            if (mediaStorage.cloudEnabled) {
                return await mediaStorage.serveCloudMedia(
                    req, res, storageKey
                );
            }

            res.sendFile(storageKey, {
                root: storageRoot,
                acceptRanges: true,
                cacheControl: false,
                dotfiles: "deny"
            }, error => {
                if (error && !res.headersSent) {
                    res.status(error.statusCode || 500).end();
                } else if (error) {
                    res.destroy(error);
                }
            });

        } catch (error) {
            console.error(
                "Media access error:",
                error.code || error.name
            );

            if (!res.headersSent) {
                return res.status(500).json({
                    success: false,
                    message: "Unable to load media."
                });
            }
        }
    };
}

router.get(
    "/:id/video",
    requireAuth("doctor"),
    serveExerciseMedia("video")
);

router.get(
    "/:id/thumbnail",
    requireAuth("doctor"),
    serveExerciseMedia("thumbnail")
);

module.exports = router;