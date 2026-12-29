# PhysioApp architecture

[Back to overview](../README.md)

## Application structure

The diagram groups related modules by responsibility. Arrows describe the intended flow of data. They do not imply that every integration is enabled.

```mermaid
flowchart TD
    D["Doctor workspace"] --> UI["React client services"]
    P["Patient portal"] --> UI
    A["Admin portal"] --> UI
    UI -->|HTTP| API["Express API"]
    API --> AUTH["Authentication and sessions"]
    API --> CARE["Patient records and plans"]
    API --> PROG["Schedules and progress"]
    API --> EX["Exercise media"]
    CARE --> DB["Database adapter"]
    PROG --> DB
    DB --> SQL["MySQL configuration"]
    EX --> V["Video processing"]
    EX --> M["Media storage adapter"]
    M -.-> S["Supabase bucket, if configured"]
```

### Authentication and sessions

The doctor and patient authentication routers share a URL prefix. Trace login in the [auth routes](../backend/routes/auth.js) and [patient auth routes](../backend/routes/patientAuth.js). Review token handling in the [client session service](../frontend/src/services/secureSessionService.ts), [server authentication middleware](../backend/middleware/auth.js) and [refresh token service](../backend/services/refreshTokenService.js). Verify permissions per endpoint before using any real data.

### Data and media

The [database adapter](../backend/db.js) is the reference for connection settings. For the treatment workflow, inspect the patient, treatment plan, schedule and progress routes together. Table definitions, constraints and migration order require the database schema.

The [video processor](../backend/services/videoProcessor.js) and [storage service](../backend/services/mediaStorage.js) cover media handling. The frontend contains a [video player](../frontend/src/components/shared/SecureVideoPlayer.tsx) and an [exercise session player](../frontend/src/components/shared/ExerciseSessionPlayer.tsx).

## Configuration

The [empty template](../backend/env.example) lists the 21 environment names identified in the backend. Confirm the required subset, option formats and defaults in the corresponding modules.

- **Server** — NODE_ENV, PORT and ALLOWED_ORIGINS. The server listens on 0.0.0.0, so limit network access to the intended development environment.
- **Sessions** — JWT_SECRET, ADMIN_JWT_SECRET and JWT_EXPIRES_IN. Use different secrets for each role and environment.
- **Database** — DB_MODE, DB_HOST, DB_PORT, DB_NAME, DB_USER and DB_PASSWORD. Check DB_SSL, DB_SSL_CA and DB_SSL_CA_PEM against the database provider's TLS settings and the adapter.
- **Storage** — MEDIA_MODE, SUPABASE_URL, SUPABASE_BUCKET and SUPABASE_SECRET_KEY. Keep the secret key on the server.
- **Video** — FFMPEG_PATH and FFPROBE_PATH. Check binary resolution before changing these paths.

## Development checks

- Verify that anonymous requests cannot read protected records and that one doctor's account cannot access another doctor's patients.
- Assign a sample plan, open the patient schedule, record one session and compare both progress views.
- Check expired sessions and logout using test accounts. Keep tokens and identifiable patient data out of screenshots and logs.
- The backend test script is a placeholder. These checks require manual verification.

## Proposed hosting

A possible AWS deployment would run the API on EC2, MySQL on RDS and private videos in S3 with signed delivery through CloudFront. This would require storage integration and deployment configuration. No active AWS deployment is assumed here.
