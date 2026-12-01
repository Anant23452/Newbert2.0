# Newbert architecture

Newbert is a React web application backed by an Express API and MongoDB. The repository has two independently installed npm packages, not a root npm workspace.

## Responsibilities

| Boundary | Main files | Responsibility |
| --- | --- | --- |
| Browser | `newbert-frontend/src/pages/`, `components/`, `Services/` | Forms, workspaces, user feedback and API calls |
| Account boundary | `newbert-backend/routes/authRoutes.js`, `middleWare/authMiddleware.js` | Credential checks, Google ID-token verification and JWT validation |
| HTTP API | `newbert-backend/server.js`, `routes/`, `Controllers/` | Request routing, access checks and response composition |
| Domain services | `newbert-backend/services/` | Evidence, matching, readiness, roadmap and study logic |
| Persistence | `newbert-backend/Models/` | Users, profiles, jobs, alumni, plans and study data in MongoDB |
| External providers | GitHub/LeetCode services and `services/ai/` | Explicit sync and optional model-backed features |

## A student profile request

The browser's Axios interceptor attaches its saved bearer token. The API verifies the token, resolves the authenticated user id, and uses that identity to read or update the student's profile. A saved profile is separate from a live provider sync. Sync failures preserve previously saved evidence and report which source could not refresh.

See [`AuthContext.jsx`](../newbert-frontend/src/Context/AuthContext.jsx), [`api.js`](../newbert-frontend/src/Services/api.js), [`authMiddleware.js`](../newbert-backend/middleWare/authMiddleware.js), [`profileController.js`](../newbert-backend/Controllers/profileController.js), and [`profileSyncPolicy.js`](../newbert-backend/services/profileSyncPolicy.js).

## Evidence and AI boundary

Profile and repository data become normalized evidence with explicit source and availability information. JD extraction produces proposed requirements that are validated before matching. Domain services calculate coverage and next actions. Optional LLM explanations consume those results; they are not the scoring authority.

The current implementation is a combination of deterministic application logic and Gemini integration. There is no trained placement-probability model. See [AI behavior and evaluation](AI_SYSTEM.md) and [the evidence engine](EVIDENCE_ENGINE.md).

## Persistence and consistency

- MongoDB stores the account, profile, activity snapshots and feature documents through Mongoose models.
- Profile synchronization is bounded and separate from ordinary page rendering.
- Existing version/conflict checks in alumni interviews and study workflows preserve reviewable user changes.
- Signup creates a user and then ensures its profile. This is not an atomic MongoDB transaction; a later authenticated login can retry profile creation. Do not describe it as transactional account provisioning.
- Fixture and demo scripts are development tools. Read each script's guards and target database before using it. Normal test commands do not run seed scripts.

## Deployment configuration

The frontend builds with `npm run build` inside `newbert-frontend`; Vite outputs `dist/`. The API starts with `npm start` inside `newbert-backend` and requires MongoDB plus `JWT_SECRET`.

`VITE_API_URL` is public build-time browser configuration. Database credentials, the JWT signing secret, Gemini/GitHub/YouTube keys and staff allowlists belong only to the API's environment. Frontend and backend Google client IDs must match.

The current CORS origin list is in [`server.js`](../newbert-backend/server.js). It includes local development and the existing Newbert web origins. Review that list and the single-hop proxy assumption when changing hosting; a `CLIENT_URL` environment value is not currently read by this server.

## Current operational gaps

Persistent account/session revocation, durable login throttling, routine backups/restore verification, monitoring and end-to-end deployment checks need explicit production work. The CI workflow checks isolated behavior and the web build; it does not certify a running deployment. [Authentication details](AUTHENTICATION.md) · [Testing scope](TESTING.md).
