# Backend Report

The API continues to use the existing Healthcare System project and directory
names. SmartCare is the visible application name.

## Purpose and current state

The backend is a CommonJS Node.js API built with Express 5 and Mongoose. It
provides role-scoped healthcare workflows, MongoDB persistence, JWT
authentication, audit events, notifications, and optional integrations for
Groq and private Cloudinary document storage. Doctors sign in with the
Admin-issued username. Admin password resets invalidate sessions and require a
password change at next sign-in.

The server creates the default hospital and configured initial Admin when
needed, then listens only after MongoDB connects. Cloudinary document delivery
is unavailable until configured.

## Dependencies and commands

Direct dependencies in `package.json`:

- `express` — HTTP API.
- `mongoose` — MongoDB models, queries, and transactions.
- `jsonwebtoken` and `bcryptjs` — signed bearer sessions and password hashing.
- `zod` — request validation.
- `helmet` and `cors` — HTTP security headers and browser-origin policy.
- `express-rate-limit` — general and sensitive-route limits.
- `multer` — in-memory, size/type-limited file uploads.
- `cloudinary` — optional authenticated private document storage.
- `groq-sdk` — optional symptom-triage provider.
- `socket.io` — authenticated live notifications.
- `dotenv` — environment-file loading.

Development dependency:

- `nodemon` — restarts the API during `npm run dev`; it is not used by
  `npm start`. The manifest pins version `3.1.11`.

`package-lock.json` records the resolved dependency graph. Backend scripts:

| Command | Effect |
|---|---|
| `npm start` | Run `node server.js` |
| `npm run dev` | Run the server with nodemon |
| `npm run admin:recover -- [--apply]` | Validate or explicitly apply Admin password recovery |
| `npm run migrate` | Apply idempotent database migrations |
| `npm test` | Run backend route and utility tests |

Run the following from this directory for a syntax-only check of application
files (excluding tracked vendor code):

```powershell
Get-ChildItem -Recurse -Filter *.js |
  Where-Object { $_.FullName -notmatch '\\node_modules\\' } |
  ForEach-Object {
    node --check $_.FullName
    if ($LASTEXITCODE -ne 0) { throw "Syntax check failed: $($_.FullName)" }
  }
```

This does not replace database/API integration tests.

## Backend configuration

The backend reads `.env` at startup. Copy `.env.example` to `.env` and set
secrets locally.

| Variable | Required | Purpose/default |
|---|---:|---|
| `PORT` | No | HTTP port; defaults to `5000` |
| `NODE_ENV` | No | Environment label |
| `MONGODB_URI` | Yes | MongoDB connection string; transactional operations require a replica set |
| `JWT_SECRET` | Yes | JWT signing and verification secret |
| `JWT_EXPIRES_IN` | No | User-session duration; defaults to `7d` |
| `ADMIN_EMAIL` | Yes | Initial Admin account email; normalized for lookup |
| `ADMIN_INITIAL_PASSWORD` | Yes | Used only when no matching Admin exists |
| `FRONTEND_URL` | No | CORS/Socket.IO origin and generated share-link origin; defaults to `http://localhost:5173` |
| `GROQ_API_KEY` | No | Enables the AI triage endpoint |
| `CLOUDINARY_CLOUD_NAME` | No | First required private-storage setting |
| `CLOUDINARY_API_KEY` | No | Second required private-storage setting |
| `CLOUDINARY_API_SECRET` | No | Third required private-storage setting |
| `ADMIN_RECOVERY_PASSWORD` | Recovery only | Replacement password for the explicit recovery command |
| `ADMIN_RECOVERY_CONFIRM` | Recovery only | Must match the confirmation constant in the script |

For recovery, set `ADMIN_RECOVERY_CONFIRM=RESET_EXISTING_ADMIN_PASSWORD` and
`ADMIN_RECOVERY_PASSWORD` in the local backend `.env`, then run
`npm run admin:recover -- --apply` from this directory. Without `--apply`, the
script validates the target and reports that no password was changed. Use the
recovery password only for this operation and clear it afterward. Never commit
a real `.env`.

## Directory and file inventory

### Backend root

- `.env.example` — environment template; contains placeholders, not live
  credentials.
- `.gitignore` — excludes environment files, dependencies, and coverage output.
- `package.json` — scripts and backend dependency declarations.
- `package-lock.json` — npm dependency lockfile.
- `server.js` — loads configuration; creates Express and Socket.IO servers;
  validates required environment values; connects MongoDB; creates the
  default Hospital/initial Admin; configures CORS, Helmet, JSON size limit,
  rate limits, health route, API routers, and error handling; handles shutdown.
- `node_modules/` — tracked vendor dependency files in this checkout. These
  are not application source and are excluded from the module inventory.

### `middleware/`

- `auth.js` — verifies bearer JWTs, reloads the current active user, enforces
  first-login password change, and provides role authorization.
- `upload.js` — configures in-memory uploads with one-file/15 MB/type limits
  and verifies PDF/JPEG/PNG/WebP magic bytes.

### `models/`

- `Appointment.js` — Patient/Doctor/Hospital appointment request, response,
  status, and timestamps.
- `AuditLog.js` — actor, hospital, action, resource, and creation timestamp.
- `ClinicalUpdate.js` — Doctor-authored update scoped to Patient/Hospital.
- `ClinicalUpdateState.js` — Patient-specific bookmark/hidden state for an
  update.
- `Department.js` — hospital-owned named Department, description, active flag.
- `EmergencyContact.js` — hospital-owned contact with primary/active flags.
- `Hospital.js` — hospital name and configured emergency number.
- `MedicalDocument.js` — private file metadata, owner/hospital, content details,
  and archive timestamp; Cloudinary public ID is hidden by default.
- `Notification.js` — per-user notification type/message/resource/read time.
- `PatientAccessPermission.js` — independently records Patient-to-Doctor
  PROFILE or DOCUMENT grants and revocation state.
- `PatientProfile.js` — Patient health and contact profile.
- `SecureShareLink.js` — selected document IDs, owner/hospital, hashed token
  and access code, expiration, and revocation.
- `User.js` — account identity, password hash, role, hospital/Department,
  specialty/contact, active state, and forced-password-change state.

### `routes/`

- `admin.js` — Admin dashboard and hospital-scoped account, Department, and
  emergency-contact management.
- `auth.js` — login, current-user lookup, and password change.
- `doctor.js` — Doctor dashboard, authorized Patient profiles, appointment
  responses, and clinical updates.
- `documents.js` — private document listing/upload/download/archive and
  per-Doctor document permissions.
- `notifications.js` — current-user notification listing and mark-read action.
- `patient.js` — Patient profile, AI triage, Doctor discovery, profile access,
  appointments, clinical updates, emergency contacts, nearby search, and
  reverse geocoding.
- `sharing.js` — authenticated Patient share-link management and public
  verification/list/download routers.

### `scripts/`

- `recover-admin-password.js` — guarded Admin recovery utility. It performs
  checks without changing a password by default; `--apply` is required for
  the actual password update. It requires recovery-specific environment
  variables and forces a password change after recovery.

### `services/`

- `audit.js` — creates audit-log records.
- `cloudinary.js` — validates/configures Cloudinary, uploads private files,
  builds short-lived private download URLs, streams file bytes, and deletes
  an unreferenced upload.
- `notifications.js` — persists a notification and emits it to the
  authenticated Socket.IO user room.

## API surface

Unless noted as public, routes require a valid bearer JWT and appropriate
active account/role. Request bodies are validated with Zod. All paths below
include the `/api` prefix.

### System and authentication

| Method and path | Access | Purpose |
|---|---|---|
| `GET /` | Public | API process status |
| `GET /api/health` | Public | API status and MongoDB connection state |
| `POST /api/auth/login` | Public, rate limited | Authenticate email/password and optional requested role |
| `GET /api/auth/me` | Signed in | Return current account summary |
| `POST /api/auth/change-password` | Signed in | Change current password; available to temporary-password accounts |

Login is limited to 10 requests per 15 minutes. The API also applies a
general limit of 300 requests per 15 minutes. The Patient location and public
share-verification routes have additional limits.

### Admin — `/api/admin`

| Method and path | Purpose |
|---|---|
| `GET /dashboard` | Hospital counts |
| `GET /doctors` | List/search Doctors, optionally filtering by Department |
| `POST /doctors` | Create a Doctor with temporary-password requirement |
| `PATCH /doctors/:id` | Edit Doctor details, Department, or active state |
| `DELETE /doctors/:id` | Deactivate Doctor |
| `POST /users/:id/reset-password` | Reset a same-hospital Doctor/Patient password, invalidate sessions, and require a password change |
| `GET /patients` | List/search Patients |
| `POST /patients` | Create Patient and initial profile |
| `PATCH /patients/:id` | Change Patient active state |
| `PUT /emergency` | Set hospital name/emergency number |
| `GET /departments` | List hospital Departments |
| `POST /departments` | Create Department |
| `PATCH /departments/:id` | Update Department; renames propagate to assigned Doctor records |
| `DELETE /departments/:id` | Deactivate Department if no active Doctors are assigned |
| `GET /emergency-contacts` | List hospital emergency contacts |
| `POST /emergency-contacts` | Create contact; optionally set primary |
| `PATCH /emergency-contacts/:id` | Edit contact, primary, or active state |
| `DELETE /emergency-contacts/:id` | Deactivate contact |

Admin routes are scoped to the authenticated Admin's hospital. Doctor accounts
must use an active Department from that hospital.

### Patient — `/api/patient`

| Method and path | Purpose |
|---|---|
| `GET /profile` | Read Patient profile |
| `PUT /profile` | Patient-only update of account contact and health fields, including symptoms |
| `POST /triage` | Validate symptoms and return emergency guidance or optional Groq triage |
| `GET /doctors` | List active Doctors in the Patient's hospital |
| `POST /access/:doctorId/profile` | Grant profile access to an eligible Doctor |
| `GET /access` | List active profile grants |
| `DELETE /access/:doctorId/profile` | Revoke profile access |
| `POST /appointments` | Request appointment |
| `GET /appointments` | List Patient appointments |
| `GET /clinical-updates` | List visible clinical updates and Patient state |
| `PATCH /clinical-updates/:id/state` | Bookmark or hide an update |
| `GET /emergency` | Get configured hospital emergency details |
| `GET /places` | Search nearby hospitals/pharmacies through Overpass |
| `GET /reverse-geocode` | Resolve coordinates through Nominatim |

Location endpoints are rate limited and validate coordinates/radius.
AI triage returns `503` if Groq is not configured. The triage integration can
send symptoms and selected Patient profile context to Groq; uploaded medical
documents are not sent.

### Doctor — `/api/doctor`

| Method and path | Purpose |
|---|---|
| `GET /dashboard` | Pending appointment, shared-profile, and update counts |
| `GET /patients` | List Patients with active profile grants |
| `GET /patients/:patientId/profile` | Read a specifically authorized profile |
| `GET /appointments` | List Doctor appointments |
| `PATCH /appointments/:id/respond` | Accept/decline a pending request; declines require a reason and next-request date |
| `POST /patients/:patientId/clinical-updates` | Create a note, result summary, or text prescription for a Patient whose profile access remains granted |

### Documents — `/api/documents`

| Method and path | Purpose |
|---|---|
| `GET /` | List own Patient records or records shared with the Doctor |
| `POST /` | Patient-only PDF/image upload, max 15 MB |
| `GET /:id/download` | Stream document after owner or current Doctor grant check |
| `DELETE /:id` | Patient-only archive; revokes active document shares and share links |
| `GET /:id/shares` | Patient owner lists Doctor shares |
| `POST /:id/shares` | Patient owner grants document-specific Doctor access |
| `DELETE /:id/shares/:doctorId` | Patient owner revokes document-specific access |

All file operations requiring Cloudinary return `503` until private storage is
configured. Profile access does not imply document access.

### Notifications — `/api/notifications`

| Method and path | Purpose |
|---|---|
| `GET /` | List up to 50 notifications for current user |
| `PATCH /:id/read` | Mark current user's notification read |

### Secure share links

Patient-managed routes under `/api/patient/share-links` require Patient
authentication:

| Method and path | Purpose |
|---|---|
| `GET /` | List active links without returning hashes |
| `POST /` | Create expiring link for 1–10 owned records and an access code |
| `DELETE /:id` | Revoke link |

Public recipient routes under `/api/shared`:

| Method and path | Purpose |
|---|---|
| `POST /:token/verify` | Verify access code (rate limited), issue 5-minute scoped JWT |
| `GET /documents` | List records permitted by the scoped share JWT |
| `GET /documents/:documentId/download` | Stream a selected record while link and JWT remain valid |

The raw share token is returned only at creation; only its hash is stored.
Access codes are bcrypt-hashed. Links can be revoked or expire; document
delivery also requires Cloudinary.

## Authentication, authorization, and data handling

- Passwords use bcrypt hashes; password hashes are excluded from default
  account queries and login responses.
- User JWTs are bearer tokens. Middleware verifies each token and reloads the
  current active account; role authorization is enforced by backend routes.
- Accounts marked `mustChangePassword` are restricted to password change.
- Socket.IO authenticates the bearer token and rejects inactive or
  temporary-password accounts.
- Patient profile and document permissions are separate and revocable.
  Doctor access is hospital-scoped and checked when reading records.
- Uploads are held in memory, limited to one file/15 MB, restricted to PDF and
  supported image MIME types, then checked against file signatures.
- Audit events record significant account, appointment, document, and sharing
  actions. Notifications are persisted before live emission.
- Public share sessions use an audience-scoped, short-lived JWT and are
  checked against current link expiry/revocation state.
- API startup diagnostics redact configured secrets and MongoDB URIs.

## Backend progress and follow-up

### Implemented

- API routing and schemas for authentication, Admin, Patient, Doctor,
  notifications, records, and secure external sharing.
- Hospital scoping, role checks, account status checks, Zod validation,
  password hashing, request limits, security headers, and audit events.
- Admin-issued Doctor username sign-in and hospital-scoped temporary-password
  reset for Doctor/Patient accounts. Reset/password change increments a session
  version so older JWTs are rejected.
- Additive schema migration runner (`npm run migrate`).
- Fixed server-side escalation for chest pain, breathing difficulty, stroke
  signs, heavy bleeding, loss of consciousness, and self-harm thoughts.
- Socket.IO notification delivery and MongoDB-backed notifications.
- Optional AI, map/geocoding, and private Cloudinary integrations.

### Known limitations and remaining work

- The backend suite currently passes 16 automated tests. Model stubs cover
  username sign-in, emergency escalation, password reset scope, stale sessions,
  and a cross-hospital profile-ID attempt. Full replica-set end-to-end tests
  for all role workflows remain incomplete.
- `npm audit` and `npm audit --omit=dev` both report zero vulnerabilities for
  the current lockfile. Recheck after dependency changes and before deployment.
- The live workflow passed synthetic PDF/PNG upload/download, Doctor
  sharing/revocation, link expiry, appointments, profile permissions, clinical
  update hide, SOS contact lookup, reset, audit checks, and archive cleanup.
  Cleanup is restricted to IDs created by that run.
- Groq is optional. Review external transfer of symptoms/profile context and
  test provider errors and schema-invalid responses.
- MongoDB transactions require a replica set; a plain standalone MongoDB
  deployment may fail administrative flows using transactions.
- Complete end-to-end tests for document delivery/revocation, permissions,
  notifications, emergency actions, and all role boundaries.
- Review error handling and API responses, and complete production-grade
  security, privacy, accessibility, and operational review.
- The `admin.js` and `patient.js` modules contain many domain handlers. If
  splitting them into subrouters/controllers, retain endpoint paths and
  transaction/authorization invariants and add tests first.
- Backend `node_modules` is tracked in Git even though `.gitignore` excludes
  it. Treat untracking it as a separate, reviewed repository hygiene change.

For local setup, recovery safeguards, and root-level validation commands, see
[README.md](./README.md).

## Verification infrastructure

The backend provides `npm test` using Node.js's built-in test runner and
Supertest. Tests cover API root/404 behavior, file signatures, warning signs,
username login, reset scope, session invalidation, and cross-hospital profile
access. They do not replace complete replica-set or Groq/browser integration
testing.

Additional implementation changes include:

- Triage rate limiting and a 15-second provider request timeout.
- Emergency warning-sign escalation before provider configuration is checked.
- Patient appointment notes are required and validated.
- Declined appointments require a reason/guidance and next-request date.
- Clinical updates store the day of creation.
- Document archive attempts to remove the private Cloudinary asset as cleanup.
- The server exports the Express app for tests and only starts a listener when
  executed directly.
- Unknown API routes return a JSON 404 response.

Verified live blockers completed: Cloudinary authentication and synthetic
MongoDB document workflows now execute successfully. Remaining external
verification: Groq operational tests and clinician-reviewed triage evaluation.
