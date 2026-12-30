require("dotenv").config();

const mysql = require("mysql2/promise");
const fs = require("fs");
const path = require("path");

const cloudMode = process.env.DB_MODE === "cloud";

if (cloudMode && fs.existsSync(path.join(__dirname, ".env.cloud"))) {

    const result = require("dotenv").config({
        path: path.join(__dirname, ".env.cloud"),
        override: true
    });

    if (result.error) {
        throw new Error("Cloud database configuration missing.");
    }
}

const sslEnabled = process.env.DB_SSL === "true";

const pool = mysql.createPool({

    host: !cloudMode && !sslEnabled && process.env.DB_HOST === "localhost"
    ? "127.0.0.1"
    : process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    allowPublicKeyRetrieval:
    !cloudMode &&
    !sslEnabled &&
    ["localhost", "127.0.0.1"].includes(process.env.DB_HOST),

    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0,
    connectTimeout: 20000,

    ...(sslEnabled ? {
        ssl: {
            ...(process.env.DB_SSL_CA_PEM
    ? { ca: process.env.DB_SSL_CA_PEM.replace(/\\n/g, "\n") }
    : process.env.DB_SSL_CA
        ? { ca: fs.readFileSync(path.resolve(__dirname, process.env.DB_SSL_CA)) }
        : {}),
            rejectUnauthorized: true,
            verifyIdentity: true
        }
    } : {})

});

module.exports = pool;
