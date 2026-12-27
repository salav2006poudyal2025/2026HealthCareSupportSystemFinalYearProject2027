# Healthcare System implementation status

This is a status snapshot, not a claim that the complete FYP checklist has passed end-to-end acceptance testing.

## Authentication and environment

- The React sign-in calls the Express `POST /api/auth/login` endpoint; the frontend demo-success path and public Admin registration are removed.
- The backend normalizes email lookup, verifies bcrypt hashes, checks account activity and requested role, rate-limits login attempts, and issues JWTs. Admin/Doctor/Patient portals query protected backend routes before displaying protected content.
- Accounts marked `mustChangePassword` are restricted to the password-change API, and the sign-in UI requires an update before redirecting to a portal. Socket authentication also rejects those sessions.
- Startup initializes the configured Admin only when no matching account exists; it does not replace an existing password. The explicit recovery CLI requires confirmation and `--apply`.
- The current source connected successfully to the existing Atlas cluster during the previous pass. Its URI has no database path, so the effective database is `test`; no existing records were moved, deleted, or changed. The user now reports that Admin login is resolved; credentials and account state have not been rechecked in this pass.

## FYP requirements

`IMPLEMENTED` means code paths/UI have been added; it does not mean the feature has passed an integration test. Cloudinary-dependent items remain blocked until configuration is supplied.

| ID | Requirement | Status | Implementation / remaining verification |
|---|---|---|---|
| P01 | Patient account setup | IMPLEMENTED | Admin-created Patient accounts, login, role guard, and profile UI; end-to-end account lifecycle still needs browser acceptance testing. |
| P02 | Patient profile management | IMPLEMENTED | Profile API and portal; verify persistence and field validation against Atlas. |
| P03 | Smart symptom triage | INTEGRATION TESTED | Groq model was updated to a currently available strict-JSON-schema model; synthetic non-personal triage returned HTTP 200 with a schema-valid response. |
| P04 | Personalized AI guidance | IMPLEMENTED | Current profile allergies, medications, and conditions are included in triage input; verify privacy/response behavior with configured Groq. |
| P05 | Action-oriented recommendations | IMPLEMENTED | Doctor discovery, appointment CTA, and emergency actions; run portal/API flow tests. |
| P06 | Health record vault | BLOCKED | Private upload and authenticated delivery code exists; Cloudinary credentials are absent, so storage integration is unavailable and unverified. |
| P07 | Appointment requests | INTEGRATION TESTED | Synthetic Patient request, Doctor acceptance, history/notification endpoints, and invalid date/time/day rejection passed; generated test records were removed. |
| P08 | Secure Doctor document sharing | BLOCKED | Scoped grant/revoke and server-proxied private download code exists; Cloudinary configuration is required for end-to-end tests. |
| P09 | Emergency location finder | INTEGRATION TESTED | Overpass and Nominatim returned valid responses for generic coordinates; browser location-denial UX remains untested. |
| P10 | Emergency SOS | IMPLEMENTED | Configured hospital/contact number is shown; no fallback number is fabricated. Test configured and unconfigured states. |
| P11 | External secure record sharing | BLOCKED | Hashed random link, bcrypt access code, expiry/revocation, and scoped short-lived JWT are implemented; depends on P06 for actual document delivery. |
| P12 | Patient clinical updates | INTEGRATION TESTED | Synthetic Doctor update was readable by the Patient while permission was granted; update after revocation was denied. |
| D01 | Doctor account management | INTEGRATION TESTED | Admin-created Doctors use bcrypt-hashed temporary passwords, Department references, and hospital-scoped create/edit/deactivate/reactivate APIs. Synthetic browser/API lifecycle and role-denial checks passed. |
| D02 | Protected Patient access | INTEGRATION TESTED | Synthetic Patient grant/revoke was tested; Doctor profile access changed from denied to allowed and back to denied. |
| D03 | Patient history review | IMPLEMENTED | Doctor can view profile data explicitly shared by the Patient; records require separate document permissions. |
| D04 | Appointment management | INTEGRATION TESTED | Synthetic Doctor accepted a Patient appointment; invalid decline/date cases remain for additional testing. |
| D05 | Clinical updates | INTEGRATION TESTED | Synthetic authorized update creation and Patient read succeeded; revoked-permission write was denied. |
| D06 | Shared document viewer | BLOCKED | Server checks current permissions and streams private Cloudinary content; Cloudinary credentials are missing. |
| A01 | Doctor management | INTEGRATION TESTED | Hospital-scoped Admin UI/API, search and Department filtering; synthetic create, persisted reload, edit, deactivate/reactivate, Department relationship, and Doctor-role denial checks passed. |
| A02 | Patient account management | INTEGRATION TESTED | Synthetic Admin-created Patient and profile persisted atomically; password was hashed and account activation/deactivation worked. |
| A03 | Department management | INTEGRATION TESTED | Synthetic create/list persistence, description, duplicate rejection, rename propagation to assigned Doctors, active-Doctor deactivation guard, and Department/Doctor reactivation checks passed. QA records were removed after reference checks. |
| A04 | Emergency contact management | INTEGRATION TESTED | Synthetic contacts passed concurrent-primary, missing-target, inactive-primary, deactivation, and promotion checks. |

## Validation performed in this pass

- `node --check` succeeded for all 27 backend JavaScript source files.
- Frontend `npm run lint` and `npm run build` pass; Admin, Doctor, Patient, and shared-record portals are split into lazy-loaded chunks.
- A disposable Atlas integration test passed Admin Doctor/Patient lifecycle, duplicate department rejection, password hashing, atomic Patient/profile creation, and concurrent emergency-contact primary-state checks. It used a test-only Admin authorization stub to isolate route logic; it did not test Admin login. All generated records were removed in `finally`.
- Browser checks confirmed Admin sign-in form required-field validation and that an unauthenticated visit to `/admin/dashboard` returns to `/admin/sign-in`. No Admin credentials were entered or checked.
- Earlier disposable Atlas checks covered password-change gating, role denial, profile grant/revoke, clinical updates, appointment creation/acceptance and validation, notifications endpoints, and invalid map coordinates. Groq triage and OpenStreetMap lookups were exercised with synthetic input/generic coordinates. Document upload returned the expected 503 because Cloudinary is unconfigured.
- A current-source backend instance connected to Atlas on a temporary local port during the previous pass. Invalid password, unknown email, missing credentials, wrong requested role, and unauthenticated Admin/Doctor/Patient routes returned their expected rejection statuses. The user reports the Admin login issue has since been fixed; no Admin credentials were checked during this pass.
- In this pass, the authenticated current-source API on port 5101 connected to Atlas. Synthetic Department creation/list persistence and description, Doctor creation/list persistence without returning a password hash, Doctor edits, Department rename propagation, duplicate rejection, and Doctor/Department deactivate/reactivate behavior were exercised. Active Doctors prevented Department deactivation (409); Doctors could not be reactivated under inactive Departments (400). Admin dashboard returned 200 for an Admin session, 401 without a session, and 403 for a Doctor session. The exact synthetic Doctor and Department were removed after confirming no remaining references.
- The already-running backend on port 5000 is stale relative to the current source: an authenticated request to `/api/admin/departments` returned Express 404, although that route exists in the current source. The current source instance on port 5101 connected to Atlas and exposed the route. The existing port-5000 and port-5173 processes were left untouched; restart the backend from `HealthCareSystemBackEnd` to make the current routes available to the existing frontend.

## Remaining blockers and cautions

- Supply Cloudinary environment configuration before claiming document upload/download or external-record sharing works end-to-end. Empty optional settings are documented in `HealthCareSystemBackEnd/.env.example`.
- Groq is configured and synthetic triage was tested. The route now uses `openai/gpt-oss-20b` strict JSON Schema output because the previously configured model ID returned `model_not_found`.
- Patient account/profile acceptance testing remains. Doctor and Department Admin workflows were tested with synthetic Atlas records and those records were removed; the existing Admin account and unrelated records were not changed.
- Restart the stale backend currently serving port 5000 from the current source before using the existing frontend. The source was verified on port 5101 without stopping or replacing the existing server.
- Verify the resolved Admin password login in the user's running application without changing or resetting credentials. This pass tested Admin authorization with a short-lived locally signed JWT, not Admin password login.
- The repository worktree contains pre-existing tracked deletions under `HealthCareSystemBackEnd/node_modules`; they were not restored or otherwise changed as part of this work.
