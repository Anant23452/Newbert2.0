const jwt = require("jsonwebtoken");

function verifiedIdentity(authorization) {
  if (typeof authorization !== "string" || authorization.length > 8192) return null;
  const match = authorization.match(/^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i);
  if (!match) return null;
  try {
    // Existing application tokens use HS256 and an expiring MongoDB user id.
    const identity = jwt.verify(match[1], process.env.JWT_SECRET, { algorithms: ["HS256"] });
    if (!identity || typeof identity !== "object" || typeof identity.id !== "string"
        || !/^[a-f0-9]{24}$/i.test(identity.id) || !Number.isFinite(identity.exp)) return null;
    return identity;
  } catch {
    return null;
  }
}

function requireAuth(req, res, next) {
  req.auth = verifiedIdentity(req.headers.authorization);
  if (!req.auth) return res.status(401).json({ message: "Your session is invalid or expired. Please sign in." });
  return next();
}

function optionalAuth(req, res, next) {
  req.auth = verifiedIdentity(req.headers.authorization);
  return next();
}

module.exports = requireAuth;
module.exports.optionalAuth = optionalAuth;
