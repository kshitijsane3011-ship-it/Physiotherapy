const fs = require("fs/promises");
const path = require("path");
const { Readable } = require("stream");
const { pipeline } = require("stream/promises");

const cloudEnabled =
    process.env.DB_MODE === "cloud" ||
    process.env.MEDIA_MODE === "cloud";

const storageRoot = path.resolve(
    __dirname,
    "../storage"
);

const maxSize = 45 * 1024 * 1024;

let bucket = null;

if (cloudEnabled) {

    require("dotenv").config({
        path: path.resolve(
            __dirname,
            "../.env.storage"
        )
    });

    const { createClient } =
        require("@supabase/supabase-js");

    if (
        !process.env.SUPABASE_URL ||
        !process.env.SUPABASE_SECRET_KEY
    ) {
        throw new Error(
            "Cloud storage configuration missing."
        );
    }

    const supabase = createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SECRET_KEY,
        {
            auth: {
                persistSession: false,
                autoRefreshToken: false
            }
        }
    );

    bucket = supabase.storage.from(
        process.env.SUPABASE_BUCKET ||
        "physioapp-media"
    );
}

function validateKey(key) {

    if (
        typeof key !== "string" ||
        !/^(videos\/[a-zA-Z0-9_-]+\.mp4|thumbnails\/[a-zA-Z0-9_-]+\.jpg)$/.test(key)
    ) {
        throw new Error("Invalid media key");
    }

}

async function uploadMedia(key) {

    if (!cloudEnabled) return;

    validateKey(key);

    const file = path.join(storageRoot, key);

    const stats = await fs.stat(file);

    if (stats.size > maxSize) {
        throw new Error(
            "Processed media exceeds cloud size limit."
        );
    }

    const bytes = await fs.readFile(file);

    const { error } = await bucket.upload(
        key,
        bytes,
        {
            contentType: key.endsWith(".mp4")
                ? "video/mp4"
                : "image/jpeg",
            upsert: false,
            cacheControl: "0"
        }
    );

    if (error) throw error;

}

async function deleteCloudMedia(keys) {

    if (!cloudEnabled) return;

    const validKeys = keys.filter(Boolean);

    if (!validKeys.length) return;

    validKeys.forEach(validateKey);

    const { error } =
        await bucket.remove(validKeys);

    if (error) throw error;

}

async function serveCloudMedia(req, res, key) {

    validateKey(key);

    const { data, error } =
        await bucket.createSignedUrl(key, 120);

    if (error || !data?.signedUrl) {

        return res.status(502).json({
            success: false,
            message: "Media temporarily unavailable."
        });

    }

    const headers = {};

    if (req.headers.range) {

        if (!/^bytes=(\d+-\d*|-\d+)$/.test(
            req.headers.range
        )) {
            return res.status(416).end();
        }

        headers.Range = req.headers.range;
    }

    const controller = new AbortController();

    const abort = () => controller.abort();

    res.once("close", abort);

    try {

        const upstream = await fetch(
            data.signedUrl,
            {
                headers,
                redirect: "error",
                signal: AbortSignal.any([
                    controller.signal,
                    AbortSignal.timeout(120000)
                ])
            }
        );

        if (
            upstream.status !== 200 &&
            upstream.status !== 206
        ) {

            await upstream.body?.cancel();

            return res.status(
                upstream.status === 404 ? 404 :
                upstream.status === 416 ? 416 : 502
            ).end();

        }

        res.status(upstream.status);

        res.set(
            "Cache-Control",
            "private, no-store"
        );

        res.set(
            "X-Content-Type-Options",
            "nosniff"
        );

        res.type(
            key.endsWith(".mp4")
                ? "video/mp4"
                : "image/jpeg"
        );

        for (const header of [
            "content-length",
            "content-range",
            "accept-ranges"
        ]) {

            const value =
                upstream.headers.get(header);

            if (value) {
                res.set(header, value);
            }
        }

        await pipeline(
            Readable.fromWeb(upstream.body),
            res
        );

    } catch {

        if (res.headersSent) {
            res.destroy();
        } else if (!res.destroyed) {
            res.status(502).end();
        }

    } finally {

        res.removeListener("close", abort);

    }
}

module.exports = {
    cloudEnabled,
    maxSize,
    uploadMedia,
    deleteCloudMedia,
    serveCloudMedia
};
