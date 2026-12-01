// Validate untrusted JSON before calling MongoDB, bcrypt or an identity provider.
function bodyObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function normalizeEmail(value) {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

function registrationInput(value) {
  const body = bodyObject(value);
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = normalizeEmail(body.email);
  // bcrypt only uses the first 72 UTF-8 bytes. Reject new passwords that it
  // would silently truncate; never trim or otherwise alter a password.
  const password = body.password;
  if (!name || name.length > 80 || !email || typeof password !== "string"
      || password.length < 8 || Buffer.byteLength(password, "utf8") > 72) return null;
  return { name, email, password };
}

function loginInput(value) {
  const body = bodyObject(value);
  const email = normalizeEmail(body.email);
  // Preserve login compatibility for existing long passwords. The stricter
  // bcrypt byte limit applies to new registrations, not existing accounts.
  if (!email || typeof body.password !== "string" || !body.password.length
      || body.password.length > 1024) return null;
  return { email, password: body.password };
}

function reservedStaffEmail(email) {
  const reserved = `${process.env.ADMIN_EMAILS || ""},${process.env.MENTOR_EMAILS || ""}`
    .split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
  return reserved.includes(email);
}

module.exports = { bodyObject, normalizeEmail, registrationInput, loginInput, reservedStaffEmail };
