# Verification guide

## Repeatable commands

Install the frontend and backend dependencies with `npm ci` in each package. Then run from the repository root:

```bash
npm --prefix newbert-backend test
npm --prefix newbert-frontend test
npm --prefix newbert-frontend run build
```

Use Node 22.12+ in the Node 22 line or a compatible newer version. GitHub Actions uses Node 22 and the checked-in lockfiles.

## What these checks exercise

| Check | Coverage |
| --- | --- |
| Backend tests | Evidence and readiness calculations, JD extraction/matching, roadmap behavior, source/provider errors, profile updates/sync, privacy, alumni interview flows, study behavior and authentication regressions |
| Frontend tests | Activity timing, profile comparison, academic/study helpers, lesson/notes utilities, alumni payloads and resume keyword comparison |
| Frontend build | Compile and bundle the React application, including imported modules and static assets |

The suites use fixtures, model doubles and local ephemeral HTTP servers. They do not connect to a production MongoDB database, seed student records or require provider credentials. Authentication regressions use real bcrypt/JWT operations while mocking MongoDB and Google verification. Existing in-memory tests are not a replacement for integration tests against an isolated real database.

## CI

[`ci.yml`](../.github/workflows/ci.yml) runs separate backend and frontend jobs for pull requests and pushes to `main`. Provider credentials are empty, the workflow has read-only repository permissions, and test jobs are time-bounded. No deployment or paid-provider smoke test is part of this workflow.

`npm run lint` remains available inside the frontend package for local inspection. It is not advertised as a required passing gate until the existing repository-wide lint backlog is addressed.

## Checks to keep separate

- Full browser registration, login, profile, jobs and study journeys against an isolated development deployment.
- Real database persistence, uniqueness and concurrency behavior.
- Provider quality evaluation using consented inputs, a documented model/configuration and explicit usage allowance.
- Hosted CORS, HTTPS, proxy behavior, access control, backup restoration and production monitoring.
- Accessibility, mobile/device review and product usability with students.

For a bug fix, add the smallest regression that demonstrates the broken behavior and the expected result. Record the commands actually run; do not infer a live provider or deployment result from a mocked test.
