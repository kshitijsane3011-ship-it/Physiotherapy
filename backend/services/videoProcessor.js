require("dotenv").config();

const { execFile } = require("child_process");
const { promisify } = require("util");
const fs = require("fs/promises");
const path = require("path");

const execFileAsync = promisify(execFile);

const FFMPEG = process.env.FFMPEG_PATH || require("ffmpeg-static");
const FFPROBE = process.env.FFPROBE_PATH || require("ffprobe-static").path;

const storagePath = path.join(__dirname, "../storage");

async function processVideo(inputPath, fileId) {
    if (!/^[a-zA-Z0-9-]+$/.test(fileId)) {
        throw new Error("Invalid file ID");
    }

    const videoPath = path.join(
        storagePath, "videos", `${fileId}.mp4`
    );

    const thumbnailPath = path.join(
        storagePath, "thumbnails", `${fileId}.jpg`
    );

    const options = {
        windowsHide: true,
        timeout: 600000,
        maxBuffer: 4 * 1024 * 1024
    };

    try {
        // Convert video into mobile-compatible MP4
        await execFileAsync(FFMPEG, [
            "-y",
            "-i", inputPath,
            "-map", "0:v:0",
            "-map", "0:a:0?",
            "-vf", "scale=1280:720:force_original_aspect_ratio=decrease:force_divisible_by=2",
            "-c:v", "libx264",
            "-preset", "fast",
            "-crf", "23",
            "-pix_fmt", "yuv420p",
            "-c:a", "aac",
            "-b:a", "128k",
            "-movflags", "+faststart",
            videoPath
        ], options);

        // Generate automatic thumbnail
        await execFileAsync(FFMPEG, [
            "-y",
            "-i", videoPath,
            "-frames:v", "1",
            "-vf", "scale=480:-2",
            thumbnailPath
        ], options);

        // Detect video duration
        const { stdout } = await execFileAsync(FFPROBE, [
            "-v", "error",
            "-show_entries", "format=duration",
            "-of", "json",
            videoPath
        ], options);

        const metadata = JSON.parse(stdout);
        const duration = Number(metadata.format.duration);

        if (!Number.isFinite(duration) || duration <= 0) {
            throw new Error("Invalid video duration");
        }

        const stats = await fs.stat(videoPath);

        return {
            videoStorageKey: `videos/${fileId}.mp4`,
            thumbnailStorageKey: `thumbnails/${fileId}.jpg`,
            durationSeconds: Math.ceil(duration),
            sizeBytes: stats.size,
            mimeType: "video/mp4"
        };

    } catch (error) {
        await Promise.allSettled([
            fs.unlink(videoPath),
            fs.unlink(thumbnailPath)
        ]);

        throw error;
    }
}

module.exports = { processVideo };