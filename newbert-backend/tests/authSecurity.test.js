const { test, before, after, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { OAuth2Client } = require("google-auth-library");
const User = require("../Models/User");
const Profile = require("../Models/Profile");
const requireAuth = require("../middleWare/authMiddleware");

const userId = "507f1f77bcf86cd799439011";
const secret = "isolated-auth-regression-secret-not-for-deployment";
const envKeys = ["JWT_SECRET", "GOOGLE_CLIENT_ID", "ADMIN_EMAILS", "MENTOR_EMAILS"];
const priorEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
let server, base, passwordHash;
const profile = { collegeId: "test-college", graduationYear: 2027 };
const account = () => ({ _id: userId, name: "Test Student", email: "student@example.invalid", passwordHash });

before(async () => {
  process.env.JWT_SECRET = secret;
  passwordHash = await bcrypt.hash("  correct-password  ", 4);
  const app = express();
  app.use(express.json());
  app.use("/auth", require("../routes/authRoutes"));
  app.get("/private", requireAuth, (req, res) => res.json({ id: req.auth.id }));
  app.get("/public", requireAuth.optionalAuth, (req, res) => res.json({ id: req.auth?.id || null }));
  app.use((error, req, res, next) => res.status(500).json({ message: "Unexpected failure" }));
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(() => {
  process.env.GOOGLE_CLIENT_ID = "test-client.apps.googleusercontent.com";
  process.env.ADMIN_EMAILS = "";
  process.env.MENTOR_EMAILS = "";
  mock.method(User, "findOne", () => ({ select: async () => null }));
  mock.method(User, "exists", async () => null);
  mock.method(User, "create", async (value) => ({ ...value, _id: userId }));
  mock.method(Profile, "findOneAndUpdate", async () => profile);
  // No real Google requests are allowed in this suite.
  mock.method(OAuth2Client.prototype, "verifyIdToken", async () => {
    throw new Error("Unexpected identity provider request");
  });
});

afterEach(() => mock.restoreAll());
after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  for (const key of envKeys) {
    if (priorEnv[key] === undefined) delete process.env[key];
    else process.env[key] = priorEnv[key];
  }
});

async function post(path, body) {
  const response = await fetch(base + path, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}
async function get(path, token) {
  const response = await fetch(base + path, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  return { status: response.status, body: await response.json() };
}

test("malformed login values never reach MongoDB or bcrypt", async () => {
  for (const body of [{}, [], { email: { $ne: null }, password: "password" },
    { email: "student@example.invalid", password: {} }, { email: "not-an-email", password: "password" }]) {
    assert.equal((await post("/auth/login", body)).status, 400);
  }
  assert.equal(User.findOne.mock.calls.length, 0);
});

test("password login on a Google-only account is a normal unauthorized response", async () => {
  User.findOne.mock.mockImplementation(() => ({ select: async () => ({ ...account(), passwordHash: undefined }) }));
  const result = await post("/auth/login", { email: "student@example.invalid", password: "password" });
  assert.equal(result.status, 401);
  assert.equal(result.body.message, "Invalid email or password.");
});

test("login normalizes email while preserving the exact password and existing JWT format", async () => {
  User.findOne.mock.mockImplementation((query) => {
    assert.deepEqual(query, { email: "student@example.invalid" });
    return { select: async () => account() };
  });
  const result = await post("/auth/login", { email: " STUDENT@example.invalid ", password: "  correct-password  " });
  assert.equal(result.status, 200);
  const decoded = jwt.verify(result.body.token, secret, { algorithms: ["HS256"] });
  assert.equal(decoded.id, userId);
  assert.equal(decoded.exp - decoded.iat, 7 * 24 * 60 * 60);
  assert.equal(result.body.user.passwordHash, undefined);
  assert.equal(result.body.onboardingCompleted, true);
});

test("registration rejects invalid input and bcrypt UTF-8 truncation before persistence", async () => {
  for (const body of [
    { name: {}, email: "student@example.invalid", password: "password" },
    { name: "x".repeat(81), email: "student@example.invalid", password: "password" },
    { name: "Student", email: ["student@example.invalid"], password: "password" },
    { name: "Student", email: "student@example.invalid", password: "a".repeat(73) },
    { name: "Student", email: "student@example.invalid", password: "💻".repeat(19) },
  ]) assert.equal((await post("/auth/register", body)).status, 400);
  assert.equal(User.create.mock.calls.length, 0);
});

test("registration hashes valid credentials and returns only public account fields", async () => {
  const result = await post("/auth/register", { name: " Student ", email: " STUDENT@example.invalid ", password: "new-valid-password" });
  assert.equal(result.status, 201);
  const [created] = User.create.mock.calls[0].arguments;
  assert.equal(created.name, "Student");
  assert.equal(created.email, "student@example.invalid");
  assert.notEqual(created.passwordHash, "new-valid-password");
  assert.equal(await bcrypt.compare("new-valid-password", created.passwordHash), true);
  assert.equal(bcrypt.getRounds(created.passwordHash), 12);
  assert.equal(result.body.user.passwordHash, undefined);
});

test("new password accounts cannot claim reserved administrator or mentor email addresses", async () => {
  process.env.ADMIN_EMAILS = " ADMIN@example.invalid ";
  process.env.MENTOR_EMAILS = "mentor@example.invalid";
  for (const email of ["admin@example.invalid", "MENTOR@example.invalid"]) {
    assert.equal((await post("/auth/register", { name: "Student", email, password: "valid-password" })).status, 403);
  }
  assert.equal(User.create.mock.calls.length, 0);
});

test("concurrent duplicate registration reports a conflict without leaking database errors", async () => {
  User.create.mock.mockImplementation(async () => { const error = new Error("private database details"); error.code = 11000; throw error; });
  const result = await post("/auth/register", { name: "Student", email: "student@example.invalid", password: "valid-password" });
  assert.equal(result.status, 409);
  assert.doesNotMatch(result.body.message, /private|database/i);
});

test("malformed Google credentials are rejected without contacting Google", async () => {
  for (const credential of [undefined, {}, [], "", "a".repeat(16385)]) {
    assert.equal((await post("/auth/google", { credential })).status, 400);
  }
  assert.equal(OAuth2Client.prototype.verifyIdToken.mock.calls.length, 0);
});

test("Google sign-in requires a verified email from the configured audience", async () => {
  OAuth2Client.prototype.verifyIdToken.mock.mockImplementation(async (options) => {
    assert.equal(options.audience, process.env.GOOGLE_CLIENT_ID);
    return { getPayload: () => ({ sub: "google-subject", email: "student@example.invalid", email_verified: false }) };
  });
  assert.equal((await post("/auth/google", { credential: "test-only-credential" })).status, 401);
  assert.equal(User.create.mock.calls.length, 0);
});

test("protected routes accept existing expiring HS256 tokens and reject invalid identities", async () => {
  const valid = jwt.sign({ id: userId }, secret, { expiresIn: "1h" });
  assert.deepEqual(await get("/private", valid), { status: 200, body: { id: userId } });
  for (const token of [
    undefined, "not-a-token",
    jwt.sign({ id: userId }, secret, { algorithm: "HS384", expiresIn: "1h" }),
    jwt.sign({ id: userId }, secret, { expiresIn: -1 }),
    jwt.sign({ id: userId }, "different-test-secret", { expiresIn: "1h" }),
    jwt.sign({ id: userId }, secret),
    jwt.sign({ id: { $ne: null } }, secret, { expiresIn: "1h" }),
    jwt.sign({ id: "not-an-object-id" }, secret, { expiresIn: "1h" }),
  ]) assert.equal((await get("/private", token)).status, 401);
});

test("optional authentication degrades to anonymous for an invalid token", async () => {
  assert.deepEqual(await get("/public", "not-a-token"), { status: 200, body: { id: null } });
});
