const express = require("express");
const router = express.Router();
const User = require("../Models/User");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { OAuth2Client } = require("google-auth-library");
const requireAuth = require("../middleWare/authMiddleware");
const Profile = require("../Models/Profile");
const { hasJoinBasics, memberType } = require("../services/profileCompletionService");
const { bodyObject, normalizeEmail, registrationInput, loginInput, reservedStaffEmail } = require("../services/authValidation");

function publicUser(user) { const admins = (process.env.ADMIN_EMAILS || "").split(",").map((email) => email.trim().toLowerCase()).filter(Boolean); return { id: user._id, name: user.name, email: user.email, avatar: user.avatarUrl || "", isAdmin: admins.includes(String(user.email || "").toLowerCase()) }; }
function createToken(user) { return jwt.sign({ id: String(user._id) }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "7d" }); }
async function ensureProfile(user, avatarUrl) {
  return Profile.findOneAndUpdate({ userId: user._id }, { $setOnInsert: { avatarUrl: avatarUrl || user.avatarUrl || "" } }, { upsert: true, new: true, setDefaultsOnInsert: true });
}

function authenticationResponse(user, profile) {
  return { token: createToken(user), user: publicUser(user), onboardingCompleted: hasJoinBasics(profile), memberType: memberType(profile) };
}

router.post("/register", async (req, res, next) => {
  try {
    const input = registrationInput(req.body);
    if (!input) return res.status(400).json({ message: "Use a name of 1–80 characters, a valid email, and a password of at least 8 characters and at most 72 UTF-8 bytes." });
    // Staff addresses must prove ownership through Google before receiving
    // email-based permissions. Existing accounts are not changed here.
    if (reservedStaffEmail(input.email)) return res.status(403).json({ message: "Use Google sign-in for this email address, or contact the administrator." });
    if (await User.exists({ email: input.email })) return res.status(409).json({ message: "An account with this email already exists." });
    const user = await User.create({ name: input.name, email: input.email, passwordHash: await bcrypt.hash(input.password, 12) });
    const profile = await ensureProfile(user);
    return res.status(201).json(authenticationResponse(user, profile));
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "An account with this email already exists." });
    return next(error);
  }
});

router.post("/google", async (req, res, next) => {
  try {
    if (!process.env.GOOGLE_CLIENT_ID) return res.status(503).json({ message: "Google sign-in is not configured." });
    const { credential } = bodyObject(req.body);
    if (typeof credential !== "string" || !credential.trim() || credential.length > 16384) return res.status(400).json({ message: "A valid Google credential is required." });
    const ticket = await new OAuth2Client(process.env.GOOGLE_CLIENT_ID).verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID });
    const google = ticket.getPayload();
    if (typeof google?.sub !== "string" || !google.sub || !normalizeEmail(google.email) || google.email_verified !== true) return res.status(401).json({ message: "Google did not verify this email address." });
    let user = await User.findOne({ $or: [{ googleId: google.sub }, { email: google.email.toLowerCase() }] }).select("+googleId");
    if (!user) user = await User.create({ name: google.name || google.email.split("@")[0], email: google.email.toLowerCase(), googleId: google.sub, avatarUrl: google.picture || "" });
    else if (!user.googleId) { user.googleId = google.sub; if (!user.avatarUrl && google.picture) user.avatarUrl = google.picture; await user.save(); }
    const profile = await ensureProfile(user, google.picture);
    return res.json(authenticationResponse(user, profile));
  } catch (error) {
    if (error.message?.toLowerCase().includes("token") || error.message?.toLowerCase().includes("audience")) return res.status(401).json({ message: "Google credential verification failed. Check that GOOGLE_CLIENT_ID in Render exactly matches VITE_GOOGLE_CLIENT_ID in Netlify." });
    return next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const input = loginInput(req.body);
    if (!input) return res.status(400).json({ message: "Enter a valid email and password." });
    const user = await User.findOne({ email: input.email }).select("+passwordHash");
    if (!user || typeof user.passwordHash !== "string" || !user.passwordHash
        || !(await bcrypt.compare(input.password, user.passwordHash))) return res.status(401).json({ message: "Invalid email or password." });
    const profile = await ensureProfile(user);
    return res.json(authenticationResponse(user, profile));
  } catch (error) { return next(error); }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.auth.id);
    if (!user) return res.status(404).json({ message: "User not found." });
    const profile = await ensureProfile(user);
    return res.json({ user: publicUser(user), onboardingCompleted: hasJoinBasics(profile), memberType: memberType(profile) });
  } catch (error) { return next(error); }
});

module.exports = router;
