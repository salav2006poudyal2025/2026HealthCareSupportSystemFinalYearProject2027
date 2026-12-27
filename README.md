# Healthcare System

> Visible application name: **SmartCare**. “Healthcare System” remains the academic project topic.

## Project overview

Healthcare System is a final-year project for coordinating patient, doctor, and
hospital-administrator workflows. The React frontend communicates with an
Express API. The API uses MongoDB through Mongoose, JWT bearer sessions, and
optional integrations for AI triage, private document storage, maps, and live
notifications.

The application is a working prototype, not a production-ready clinical
system. AI output is informational and not a diagnosis or prescription.
Configure and review privacy, security, accessibility, and clinical safeguards
before using real patient data.

## Architecture and source tree

```text
.
├── README.md                         # Shared overview, setup, status
├── FrontEndREADME.md                 # Frontend report and file inventory
├── BackEndREADME.md                  # Backend report, endpoints, and models
├── .gitignore                        # Shared environment/build exclusions
├── HealthCareSystemFrontEnd/
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json / package-lock.json
│   ├── eslint.config.js
│   ├── index.html
│   ├── vite.config.js
│   ├── public/
│   └── src/
│       ├── App.jsx / App.css
│       ├── api.js / index.css / main.jsx
│       ├── assets/
│       ├── components/               # Shared brand and icon UI
│       ├── data/                     # Shared role definitions
│       ├── pages/                    # Landing and authentication views
│       └── portals/                 # Role-specific and shared-record views
└── HealthCareSystemBackEnd/
    ├── .env.example / .gitignore
    ├── package.json / package-lock.json
    ├── server.js
    ├── middleware/
    ├── models/
    ├── routes/
    ├── scripts/
    ├── services/
    └── node_modules/                 # Tracked vendor files in this checkout
```

The frontend's `App.jsx` selects a landing, sign-in, shared-record, or role
portal view from the current pathname. Its `api.js` client sends requests to
the backend's `/api` routes and attaches the browser session token. The backend
checks identity, account status, role, hospital scope, and record permissions
before accessing MongoDB or external storage. Socket.IO uses the same JWT
session for per-user notifications.

The code is already grouped by responsibility: backend routes, middleware,
services, and Mongoose models are separate; frontend roles are separate portal
components. The landing and authentication pages, shared UI, role data, and
route selection are now separate frontend modules. The role portal components
still contain substantial view/interaction logic; a deeper component split
should be incremental and backed by focused behavior tests. Existing browser
URLs and API paths were preserved.

> **Repository hygiene:** backend `node_modules` files are tracked despite
> being excluded by `.gitignore`. They are dependency vendor files, not
> project-owned source or documentation, and are intentionally not included
> in the source inventory or removed here. Consider untracking them in a
> separately reviewed change; `package-lock.json` is the reproducible
> dependency record. The three project-owned reports listed above are the
> complete project documentation set; third-party package documentation under
> the tracked vendor directory is preserved.

## Features at a glance

- Role-specific Admin, Doctor, and Patient portals.
- Admin-managed hospital users, Doctors, Departments, and emergency contacts.
- Patient profiles, profile-access grants/revocations, appointment requests,
  clinical updates, notifications, and emergency location search.
- Optional Groq-backed symptom triage.
- Medical document upload, patient-controlled Doctor sharing, archive/revoke,
  and external expiring links. Private file operations require Cloudinary
  configuration; otherwise the API returns `503`.
- JWT authentication, role checks, password hashing, rate limits, audit events,
  private document access checks, and authenticated Socket.IO notifications.
- Active, hospital-matched Patient profile permissions determine the authorized
  Patient list available to Doctors for clinical updates.
- Browser geolocation, Nominatim place search, Overpass nearby-facility search,
  and an OpenStreetMap Leaflet map support the Patient Emergency experience.
- The frontend uses React Router, Vite, Tailwind CSS, Lucide icons, Axios,
  Leaflet/React Leaflet, reusable page-shell components, and a responsive
  SmartCare healthcare design system.
- The public, authentication, Patient, Doctor, Admin, notification, and shared-
  record interfaces use a common navy/blue/teal visual system with accessible
  focus states, status labels, mobile drawers, and emergency-priority actions.

See [FrontEndREADME.md](./FrontEndREADME.md) for the UI and client details and
[BackEndREADME.md](./BackEndREADME.md) for API routes, data models, and server
configuration.

## Requirements

- Node.js compatible with the locked Vite and backend dependencies, plus npm.
- MongoDB configured by `MONGODB_URI`. The backend uses MongoDB transactions
  for some administrative operations; use a replica-set deployment (MongoDB
  Atlas supports this), not a standalone server without transaction support.
- Optional: Groq API credentials for AI triage and Cloudinary credentials for
  private document storage and delivery.

## Local setup

Open two PowerShell terminals from the repository root.

### 1. Configure the backend

```powershell
Set-Location .\HealthCareSystemBackEnd
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Edit `HealthCareSystemBackEnd\.env` with a MongoDB connection string, a strong
random `JWT_SECRET`, `ADMIN_EMAIL`, and a temporary `ADMIN_INITIAL_PASSWORD`.
Do not commit `.env` or paste its secrets into reports. `PORT` defaults to
`5000`; `FRONTEND_URL` defaults to `http://localhost:5173`.

Start the API:

```powershell
npm run dev
```

`npm start` runs the same server without nodemon. On first startup, the server
connects to MongoDB, creates the default hospital if needed, and creates the
configured Admin account only if it does not already exist. Existing Admin
passwords are not replaced at startup.

### 2. Configure and start the frontend

In the second terminal:

```powershell
Set-Location .\HealthCareSystemFrontEnd
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

The default frontend API URL is `http://localhost:5000/api`. Set
`VITE_API_URL` in `HealthCareSystemFrontEnd\.env` when the API is hosted
elsewhere. Open the Vite URL printed by the development server (normally
`http://localhost:5173`).

### 3. Verify the services

- Open `http://localhost:5000/api/health`; a ready backend reports
  `"database":"connected"`.
- Use the configured Admin credentials to sign in at `/admin/sign-in` and
  change the temporary password when prompted.
- Check the frontend with `npm run lint` and `npm run build` from its directory.
- Backend syntax can be checked with
  the following command from `HealthCareSystemBackEnd` (it excludes vendor
  files):

  ```powershell
  Get-ChildItem -Recurse -Filter *.js |
    Where-Object { $_.FullName -notmatch '\\node_modules\\' } |
    ForEach-Object {
      node --check $_.FullName
      if ($LASTEXITCODE -ne 0) { throw "Syntax check failed: $($_.FullName)" }
    }
  ```

## Configuration reference

| Variable | Service | Required | Purpose/default |
|---|---|---:|---|
| `MONGODB_URI` | Backend | Yes | MongoDB connection string |
| `JWT_SECRET` | Backend | Yes | Secret used to sign and verify JWTs |
| `ADMIN_EMAIL` | Backend | Yes | Email used to locate/create the initial Admin |
| `ADMIN_INITIAL_PASSWORD` | Backend | Yes | Password used only when creating a new Admin |
| `PORT` | Backend | No | API port; defaults to `5000` |
| `NODE_ENV` | Backend | No | Runtime environment label |
| `JWT_EXPIRES_IN` | Backend | No | Session lifetime; defaults to `7d` |
| `FRONTEND_URL` | Backend | No | Allowed CORS/Socket.IO origin and share-link origin; defaults to `http://localhost:5173` |
| `GROQ_API_KEY` | Backend | No | Enables the AI triage integration |
| `CLOUDINARY_CLOUD_NAME` | Backend | No | Enables private document storage |
| `CLOUDINARY_API_KEY` | Backend | No | Enables private document storage |
| `CLOUDINARY_API_SECRET` | Backend | No | Enables private document storage |
| `ADMIN_RECOVERY_PASSWORD` | Backend | Recovery only | New password for the explicit recovery command |
| `ADMIN_RECOVERY_CONFIRM` | Backend | Recovery only | Must equal the confirmation phrase documented in the recovery script |
| `VITE_API_URL` | Frontend | No | Axios and Socket.IO API origin; defaults to `http://localhost:5000/api` |

Frontend variables are embedded at build time by Vite. Never put server
credentials in a `VITE_*` variable.

## Progress report

### Implemented in source

- Role-aware login, Admin-issued Doctor usernames, protected portals,
  first-login password change, active account checks, and Admin-created
  Doctor/Patient accounts. Admin password resets invalidate active sessions.
- Admin management for Doctors, Patients, Departments, and hospital emergency
  contacts.
- Patient profiles (including saved symptoms, allergies, and medications),
  separately controlled profile/document permissions,
  appointment requests, clinical updates, notifications, and emergency
  lookup.
- Doctor appointment responses, authorized Patient profile views, and clinical
  updates with separate note, result-summary, and text-prescription fields.
- Real Cloudinary authentication, synthetic PDF/PNG private upload, Patient
  download, Doctor sharing/revocation, external link access/revocation, and
  archive cleanup have been executed against the configured Cloudinary and
  MongoDB services.
- Backend rate limiting, request validation, audit records, security headers,
  and authenticated Socket.IO notification delivery.

### Validation and remaining work

- **Verified in this change:** backend `npm test` passes 16 tests, including
  emergency escalation, Doctor username login, Admin password reset scope,
  stale-session rejection, migration idempotency, and cross-hospital profile
  denial. Frontend tests, lint, and production build pass. Live synthetic tests
  cover profile, appointments, clinical updates, emergency contacts, PDF/PNG
  storage, sharing/expiry, session reset, and audit records.
- **Previously reported synthetic checks (not rerun here):** schema-valid
  symptom triage; appointment request/response and notification flow; generic
  coordinate facility lookup; Doctor lifecycle and role denial; profile access
  grant/revoke; clinical update visibility and denial after revocation;
  Patient/profile creation and activation; Department rename, uniqueness,
  assigned-Doctor guard and reactivation; emergency-contact primary and
  deactivation rules. Prior browser checks covered form validation,
  authorization, reload persistence, and Admin Department/Doctor lifecycle.
- These checks do not replace a complete database-backed end-to-end suite for
  every role workflow.
- The previous report also noted a transient Atlas TLS handshake failure in a
  fresh process. Its cause was not established; investigate if it recurs and
  do not disable TLS verification as a workaround.
- Cloudinary live integration is verified with synthetic accounts and files;
  continue to use synthetic test data and do not upload real medical records.
- Synthetic live checks cover Patient profile persistence, appointment decline,
  clinical updates, contact lookup, private files, and password reset. Browser
  acceptance and appointment acceptance-path tests remain outstanding.
- Configure Groq only after deciding whether symptom/profile data may be sent
  to that external provider; complete privacy and failure-path testing.
- Complete broad browser acceptance, accessibility, authorization, privacy,
  and security testing before any production use.
- Consider splitting the large role views into smaller feature components,
  expanding automated backend coverage, and reviewing the tracked backend
  `node_modules` files.
- Because backend `node_modules` is currently tracked, review `git status`
  after reinstalling backend dependencies; a separate change should untrack
  the vendor tree before relying on clean installs.

## Troubleshooting and safety notes

- API connection failures: check that the backend is running and that
  `VITE_API_URL` includes `/api`.
- CORS/socket failures: ensure backend `FRONTEND_URL` exactly matches the
  browser origin, including scheme and port.
- Database startup failures: verify `MONGODB_URI`, network access, and that the
  MongoDB deployment supports transactions. Do not disable TLS verification
  to work around connection errors.
- Document endpoints return `503` until all three Cloudinary values are
  configured.
- AI triage returns `503` when `GROQ_API_KEY` is absent.
- Login is limited to 10 attempts per 15 minutes. Avoid retry loops while
  rate-limited.
- Browser tokens are held in `sessionStorage`, not an HttpOnly cookie. Review
  this session design before production deployment.
- OpenStreetMap services are third-party dependencies for nearby facility
  search and geocoding; their availability and use policies apply.

## Requirements and verification matrix

| Feature | Frontend | Backend | Testing status | Remaining work |
|---|---|---|---|---|
| Admin-created Doctor and Patient accounts | `VERIFIED COMPLETE` | `VERIFIED COMPLETE` | `PARTIAL` | Synthetic accounts and reset flow passed; full create/edit/remove lifecycle is not covered |
| Role login, Doctor username, Admin password reset | `IMPLEMENTED` | `IMPLEMENTED` | `PARTIAL` | API reset, stale-session rejection, and forced password change passed; browser flow remains |
| Patient profile, symptoms, allergies, medications | `IMPLEMENTED` | `IMPLEMENTED` | `VERIFIED COMPLETE` | Synthetic live persistence and authorized profile access passed |
| Groq symptom triage | `IMPLEMENTED` | `IMPLEMENTED` | `PARTIAL` | One synthetic live request returned valid category/steps; full response safety review and clinician review remain |
| Four triage categories and fixed emergency escalation | `IMPLEMENTED` | `VERIFIED COMPLETE` | `PARTIAL` | Fixed red-flag path and one live non-emergency result passed; every warning phrase/provider failure combination remains untested |
| Medical PDF/image upload | `VERIFIED COMPLETE` | `VERIFIED COMPLETE` | `VERIFIED COMPLETE` | Live synthetic PDF/PNG workflow passed |
| Document viewing, sharing, revocation | `VERIFIED COMPLETE` | `VERIFIED COMPLETE` | `VERIFIED COMPLETE` | Live authorized and revoked access checks passed |
| External expiring secure links | `VERIFIED COMPLETE` | `VERIFIED COMPLETE` | `VERIFIED COMPLETE` | Synthetic verification, file download, revocation, and expiry rejection passed |
| Appointment requests | `VERIFIED COMPLETE` | `VERIFIED COMPLETE` | `PARTIAL` | Request, date/day validation, and decline passed; acceptance/browser status flow remains |
| Doctor accept/decline with guidance | `VERIFIED COMPLETE` | `VERIFIED COMPLETE` | `PARTIAL` | Decline reason and re-request date passed; acceptance and optional guidance remain untested |
| Clinical updates, bookmark, hide | `VERIFIED COMPLETE` | `VERIFIED COMPLETE` | `PARTIAL` | Structured update and hide passed; bookmark behavior remains untested live |
| Profile/document permission revocation | `VERIFIED COMPLETE` | `VERIFIED COMPLETE` | `VERIFIED COMPLETE` | Revoked profile/document access and unshared file denial passed |
| Doctor, Patient, Department management and password reset | `IMPLEMENTED` | `IMPLEMENTED` | `PARTIAL` | Doctor/Department edits and reset passed; complete account lifecycle and browser flow remain |
| Emergency contacts and Emergency page | `VERIFIED COMPLETE` | `VERIFIED COMPLETE` | `PARTIAL` | Emergency contact CRUD and SOS number lookup passed; browser map and location-denied flow remain |
| Nearby pharmacy/hospital lookup | `VERIFIED COMPLETE` | `VERIFIED COMPLETE` | `PARTIAL` | Live OpenStreetMap request passed; non-empty results and browser rendering were not asserted |
| Manual location fallback | `VERIFIED COMPLETE` | `VERIFIED COMPLETE` | `IMPLEMENTED BUT UNVERIFIED` | Browser location-denied flow not exercised |
| Socket.IO notifications | `VERIFIED COMPLETE` | `VERIFIED COMPLETE` | `PARTIAL` | Appointment notifications passed through API workflow; live socket delivery/reconnect not tested |
| Audit events | `IMPLEMENTED` | `VERIFIED COMPLETE` | `VERIFIED COMPLETE` | Synthetic view/share/revoke/hide audit rows verified |
| Migration and production HTTPS guard | `IMPLEMENTED` | `IMPLEMENTED` | `PARTIAL` | Migration and HTTPS logic syntax/unit reviewed; migration not applied and proxy deployment not tested |

Status meanings: `VERIFIED COMPLETE` means the named behavior passed the stated
test; `IMPLEMENTED` means code is present; `PARTIAL` means only some layers or
failure paths were tested; `BLOCKED` means credentials or external access are
required.

## Verification commands

```powershell
Set-Location .\HealthCareSystemBackEnd
npm test
npm run migrate
npm audit
npm audit --omit=dev

Set-Location ..\HealthCareSystemFrontEnd
npm test
npm run lint
npm run build
```

With the backend running and configured services available, run the isolated
synthetic live document workflow:

```powershell
Set-Location .\HealthCareSystemBackEnd
npm run cloudinary:live
```

The migration runner applies idempotent, additive schema changes to the
configured MongoDB database. Review the target `MONGODB_URI` before running it.
