# BriefReady

BriefReady turns an early project idea into a structured, development-ready brief. It helps a client and a delivery team clarify requirements, review dependencies and conflicts, and understand the possible impact of a proposed scope change.

## Live application

- **Frontend:** [briefready-frontend-one.vercel.app](https://briefready-frontend-one.vercel.app)
- **Backend API:** [briefready-backend-mrjr.onrender.com](https://briefready-backend-mrjr.onrender.com)
- **Backend health:** [/actuator/health](https://briefready-backend-mrjr.onrender.com/actuator/health)

The Render free web service can sleep while idle, so its first request after inactivity may take a little while.

## Features

- Register and sign in with session-based authentication.
- Create and manage projects owned by the authenticated user.
- Analyze a project idea into requirements and follow-up questions.
- Save clarification answers and project workspace state.
- Check analyzed requirements for dependencies, conflicts, and unresolved items.
- Propose a project change and review its potential scope impact.
- Export the generated brief as a PDF in the browser.
- Use Gemini when configured, or the built-in project-aware demo provider when it is not.

## Architecture

```mermaid
flowchart LR
    Browser["Browser"]
    Frontend["React + Vite frontend<br/>Vercel"]
    Backend["Spring Boot REST API<br/>Render web service"]
    Database[("PostgreSQL<br/>Render")]
    Gemini["Gemini API<br/>(optional)"]
    Demo["Local demo analysis"]

    Browser --> Frontend
    Frontend -->|"HTTPS /api requests<br/>session cookie + CSRF header"| Backend
    Backend --> Database
    Backend -->|"GEMINI_API_KEY configured"| Gemini
    Backend -->|"otherwise"| Demo
    Frontend -->|"client-side PDF export"| Browser
```

### Main components

- **Frontend:** React 19, Vite, Tailwind CSS, and `@xyflow/react`. It contains the authentication screens, dashboard, project workflow UI, and client-side PDF export.
- **Backend:** Java 21 and Spring Boot 3.5. The REST API uses Spring Security, Jakarta validation, Spring Data JPA, and Flyway.
- **Database:** PostgreSQL stores users, projects, and each project's JSON workspace. Flyway owns schema creation and migration; Hibernate validates the schema on startup.
- **Analysis:** The backend uses Gemini when `GEMINI_API_KEY` is configured. Otherwise, a deterministic demo provider keeps the core workflow usable.
- **Authentication:** The backend uses an HTTP session cookie and a CSRF cookie. Mutating requests send `X-XSRF-TOKEN`; project and workflow endpoints are scoped to the signed-in user.

### Request flow

1. The browser loads the React app from Vercel.
2. The frontend calls the backend using `VITE_API_BASE_URL` and includes credentials.
3. Spring Security checks the session and CSRF token.
4. Controllers call services, which validate the user's project ownership before reading or changing data.
5. JPA persists project and workspace data in PostgreSQL; Flyway manages the schema.

## Repository layout

```text
.
├── README.md
├── render.yaml
└── briefready/
    ├── backend/
    │   ├── Dockerfile
    │   ├── pom.xml
    │   └── src/main/
    │       ├── java/com/briefready/
    │       │   ├── controller/       # Auth, project, and workflow REST endpoints
    │       │   ├── security/         # Spring Security, CORS, CSRF, cookie settings
    │       │   └── service/          # Project, workflow, and analysis logic
    │       └── resources/
    │           ├── application.properties
    │           └── db/migration/     # Flyway SQL migrations
    └── frontend/
        ├── package.json
        ├── vite.config.js
        └── src/
            ├── Auth.jsx
            ├── Dashboard.jsx
            └── services/             # API client and workflow payload mapping
```

## Run locally

### Requirements

- Java 21
- Maven
- Node.js and npm
- PostgreSQL

### 1. Create a local database

Create a PostgreSQL database named `briefready`. The backend defaults to `localhost:5432/briefready`. Set credentials for your local PostgreSQL installation in the backend process environment:

```sh
export DB_URL=jdbc:postgresql://localhost:5432/briefready
export DB_USERNAME=your_postgres_user
export DB_PASSWORD=your_postgres_password
```

`DB_URL` is optional if you set `DB_HOST`, `DB_PORT`, and `DB_NAME` instead. Do not commit credentials or local database files.

### 2. Start the backend

From the repository root:

```sh
cd briefready/backend
mvn spring-boot:run
```

The local default port is `8082`. Check the health endpoint:

```sh
curl http://localhost:8082/actuator/health
```

Flyway applies pending migrations at startup. The health endpoint reports the application health; it does not expose database credentials.

### 3. Start the frontend

In another terminal:

```sh
cd briefready/frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). During development, Vite proxies `/api` requests to `http://127.0.0.1:8082`.

## Configuration

### Backend

| Variable | Purpose | Default / notes |
| --- | --- | --- |
| `PORT` | Port Render assigns to the web service | Set by Render; takes precedence |
| `SERVER_PORT` | Local port fallback | `8082` |
| `FRONTEND_ORIGIN` | Exact browser origin allowed by CORS | `http://localhost:5173` locally; Render Blueprint sets the deployed frontend origin |
| `DB_URL` | Full JDBC URL override | Optional; takes precedence over the component variables |
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_NAME` | PostgreSQL database name | `briefready` |
| `DB_USERNAME` | PostgreSQL username | Set for your database |
| `DB_PASSWORD` | PostgreSQL password | Set through the environment; never commit it |
| `GEMINI_API_KEY` | Enables Gemini analysis | Optional; without it, demo analysis is used |
| `GEMINI_MODEL` | Gemini model name | `gemini-2.5-flash` |
| `SESSION_COOKIE_SAME_SITE` | Session cookie cross-site policy | `lax` locally; Render uses `none` |
| `SESSION_COOKIE_SECURE` | Require HTTPS for the session cookie | `false` locally; Render uses `true` |
| `CSRF_COOKIE_SAME_SITE` | CSRF cookie cross-site policy | `Lax` locally; Render uses `None` |
| `CSRF_COOKIE_SECURE` | Require HTTPS for the CSRF cookie | `false` locally; Render uses `true` |

### Frontend

| Variable | Purpose | Value |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Backend origin used by the production build | `https://briefready-backend-mrjr.onrender.com` |

Vite environment variables are embedded at build time. After changing `VITE_API_BASE_URL` in Vercel, redeploy the frontend. Use the backend origin without a trailing slash.

### Deployment configuration

The root [`render.yaml`](./render.yaml) defines a Docker-based free Render web service and a free Render PostgreSQL database. The Blueprint references database connection components from Render rather than committing credentials. It also sets the deployed frontend CORS origin and secure cross-site cookie settings.

To deploy or sync the Blueprint, connect this GitHub repository to Render and deploy the `main` branch. Set `GEMINI_API_KEY` as a secret in the Render dashboard only if Gemini is needed; it is not required for demo mode.

**Free-tier warning:** Render free Postgres has a 1 GB limit, no backups, and expires 30 days after creation. After its grace period, Render deletes the database and its data. Free web services can also spin down when idle. Do not use the free database for data that must be retained; upgrade or export the data before expiration.

## API overview

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/actuator/health` | Public | Health status |
| `GET` | `/api/auth/csrf` | Public | Obtain a CSRF token |
| `POST` | `/api/auth/register` | Public + CSRF | Create an account |
| `POST` | `/api/auth/login` | Public + CSRF | Start a session |
| `GET` | `/api/auth/me` | Authenticated | Get the current user |
| `POST` | `/api/auth/logout` | Authenticated + CSRF | End the session |
| `GET` | `/api/projects` | Authenticated | List the current user's projects |
| `POST` | `/api/projects` | Authenticated + CSRF | Create a project |
| `GET` | `/api/projects/{id}` | Authenticated | Load a project |
| `PUT` | `/api/projects/{id}` | Authenticated + CSRF | Update project details |
| `PUT` | `/api/projects/{id}/workspace` | Authenticated + CSRF | Persist project workspace state |
| `DELETE` | `/api/projects/{id}` | Authenticated + CSRF | Delete a project |
| `POST` | `/api/projects/{id}/workflow/analysis` | Authenticated + CSRF | Analyze the project idea |
| `POST` | `/api/projects/{id}/workflow/validation` | Authenticated + CSRF | Check requirements and relationships |
| `POST` | `/api/projects/{id}/workflow/impact` | Authenticated + CSRF | Analyze a proposed scope change |

`GET /api/auth/me` returns `401` when there is no authenticated session; this is expected for a logged-out browser.

## Checks

Run the backend tests:

```sh
mvn -f briefready/backend/pom.xml test
```

Build and lint the frontend:

```sh
npm --prefix briefready/frontend run build
npm --prefix briefready/frontend run lint
```
