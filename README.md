# IncidentFlow

A MERN-based incident management application for tracking, managing, and monitoring service incidents through a centralized dashboard.

IncidentFlow provides a structured way to record incidents, track their severity and resolution status, maintain activity history, and monitor incident statistics through a single-admin dashboard.

## Features

### Incident Management
- Create, view, update, and delete incidents.
- Track incident severity: Low, Medium, High, and Critical.
- Manage incident lifecycle statuses: Open, Investigating, and Resolved.
- Record incident ownership and associated services.
- Maintain an activity log for incident creation and updates.

### Dashboard & Monitoring
- View total incident counts.
- Monitor incidents by status and severity.
- Search incidents by title and description.
- Filter incidents by status, severity, and service.
- Sort incidents by creation order.

### Authentication & Security
- Single-administrator authentication using JWT.
- Password verification using bcrypt.
- Protected incident management APIs.
- Automatic logout when an authenticated request receives an unauthorized response.
- Login rate limiting to reduce repeated login attempts.
- Helmet security headers.
- CORS origin restrictions.
- Request body size limits and centralized error handling.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite 8, JavaScript, CSS |
| Backend | Node.js, Express 5 |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JSON Web Tokens (JWT), bcrypt |
| HTTP Client | Axios |
| API Testing | Jest, Supertest |
| Security | Helmet, CORS, express-rate-limit |

## Architecture

IncidentFlow follows a client-server architecture.

```text
              Administrator
                    |
                    v
          React Frontend (Vite)
                    |
                    | Axios HTTP Requests
                    | JWT Authorization Header
                    v
             Express REST API
                    |
          +---------+---------+
          |                   |
          v                   v
    Authentication      Incident Management
       Middleware           Controllers
          |                   |
          +---------+---------+
                    |
                    v
              Mongoose ODM
                    |
                    v
                MongoDB
```

### Request Flow

1. The administrator logs in through the React frontend.
2. The backend validates credentials and issues a JWT.
3. The frontend keeps the token in application memory.
4. Axios attaches the token to protected API requests.
5. Authentication middleware verifies the token.
6. Controllers execute the requested operation using Mongoose.
7. MongoDB stores and retrieves incident records.
8. The API returns the result to the frontend.

## Project Structure

```text
incidentflow/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js
│   │   │
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   └── incidentController.js
│   │   │
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js
│   │   │   ├── errorHandler.js
│   │   │   └── notFound.js
│   │   │
│   │   ├── models/
│   │   │   └── Incident.js
│   │   │
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   └── incidentRoutes.js
│   │   │
│   │   ├── app.js
│   │   └── server.js
│   │
│   ├── tests/
│   │   └── incidents.api.test.js
│   │
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── IncidentForm.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── StatsBar.jsx
│   │   │
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   │
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   └── Login.css
│   │   │
│   │   ├── services/
│   │   │   └── api.js
│   │   │
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   │
│   ├── .env.example
│   └── package.json
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 20.19+ or 22.12+
- npm
- MongoDB Atlas account or a local MongoDB instance
- Git

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd incidentflow
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend directory using `.env.example` as a reference.

Configure the following environment variables:

```env
PORT=5000
NODE_ENV=development

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=your_secure_random_secret
JWT_EXPIRES_IN=1d

ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD_HASH=your_bcrypt_password_hash

FRONTEND_URL=http://localhost:5173
```

**Important:**
- Generate a secure JWT secret for your environment.
- Store a bcrypt hash of the administrator password in `ADMIN_PASSWORD_HASH`.
- Never commit your actual `.env` file or credentials to GitHub.
- Use the same MongoDB database configuration expected by your application.

Start the backend:

```bash
npm run dev
```

The backend will connect to MongoDB before starting the Express server.

Default local backend address:

```text
http://localhost:5000
```

Health check:

```text
GET http://localhost:5000/health
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file using `.env.example`.

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Vite will provide the local frontend address, normally:

```text
http://localhost:5173
```

## API Documentation

All incident endpoints require a valid JWT access token in the Authorization header.

```http
Authorization: Bearer <JWT_TOKEN>
```

### Authentication

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/auth/login` | Authenticate administrator | Public |

### Incident Management

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/incidents` | Retrieve incidents |
| POST | `/api/incidents` | Create an incident |
| PUT | `/api/incidents/:id` | Update incident details |
| PATCH | `/api/incidents/:id/status` | Update incident status |
| DELETE | `/api/incidents/:id` | Delete an incident |
| GET | `/api/incidents/stats` | Retrieve dashboard statistics |

### Query Parameters

The incident listing endpoint supports:

| Parameter | Description |
|---|---|
| `search` | Search incident titles and descriptions |
| `status` | Filter by incident status |
| `severity` | Filter by severity |
| `service` | Filter by service |
| `sort` | Sort incidents by creation order |

Example:

```http
GET /api/incidents?search=redis&status=open&severity=critical&sort=newest
```

## Testing

The backend uses Jest and Supertest for automated API testing.

Run the test suite:

```bash
cd backend
npm test
```

The current automated test suite covers 16 scenarios, including:

- Health check.
- Incident creation and validation.
- Incident retrieval.
- Search and filtering.
- Special-character handling in search and service filters.
- Dashboard statistics.
- Incident detail updates.
- Status transitions.
- Activity log updates.
- Incident deletion.
- Invalid ObjectId handling.

Tests use a separate MongoDB database named `incidentflow_test`.

Ensure your test environment has the required MongoDB and JWT environment variables configured. The test suite drops its dedicated test database after execution.

## Security Considerations

IncidentFlow includes several backend security measures:

- JWT-based authentication for protected routes.
- bcrypt password-hash verification.
- Login rate limiting.
- Helmet HTTP security headers.
- Restricted CORS origins.
- Request body size restrictions.
- Input validation and centralized error handling.
- Production error responses that avoid exposing internal stack traces.

The frontend currently stores the JWT in memory rather than persistent browser storage. This means refreshing the page requires the administrator to log in again.

## Current Limitations & Future Improvements

The current implementation focuses on core incident lifecycle management.

Potential improvements include:

- Multi-user authentication and role-based access control.
- Pagination for large incident datasets.
- More comprehensive audit logging.
- Token refresh and session management.
- Real-time incident updates using WebSockets.
- Enhanced monitoring and observability.
- More extensive frontend component and end-to-end testing.

