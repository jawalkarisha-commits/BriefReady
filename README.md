# BriefReady

BriefReady is an AI-powered platform that turns vague project ideas into development-ready briefs, highlighting confirmed requirements, missing details, conflicts, and client questions. It is built with React, Spring Boot, and Gemini by PromptPilots. Project workspaces, clarifications, decisions, and change proposals are saved with each project in PostgreSQL.

## Requirements

- Java 21
- Maven
- Node.js and npm
- PostgreSQL

## Configure PostgreSQL

Create a PostgreSQL database named `briefready`. The backend defaults to `localhost:5432/briefready`; set these environment variables if your local credentials differ:

```sh
export DB_URL=jdbc:postgresql://localhost:5432/briefready
export DB_USERNAME=your_postgres_user
export DB_PASSWORD=your_postgres_password
```

Flyway applies the schema migrations on startup. Do not commit credentials or local database files.

## Start the backend

From `briefready/backend`:

```sh
mvn spring-boot:run
```

The API listens on port `8080`. PostgreSQL and Flyway status are available at `GET /actuator/health`.

To enable Gemini analysis, configure `GEMINI_API_KEY` in the backend process environment. If it is unset or Gemini cannot provide a usable analysis, BriefReady uses its project-aware demonstration provider and reports that mode in the response. Never put the key in frontend code or commit it.

## Start the frontend

From `briefready/frontend`:

```sh
npm install
npm run dev
```

Open the Vite URL (normally `http://localhost:5173`). Development API requests use the `/api` Vite proxy to reach port `8080`. Set `VITE_API_BASE_URL` only when the deployed frontend needs a different API origin.

## Checks

```sh
mvn -f briefready/backend/pom.xml test
npm --prefix briefready/frontend run build
npm --prefix briefready/frontend run lint
```

Project creation, analysis, clarification, dependency/conflict validation, and change-impact checks use authenticated project-scoped API routes. The final project brief is persisted through the project workspace; PDF generation remains client-side.
