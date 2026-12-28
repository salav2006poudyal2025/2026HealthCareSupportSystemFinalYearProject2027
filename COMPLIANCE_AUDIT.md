# SmartCare compliance audit

Date: 2026-12-28

## Scope and evidence limits

The complete `Features.txt` and 28-page proposal PDF supplied by the user were
read. The traceability rows below follow the 20 Must/Could stories in the
proposal backlog and the matching Patient, Doctor, and Admin sections in
`Features.txt`. Proposal objectives and testing/design deliverables are listed
separately so project artefacts are not mistaken for runtime features.

The proposal PDF was extracted with the locally installed Poppler text
extractor. No local PDF renderer was found, so the proposal's diagrams and
wireframes were not visually inspected. The project has no Figma, draw.io,
PlantUML, or Mermaid design artefact files.

No live database, account, or storage workflow was run. The backend MongoDB
URI uses the Atlas scheme and is not labeled production in its configured
name, but the target cannot be established as an isolated development/staging
database from this evidence. The supplied test identities/passwords were not
used.

## Source-specific traceability matrix

Initial status is the state before the triage fallback correction in this
workspace. Final status requires evidence; the passing unit/component suite
does not establish full database-backed or browser workflow completion.

| ID / source story | Role | Expected behavior | Existing implementation | Initial status | Changes made | Final status | Test evidence / remaining case |
|---|---|---|---|---|---|---|---|
| ADM-01 (Admin doctors) | Admin | Create, view, edit, remove Doctor accounts; credentials and changes take effect immediately | Hospital-scoped CRUD/deactivation routes, password reset and Admin UI exist | PARTIALLY IMPLEMENTED | None in this audit | PARTIALLY IMPLEMENTED | Admin reset scope/session tests pass; browser lifecycle and live persistence not run |
| ADM-02 (Admin patients) | Admin | Create, view, delete Patient accounts without editing personal profile fields | Account create/list/deactivate endpoints exist; profile editing is Patient-only | PARTIALLY IMPLEMENTED | None | PARTIALLY IMPLEMENTED | No direct negative API test of Admin profile mutation; lifecycle not run |
| ADM-03 (Admin departments) | Admin/Patient | Create, edit, remove Departments, assign Doctors; inactive Departments hidden from Patient selection | Hospital-scoped Department routes and active-only Patient Doctor lookup exist | PARTIALLY IMPLEMENTED | None | PARTIALLY IMPLEMENTED | No current database-backed CRUD/selection test |
| ADM-04 (Admin emergency contacts) | Admin/Patient | Add/edit/remove validated emergency contacts, toggle active status, show active options | Contact routes, model, phone validation and Patient emergency lookup exist | PARTIALLY IMPLEMENTED | None | PARTIALLY IMPLEMENTED | Phone validation unit tests pass; CRUD and refresh persistence not rerun |
| DOC-01 (Doctor authentication) | Doctor | Admin-provisioned username/password, secure role session, reject unauthorized attempts | Doctor username login, JWT, active-account and session checks exist | PARTIALLY IMPLEMENTED | None | PARTIALLY IMPLEMENTED | Username login and rejection unit tests pass; supplied Doctor account/browser session not tested |
| DOC-02 (Doctor patient access) | Doctor/Patient | List only same-hospital Patients with current explicit permission | Backend checks hospital scope and active profile grants; document grants are separate | PARTIALLY IMPLEMENTED | None | PARTIALLY IMPLEMENTED | Cross-hospital Patient-ID attack test passes; complete direct API matrix and revocation not rerun |
| DOC-03 (Doctor history) | Doctor/Patient | Review authorized documents, uploaded records, medications and allergies; revoke removes view | Profile and document permissions are checked by separate routes | PARTIALLY IMPLEMENTED | None | PARTIALLY IMPLEMENTED | Source inspected; no current live test for all record types or revoked access |
| DOC-04 (Doctor appointments) | Doctor/Patient | Review request note/date/day/time, accept/decline; decline requires reason, follow-up date and guidance | Appointment schemas, response endpoint and patient result UI exist | PARTIALLY IMPLEMENTED | None | PARTIALLY IMPLEMENTED | Appointment acceptance/decline/resubmission browser workflow not run |
| DOC-05 (Doctor updates) | Doctor/Patient | Add text consultation/report/prescription notes; save author/time; Patient can view/save/delete own copy | ClinicalUpdate and ClinicalUpdateState models/routes and portal sections exist | PARTIALLY IMPLEMENTED | None | PARTIALLY IMPLEMENTED | No current browser test for timestamp display or independent copy deletion |
| DOC-06 (Doctor shared viewing) | Doctor/Patient | Doctor can open only selected files; unshared files remain inaccessible | Document download checks active per-document permission | PARTIALLY IMPLEMENTED | None | PARTIALLY IMPLEMENTED | Route inspected; current live unshared/revoked-file test not run |
| PAT-01 (Patient account) | Admin/Patient | Admin provisions account; Patient logs in; invalid/duplicate credentials rejected | Admin provisioning and role-aware login routes exist | PARTIALLY IMPLEMENTED | None | PARTIALLY IMPLEMENTED | Auth unit tests exist; supplied Patient identity and full login workflow not run |
| PAT-02 (Patient profile) | Patient | Edit personal details, allergies and medications; other roles cannot; persist changes | Patient-owned profile route and embedded health fields exist | PARTIALLY IMPLEMENTED | None | PARTIALLY IMPLEMENTED | Ownership checks in source; persistence and Admin direct-API denial not rerun |
| PAT-03 (Patient triage) | Patient | Use symptoms, allergies, medications and profile; output one of four actions; no diagnosis or prescription | Groq structured response schema and saved profile context exist; deterministic emergency signs precede provider | PARTIALLY IMPLEMENTED | Added a structured safety fallback for absent provider, invalid output and provider failure | PARTIALLY IMPLEMENTED | Emergency, absent-key and provider connection fallback tests pass; live Groq and clinician-reviewed cases outstanding |
| PAT-04 (Personalization / doctor discovery) | Patient | Use saved profile; request missing details; show admin-created Doctors or exact `Doctor Not Found` | Prompt includes symptoms, duration, severity, concerns, allergies, medications and chronic conditions; Doctor lookup is hospital-scoped | PARTIALLY IMPLEMENTED | None | PARTIALLY IMPLEMENTED | Prompt/source inspected; no live provider or UI empty/populated discovery test |
| PAT-05 (Health record vault) | Patient | Upload/organize PDF and image records; validate size; private later access; do not analyze with AI | Multer MIME/size/signature checks, Cloudinary, document metadata and owner routes exist | PARTIALLY IMPLEMENTED | None | PARTIALLY IMPLEMENTED | PDF/PNG signature unit tests pass; no storage workflow run in this audit |
| PAT-06 (Document viewing) | Patient | Reopen previously uploaded PDFs/images later without automatic AI analysis | Owner listing and download routes use private storage | PARTIALLY IMPLEMENTED | None | PARTIALLY IMPLEMENTED | Source inspected; current upload/relogin/download persistence not run |
| PAT-07 (Patient appointments) | Patient | Submit notes and preferred date/day/time; pending status; read Doctor decision and decline note | Patient request/list routes and UI fields exist; server validates date/day | PARTIALLY IMPLEMENTED | None | PARTIALLY IMPLEMENTED | No current persistence, acceptance or decline/resubmission E2E test |
| PAT-08 (Patient sharing) | Patient/Doctor/External | Explicitly select same-hospital Doctor/document; generate optional secure links; revoke | Per-document permission model and hashed/expiring external links exist | PARTIALLY IMPLEMENTED | None | PARTIALLY IMPLEMENTED | Source inspected; no current live grant/download/revoke sequence |
| PAT-09 (Location finder) | Patient | Emergency page finds real nearby pharmacies/hospitals; location denial has fallback | Leaflet/geolocation UI and Overpass/Nominatim API routes exist | PARTIALLY IMPLEMENTED | None | PARTIALLY IMPLEMENTED | Browser permission, manual location, provider failure and result authenticity not tested |
| PAT-10 (SOS) | Patient/Admin | Patient chooses configured hospital call or nearby hospital search; may choose record link sharing | SOS UI offers explicit call/search actions; Admin manages contact; share links are separate opt-in flow | PARTIALLY IMPLEMENTED | None | PARTIALLY IMPLEMENTED | No browser emergency-choice test; no call is auto-started by source |

## Proposal objectives and project deliverables

| ID | Proposal requirement | Status | Evidence / remaining work |
|---|---|---|---|
| PROP-OBJ-01 | Develop Patient, Doctor and Admin functions for records, sharing, appointments, clinical updates, accounts, departments and contacts | PARTIALLY IMPLEMENTED | Relevant portals/routes/models exist; full workflows not all exercised |
| PROP-OBJ-02 | Groq triage uses symptoms/profile/allergies/medications and returns exactly one action without diagnosis, prescription, or document analysis | PARTIALLY IMPLEMENTED | Structured schema and safe failure fallback; live Groq and clinician assessment not done |
| PROP-TEST-01 | Triage evaluation uses clinician-reviewed synthetic cases | NOT IMPLEMENTED / BLOCKED | No clinician-reviewed scenario set or clinician review evidence in repository |
| PROP-TEST-02 | Record pass/fail for uploads/sharing, appointment decisions and emergency tasks | PARTIALLY IMPLEMENTED | Automated unit evidence exists; complete workflow-by-workflow results remain unrecorded |
| PROP-TEST-03 | Document usability findings and limitations | PARTIALLY IMPLEMENTED | Limitations documented in this report; no observed usability study/findings supplied |
| PROP-TEST-04 | Black-box checks include valid/invalid input, login, permissions, uploads/viewing and emergency triage | PARTIALLY IMPLEMENTED | API/component suites pass; no full browser test suite or broad black-box run |
| PROP-TEST-05 | White-box review of auth, role access, sharing permission and appointment flows | PARTIALLY IMPLEMENTED | Source review and selected unit tests done; exhaustive conditional-path review not complete |
| PROP-TEST-06 | Validate performance, accessibility, deployment/free-tier behavior, document latency and notification reconnection; configure scheduled service monitoring | NOT IMPLEMENTED / BLOCKED | No performance/accessibility/deployment run or monitoring configuration was found; socket reconnect is present by library behavior but was not tested |
| PROP-DESIGN-01 | Produce wireframes for the specified Patient, Doctor and Admin pages | BLOCKED | Proposal PDF references wireframes, but no standalone design source was found and its embedded pages were not visually reviewed |
| PROP-DESIGN-02 | Include decomposition, use-case, activity, sequence and ER diagrams | PARTIALLY IMPLEMENTED | The PDF lists figures for these artefacts; extracted text does not validate diagram content or alignment with current code |

## Supplemental cross-cutting audit matrix

Status means verified by the commands/tests listed under each row. Source
presence alone is not a PASS.

| ID | Role | Requirement / expected behavior | Existing implementation and change | Initial | Final | Evidence / outstanding verification |
|---|---|---|---|---|---|---|
| AUD-AUTH-01 | All | Role-aware sign-in, account status, password hashing, expiring JWT, logout/session invalidation | Implemented; logout is client-side token removal; password reset invalidates session versions | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Backend tests cover Doctor username login, wrong credentials, reset scope, and stale token. No test identities or browser logout/expiry run |
| AUD-AUTH-02 | Admin | Admin provisions Doctors and Patients; Doctors cannot self-register | Admin account routes exist; public sign-up redirects to sign-in | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Source and frontend tests inspected; full create-login-persist UI workflow not run |
| AUD-ADMIN-01 | Admin | Create, view, edit, deactivate/delete Doctors; assign Departments; reset credentials | Hospital-scoped Admin routes and forms exist; deletion is deactivation | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Route/source inspection; complete browser lifecycle not run |
| AUD-ADMIN-02 | Admin | Create, view, deactivate Patients; do not edit medical profiles or records | Admin routes expose Patient account state and listing; no medical-profile edit route found | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Direct API negative test for medical profile mutation remains outstanding |
| AUD-ADMIN-03 | Admin/Patient | Department CRUD, Doctor assignment, inactive Department exclusion | Hospital-scoped Department routes and Patient lookup filter exist | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Live persistence and all CRUD paths not rerun |
| AUD-ADMIN-04 | Admin/Patient | Emergency contact CRUD, phone validation, active contact display | Contact routes/models and Patient emergency lookup exist | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Unit phone validation passes; live CRUD and refresh persistence not rerun |
| AUD-PAT-01 | Patient | Owner-only profile, allergies, medications, symptoms; persist across sessions | Profile route and embedded profile fields exist | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Ownership is backend-scoped; account-owner persistence/browser workflow not run |
| AUD-PAT-02 | Patient | Safe triage using symptoms, saved profile, allergies and medications; exactly one valid category; no diagnosis/prescription | Groq structured JSON schema, patient context, server red-flag escalation exist. Added structured missing-key, provider-error, and invalid-response fallback | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Backend tests verify emergency escalation, missing-key fallback, and provider connection-error fallback; no live Groq or clinician-reviewed scenario suite |
| AUD-PAT-03 | Patient | Action for each category; exact `Doctor Not Found`; SOS requires user action | Patient UI contains Pharmacy, Doctor, and Emergency actions; no-doctor text is exact; emergency call is an explicit button | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Source inspected; browser action flows and populated/empty states not exercised |
| AUD-PAT-04 | Patient | Upload/view/organize/delete own PDF and image records with protected storage | Multer limits/signature checks, Cloudinary service, ownership routes and sharing-aware archive exist | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | File signature unit tests pass. No live file workflow rerun in this audit |
| AUD-PAT-05 | Patient/Doctor | Appointment request fields, date/day consistency, timestamps, accept/decline with explanation | Appointment routes/models and role views exist; decline validation is present | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | No database-backed acceptance or full browser workflow run |
| AUD-PAT-06 | Patient/Doctor/External | Patient-selected sharing, revocation, expiring unguessable external links | Per-document grants and hashed 32-byte link tokens, hashed access codes, expiry/revoke checks exist | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Source inspection only in this audit; current revocation behavior not rerun against storage |
| AUD-PAT-07 | Patient | Emergency map, location permissions, manual fallback, real facility results, SOS | Leaflet UI and backend Overpass/Nominatim routes exist | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Browser geolocation, denial, provider outage, and live result authenticity not tested |
| AUD-DOC-03 | Doctor | Admin-issued login, role routing and protected APIs | JWT/auth middleware, Doctor route authorization and Admin provisioning exist | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Unit sign-in tests pass; full browser role routing not run |
| AUD-DOC-04 | Doctor/Patient | Doctor sees only same-hospital Patients with active relevant permission | Profile/document access is split and checked in backend routes | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Cross-hospital profile ID attack test passes; broader document/revoke tests not rerun |
| AUD-DOC-05 | Doctor/Patient | Doctor views only authorized history, allergies, medications and shared documents | Profile grants and separate document grants are modeled and route checked | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Route inspection; complete access matrix and revoke-after-download checks not rerun |
| AUD-DOC-06 | Doctor/Patient | Manage appointments, require decline reason/guidance, patient sees response and may resubmit | Appointment response schema/route and patient status UI exist | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | No current end-to-end acceptance/decline/resubmission test |
| AUD-DOC-07 | Doctor/Patient | Separate Clinical Updates Page and patient-owned copies removable independently | ClinicalUpdate and ClinicalUpdateState models/routes exist; UI section is present | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Source inspection; doctor identity, timestamp display, copy/delete browser flow not rerun |
| AUD-SEC-01 | All | Role, object, hospital, ownership and consent authorization on backend | Auth middleware and scoped route queries exist | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | One cross-hospital negative test passes; exhaustive direct API attack tests outstanding |
| AUD-SEC-02 | All | bcrypt, JWT expiry/signature, rate limits, restricted CORS, safe errors, no exposed secrets | Code uses bcryptjs/JWT/rate limit/CORS/Helmet; API keys read server-side | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Source inspected; penetration, deployment CORS, log review, and automated dependency audit unavailable |
| AUD-SEC-03 | Patient/Doctor | Upload validation, private storage, immediate share revocation | MIME/size/signature validation and runtime permission checks exist | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | PDF/PNG signature tests pass; live storage and revocation not run |
| AUD-DB-01 | All | Required models, relationships, validation, ownership, hospital scope, timestamps/indexes | Mongoose models exist for users, hospital, profile, appointments, docs, access, links, updates and contacts | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | No dedicated persisted AI Triage Assessment model found; proposal does not specify triage persistence |
| AUD-E2E-01 | All | Ten listed cross-role workflows and failure cases | Unit/component test suites exist | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | No Playwright suite/config found; no browser E2E executed |
| AUD-UI-01 | All | Mobile/tablet/desktop, accessibility, navigation, loading/errors/empty states | Shared responsive shell and forms exist | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Build/lint pass; viewport, keyboard and accessibility audit not run |

## Technology compliance

| Technology | Expected purpose | Observed implementation | Status / correction |
|---|---|---|---|
| React | Frontend | `react` 19.3.1, `react-dom` 19.3.1 | PASS for inspected dependency and imports |
| Vite | Frontend tooling | Vite 8.4.0 and React/Tailwind plugins | PASS; production build passed |
| Tailwind CSS | Styling | Tailwind 4.3.5 via Vite plugin and CSS import | PASS for configured/used integration |
| React Router DOM | Routing | 7.18.8; `BrowserRouter`, `Routes`, `Route`, `Navigate`, `Link` used | PASS |
| React Hook Form | Form state | 7.94.0; `useForm` used by authentication form | PASS for observed use |
| Zod | Validation | 4.6.7 used in frontend auth and backend request schemas | PASS for observed use |
| Axios | HTTP client | 1.23.0 shared API client and bearer interceptor | PASS |
| Lucide React | Icons | 1.96.0 imported in landing, emergency and shell/dialog components | PASS |
| Node.js / Express | API runtime | Node v22.14.0; Express 5.3.0 | PASS for local runtime and manifest |
| Mongoose / MongoDB Atlas | Persistence | Mongoose 9.13.6; `MONGODB_URI` configured in local env; app connects at startup | PARTIALLY IMPLEMENTED; live connectivity and target environment not verified |
| JWT / bcryptjs | Authentication | jsonwebtoken 9.0.3; bcryptjs 3.0.3 | PASS for source usage; live login not run |
| cors / Multer | API policy / file intake | cors 2.8.6; multer 2.5.0 with memory and signature validation | PASS for source usage; deployment policy and live files unverified |
| Cloudinary | Private PDFs/images | cloudinary 2.12.1 service; environment entries configured | PARTIALLY IMPLEMENTED; no live credentials/storage operation in this audit |
| Groq Cloud API | AI triage | groq-sdk 1.6.0; server-side key; structured output and fallback | PARTIALLY IMPLEMENTED; live provider and clinician validation not run |
| Leaflet / React Leaflet / OSM | Maps and facility search | leaflet 1.9.4, react-leaflet 5.0.0, browser geolocation, Overpass and Nominatim backend calls | PARTIALLY IMPLEMENTED; map/provider end-to-end not run |
| Socket.IO / client | Live notifications | socket.io 4.8.4, socket.io-client 4.8.4; JWT-authenticated user rooms | PARTIALLY IMPLEMENTED; live reconnect/delivery not exercised |
| Node Crypto / secure links | Random tokens and secure sharing | `crypto.randomBytes(32)`, stored token hash, expiry, revocation, bcrypt access code | PASS by source inspection; live end-to-end not rerun |
| VS Code, Git/GitHub, Postman, Figma | Development/project tools | VS Code is the current IDE and a Git repository exists; GitHub, Postman and Figma usage is not evidenced by project files | PARTIALLY VERIFIED; remaining tool use needs project history/design/API-test evidence |
| Vercel / Render | Deployment | No `vercel.json`, `render.yaml`, or Dockerfile found | BLOCKED / no deployment config observed |

## Changes made

| Bug / gap | Root cause | Files changed | Fix | Verification |
|---|---|---|---|---|
| AI triage unavailable or invalid output did not return the structured fallback expected by the UI | Missing Groq returned 503; malformed output returned 502; provider/network failures could return generic server errors | `HealthCareSystemBackEnd/utils/triageSafety.js`, `HealthCareSystemBackEnd/routes/patient.js`, `HealthCareSystemBackEnd/test/core.test.js` | Added one explicit `DOCTOR_CONSULTATION` fallback, marked as fallback and not a clinical assessment, with prompt emergency escalation; use it for missing key, invalid output, and provider failures | Backend suite passes 20 tests, including fallback helper, missing-key route, and provider connection-failure route |

## Test report

| Test | Expected | Actual | Result |
|---|---|---|---|
| Frontend Vitest | Existing component suite passes | 10 files, 25 tests passed | PASS |
| Frontend ESLint | No lint errors | Completed with exit code 0 | PASS |
| Frontend Vite production build | Build succeeds | 2,502 modules transformed; build completed | PASS |
| Backend `node --test` | Route/utility tests pass | 20 tests passed, 0 failed | PASS |
| Backend JS syntax check | All project JS parses | All source files checked | PASS |
| `npm audit` both packages | Dependency vulnerability report | Registry audit endpoint unreachable in environment | BLOCKED |
| Browser E2E (Playwright/equivalent) | Role workflows pass | No E2E runner/config found and none executed | BLOCKED |
| Live DB / Cloudinary / Groq workflows | Isolated synthetic workflow passes | Not run; configured target not proven isolated | BLOCKED |
| Admin/Doctor/Patient supplied identities | Successful/negative auth tests | Credentials were not available in task content and identities were not used | BLOCKED |

## Remaining limitations

- The feature list and proposal have been traced, but the proposal diagrams
  and wireframes were not visually checked and several test objectives lack
  evidence.
- This is not a production-readiness certification. Current source stores the
  browser bearer token in `sessionStorage`; a production threat-model review
  remains necessary.
- Full browser E2E, small-screen accessibility, direct API negative tests,
  live provider failure tests, and isolated replica-set workflow tests remain
  unverified.
- The configured `.env` was not read into this report and no secret value was
  printed. Its existence/configured state alone does not prove the service
  target is safe for synthetic writes.
- Dependency audit could not reach npm's audit endpoint.
- Deployment files for Vercel/Render were not found.

## Final status

The repository builds and its current frontend/backend automated suites pass.
The triage provider-failure path is now structured and safety-oriented. The
application does **not** meet a verified 100% completion claim: mandatory
end-to-end, clinician-reviewed triage, live integration,
security, accessibility, and deployment checks remain incomplete or blocked.
