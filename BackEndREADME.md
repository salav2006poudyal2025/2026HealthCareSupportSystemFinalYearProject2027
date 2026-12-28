# SmartCare Backend Guide

The backend is the behind-the-scenes service used by the SmartCare website. It checks who is signed in, decides what they are allowed to see or change, and saves records in MongoDB.

You can think of the website as the screen and the backend as the service between that screen and the database.

## What the backend handles

- Signing people in and checking their account type.
- Managing hospital, Doctor, Patient, department, and emergency contact information.
- Saving appointment requests and Doctor responses.
- Saving patient profiles and clinical updates.
- Checking which Doctors can view a Patient profile or a specific document.
- Handling file uploads, downloads, sharing, and secure links when Cloudinary is configured.
- Saving notifications and making them available to the website.
- Providing emergency contact and nearby place information.
- Providing optional symptom guidance through Groq.

The backend checks permissions on the server. Patient profile access and document access are separate permissions.

## Set up and start the backend

You need Node.js, npm, and a MongoDB database that supports transactions. MongoDB Atlas is one option.

In PowerShell, run:

    Set-Location .\HealthCareSystemBackEnd
    npm ci
    Copy-Item .env.example .env

If .env already exists, keep it and edit it instead of copying over it. Open HealthCareSystemBackEnd\.env and fill in these settings:

| Setting | What it is for |
|---|---|
| MONGODB_URI | Address used to connect to MongoDB |
| JWT_SECRET | Private random value used to protect signed-in sessions |
| ADMIN_EMAIL | Email address for the first Administrator account |
| ADMIN_INITIAL_PASSWORD | Temporary password for that account |

These four values are required. Keep .env on your computer and out of reports, screenshots, and source control.

Start the backend:

    npm run dev

The backend normally listens on port 5000. It connects to MongoDB before accepting requests. On the first successful start, it creates a default hospital and Administrator account if needed. It does not replace an existing Administrator password. The first Administrator must change the temporary password after signing in.

Check the service at http://localhost:5000/api/health. When the database is connected, the response says "database":"connected".

## Optional services

The basic website can run without these services, but their related features will be unavailable.

| Feature | Backend settings |
|---|---|
| Private medical file storage | CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET |
| AI symptom guidance | GROQ_API_KEY |

The website address is usually http://localhost:5173. FRONTEND_URL tells the backend which website address may connect. If you use another address, update FRONTEND_URL in the backend .env and VITE_API_URL in the frontend .env so they match.

## A few useful terms

- **Database** — the place where SmartCare saves information. This project uses MongoDB.
- **API** — the set of requests the website can make to the backend, such as loading appointments or saving a profile change.
- **Permission** — a saved rule that says which Doctor may view a Patient profile or a particular document.
- **Sign-in session** — proof that someone successfully signed in. SmartCare uses a signed token for this.
- **Private file storage** — a separate service for uploaded file contents. SmartCare uses Cloudinary.

## Useful backend commands

Run these from the HealthCareSystemBackEnd folder.

| Command | What it does |
|---|---|
| npm run dev | Starts the backend and restarts it when source files change |
| npm start | Starts the backend without automatic restart |
| npm test | Runs automated backend tests |
| npm run migrate | Applies project database updates |

The migrate command changes the database selected in .env. Check that setting before running it.

## Where backend files live

You do not need to open these folders to use SmartCare.

- server.js starts the service and connects its request handlers.
- routes/ contains the actions available to the website.
- models/ describes the information saved in MongoDB.
- middleware/ checks sign-in and upload rules.
- services/ connects to Cloudinary and sends notifications.
- scripts/ contains maintenance and database tools.

## Troubleshooting

- **The backend exits during startup.** Check that all four required settings are present and that the MongoDB address is correct.
- **MongoDB cannot connect.** Check network access and database credentials with your MongoDB provider. Some SmartCare operations need a database that supports transactions.
- **The website cannot connect.** Check that FRONTEND_URL matches the website address and that frontend VITE_API_URL points to this backend and ends with /api.
- **File actions say storage is unavailable.** Check all three Cloudinary settings.
- **AI guidance is unavailable.** Check GROQ_API_KEY and the provider connection.

## Privacy and safety

This backend belongs to an academic prototype. It has not been approved for real clinical use. Do not connect real patient information until the people responsible for the system have completed the required clinical, privacy, security, and legal reviews.

When AI guidance is enabled, symptom details and selected Patient profile information may be sent to Groq. Uploaded documents are not sent for AI analysis. Review the provider's data handling and your organization's rules before enabling this feature.

For complete local startup steps, see the [main project guide](./README.md). For website pages and browser setup, see the [frontend guide](./FrontEndREADME.md).
