# IncidentFlow Postman Collection

## Overview

This directory contains an import-ready Postman Collection v2.1 and local environment for testing the IncidentFlow authentication and incident-management APIs.

```text
postman/
├── IncidentFlow.postman_collection.json
├── IncidentFlow Local.postman_environment.json
└── README.md
```

## Collection Contents

The collection contains **10 requests** organized into **5 folders** with automated test scripts on every request:

### 1. Authentication
- **Login — Valid Credentials** (`POST /auth/login`): Authenticates with `{{adminEmail}}` and `{{adminPassword}}`. Validates status `200` and automatically saves the returned JWT into the `token` environment variable.
- **Login — Incorrect Password** (`POST /auth/login`): Tests login with an invalid password. Expects `401` and `"Invalid email or password."`.

### 2. Incident Retrieval
- **Get All Incidents** (`GET /incidents`): Fetches all incidents with Bearer auth. Validates `200`, `incidents` array, and numeric `count`.
- **Get Incidents — Without Authentication** (`GET /incidents`): Sends an unauthenticated request (`noauth`). Expects `401` and an authentication error message.
- **Get Dashboard Statistics** (`GET /incidents/stats`): Fetches aggregate metrics with Bearer auth. Validates `total`, `statusBreakdown`, and `severityBreakdown`.

### 3. Incident Creation
- **Create Incident — Valid Data** (`POST /incidents`): Creates a new incident. Validates `201`, response fields, and `activityLog`, and automatically saves `_id` into the `incidentId` environment variable.
- **Create Incident — Invalid Data** (`POST /incidents`): Sends invalid fields (missing `title`, invalid `severity`). Expects `400` validation error.

### 4. Incident Updates
- **Update Incident Details** (`PUT /incidents/{{incidentId}}`): Updates `title`, `severity`, and `owner`. Validates `200`, updated fields, and the `"Incident details updated"` activity log entry.
- **Update Incident Status** (`PATCH /incidents/{{incidentId}}/status`): Transitions status to `"resolved"`. Validates `200` and `"Status changed to resolved"` in `activityLog`.

### 5. Incident Deletion
- **Delete Incident** (`DELETE /incidents/{{incidentId}}`): Deletes the created incident. Validates `200`, success message, and `deletedIncident`.

---

## Importing & Setup in Postman

1. Open **Postman** and go to your workspace.
2. Click **Import** (top-left of the sidebar).
3. Drag and drop or select both files from the `postman/` folder:
   - `postman/IncidentFlow.postman_collection.json`
   - `postman/IncidentFlow Local.postman_environment.json`
4. Select **IncidentFlow Local** from the environment selector dropdown in the top-right corner of Postman.
5. Open **Environments** → **IncidentFlow Local** and enter your local backend administrator credentials in the **Current value** (or **Value**) column:
   - `baseUrl`: `http://localhost:5000/api` (pre-filled)
   - `adminEmail`: must match `ADMIN_EMAIL` in `backend/.env`
   - `adminPassword`: plaintext password matching `ADMIN_PASSWORD_HASH` in `backend/.env`
   - `token`: leave empty (populated automatically after valid login)
   - `incidentId`: leave empty (populated automatically after incident creation)
6. Click **Save** on the environment.

> **Security note:** `IncidentFlow Local.postman_environment.json` intentionally ships with empty credential and token placeholders so no secrets are committed to GitHub. Keep your filled credentials only in Postman's local workspace state and avoid committing exported secrets.

---

## Running & Verifying the Suite

1. Start the backend server from `backend/`:
   ```bash
   npm run dev
   ```
   Confirm `GET http://localhost:5000/health` returns `{"status":"ok"}`.
2. In Postman, make sure **IncidentFlow Local** is active in the top-right environment dropdown.
3. Click the **IncidentFlow API** collection → **Run** (Collection Runner).
4. Keep the default top-to-bottom request order (Login → Retrieval → Creation → Updates → Deletion) and click **Run IncidentFlow API**.
5. Verify all 10 requests pass their assertions and that `token` and `incidentId` were populated in the environment.

> **Note on login rate limiting:** `/api/auth/login` allows up to 10 requests per 15-minute window (`express-rate-limit`). Avoid rapid repeated login runs in a short period.
