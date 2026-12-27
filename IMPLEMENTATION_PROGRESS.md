# Healthcare System - Implementation Progress

**Last updated:** 2026-12-27

This document describes the features present in the project code, what has
actually been tested, and what still needs work. "Implemented" means the
feature exists in the code; it does not automatically mean that every real
account or production setup has been tested.

## 1. Project at a glance

- The frontend is a React application built with Vite.
- The backend is a Node.js and Express API.
- Mongoose connects the backend to MongoDB Atlas.
- Axios sends frontend requests to the API. It uses `VITE_API_URL` when set
  and otherwise uses `http://localhost:5000/api`.
- The application has separate Patient, Doctor, and Admin portals.
- The portals and shared-record page are loaded on demand to keep the initial
  frontend bundle smaller.

## 2. Sign-in, accounts, and access protection

- All three portals use the backend `POST /api/auth/login` endpoint. The
  frontend does not treat a local/demo result as a successful login.
- Email lookup is case-insensitive. Passwords are checked against bcrypt
  hashes; passwords and password hashes are not returned in login responses.
- Accounts must be active. The selected portal role must match the account's
  actual role.
- A signed JWT identifies the authenticated account. Protected API requests
  check the token and re-read the account so disabled accounts cannot keep
  using an old session.
- Admin-only and Doctor-only API routes check roles on the backend. A role
  supplied by the browser cannot grant access.
- The frontend checks the current session with the backend before showing
  protected portal content. Signing out removes the session token.
- JWTs are stored in browser `sessionStorage`; they are removed when the user
  signs out. They are not stored in an HttpOnly cookie.
- Login attempts are rate-limited. The login limit is 10 attempts per
  15 minutes. The frontend now shows a wait message when the API returns
  HTTP 429, instead of displaying a generic sign-in error.
- Admin accounts are initialized from backend environment settings only when
  the configured Admin email does not already exist. The startup process does
  not replace an existing Admin password. There is no public Admin
  registration route.
- Doctors and Patients are created through Admin-controlled APIs. New accounts
  can be required to change their temporary password before using the portal.
- An explicit Admin password recovery command exists. It requires a
  confirmation value and an apply flag; startup does not reset passwords.
- Socket.IO notifications require a valid JWT and active account. Accounts
  that must change their password cannot use the socket connection.

Related code: `HealthCareSystemBackEnd/routes/auth.js`,
`HealthCareSystemBackEnd/middleware/auth.js`,
`HealthCareSystemBackEnd/scripts/recover-admin-password.js`,
`HealthCareSystemFrontEnd/src/App.jsx`, and
`HealthCareSystemFrontEnd/src/portals/portalUtils.js`.

## 3. Patient portal

The Patient portal contains these sections and workflows:

- **Dashboard:** shows the Patient's appointments, uploaded-record count,
  clinical updates, and configured hospital emergency number.
- **My Profile:** lets the Patient save profile and health information such as
  allergies, medications, chronic conditions, blood group, and emergency
  contact.
- **AI Health Assistant:** sends symptom information and relevant profile
  context to the Groq-backed triage API. It presents a recommendation, next
  steps, warning signs, and follow-up questions. The result is informational,
  not a diagnosis or prescription. Medical documents are not sent for AI
  analysis.
- **Find Doctors:** lists active Doctors at the Patient's hospital and lets the
  Patient start an appointment request.
- **My Appointments:** creates appointment requests and shows their status and
  Doctor response.
- **Clinical Updates:** displays notes shared by the care team and lets the
  Patient update their read state.
- **Medical Records:** provides a private-record upload form, record listing,
  download/view, archive, and per-Doctor sharing controls. Uploads are limited
  to 15 MB and the backend checks that the file contents match the claimed file
  type.
- **Profile access:** lets the Patient grant or revoke a Doctor's access to
  profile information. Profile permission is separate from permission to read
  a document.
- **External secure link:** creates a link for selected records with a
  separate access code and expiry, and lets the Patient revoke it.
- **Emergency:** displays configured emergency contact information, supports
  nearby-place lookup and reverse geocoding, and provides emergency actions.
  The application does not invent a fallback hospital phone number.

Related code: `HealthCareSystemFrontEnd/src/portals/PatientPortal.jsx` and
`HealthCareSystemBackEnd/routes/patient.js`.

## 4. Doctor portal

- **Dashboard:** shows pending appointments, Patients sharing profiles, and
  clinical-update counts.
- **Shared Patients:** lists Patients who granted profile access. The Doctor
  can view permitted profile information, such as recorded allergies,
  medications, conditions, and blood group.
- **Appointments:** shows requests for that Doctor. The Doctor can accept or
  decline a request. A decline requires a reason and a date after which the
  Patient may request again.
- **Clinical Updates:** lets the Doctor add an update for a Patient whose
  profile access is currently granted. The Patient receives a notification.
- **Shared Documents:** lists documents shared specifically with that Doctor.
  The backend checks current permission and hospital scope before streaming a
  document.
- Patient profile access and document access are checked separately; revoking
  one does not grant or preserve the other.

Related code: `HealthCareSystemFrontEnd/src/portals/DoctorPortal.jsx` and
`HealthCareSystemBackEnd/routes/doctor.js`.

## 5. Admin portal

- **Dashboard:** displays hospital-level counts and service information.
- **Doctors:** create, search, filter, edit, deactivate, and reactivate Doctor
  accounts. The creation form collects a username, email, phone, specialty,
  Department, and temporary password.
- **Patients:** create Patient accounts and edit their basic account details
  and active state.
- **Departments:** create, list, rename, describe, deactivate, and reactivate
  Departments. Renaming a Department updates the Department name stored on
  assigned Doctors. A Department with active Doctors cannot be deactivated.
- **Emergency contacts:** manage hospital contacts, including which contact is
  primary. The API protects the single-primary-contact rule during updates.
- Admin operations are scoped to the Admin's hospital. Doctor accounts must
  refer to an active Department in the same hospital. Reactivating a Doctor
  requires an active Department.

Related code: `HealthCareSystemFrontEnd/src/portals/AdminPortal.jsx` and
`HealthCareSystemBackEnd/routes/admin.js`.

## 6. Medical records and external sharing

- Patients can upload, list, view/download, and archive their own records.
- Doctors can only access records with a current document-specific permission
  from the owning Patient and within the same hospital.
- Archiving a record revokes its active Doctor permissions and external links.
- A Patient can create an external link for up to 10 selected records. The raw
  link token is not stored in the database; a hash is stored instead.
- External links use a bcrypt-hashed access code, expire within the configured
  limit, can be revoked, and grant a short-lived, audience-scoped JWT only
  after successful verification.
- Document access and sharing actions are written to the audit log.
- Cloudinary is the configured private storage integration, but the required
  Cloudinary environment values are currently empty/unavailable. The API
  returns HTTP 503 when secure storage is not configured. Therefore record
  upload and actual document delivery have **not** passed end-to-end testing.

Related code: `HealthCareSystemBackEnd/routes/documents.js`,
`HealthCareSystemBackEnd/routes/sharing.js`, and the Cloudinary service.

## 7. Notifications, audit, and data records

- Notifications can be listed and marked read. Doctor appointment responses
  and clinical updates notify the Patient; Socket.IO supports live delivery.
- Important account, appointment, record, permission, and external-share
  actions are recorded as audit events.
- Main database models include Users, Hospitals, Departments, Patient
  Profiles, Appointments, Patient Access Permissions, Medical Documents,
  Secure Share Links, Clinical Updates, Notifications, Emergency Contacts,
  and Audit Logs.
- User records contain the role, active state, hospital relationship, and
  password hash. JSON serialization includes the `id` field expected by the
  frontend.

## 8. Backend setup and runtime behavior

- The backend loads configuration from its `.env` file. Required settings are
  checked before startup; secrets are not written into source code.
- MongoDB must connect and Admin initialization must finish before the HTTP
  server starts listening.
- Startup errors now identify the failing stage and report nested database or
  network error details while redacting MongoDB URIs and configured secrets.
- The API uses Helmet security headers, configured CORS, a JSON request-size
  limit, general API rate limiting, and tighter limits on sign-in and
  sensitive verification endpoints.
- `GET /api/health` reports whether the running backend sees MongoDB as
  connected.
- The frontend displays field validation, loading states, server messages,
  authentication errors, and connection failures rather than showing a
  success state when a request fails.

## 9. Feature checklist

| Feature | Status | Plain-language summary |
|---|---|---|
| Patient account setup | IMPLEMENTED | Admin creates Patient accounts; public self-registration is not used. |
| Patient profile | IMPLEMENTED | Profile and health details can be saved and read. |
| Symptom triage | INTEGRATION TESTED | Synthetic, non-personal input returned a schema-valid Groq response. |
| Personalized guidance | IMPLEMENTED | Triage input can include profile allergies, medication, and conditions. |
| Recommendations | IMPLEMENTED | Triage results connect to Doctor discovery, appointments, or emergency actions. |
| Medical record vault | BLOCKED | Private-storage code exists; Cloudinary setup is needed for real upload/download. |
| Appointment requests | INTEGRATION TESTED | Synthetic Patient request, Doctor response, history, notification, and invalid-input checks passed. |
| Doctor document sharing | BLOCKED | Permission checks and streaming code exist; Cloudinary is needed for delivery tests. |
| Emergency location finder | INTEGRATION TESTED | Generic-coordinate lookups through OpenStreetMap services returned valid results. |
| Emergency contact action | IMPLEMENTED | Configured hospital contact is displayed; unconfigured values are not fabricated. |
| External record sharing | BLOCKED | Hashed link, access code, expiry, and revocation are implemented; real file delivery needs Cloudinary. |
| Patient clinical updates | INTEGRATION TESTED | Synthetic authorized updates were visible to the Patient; a revoked Doctor was denied. |
| Doctor account management | INTEGRATION TESTED | Synthetic Doctor create/edit/deactivate/reactivate and role-denial checks passed. |
| Protected Patient access | INTEGRATION TESTED | Granting and revoking profile permission changed Doctor access as expected. |
| Doctor history review | IMPLEMENTED | Doctors can view profiles shared by Patients; documents require separate permission. |
| Doctor appointment management | INTEGRATION TESTED | Synthetic Doctor accepted a request; additional decline cases remain to test. |
| Admin Patient management | INTEGRATION TESTED | Synthetic Patient/profile creation and activation changes passed. |
| Admin Department management | INTEGRATION TESTED | Create, persistence, rename propagation, duplicate rejection, and deactivation/reactivation guards passed. |
| Admin emergency contacts | INTEGRATION TESTED | Primary-contact and invalid-target/deactivation cases passed with synthetic data. |

## 10. Validation already performed

- Frontend `npm run lint` and `npm run build` pass, including after the latest
  sign-in rate-limit message change.
- Backend JavaScript syntax checks passed for the source files in the previous
  validation pass; `node --check server.js` and `git diff --check` also passed
  after startup diagnostics were added.
- Synthetic Atlas API tests exercised authorization, account lifecycle,
  password hashing, Department references, profile permissions, appointments,
  notifications, emergency contacts, and clinical updates.
- Browser checks covered form validation, portal protection, Department and
  Doctor create/edit behavior, persisted reloads, and the Department/Doctor
  activation rules.
- Synthetic Doctor and Department QA records were removed after checking for
  remaining references. Other test passes also removed their generated
  records. Existing Admin credentials and unrelated user records were not
  changed during those tests.
- The current backend's `/api/health` endpoint recently reported MongoDB as
  connected. A separate fresh startup attempt on an ephemeral port reported a
  TLS handshake error while connecting to Atlas; this indicates a network or
  Atlas access condition may vary between processes/environments.
- The most recent sign-in API probe returned HTTP 429 with the 10-per-15-minute
  login limit exhausted and a `Retry-After` header. That response occurs before
  credentials are checked, so it does not confirm whether the supplied
  password is correct.

## 11. Work still needed and cautions

1. Configure Cloudinary and test real private upload, download, Doctor access,
   and external-link document delivery.
2. Complete Patient account/profile acceptance testing with a synthetic
   account.
3. After the sign-in cooldown expires, test one intended login attempt. Do not
   repeatedly retry during the cooldown; credentials have not been verified
   in the latest rate-limited request.
4. Investigate the fresh-process Atlas TLS handshake if it recurs. The observed
   error was `ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR`; the evidence does not by
   itself prove that an Atlas IP access-list rule is the cause. Do not disable
   TLS verification to work around it.
5. Complete broader browser acceptance, accessibility, privacy, and security
   testing before describing the entire FYP as production-ready.
6. The repository has pre-existing tracked deletions under
   `HealthCareSystemBackEnd/node_modules`; they were not restored as part of
   this documentation update.
