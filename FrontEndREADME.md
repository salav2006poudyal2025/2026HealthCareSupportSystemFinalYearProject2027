# Frontend Report

The visible application is branded **SmartCare**. “Healthcare System” remains
the academic project topic name where that distinction is documented.

## Purpose and current state

The frontend is a Vite-built React single-page application for Admin, Doctor,
and Patient workflows, plus a public landing/sign-in experience and an
external shared-record page. It is implemented in JavaScript/JSX. The app
selects views by inspecting `window.location.pathname`; it does not currently
use the declared React Router package.

The functional portal flows and server integration are present. Real record
upload/download depends on backend Cloudinary configuration. This report
describes code and configuration, not a production readiness certification.

## Dependencies and scripts

Declared runtime dependencies in `package.json`:

| Package | Role in this frontend |
|---|---|
| `react`, `react-dom` | UI and browser rendering |
| `axios` | JSON and binary HTTP requests to the API |
| `socket.io-client` | Live notification connection |
| `leaflet`, `react-leaflet` | Emergency location map and facility markers |
| `lucide-react` | Declared but not imported by current source; icons are inline SVG in `src/components/Icon.jsx` |
| `react-router-dom` | Declared but not imported; pathname dispatch is currently hand-written |
| `react-hook-form` | Declared but not imported; forms use browser `FormData` |
| `zod` | Declared but not imported by current frontend source |

Dev dependencies include Vite, the React and Tailwind Vite plugins, Tailwind
CSS, ESLint, the React Hooks/Refresh lint plugins, browser globals, and React
type packages. `package-lock.json` pins the resolved dependency graph.

| Command | Effect |
|---|---|
| `npm run dev` | Start Vite development server |
| `npm run build` | Build static assets into ignored `dist/` |
| `npm run preview` | Preview the built assets |
| `npm run lint` | Run ESLint over the frontend project |

Install from `HealthCareSystemFrontEnd` with `npm ci`. Use
`if (-not (Test-Path .env)) { Copy-Item .env.example .env }` in PowerShell to
create the local environment file without overwriting an existing one.

## Frontend environment

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` | Axios API base path; the notification client derives the Socket.IO origin from this URL |

`VITE_*` values are public build-time settings; do not put private API keys or
server secrets in them.

## Directory and file inventory

### Frontend root

- `.env.example` — local API URL template.
- `.gitignore` — excludes dependencies, build output, local logs, and editor files.
- `eslint.config.js` — ESLint configuration for JavaScript/JSX, React Hooks,
  React Refresh, and browser globals.
- `index.html` — Vite HTML shell, metadata, page title, and `#root` mount.
- `package.json` — scripts and direct runtime/development dependencies.
- `package-lock.json` — reproducible npm dependency resolution.
- `vite.config.js` — Vite React and Tailwind CSS plugins.

### `public/`

- `favicon.svg` — static favicon artwork; the current HTML shell does not
  explicitly link it.
- `icons.svg` — static icon artwork/sprite; current application code does not
  reference it.

### `src/`

- `App.jsx` — top-level route selection based on path segments; defines the
  view dispatch and lazy-loads the portals and shared-record view.
- `App.css` — landing-page and authentication-page styles and responsive
  presentation.
- `api.js` — shared Axios client, API base URL, timeout, and bearer-token
  request interceptor using `sessionStorage`.
- `index.css` — Tailwind import, global typography/layout defaults, focus
  styles, and selection colors.
- `main.jsx` — React root creation, global CSS entry, and Strict Mode wrapper.

#### `src/components/`

- `Brand.jsx` — shared Healthcare System wordmark used by the landing and
  authentication pages.
- `Icon.jsx` — shared inline SVG icon renderer used by those pages.

#### `src/data/`

- `roles.js` — shared role labels, URL keys, icons, copy, and landing-card
  feature data.

#### `src/pages/`

- `AuthPage.jsx` — role-specific sign-in, rate-limit/error messaging, and
  first-login password change flow.
- `LandingPage.jsx` — public marketing page and role selection.

#### `src/assets/`

- `hero.png` — raster illustration asset; no current source reference found.
- `react.svg` — Vite starter artwork; no current source reference found.
- `vite.svg` — Vite starter artwork; no current source reference found.

#### `src/portals/`

- `AdminPortal.jsx` — Admin dashboard and UI for Doctor, Patient, Department,
  and emergency-contact management; calls `/admin/*`.
- `DoctorPortal.jsx` — Doctor dashboard, permitted Patient profile access,
  appointment responses, clinical updates, and shared-document view.
- `NotificationCenter.jsx` — loads/marks notifications and connects to
  Socket.IO for live updates; displays fallback messaging if live transport
  fails.
- `PatientPortal.jsx` — Patient profile, AI triage, records/sharing,
  appointments, clinical updates, Doctor discovery, and emergency/location
  sections.
- `SharedRecordsPage.jsx` — public share-link access-code form and short-lived
  shared-document browsing/download flow.
- `portal.css` — shared portal, navigation, card, form, notification, map, and
  list styles. Imported globally by `App.jsx`.
- `portalUtils.js` — shared sign-out, guarded portal-session verification, and
  private-document blob opening helpers.

The frontend's current project source is the inventory above. `node_modules/`
and `dist/` are generated frontend directories and are ignored rather than
treated as application source.

## Component and request flow

1. `main.jsx` mounts the route-selection entry in `App.jsx`.
2. `App.jsx` matches `/`, `/<role>/sign-in`, `/<role>/dashboard`, and
   `/shared/<token>` path shapes. It renders `LandingPage`/`AuthPage` and
   lazy-loads portal bundles.
3. `AuthPage` posts the requested role and credentials to `/auth/login`. The
   returned JWT is kept in `sessionStorage` as `healthcare-token`. A
   temporary-password response opens the password-change form; otherwise the
   browser navigates to the role dashboard.
4. `api.js` adds the bearer token unless a request supplies its own
   authorization header. Portals use `portalUtils.usePortalGuard` and API
   authorization; the backend remains the authority for access.
5. `NotificationCenter` fetches persisted notifications and opens a Socket.IO
   connection using the same token. The backend persists first and emits to
   the authenticated user's socket room.
6. `PatientPortal` uses React Leaflet and browser geolocation. The backend
   proxies nearby-facility and reverse-geocoding requests to OpenStreetMap
   services.

Forms primarily use native HTML validation and `FormData`; portal-local React
state manages selected sections, loading indicators, errors, and notices.
There is no separate global state library.

## Frontend progress

### Implemented

- Landing page, role selection, sign-in, temporary password change, and
  lazy-loaded role dashboards.
- Admin account/Department/contact management.
- Doctor appointment, shared profile, clinical update, and shared document
  views.
- Patient profile, appointments, profile permissions, clinical updates,
  notifications, emergency search, document permissions, and external link
  flows.
- Axios bearer authentication, error/loading presentation, and live
  notification client.
- SmartCare branding across the landing page, authentication, role dashboards,
  and shared-record page.
- Authorized Doctor Patient selection for clinical updates, including loading,
  empty-list, and API-error presentation.
- Patient Emergency geolocation, place-name fallback, hospital/pharmacy search,
  map markers, retry messaging, and SOS calling when configured.
- Shared role dashboard shell with responsive sidebar/drawer navigation,
  page headers, premium cards, status badges, quick actions, and mobile layouts.
- React Router client-side routes for public, authentication, role dashboard,
  and external shared-record paths.
- React Hook Form and Zod validate authentication and temporary-password flows.
- Patient dashboard redesign includes an emergency banner, task-oriented quick
  actions, accessible appointment statuses, and categorized AI triage results.
- Patient profiles expose editable symptoms alongside allergies and current
  medications. Doctor clinical updates provide separate note, result-summary,
  and text-prescription fields.
- Patient and Doctor record lists and doctor search use shared responsive
  pagination for long result sets.
- Role dashboards use the shared AppShell, responsive drawer navigation,
  page headers, status badges, mobile-safe cards, and keyboard Escape handling.

### Known limitations and follow-up

- The frontend uses hand-written pathname dispatch despite declaring
  `react-router-dom`; direct navigation and unknown-path behavior should be
  included in browser acceptance testing before changing routing.
- `lucide-react`, `react-router-dom`, `react-hook-form`, and `zod` are currently
  unused direct dependencies. Remove them only after confirming they are not
  intentionally reserved for imminent work.
- Several starter/static assets (`hero.png`, `react.svg`, `vite.svg`,
  `public/icons.svg`, `public/favicon.svg`) have no current reference; verify
  design intent before removing them.
- The portal implementations and `App.jsx` are comparatively large and mix
  view rendering with request/state logic. Split by feature only with focused
  regression tests to preserve current portal workflows.
- The current UI uses session storage for bearer tokens. This is not equivalent
  to an HttpOnly cookie and should be reviewed for a production threat model.
- The frontend suite currently passes 25 component tests. Browser-level tests
  for auth redirects, live permissions, location-denied behavior, and small-
  screen acceptance remain outstanding.
- Medical document controls are integrated with the verified live backend
  document workflow. Real browser acceptance remains to be performed.
- AI symptom requests include symptoms and selected profile context when
  Groq is configured. Obtain appropriate privacy review/consent for external
  processing; uploaded medical documents are not sent for triage.

Run `npm run lint` and `npm run build` from this directory to validate the
frontend.

## Testing and new verification

`npm test` now runs Vitest and React Testing Library. The initial authentication
tests cover required sign-in fields and mismatched password-change confirmation.

Additional commands:

```powershell
npm test
npm run lint
npm run build
```

The Emergency section now includes manual latitude/longitude fallback when
browser geolocation or permission is unavailable. React Router DOM and React
Hook Form remain declared dependencies but are not the active routing/form
implementation; do not describe them as implemented features.
