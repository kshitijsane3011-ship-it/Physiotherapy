const startupFs = require("fs");
const startupPath = require("path");

for (const folder of ["temp", "videos", "thumbnails"]) {
    startupFs.mkdirSync(
        startupPath.join(__dirname, "storage", folder),
        { recursive: true }
    );
}


require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const db = require("./db");

const authRoutes = require("./routes/auth");
const patientRoutes = require("./routes/patients");
const patientAuthRoutes = require("./routes/patientAuth");
const exerciseRoutes = require("./routes/exercises");
const treatmentPlanRoutes = require("./routes/treatmentPlans");
const patientScheduleRoutes = require("./routes/patientSchedule");
const patientProgressRoutes = require("./routes/patientProgress");
const doctorProgressRoutes = require("./routes/doctorProgress");

const app = express();
const PORT = process.env.PORT || 5000;

// Local development origins
const localOrigins = [
    "https://localhost",
    "http://localhost:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174",
    "http://localhost:4173",
    "http://127.0.0.1:4173"
];

const configuredOrigins = (
    process.env.ALLOWED_ORIGINS || ""
)
    .split(",")
    .map(value => value.trim())
    .filter(Boolean);

const allowedOrigins = [
    ...new Set([
        ...(process.env.NODE_ENV === "production"
            ? ["https://localhost"]
            : localOrigins),
        ...configuredOrigins
    ])
];

app.disable("x-powered-by");

app.use(helmet());

app.use(cors({
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(null, false);
    },

    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS"
    ],

    allowedHeaders: [
        "Content-Type",
        "Authorization",
        "Range"
    ],

    exposedHeaders: [
        "Content-Length",
        "Content-Range",
        "Accept-Ranges"
    ]
}));

app.use(express.json({ limit: "1mb" }));
app.use('/api/admin', require('./routes/admin'));


// Doctor Authentication
app.use("/api/auth", authRoutes);

// Patient Authentication
app.use("/api/auth", patientAuthRoutes);

// Patient Management
app.use("/api/patients", patientRoutes);

// Exercise Library
app.use("/api/exercises", exerciseRoutes);

// Treatment Plans
app.use("/api/treatment-plans", treatmentPlanRoutes);

// Patient Schedule and Media
app.use("/api/patient", patientScheduleRoutes);

// Patient Progress
app.use("/api/patient", patientProgressRoutes);

// Doctor Progress
app.use("/api/doctor", doctorProgressRoutes);

// Backend Status
app.get("/", (req, res) => {
    res.json({
        message: "PhysioApp Backend is Running"
    });
});

// Database Health Check
app.get("/api/health", async (req, res) => {
    try {
        await db.query("SELECT 1");

        res.json({
            status: "success",
            server: "PhysioApp API",
            database: "Connected"
        });

    } catch (error) {
        console.error(error.message);

        res.status(503).json({
            status: "error",
            database: "Connection failed"
        });
    }
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`PhysioApp server running on http://localhost:${PORT}`);
});
