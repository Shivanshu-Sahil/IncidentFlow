<div align="center">

# 📮 IncidentFlow Postman Test Suite

### Automated API Verification & Local Environment Setup

<p>
  <img alt="Postman" src="https://img.shields.io/badge/Postman-Collection_v2.1-FF6C37?style=for-the-badge&logo=postman&logoColor=white">
  <img alt="Requests" src="https://img.shields.io/badge/Requests-10_Automated_Tests-4F46E5?style=for-the-badge">
  <img alt="Auth" src="https://img.shields.io/badge/Auth-Bearer_JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white">
</p>

**An import-ready Postman Collection v2.1 and sanitized environment template covering authentication, incident CRUD, validation checks, and status transitions.**

[⬅️ Back to Main README](../README.md) · [💚 Live Health Check](https://incidentflow-backend-a6yt.onrender.com/health)

</div>

---

## 📁 Files in This Directory

```text
postman/
├── IncidentFlow.postman_collection.json         # 10 requests across 5 folders + test scripts
├── IncidentFlow Local.postman_environment.json  # Sanitized local environment variables
└── README.md
```

---

## 🧪 Collection Contents (10 Requests / 5 Folders)

| Order | Folder | Request | Method & Endpoint | What It Verifies |
|---|---|---|---|---|
| 1 | **Authentication** | Login — Valid Credentials | `POST /auth/login` | `200`, token & user payload, saves `token` to env |
| 2 | **Authentication** | Login — Incorrect Password | `POST /auth/login` | `401`, `"Invalid email or password."` |
| 3 | **Incident Retrieval** | Get All Incidents | `GET /incidents` | `200`, `incidents` array and numeric `count` |
| 4 | **Incident Retrieval** | Get Incidents — Without Authentication | `GET /incidents` (`noauth`) | `401`, authentication error message |
| 5 | **Incident Retrieval** | Get Dashboard Statistics | `GET /incidents/stats` | `200`, `total`, `statusBreakdown`, `severityBreakdown` |
| 6 | **Incident Creation** | Create Incident — Valid Data | `POST /incidents` | `201`, defaults, `activityLog`, saves `incidentId` to env |
| 7 | **Incident Creation** | Create Incident — Invalid Data | `POST /incidents` | `400` validation error for missing `title` / invalid `severity` |
| 8 | **Incident Updates** | Update Incident Details | `PUT /incidents/{{incidentId}}` | `200`, updated fields, `"Incident details updated"` log entry |
| 9 | **Incident Updates** | Update Incident Status | `PATCH /incidents/{{incidentId}}/status` | `200`, `"resolved"` status, `"Status changed to resolved"` log entry |
| 10 | **Incident Deletion** | Delete Incident | `DELETE /incidents/{{incidentId}}` | `200`, success message and `deletedIncident` ID |

---

## 🚀 Importing & Setup in Postman

1. Open **Postman** and select **Import** in the top-left sidebar.
2. Import both files from `postman/`:
   - `postman/IncidentFlow.postman_collection.json`
   - `postman/IncidentFlow Local.postman_environment.json`
3. Select **IncidentFlow Local** from the environment dropdown in the top-right corner.
4. Open **Environments → IncidentFlow Local** and configure your local credentials in **Current value**:

| Variable | Value | Notes |
|---|---|---|
| `baseUrl` | `http://localhost:5000/api` | Pre-filled (can also target Render API `/api` if testing prod) |
| `adminEmail` | Your `ADMIN_EMAIL` | Must match `backend/.env` |
| `adminPassword` | Plaintext admin password | Must match the hash in `backend/.env` (`ADMIN_PASSWORD_HASH`) |
| `token` | *(leave empty)* | Auto-populated by **Login — Valid Credentials** |
| `incidentId` | *(leave empty)* | Auto-populated by **Create Incident — Valid Data** |

5. Click **Save** on the environment.

> **Security Note:** `IncidentFlow Local.postman_environment.json` intentionally ships with empty credential and token placeholders so no secrets are committed to GitHub. Keep filled credentials only in your local Postman workspace.

---

## ▶️ Running & Verifying the Suite

1. Start the backend server from `backend/`:
   ```bash
   npm run dev
   ```
   Confirm `GET http://localhost:5000/health` returns `{"status":"ok"}`.
2. Ensure **IncidentFlow Local** is active in Postman's environment selector.
3. Open **IncidentFlow API** → **Run** (Collection Runner).
4. Keep the default top-to-bottom order (**Authentication → Retrieval → Creation → Updates → Deletion**) and click **Run IncidentFlow API**.
5. Confirm all **10 requests** pass their assertions and that `token` and `incidentId` populate automatically.

> **Rate-Limit Note:** `POST /api/auth/login` allows up to **10 requests per 15 minutes** (`express-rate-limit`). Avoid running rapid back-to-back collection loops within that window.
