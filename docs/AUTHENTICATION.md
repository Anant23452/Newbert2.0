# Authentication and account boundaries

This document describes the current Newbert application in this repository. Newbert AI Video is a separate project with a different authentication design.

## Components

| Component | Responsibility |
| --- | --- |
| [`authRoutes.js`](../newbert-backend/routes/authRoutes.js) | Registration, password login, Google ID-token verification and account metadata |
| [`authValidation.js`](../newbert-backend/services/authValidation.js) | Validate untrusted JSON and normalize email before database/provider calls |
| [`User.js`](../newbert-backend/Models/User.js) | Account fields; password hashes and Google identifiers excluded from default selection |
| [`authMiddleware.js`](../newbert-backend/middleWare/authMiddleware.js) | Verify expiring HS256 JWTs and validate the user-id claim |
| [`AuthContext.jsx`](../newbert-frontend/src/Context/AuthContext.jsx) | Browser account state, cached profile and logout |
| [`api.js`](../newbert-frontend/src/Services/api.js) | Attach the saved bearer token to API requests |

## Request flow

1. `POST /api/auth/register` accepts a validated name, email and password. It hashes the password with bcryptjs at cost 12, creates the user, ensures a profile and returns account metadata plus a JWT.
2. `POST /api/auth/login` normalizes the email, explicitly selects `passwordHash` and compares the supplied password. A Google-only account without a password hash receives the same unauthorized response as incorrect credentials.
3. `POST /api/auth/google` verifies the Google ID token against the configured client audience, requires a verified email and links or creates the matching account. The browser receives a Newbert JWT after verification; the Google credential is not used as the application bearer token.
4. The browser saves the application JWT as `newbert-auth-token` in localStorage. Axios sends `Authorization: Bearer <token>` to the API.
5. Protected routes verify the signature, expiration, HS256 algorithm and a valid MongoDB user-id claim. Domain handlers use that authenticated identity for access decisions.
6. `GET /api/auth/me` returns public account metadata. Frontend logout cancels in-flight profile work and removes the token/profile from localStorage.

## Credential and token handling

- Passwords are **hashed**, not encrypted, with bcryptjs. Raw passwords are not stored on the user document.
- New password registrations require at least 8 characters and no more than 72 UTF-8 bytes, preventing silent bcrypt truncation. Existing accounts retain login compatibility with their original password; the application does not trim passwords.
- Tokens contain the user id and standard issued-at/expiration claims. They use HS256 with `JWT_SECRET` and last seven days. A JWT is signed, not encrypted; do not put secrets into its payload.
- `passwordHash` and `googleId` have `select: false` in the model; account responses use an explicit public-field serializer.
- Google ID tokens are verified on the backend. The browser's Google client ID is public configuration; API keys and the JWT signing secret are server-only values.
- No server session table, refresh-token rotation or per-token revocation mechanism is implemented here. Logout removes this browser's token; a copied token remains valid until expiration or a signing-secret change.
- localStorage is readable by JavaScript on the web origin. It is therefore exposed if the application has an XSS vulnerability. A migration to HttpOnly cookies/server sessions needs a coordinated API, client, CSRF and deployment change.

## Staff accounts

The current admin/study middleware grants permissions using `ADMIN_EMAILS` and `MENTOR_EMAILS`. New password registration is blocked for addresses on those lists, so an unclaimed privileged address cannot be registered through the unverified password-signup path. Such accounts must use verified Google sign-in or be provisioned through a reviewed operator process.

This restriction does not retroactively prove ownership of an existing account. Review existing privileged accounts before setting an allowlist, and do not add an unverified password account to it. A durable verified-email/role-assignment model remains production work. The current change preserves existing accounts and does not reset their passwords.

## Validation and errors

Request types and lengths are checked before MongoDB, bcrypt and Google calls. Malformed login/signup payloads return a client error. Duplicate registration races return a conflict rather than a raw database exception. Invalid optional authentication is treated as anonymous; it never creates an identity from an unchecked token.

[`authSecurity.test.js`](../newbert-backend/tests/authSecurity.test.js) exercises these behaviors with real JWT/bcrypt operations, isolated HTTP routes and mocked database/Google boundaries. It makes no real Google request and needs no running database.

## Remaining production work

Priorities include verified email ownership for password accounts, password recovery, account/session revocation, durable login throttling, a reviewed staff-role model and end-to-end hosting checks. Current registration also reports whether an email already exists. These are explicit limits of this implementation, not controls supplied by the JWT library.
