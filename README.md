<p align="center">
  <img src="newbert-frontend/src/assets/fullnewbertlogo.png" alt="Newbert" width="240">
</p>

# Newbert

### A career and learning workspace for students, built around evidence.

Newbert is a startup in development for college students who want a clearer path from what they are learning to the skills and projects their target roles require. It brings coding activity, project evidence, alumni journeys, job descriptions, study tools and a personal action plan into one workspace.

**The product question:** What should I work on next, and what evidence explains that recommendation?

[Visit Newbert](https://www.newbert.in/) · [Run locally](#run-locally) · [Architecture](docs/ARCHITECTURE.md) · [AI behavior and evaluation](docs/AI_SYSTEM.md) · [Authentication](docs/AUTHENTICATION.md)

> **Stage: active startup development.** This repository contains the application and its automated checks. Readiness and job-match percentages describe evidence coverage against curated benchmarks or job requirements; they are not calibrated hiring probabilities.

## See the product

![Newbert product walkthrough](newbert-frontend/screenshots/newbert.gif)

| Student profile and activity | Alumni journeys |
| --- | --- |
| ![Student profile, activity and preparation dashboard](newbert-frontend/screenshots/profile.png) | ![Alumni journeys and career experiences](newbert-frontend/screenshots/allumni.png) |

<details>
<summary>More screens: jobs, resume review, study resources and mobile</summary>

| Jobs | Resume review |
| --- | --- |
| ![Job discovery and matching interface](newbert-frontend/screenshots/job.png) | ![Resume review interface](newbert-frontend/screenshots/resum.png) |

| Study resources | Responsive layout |
| --- | --- |
| ![Study notes and resources](newbert-frontend/screenshots/notes.png) | ![Newbert on smaller screens](newbert-frontend/screenshots/responsive.png) |

Screenshots are development snapshots retained in this repository.

</details>

## What is implemented

| Area | Current behavior | Where to inspect it |
| --- | --- | --- |
| Accounts and onboarding | Email/password and Google sign-in; student profile, college selection and public-profile controls | [Auth routes](newbert-backend/routes/authRoutes.js), [profile controller](newbert-backend/Controllers/profileController.js) |
| Activity and project evidence | GitHub and LeetCode sync, bounded repository inspection, activity history, evidence sources and stale-data handling | [Evidence engine](docs/EVIDENCE_ENGINE.md) |
| Readiness and next actions | Deterministic benchmark coverage, missing/unknown evidence, confidence and prioritized work | [Readiness design](docs/AI_READINESS_ENGINE.md), [roadmap design](docs/AI_ROADMAP_ENGINE.md) |
| Job intelligence | JD extraction with validation, explicit requirements, eligibility checks, saved jobs and requirement coverage | [Job matching](docs/AI_JOB_MATCHING_ENGINE.md), [job extraction](docs/AI_JOB_EXTRACTION.md) |
| Alumni and mentorship | Structured career interviews, review/publication states, comparison and mentorship request flows | [Interview handoff](docs/ALUMNI_INTERVIEW_HANDOFF.md), [mentorship](docs/MENTORSHIP_SYSTEM.md) |
| Study workspace | Academic catalog, lessons, practice, saved progress, notes and optional AI assistance | [Study Studio](docs/STUDY_STUDIO_HANDOFF.md) |
| Resume review | Browser-side PDF/text reading, transparent JD keyword comparison, editable drafts and reviewed PDF/text export | [Resume screen](newbert-frontend/src/pages/ResumeAi.jsx), [comparison logic](newbert-frontend/src/utils/resumeReview.js) |
| Daily preparation | Saved plans, milestones and a next-action workspace using available activity | [Today workspace](docs/TODAY_WORKSPACE.md) |

Resume review currently uses deterministic text matching and manual editing. It does not automatically rewrite a resume with an LLM or certify an ATS score. Published alumni stories retain their individual verification state; fixture/demo records are not evidence of real user traction.

## How AI fits into Newbert

Newbert combines application engineering, structured model outputs and deterministic decision logic:

1. **Collect evidence.** Normalize saved profile information, repository signals and available coding activity. Preserve the source and freshness of each signal.
2. **Structure requirements.** Gemini can extract a proposed structure from a job description. Backend validation checks allowed fields, values and supporting text before the result is used.
3. **Calculate in code.** Matching, benchmark coverage, priorities and roadmap ordering come from deterministic services. Missing evidence remains unknown where the calculation supports it.
4. **Explain the result.** An optional Gemini layer explains supplied facts. The core readiness, matching and roadmap paths provide deterministic fallbacks when configuration is missing or model output is unusable.

```mermaid
flowchart TD
  P["Profile, projects and coding activity"] --> E["Normalized evidence"]
  J["Job description"] --> R["Validated requirement extraction"]
  E --> M["Deterministic matching and priorities"]
  R --> M
  M --> G["Optional Gemini explanation"]
  M --> F["Deterministic explanation fallback"]
  G --> W["Student workspace and next actions"]
  F --> W
```

The current AI provider adapter is **Google Gemini**. The repository does not contain a trained proprietary placement model. Model evaluation, outcome validation and a broader retrieval workflow are development work, not shipped capabilities. [Read the implementation map and evaluation plan](docs/AI_SYSTEM.md).

## Engineering decisions

- **Evidence before scores:** a claimed skill, a repository signal and a documented implementation carry different meanings. Source patterns indicate usage, not mastery.
- **Bounded external work:** repository inspection limits the number of repositories/files; provider failures preserve the last successful profile evidence and expose staleness.
- **Reusable backend services:** profile normalization and skill aliases are reused by readiness, jobs and roadmap features.
- **Failure behavior is tested:** suites cover provider errors, evidence gaps, privacy, profile sync, job extraction and account validation.
- **AI-assisted development:** built by [Anant Kumar Patel](https://github.com/Anant23452) using AI tools as part of the development workflow. The code, tests and design notes make the resulting behavior reviewable.

## Stack and repository layout

| Layer | Implementation |
| --- | --- |
| Web | React, Vite, JavaScript, React Router, Tailwind CSS, Axios, Framer Motion |
| API | Node.js, Express, JavaScript, Mongoose |
| Database | MongoDB; local MongoDB or an Atlas deployment |
| Authentication | bcryptjs password hashing, HS256 JWT bearer tokens, Google ID-token verification |
| AI | `@google/genai`, validated extraction/explanation services and deterministic fallbacks |
| Checks | Node's test runner, frontend production build, GitHub Actions |

- [`newbert-frontend/`](newbert-frontend/): web application, browser utilities and its own package/lockfile.
- [`newbert-backend/`](newbert-backend/): API routes, models, domain services, test harnesses and its own package/lockfile.
- [`docs/`](docs/): architecture, feature designs and implementation records.

The frontend and backend are separate npm packages. Install and run each inside its directory.

## Run locally

### Prerequisites

- Node.js **22.12 or newer in the Node 22 release line**, or a compatible newer release, and npm. CI uses Node 22.
- MongoDB running locally, or your own Atlas connection string.
- Optional provider credentials only for the features you want to exercise. The isolated tests do not require MongoDB or paid AI access.

```bash
git clone https://github.com/Anant23452/Newbert2.0.git
cd Newbert2.0
```

### 1. Start the API

```bash
cd newbert-backend
npm ci
cp .env.example .env
```

On Windows PowerShell, replace `cp` with `Copy-Item` if needed. Edit the local `.env`:

- Set `MONGODB_URI` to your database. The example uses `mongodb://127.0.0.1:27017/newbert`.
- Replace `JWT_SECRET` with a long random value. Keep it only on the backend.
- Leave optional provider values empty until you configure them.

```bash
npm run dev
```

The API listens at `http://localhost:5000`. Check `http://localhost:5000/api/health` after the database connects.

### 2. Start the web app

In a second terminal, from the repository root:

```bash
cd newbert-frontend
npm ci
cp .env.example .env
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`. The frontend example points `VITE_API_URL` at `http://localhost:5000/api`.

For Google sign-in, configure the same public client ID in backend `GOOGLE_CLIENT_ID` and frontend `VITE_GOOGLE_CLIENT_ID`, with the browser origin allowed in your Google configuration. Ordinary password accounts work without Google configuration.

### Optional services

| Variable | Location | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Backend only | Model extraction, explanations and assisted study features; use a model available to your account |
| `GITHUB_TOKEN` | Backend only | GitHub APIs, including contribution-calendar access |
| `YOUTUBE_API_KEY` | Backend only | Optional YouTube metadata |
| `ADMIN_EMAILS`, `MENTOR_EMAILS` | Backend only | Privileged account allowlists; read the [staff-account restrictions](docs/AUTHENTICATION.md#staff-accounts) before configuring |
| `VITE_API_URL`, `VITE_GOOGLE_CLIENT_ID` | Frontend | Public browser configuration, not secrets |

Copy only the example files. Do not put API keys in a `VITE_` variable or commit a live `.env`. Provider requests made while using optional features can consume the provider's allowance. [Backend example](newbert-backend/.env.example) · [Frontend example](newbert-frontend/.env.example).

## Tests and build

From the repository root:

```bash
npm --prefix newbert-backend test
npm --prefix newbert-frontend test
npm --prefix newbert-frontend run build
```

Install both packages first. The backend suites use deterministic fixtures, in-memory model doubles and local HTTP harnesses; the frontend suites test calculation, activity, study and resume utilities. These commands do not start the production server or require a production database. [Verification scope](docs/TESTING.md).

[GitHub Actions](.github/workflows/ci.yml) runs backend tests, frontend tests and the production web build on pull requests and pushes to `main`. No production/provider credentials are supplied to the workflow. A passing workflow establishes the checks it runs; hosted integration, usability and AI output evaluation remain separate work.

## Current boundaries and next milestones

- **Production account controls:** current browser JWTs are stored in localStorage and expire after seven days; logout removes browser state. Server-side revocation, verified email/password recovery and durable login throttling remain priorities. [Current auth flow](docs/AUTHENTICATION.md).
- **AI evaluation:** build a reviewed dataset for JD extraction and explanation faithfulness; report failure cases, latency and cost with the tested configuration.
- **Student pilots:** validate whether the recommended next actions help students complete useful work. Usage, learning outcomes and placement outcomes must be measured before they are claimed.
- **Deployment and onboarding:** maintain one working public entry point, document environment configuration and verify the full account-to-workspace journey after releases.
- **Product scope:** complete and evaluate existing workflows before adding model training or a broader retrieval system.

## Contributing and reviewing

Start with [architecture](docs/ARCHITECTURE.md), then the relevant feature document and tests. Keep a change focused, describe the behavior it changes, add a meaningful regression check for a bug, and run the affected package's checks. Include screenshots for visible UI changes. Keep fixture data clearly separate from real student/alumni records and never add credentials or private resumes to a pull request.

For a technical review, the most useful starting points are the [evidence engine](docs/EVIDENCE_ENGINE.md), [job requirement extraction](newbert-backend/services/jobJdAnalysisService.js), [authentication routes](newbert-backend/routes/authRoutes.js), and [tests](newbert-backend/tests/).
