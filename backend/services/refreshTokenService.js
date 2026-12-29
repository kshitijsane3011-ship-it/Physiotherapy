const crypto = require("crypto");
const db = require("../db");

const REFRESH_TOKEN_DAYS = 30;

function generateRefreshToken() {
    return crypto.randomBytes(48).toString("hex");
}

function hashRefreshToken(token) {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
}

async function createPatientRefreshToken(
    patientId,
    deviceName = "PhysioApp Android"
) {
    const refreshToken = generateRefreshToken();
    const tokenHash = hashRefreshToken(refreshToken);

    await db.execute(
        `INSERT INTO refresh_tokens
        (
            patient_id,
            token_hash,
            device_name,
            expires_at
        )
        VALUES (
            ?, ?, ?,
            DATE_ADD(NOW(), INTERVAL 30 DAY)
        )`,
        [
            patientId,
            tokenHash,
            String(deviceName).slice(0, 200)
        ]
    );

    return {
        refreshToken,
        expiresInDays: REFRESH_TOKEN_DAYS
    };
}

async function revokePatientRefreshToken(token) {

    const tokenHash = hashRefreshToken(token);

    await db.execute(
        `UPDATE refresh_tokens
         SET revoked_at = NOW()
         WHERE token_hash = ?
         AND patient_id IS NOT NULL
         AND revoked_at IS NULL`,
        [tokenHash]
    );
}

module.exports = {
    generateRefreshToken,
    hashRefreshToken,
    createPatientRefreshToken,
    revokePatientRefreshToken,
    REFRESH_TOKEN_DAYS
};
