# SmartCare Healthcare System

SmartCare is a final-year project that helps a hospital team and its patients manage common care tasks in one place. The project folder is named Healthcare System.

This guide explains the project and shows how to start it on a local computer. Setup requires Node.js, npm, and a MongoDB database.

## What SmartCare does

The system has three account types. A hospital Administrator creates and manages the accounts.

- **Administrator** manages Doctor and Patient accounts, departments, and emergency contacts.
- **Doctor** reviews information patients have shared with them, responds to appointment requests, and sends clinical updates.
- **Patient** manages a profile, requests appointments, uploads records, chooses what to share, reads clinical updates, and finds emergency support.

The public website also includes general symptom guidance and a secure page for opening a shared record link.

Some features need extra services. Private medical file storage needs Cloudinary. AI symptom guidance needs a Groq API key. Nearby place search uses OpenStreetMap services and an internet connection.

## Before you start

Install Node.js. npm comes with Node.js. You also need a MongoDB database that supports transactions. MongoDB Atlas is one option.

The project has two parts that run separately. The frontend is the website. The backend is the service that checks accounts and saves information.

## Start the project

Use two PowerShell windows. Keep both open while using the local website.

### 1. Prepare and start the backend

In the first window, run these commands from the project folder:

    Set-Location .\HealthCareSystemBackEnd
    npm ci
    Copy-Item .env.example .env

If .env already exists, keep it and edit it instead of copying over it.

Open HealthCareSystemBackEnd\.env and fill in these required settings:

- MONGODB_URI — the connection address from your MongoDB provider.
- JWT_SECRET — a long, random secret used to protect signed-in sessions.
- ADMIN_EMAIL — the email address for the first Administrator.
- ADMIN_INITIAL_PASSWORD — the temporary password for that account.

Keep .env private. Do not post it online or include it in reports. The example file contains placeholders, not working credentials.

Start the backend:

    npm run dev

When it first connects successfully, the backend creates the default hospital and the Administrator account if they do not already exist. The Administrator must change the temporary password after signing in.

### 2. Prepare and start the website

In the second window, run:

    Set-Location .\HealthCareSystemFrontEnd
    npm ci
    Copy-Item .env.example .env
    npm run dev

If .env already exists, keep it and edit it instead of copying over it. The website normally connects to the backend at http://localhost:5000/api, so the default setting is suitable for local use.

Open the website address shown in the terminal. It is usually http://localhost:5173.

### 3. Check the connection and sign in

Visit http://localhost:5000/api/health. A working connection reports that the database is connected.

Then open the website and choose Administrator sign-in. Use the email and temporary password you entered in the backend .env file. Add Doctor and Patient accounts in the Administrator portal.

## If something does not work

- **The website cannot reach the server.** Make sure both terminals are still running. Check that VITE_API_URL ends with /api.
- **The server cannot start.** Check the MongoDB address and required backend settings in .env.
- **The browser reports a blocked connection.** Make sure FRONTEND_URL matches the website address, including the scheme and port.
- **Medical records cannot be uploaded or downloaded.** Add all three Cloudinary settings to the backend .env.
- **AI guidance is unavailable.** Add GROQ_API_KEY to the backend .env. This feature is optional.
- **Account or department changes fail.** Check that the MongoDB service supports transactions.

## Use and privacy

SmartCare is an academic prototype. It has not been approved for real clinical care or real patient records. Symptom guidance is informational and does not diagnose or prescribe. If Groq is enabled, symptom details and selected profile information may be sent to Groq for guidance. Review privacy and security requirements before connecting real data.

## More detail

- [Frontend guide](./FrontEndREADME.md) explains the website and its setup.
- [Backend guide](./BackEndREADME.md) explains the server, database settings, and backend commands.
