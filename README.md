<div align="center">

# 🚨 IncidentFlow

### Centralized Service Incident Tracking, Triage & Lifecycle Management

![IncidentFlow Dashboard Preview](docs/screenshots/dashboard.png)

<p>
  <img alt="React" src="https://img.shields.io/badge/React-19.3-61DAFB?style=for-the-badge&logo=react&logoColor=black">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8.4-646CFF?style=for-the-badge&logo=vite&logoColor=white">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-Express_5-339933?style=for-the-badge&logo=node.js&logoColor=white">
  <img alt="MongoDB" src="https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white">
  <img alt="JWT" src="https://img.shields.io/badge/Auth-JWT_%2B_bcrypt-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white">
  <img alt="Jest" src="https://img.shields.io/badge/Tested_with-Jest_%26_Supertest-C21325?style=for-the-badge&logo=jest&logoColor=white">
</p>

**A full-stack MERN incident management application built with secure single-admin JWT authentication, atomic activity logging, live dashboard statistics, and automated API testing.**

[🌐 Live Frontend](https://incidentflowlabs.vercel.app/) · [⚡ Backend API](https://incidentflow-backend-a6yt.onrender.com) · [💚 Health Check](https://incidentflow-backend-a6yt.onrender.com/health) · [📮 Postman Suite](./postman/README.md)

</div>

---

## 📌 Project Overview & Problem Statement

Engineering and DevOps teams often track service outages across scattered chat threads, spreadsheets, or overly complex enterprise ITSM suites. When an outage happens, responders need one focused workspace to answer four questions quickly: **what broke, how severe is it, who owns it, and what changed since it was opened?**

**IncidentFlow** solves this with a lightweight, full-stack MERN incident dashboard designed around clarity and operational auditability:
- **Structured Triage:** Every incident captures title, description, affected service, owner, severity (`low`, `medium`, `high`, `critical`), and lifecycle status (`open`, `investigating`, `resolved`).
- **Live Operational Visibility:** A dedicated statistics summary breaks down open, investigating, resolved, and critical incidents at a glance and refreshes automatically after every incident action.
- **Append-Only Audit Trail:** Every creation, detail edit, and status transition appends a timestamped entry to the incident's `activityLog` using atomic MongoDB updates.

---

## 🌐 Live Demo

IncidentFlow is deployed and accessible through the following live endpoints:

| Component | Link | Hosting |
|---|---|---|
| **Frontend Application** | https://incidentflowlabs.vercel.app/ | Vercel |
| **Backend REST API** | https://incidentflow-backend-a6yt.onrender.com | Render |
| **Backend Health Check** | https://incidentflow-backend-a6yt.onrender.com/health | Render |
| **Database** | Managed Cloud Cluster | MongoDB Atlas |

> **Note:** The backend runs on Render's free tier, so the first request after a period of inactivity may take ~20–40 seconds while the container wakes up. Checking `/health` first confirms the API is warm.

---

## ✨ Features & Functionality

### 🛠️ Incident Management
- **Full CRUD Lifecycle:** Create, view, edit, and delete incidents through clean modal workflows with confirmation prompts on destructive actions.
- **Severity & Status Triage:** Classify incidents across four severity levels (`low`, `medium`, `high`, `critical`) and update statuses inline across `open`, `investigating`, and `resolved` (including reopening resolved incidents).
- **Ownership & Service Tagging:** Assign incidents to owners (defaults to `Unassigned`) and tag affected services (defaults to `General`).
- **Activity Timeline Modal:** Inspect a chronological history of every creation, field edit, and status transition for each incident.

### 📊 Dashboard, Search & Filtering
- **Live Metrics Bar:** Displays `Total`, `Open`, `Investigating`, `Resolved`, and `Critical` counts computed via `/api/incidents/stats`.
- **Debounced Search:** Search incident titles and descriptions (300 ms debounce on input, regex-escaped on the backend for safe literal matching).
- **Multi-Criteria Filtering & Sorting:** Filter by `status`, `severity`, and `service`, and sort by `newest` or `oldest` creation time.
- **Race-Condition Guard:** Tracks request sequence IDs in the dashboard so stale network responses never overwrite newer filter results.

### 🔐 Authentication & Security
- **Administrator Authentication:** Single-admin login backed by `bcryptjs` password-hash verification and signed JWT access tokens.
- **Protected Routes & APIs:** All `/api/incidents/*` routes require a valid `Bearer <token>` header; unauthenticated UI routes redirect to `/login`.
- **In-Memory Token Handling:** JWTs are kept in JavaScript memory (not `localStorage`), with an Axios response interceptor that logs out automatically on expired/invalid `401` responses.
- **Hardened Express Middleware:** Login rate limiting (`10` attempts per `15` minutes), Helmet HTTP headers, strict CORS origin allowlist, `100kb` JSON payload limit, and production error masking.

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 8, React Router 7, JavaScript (ES6+), CSS |
| **Backend** | Node.js, Express 5 |
| **Database & ODM** | MongoDB Atlas, Mongoose 9 |
| **Authentication** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |
| **HTTP Client** | Axios (with request/response interceptors) |
| **Security Middleware** | Helmet 9, CORS, `express-rate-limit` 8 |
| **Automated & API Testing** | Jest 30, Supertest 7, Postman Collection v2.1 |
| **Deployment** | Vercel (Frontend SPA), Render (Backend API), MongoDB Atlas |

---

## 🏗️ Application Architecture

IncidentFlow follows a decoupled client-server REST architecture with clear separation between routing, authentication middleware, controllers, and Mongoose data models.

```mermaid
flowchart LR
    Admin["Administrator Browser"] -->|"HTTPS"| UI["React 19 SPA (Vercel)"]
    UI -->|"Axios + Bearer JWT"| API["Express 5 REST API (Render)"]
    API -->|"Helmet, CORS, 100kb Limit"| AuthMW["JWT Auth Middleware & Rate Limiter"]
    AuthMW -->|"/api/auth/login"| AuthCtrl["Auth Controller (bcrypt + JWT)"]
    AuthMW -->|"/api/incidents/*"| IncCtrl["Incident Controller"]
    IncCtrl -->|"Mongoose ODM"| DB[("MongoDB Atlas")]
```

### Request Flow
1. The administrator signs in via `/login` on the React frontend.
2. `POST /api/auth/login` verifies the email and compares the password against `ADMIN_PASSWORD_HASH` via `bcryptjs`, returning a signed JWT.
3. `AuthContext` stores the JWT in application memory and registers it with the Axios client (`services/api.js`).
4. Every protected API call automatically attaches `Authorization: Bearer <token>`.
5. `authenticateToken` verifies the JWT signature and expiry before forwarding requests to `incidentController`.
6. Controllers validate inputs, execute queries or atomic `$set`/`$push` updates via Mongoose, and return structured JSON responses.
7. If a protected request returns `401 Unauthorized`, the Axios interceptor clears the in-memory token and logs the user out automatically.

---

## 📁 Project Folder Structure

```text
incidentflow/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js                      # MongoDB Atlas / local connection setup
│   │   ├── controllers/
│   │   │   ├── authController.js          # Admin login + bcrypt + JWT issuance
│   │   │   └── incidentController.js      # CRUD, filtering, stats, atomic updates
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js          # Bearer JWT verification
│   │   │   ├── errorHandler.js            # Centralized error & Mongoose mapping
│   │   │   └── notFound.js                # 404 fallback handler
│   │   ├── models/
│   │   │   └── Incident.js                # Incident & activityLog schemas
│   │   ├── routes/
│   │   │   ├── authRoutes.js              # /api/auth routes + rate limiter
│   │   │   └── incidentRoutes.js          # /api/incidents routes
│   │   ├── app.js                         # Express app, Helmet, CORS, routes
│   │   └── server.js                      # DB bootstrap & HTTP listener
│   ├── tests/
│   │   └── incidents.api.test.js          # 21 Jest + Supertest integration tests
│   ├── .env.example                       # Backend environment template
│   └── package.json
│
├── frontend/
│   ├── public/
│   │   └── favicon.svg                    # Application icon
│   ├── src/
│   │   ├── components/
│   │   │   ├── IncidentForm.jsx           # Create / edit incident modal form
│   │   │   ├── IncidentTable.jsx          # Incidents list, inline status & actions
│   │   │   ├── ProtectedRoute.jsx         # Auth guard for private dashboard
│   │   │   ├── StatsBar.jsx               # Operational summary cards
│   │   │   └── TimelineModal.jsx          # Chronological activity log modal
│   │   ├── context/
│   │   │   └── AuthContext.jsx            # In-memory auth state & logout hook
│   │   ├── pages/
│   │   │   ├── Login.jsx                  # Admin sign-in page
│   │   │   └── Login.css
│   │   ├── services/
│   │   │   └── api.js                     # Axios instance + auth/401 interceptors
│   │   ├── utils/
│   │   │   └── formatters.js              # Shared date & label formatters
│   │   ├── App.jsx                        # Dashboard state, filters & layout
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example                       # Frontend environment template
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── vercel.json                        # SPA fallback rewrite for Vercel
│   └── vite.config.js
│
├── docs/
│   └── screenshots/                       # Application UI screenshots for README
│
├── postman/
│   ├── IncidentFlow.postman_collection.json
│   ├── IncidentFlow Local.postman_environment.json
│   └── README.md                          # Postman import & runner guide
│
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started (Local Setup)

### Prerequisites
- **Node.js** `20.19+` or `22.12+` (with `npm`)
- **MongoDB Atlas** cluster or local MongoDB instance
- **Git**

### 1. Clone the Repository

```bash
git clone https://github.com/Shivanshu-Sahil/IncidentFlow.git
cd IncidentFlow
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env`:

```bash
cp .env.example .env
```

Generate a bcrypt hash for your local admin password using Node:

```bash
node -e "const bcrypt = require('bcryptjs'); console.log(bcrypt.hashSync('YourStrongPassword', 10));"
```

Start the backend server:

```bash
npm run dev
```

Verify the server is running:

```http
GET http://localhost:5000/health
# -> { "status": "ok" }
```

### 3. Frontend Setup

Open a second terminal from the repository root:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Vite serves the frontend locally at `http://localhost:5173`.

---

## ⚙️ Environment Variable Configuration

### Backend (`backend/.env`)

| Variable | Description | Example |
|---|---|---|
| `PORT` | Port the Express server listens on (falls back to `10000` in `server.js`) | `5000` |
| `NODE_ENV` | Runtime mode (`development` or `production`; masks 5xx errors in prod) | `development` |
| `MONGODB_URI` | MongoDB connection string | `mongodb+srv://user:pass@cluster.mongodb.net/incidentflow` |
| `FRONTEND_URL` | Allowed production frontend origin for CORS | `http://localhost:5173` |
| `JWT_SECRET` | Secret key used to sign and verify JWT tokens | `replace_with_a_secure_random_secret` |
| `JWT_EXPIRES_IN` | JWT lifetime | `1d` |
| `ADMIN_EMAIL` | Single administrator login email | `admin@example.com` |
| `ADMIN_PASSWORD_HASH` | Bcrypt hash of the administrator password | `$2b$10$...` |

### Frontend (`frontend/.env`)

| Variable | Description | Example |
|---|---|---|
| `VITE_API_BASE_URL` | Base URL for backend API requests | `http://localhost:5000/api` |

---

## 📡 API Documentation

- **Local Base URL:** `http://localhost:5000/api`
- **Production Base URL:** `https://incidentflow-backend-a6yt.onrender.com/api`

All `/api/incidents/*` routes require the `Authorization` header:

```http
Authorization: Bearer <JWT_TOKEN>
```

### Endpoints Overview

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `GET` | `/health` | Service health check (`{"status":"ok"}`) | Public |
| `POST` | `/api/auth/login` | Authenticate administrator and issue JWT | Public (Rate-limited) |
| `GET` | `/api/incidents` | List incidents with search, filter & sort | Bearer JWT |
| `GET` | `/api/incidents/stats` | Get aggregate counts by status and severity | Bearer JWT |
| `POST` | `/api/incidents` | Create a new incident | Bearer JWT |
| `PUT` | `/api/incidents/:id` | Update incident details (`title`, `description`, `severity`, `owner`, `service`) | Bearer JWT |
| `PATCH` | `/api/incidents/:id/status` | Transition incident status (`open`, `investigating`, `resolved`) | Bearer JWT |
| `DELETE` | `/api/incidents/:id` | Permanently delete an incident | Bearer JWT |

### Query Parameters (`GET /api/incidents`)

| Parameter | Accepted Values / Behavior | Example |
|---|---|---|
| `search` | Case-insensitive literal substring match on `title` and `description` | `search=redis` |
| `status` | `open`, `investigating`, `resolved` | `status=open` |
| `severity` | `low`, `medium`, `high`, `critical` | `severity=critical` |
| `service` | Case-insensitive literal substring match on `service` | `service=Auth` |
| `sort` | `newest` (default) or `oldest` | `sort=oldest` |

### Example Requests & Responses

<details>
<summary><strong>1. Administrator Login — <code>POST /api/auth/login</code></strong></summary>

**Request:**
```json
{
  "email": "admin@example.com",
  "password": "your-password"
}
```

**Response (`200 OK`):**
```json
{
  "message": "Login successful.",
  "token": "<jwt_token>",
  "user": {
    "email": "admin@example.com"
  }
}
```

</details>

<details>
<summary><strong>2. Create Incident — <code>POST /api/incidents</code></strong></summary>

**Request:**
```json
{
  "title": "Redis connection failure",
  "description": "Primary cache node timed out during checkout requests.",
  "severity": "high",
  "owner": "SRE Team",
  "service": "Redis"
}
```

**Response (`201 Created`):**
```json
{
  "_id": "675c12a8e4b0a12345678901",
  "title": "Redis connection failure",
  "description": "Primary cache node timed out during checkout requests.",
  "severity": "high",
  "status": "open",
  "owner": "SRE Team",
  "service": "Redis",
  "activityLog": [
    {
      "action": "Incident created",
      "timestamp": "2026-12-13T10:15:00.000Z"
    }
  ],
  "createdAt": "2026-12-13T10:15:00.000Z",
  "updatedAt": "2026-12-13T10:15:00.000Z"
}
```

</details>

<details>
<summary><strong>3. Update Status — <code>PATCH /api/incidents/:id/status</code></strong></summary>

**Request:**
```json
{
  "status": "investigating"
}
```

**Response (`200 OK`):** Returns the updated incident with `"Status changed to investigating"` appended atomically to `activityLog`.

</details>

<details>
<summary><strong>4. Dashboard Stats — <code>GET /api/incidents/stats</code></strong></summary>

**Response (`200 OK`):**
```json
{
  "total": 4,
  "statusBreakdown": {
    "open": 1,
    "investigating": 2,
    "resolved": 1
  },
  "severityBreakdown": {
    "low": 1,
    "medium": 1,
    "high": 1,
    "critical": 1
  }
}
```

</details>

### Standard Error Responses
All errors return a consistent `{ "message": "..." }` payload:
- `400 Bad Request` — Missing required fields, invalid enum values (`status`, `severity`, `sort`), empty `PUT` body, malformed JSON, or invalid MongoDB `ObjectId`.
- `401 Unauthorized` — Invalid login credentials, missing Bearer token, or expired/invalid JWT.
- `403 Forbidden` — Request origin blocked by CORS policy.
- `404 Not Found` — Incident ID does not exist or unknown route.
- `413 Payload Too Large` — Request body exceeds `100kb`.
- `429 Too Many Requests` — Exceeded `10` login requests within 15 minutes.

---

## 🔐 Authentication & Security Details

- **Credential Storage:** Administrator credentials are configured via environment variables; the password is stored only as a bcrypt hash (`ADMIN_PASSWORD_HASH`) and verified with `bcrypt.compare`.
- **Stateless JWT Auth:** Successful login returns a signed JWT (`JWT_SECRET`, configurable `JWT_EXPIRES_IN`). `authMiddleware.js` validates Bearer tokens on every `/api/incidents` endpoint.
- **In-Memory Client Token:** The React frontend stores the active JWT in JavaScript memory (`api.js` + `AuthContext.jsx`) rather than `localStorage`, reducing XSS token-persistence exposure. Any `401` on a non-login endpoint triggers automatic client logout.
- **Abuse & Injection Defenses:**
  - `express-rate-limit` caps `/api/auth/login` at **10 requests / 15 minutes**.
  - `helmet()` configures secure HTTP response headers.
  - CORS restricts browser access to `http://localhost:5173` and `process.env.FRONTEND_URL`.
  - `express.json({ limit: "100kb" })` caps JSON body size.
  - `search` and `service` filters escape regex metacharacters (`[.*+?^${}()|[\]\\]`) and reject array/object query injection (`typeof !== "string"`).
  - `PUT` and `PATCH` handlers use explicit field allowlists with atomic `$set` / `$push` MongoDB operations and `runValidators: true`.
  - `errorHandler.js` hides internal stack traces and raw 5xx messages when `NODE_ENV=production`.

---

## 🧪 Automated Testing Results

The backend includes a Jest + Supertest integration suite that runs sequentially (`--runInBand`) against an isolated **`incidentflow_test`** MongoDB database and drops the test database on teardown.

### Run Backend Tests

```bash
cd backend
npm test
```

### Latest Verified Test Run

```text
PASS tests/incidents.api.test.js
  IncidentFlow API Tests
    √ GET /health should return 200 (21 ms)
    √ POST /api/incidents should create an incident (90 ms)
    √ POST /api/incidents should reject missing title (7 ms)
    √ POST /api/incidents should reject invalid severity (6 ms)
    √ GET /api/incidents should return incidents (48 ms)
    √ GET /api/incidents should support search and filters (41 ms)
    √ GET /api/incidents should safely handle special search characters (41 ms)
    √ GET /api/incidents should safely handle special characters in service filter (39 ms)
    √ GET /api/incidents/stats should return accurate counts (270 ms)
    √ PUT /api/incidents/:id should update incident details (52 ms)
    √ PUT /api/incidents/:id should reject empty body (7 ms)
    √ PATCH /api/incidents/:id/status should update status (46 ms)
    √ PATCH /api/incidents/:id/status should reject invalid status (5 ms)
    √ DELETE /api/incidents/:id should delete incident (50 ms)
    √ DELETE /api/incidents/:id should return 404 for deleted incident (42 ms)
    √ DELETE /api/incidents/invalid-id should return 400 (5 ms)
    √ POST and PUT /api/incidents should normalize blank owner and service to defaults (136 ms)
  IncidentFlow Auth Tests
    √ GET /api/incidents without token should return 401 (3 ms)
    √ GET /api/incidents with token for non-admin email should return 401 (4 ms)
    √ POST /api/auth/login should reject invalid password with 401 (6 ms)
    √ POST /api/auth/login should return token for valid credentials (44 ms)

Test Suites: 1 passed, 1 total
Tests:       21 passed, 21 total
Time:        3.487 s
```

### Frontend Quality Checks

```bash
cd frontend
npm run lint   # ESLint: 0 errors, 0 warnings
npm run build  # Vite production bundle: built in 1.08s
```

---

## 📮 Postman Collection Instructions

An import-ready **Postman Collection v2.1** and environment template live in [`postman/`](./postman/):
- [`IncidentFlow.postman_collection.json`](./postman/IncidentFlow.postman_collection.json) — **10 requests** across **5 folders** (*Authentication*, *Incident Retrieval*, *Incident Creation*, *Incident Updates*, *Incident Deletion*) with automated test assertions on every request.
- [`IncidentFlow Local.postman_environment.json`](./postman/IncidentFlow%20Local.postman_environment.json) — Ships with empty credential and token placeholders so no secrets are committed.
- [`postman/README.md`](./postman/README.md) — Step-by-step import, variable setup, and Collection Runner instructions.

**Quick Run Steps:**
1. Import both JSON files into Postman and select the **IncidentFlow Local** environment.
2. Fill in `adminEmail` and `adminPassword` in Postman's local workspace (matching your `backend/.env`).
3. Run the **IncidentFlow API** collection top-to-bottom — `Login — Valid Credentials` automatically stores `token`, and `Create Incident — Valid Data` stores `incidentId` for downstream update/status/delete tests.

---

## 📸 Application Screenshots

| View | Preview |
|---|---|
| **Admin Login** | ![Login Page](docs/screenshots/login.png) |
| **Incident Dashboard & Stats** | ![Incident Dashboard](docs/screenshots/dashboard.png) |
| **Incidents Table & Filters** | ![Incidents Table and Filters](docs/screenshots/incidents-table.png) |
| **Create / Edit Incident Modal** | ![Create Incident Modal](docs/screenshots/create-incident.png) |
| **Activity Timeline Modal** | ![Activity Timeline](docs/screenshots/activity-timeline.png) |

---

## 🤖 AI-Assisted Development & Code0 Contributions

**Code0** (VS Code Extension) was used as a targeted engineering assistant during development, focused on API planning, atomic database update design, Postman suite scaffolding, and security configuration review—while all architecture decisions, code reviews, database testing, and deployments were executed and verified independently.

### Development Workflow with Code0
1. Scoped a specific task or code-quality improvement with relevant repository context.
2. Reviewed Code0's proposed plan or generated artifacts against the existing codebase.
3. Checked edge cases, Mongoose/Express behavior, and security constraints manually.
4. Verified every change against live MongoDB, Jest/Supertest, Postman, and production builds.

### Specific Code0 Tasks (4 Activities)

#### 1. Incident API Implementation Planning
- **How Code0 helped:** Reviewed the initial backend layout and `Incident` schema, helped map out the REST endpoints (`/api/incidents`, `/stats`, `/:id`, `/:id/status`), request validation rules, and controller-to-Mongoose responsibilities.
- **What I independently verified:** Checked route ordering in `incidentRoutes.js` (ensuring `/stats` is registered before `/:id`), validated query-filter edge cases (regex escaping and non-string query injection), and confirmed status codes across controllers and `errorHandler.js`.
- **Outcome:** A clean, modular Express route/controller structure supporting full incident CRUD, filtering, sorting, and stats.

#### 2. Atomic Incident Update & Activity Logging Improvement
- **How Code0 helped:** Focused on `PUT /api/incidents/:id` and proposed combining field updates (`$set`) and audit-log insertion (`$push`) into a single `Incident.findByIdAndUpdate(...)` operation rather than separate read-modify-save calls.
- **What I independently verified:** Code0 reported 22 checks passing using an in-memory stub, which was not equivalent to a real MongoDB instance. I independently tested the real Mongoose `findByIdAndUpdate` call with `{ returnDocument: "after", runValidators: true }` against MongoDB via Jest/Supertest (`16/16` tests passing), confirming concurrent/atomic updates and Mongoose validation enforcement.
- **Outcome:** Eliminated potential `VersionError` / lost-activity-entry race conditions during incident updates and status transitions.

#### 3. Postman API Collection Development
- **How Code0 helped:** Scaffolded the 10-request, 5-folder Postman Collection v2.1 (`Authentication`, `Incident Retrieval`, `Incident Creation`, `Incident Updates`, `Incident Deletion`), including test scripts and automatic chaining of `token` and `incidentId` environment variables.
- **What I independently verified:** Imported the collection into Postman, ran all 10 requests sequentially against the backend, and verified every status assertion, negative test (`401`, `400`), and environment variable capture.
- **Outcome:** A reusable, automated Postman test suite covering the full authentication and incident API lifecycle.

#### 4. Postman Security & Configuration Review
- **How Code0 helped:** Audited the Postman files, flagged an earlier environment file that contained a plaintext administrator credential, and helped replace sensitive values with empty placeholders while documenting safe local usage in `postman/README.md`.
- **What I independently verified:** Inspected the committed JSON files and `.gitignore` rules to verify zero real passwords, JWTs, password hashes, or MongoDB URIs exist in the repository.
- **Outcome:** Safe, shareable Postman templates ready for public GitHub submission.

### Independent Verification Summary

| Verification Activity | Result |
|---|---|
| Backend Jest + Supertest Suite (`incidentflow_test` DB) | **21 / 21 passed** |
| Postman Collection Runner (Local Backend) | **10 / 10 passed** |
| Frontend ESLint (`npm run lint`) | **0 errors, 0 warnings** |
| Frontend Production Build (`npm run build`) | **Succeeded (`1.08 s`)** |
| Production Deployment & Live CRUD Smoke Test | **Passed (Vercel + Render + Atlas)** |

---

## ⚠️ Known Limitations & Future Improvements

### Known Limitations
- **Single-Admin Model:** Authentication supports a single administrator account defined via environment variables (`ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH`) rather than multi-user registration.
- **In-Memory Session Persistence:** Because the JWT is intentionally kept in JavaScript memory (`AuthContext`), refreshing the browser tab clears the session and requires logging in again.
- **Unpaginated Listing:** `GET /api/incidents` returns all matching incidents in one response, which works well for small-to-medium workloads but would need cursor/page pagination at larger scale.
- **Frontend Test Coverage:** Automated integration tests cover the backend API thoroughly (21 tests), while frontend behavior was verified via ESLint, Vite build, and manual end-to-end testing in the browser.

### Planned Improvements
- Multi-user accounts with role-based access control (Admin / Responder / Viewer).
- Refresh-token flow via `HttpOnly` cookies for seamless reloads without exposing tokens to `localStorage`.
- Server-side pagination and CSV/JSON incident export.
- Real-time dashboard updates over WebSockets (`Socket.IO`) and React Testing Library / Playwright UI tests.

---

## 📬 Contact

- **GitHub:** [@Shivanshu-Sahil](https://github.com/Shivanshu-Sahil)
- **LinkedIn:** [Shivanshu Sahil](https://www.linkedin.com/in/shivanshu-sahil)

---

<div align="center">

**Built with the MERN stack for reliable incident tracking and operational clarity**

⭐ **Star this repo if you found it helpful!** ⭐

</div>
