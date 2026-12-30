![PhysioApp — Exercise plans, guided sessions and progress](docs/images/physio.svg)

PhysioApp connects the exercise plan a physiotherapist assigns with the sessions a patient completes at home. A doctor can review progress and adjust the plan for the next session.

**Private development project** · [System architecture](docs/architecture.md) · [API map](#api-map) · [Local setup](#local-setup)

## Doctor workspace

[![Doctor dashboard showing the test caseload and recent activity](docs/screens/dashboard.svg)](docs/doctor-portal.md)

The dashboard brings patient progress, recent activity and follow-up actions into one view. The screenshots use test accounts. The active plan count is a demo metric.

[**Explore all eight screens**](docs/doctor-portal.md) · [Exercise library](docs/doctor-portal.md#4-exercise-library) · [Treatment planner](docs/doctor-portal.md#5-treatment-planner)

<details>
<summary>Preview exercise assignment and weekly planning</summary>

### Exercise library

![Exercise cards with video previews and assignment actions](docs/screens/exercises.svg)

### Treatment planner

![Weekly treatment plan with a patient selector and date range](docs/screens/planner.svg)

</details>

## Patient portal

The demo patient completed **2 of 3 exercises**. Home marks both finished sessions and keeps the third exercise available. The weekly view rounds the same result to **67%**.

<p align="center">
<a href="docs/patient/player.webp"><img src="docs/patient/player.webp" width="29%" alt="Neck turn video with a one-minute timer ready to start"></a>
&nbsp;
<a href="docs/patient/completion.webp"><img src="docs/patient/completion.webp" width="29%" alt="Knee Exercise Test 2 with one set complete and optional feedback"></a>
&nbsp;
<a href="docs/patient/home.webp"><img src="docs/patient/home.webp" width="29%" alt="Two completed exercises and one remaining on Home"></a>
</p>

[**Follow the patient session**](docs/patient-portal.md) · [Weekly progress](docs/patient/progress.webp)

## A treatment cycle

1. **Plan** — The doctor selects a patient, chooses exercises and assigns sets, repetitions or duration and rest intervals.
2. **Practise** — The patient opens the schedule and follows the exercise player through the assigned session.
3. **Review** — The doctor checks recorded progress before updating the treatment plan.

The [doctor workspace](frontend/src/pages/doctor), [patient portal](frontend/src/pages/patient) and [admin portal](frontend/src/pages/admin/AdminPortal.tsx) have separate UI entry points. The admin portal has its own API route group.

## Technology

![React, TypeScript, Vite, Node.js, Express and MySQL](https://skillicons.dev/icons?i=react,ts,vite,nodejs,express,mysql&theme=dark)

The frontend uses React 18, TypeScript, React Router, Tailwind CSS and Vite. Capacitor provides the Android integration. The backend specifies Node.js 24.x and Express 5. Its dependencies include mysql2, the Supabase client, Multer, FFmpeg and FFprobe. The active database and media provider depend on configuration.

## API map

The [Express server](backend/server.js) registers these paths. Each route module defines the operations below its prefix.

- **Access** — Both [auth](backend/routes/auth.js) and [patientAuth](backend/routes/patientAuth.js) mount at `/api/auth`. [Administration](backend/routes/admin.js) uses `/api/admin`.
- **Care planning** — [Patients](backend/routes/patients.js) at `/api/patients`, [exercises](backend/routes/exercises.js) at `/api/exercises` and [treatment plans](backend/routes/treatmentPlans.js) at `/api/treatment-plans`.
- **Sessions** — [Schedules](backend/routes/patientSchedule.js) and [patient progress](backend/routes/patientProgress.js) share `/api/patient`. [Doctor progress](backend/routes/doctorProgress.js) uses `/api/doctor`.
- **Server checks** — `GET /` and `GET /api/health`.

## Local setup

Use a development database with synthetic records. The repository snapshot does not include a database schema or a verified bootstrap procedure. Obtain the compatible schema and development settings before starting the API.

### Backend

From the project root in PowerShell, use Node.js 24.x and the committed backend lockfile.

```powershell
Set-Location backend
npm ci
if (-not (Test-Path .env)) { Copy-Item env.example .env }
```

Fill in the local `.env` using the [configuration guide](docs/architecture.md#configuration). Remove unused optional entries if the code expects them to be absent. Keep real credentials out of the template. Run the following in the same terminal after configuration.

```powershell
npm start
```

Check `GET /api/health` on the configured port. Verify database connectivity separately before testing patient flows.

### Frontend

Open a second PowerShell terminal at the project root. Check the [API client](frontend/src/services/api.ts) for the backend address and allow the frontend origin on the API server.

```powershell
Set-Location frontend
if (Test-Path package-lock.json) { npm ci } else { npm install }
npm run dev
```

Open the local URL printed by Vite. Run `npm run typecheck` for TypeScript checks and `npm run build` for a production build.

## Planned work

Camera-assisted repetition counting and downloadable progress reports are proposed extensions. The architecture notes distinguish suggested infrastructure from the modules present in this project.
