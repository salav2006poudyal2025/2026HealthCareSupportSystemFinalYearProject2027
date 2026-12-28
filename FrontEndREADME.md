# SmartCare Website Guide

The frontend is the part of SmartCare that people see and use in a web browser. It includes the public pages and the Administrator, Doctor, and Patient portals.

The website asks the backend to sign people in, load information, and save changes. It does not store the main application records by itself.

## What people can do

### Administrator

Manage Doctor and Patient accounts, departments, emergency contacts, and password resets. Administrators create the accounts people use to access the system.

### Doctor

Review patient profiles that patients have shared, respond to appointment requests, write clinical updates, and open documents that patients have specifically shared.

### Patient

Manage a profile, request appointments, upload records, share selected information with a Doctor, read clinical updates, and use emergency support tools.

### Public pages

The home page describes SmartCare. People can choose a role to sign in. Sign-up links lead back to sign-in because Administrators create accounts. The website also has a public emergency page and a secure shared-record page.

## Open the website locally

You need Node.js and npm. Start the backend first using the [backend guide](./BackEndREADME.md).

In PowerShell, run:

    Set-Location .\HealthCareSystemFrontEnd
    npm ci
    Copy-Item .env.example .env
    npm run dev

If .env already exists, keep it and edit it instead of copying over it. The terminal prints the website address. It is usually http://localhost:5173.

The website expects the backend at http://localhost:5000/api. If your backend uses another address, set VITE_API_URL in HealthCareSystemFrontEnd\.env to the full API address, including /api, then restart the frontend.

## Main pages

| Page | Address |
|---|---|
| Home | / |
| Public emergency information | /emergency |
| Administrator sign-in | /admin/sign-in |
| Doctor sign-in | /doctor/sign-in |
| Patient sign-in | /patient/sign-in |
| Administrator portal | /admin/dashboard |
| Doctor portal | /doctor/dashboard |
| Patient portal | /patient/dashboard |

People need a valid account to open a signed-in portal. If they are not signed in, the website sends them to the appropriate sign-in page.

## Features that need extra setup

- **Medical files** — uploads and downloads use private Cloudinary storage. Add all three Cloudinary settings to the backend before using these actions.
- **AI symptom guidance** — the backend needs a Groq API key. Without it, the AI service may be unavailable. The backend still has built-in urgent warning guidance.
- **Nearby hospitals and pharmacies** — automatic search needs browser location access. People can enter a place manually. Search results and map tiles depend on OpenStreetMap services and internet access.
- **Live notifications** — notifications are saved by the backend and can appear live while the user is signed in and connected.

## Useful frontend commands

Run these from the HealthCareSystemFrontEnd folder.

| Command | What it does |
|---|---|
| npm run dev | Starts the local website |
| npm run build | Creates website files for deployment |
| npm run preview | Previews a production build locally |
| npm run lint | Checks source files for common code issues |
| npm test | Runs automated frontend tests |

## Where the website files are

You do not need to open these folders to use SmartCare. They are here for anyone who wants to explore the project.

- src/App.jsx connects website addresses to pages.
- src/pages/ contains the home, sign-in, and public emergency pages.
- src/portals/ contains the three signed-in portals and their shared styles.
- src/components/ contains reusable items such as dialogs and navigation.
- src/api.js connects the website to the backend.
- public/ contains files served directly by the website.

## Medical use

This frontend is part of an academic prototype. It is not an approved medical device or production clinical system. AI guidance is not a diagnosis or prescription. Do not enter real patient information unless the organization using the system has completed the required clinical, privacy, security, and legal reviews.

For overall setup, see the [main project guide](./README.md). For server and database details, see the [backend guide](./BackEndREADME.md).
