# IncidentFlow — DevOps Incident & Deployment Tracker

A lightweight, full-stack MERN (MongoDB, Express.js, React, Node.js) incident management platform designed to help engineering teams record service disruptions, track severity and ownership, transition lifecycle states, and audit every change through an automated activity timeline.

---

## Core Features

- **Incident Lifecycle Management (CRUD):** Create, view, edit, and delete service incidents with strict server-side schema validation.
- **Dedicated Status Transitions:** Update incident states (`open` $\rightarrow$ `investigating` $\rightarrow$ `resolved`) via an atomic `PATCH` endpoint.
- **Automated Audit Trail (`activityLog`):** Every creation, detail update, and status transition is automatically recorded as an embedded subdocument with timestamps.
- **Real-Time Dashboard Metrics:** Dedicated aggregation endpoint (`GET /api/incidents/stats`) reporting total, open, investigating, resolved, and critical counts independently of active table filters.
- **Multi-Criteria Search & Filtering:** Server-side filtering by `status`, `severity`, `service`, and regex-escaped case-insensitive `search` across `title` and `description`, plus `newest`/`oldest` sorting.
- **Centralized Error Handling:** Consistent JSON responses distinguishing client errors (`400 Bad Request` on validation/ObjectId cast failures, `404 Not Found`) from server failures (`500`).

---

## Tech Stack

- **Frontend:** React (Vite), Axios, Custom CSS
- **Backend:** Node.js, Express.js, Mongoose
- **Database:** MongoDB

---

## Project Structure

```text
incidentflow/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js                 # MongoDB connection handler
│   │   ├── controllers/
│   │   │   └── incidentController.js # Business logic, filtering, stats & audit logging
│   │   ├── middleware/
│   │   │   ├── errorHandler.js       # Centralized Mongoose & HTTP error formatter
│   │   │   └── notFound.js           # JSON 404 handler for unmatched routes
│   │   ├── models/
│   │   │   └── Incident.js           # Incident schema & embedded activitySchema
│   │   ├── routes/
│   │   │   └── incidentRoutes.js     # REST route definitions
│   │   ├── app.js                    # Express middleware & route registration
│   │   └── server.js                 # DB-first server bootstrap
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── IncidentForm.jsx      # Reusable create/edit modal form
│   │   │   └── StatsBar.jsx          # Dashboard KPI summary cards
│   │   ├── services/
│   │   │   └── api.js                # Centralized Axios client
│   │   ├── App.jsx                   # Main dashboard, debounced search & timeline modal
│   │   └── App.css
│   ├── .env.example
│   └── package.json
└── README.md
```

---

## REST API Reference

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description | Success Code |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Service health check (`http://localhost:5000/health`) | `200 OK` |
| `POST` | `/api/incidents` | Create a new incident & log initial activity | `201 Created` |
| `GET` | `/api/incidents` | List incidents (`?search=&status=&severity=&service=&sort=`) | `200 OK` |
| `GET` | `/api/incidents/stats` | Get counts grouped by status and severity | `200 OK` |
| `PUT` | `/api/incidents/:id` | Update whitelisted incident fields & append audit entry | `200 OK` |
| `PATCH` | `/api/incidents/:id/status` | Transition status (`open`, `investigating`, `resolved`) | `200 OK` |
| `DELETE` | `/api/incidents/:id` | Delete an incident by ObjectId | `200 OK` |

---

## Local Setup & Installation

### Prerequisites
- Node.js (v18+)
- MongoDB (Local instance or MongoDB Atlas URI)

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Update MONGODB_URI in backend/.env
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
# Ensure VITE_API_BASE_URL=http://localhost:5000/api in frontend/.env
npm run dev
```

---
