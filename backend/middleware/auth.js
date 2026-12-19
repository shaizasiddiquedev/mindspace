const jwt = require("jsonwebtoken");
const { dataStore, sanitizeUser } = require("../services/dataStore");

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    return "mindspace-dev-fallback-secret-change-in-env";
  }
  return secret;
}

function signToken(user) {
  return jwt.sign(
    {
      sub: String(user.id || user._id),
      email: user.email,
      role: user.role || "student",
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

async function auth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authentication token required. Please sign in." });
    }

    const token = header.slice(7).trim();
    const payload = jwt.verify(token, getJwtSecret());
    const user = await dataStore.findUserById(payload.sub);

    if (!user) {
      return res.status(401).json({ message: "Session expired or user not found. Please sign in again." });
    }

    req.user = sanitizeUser(user);
    return next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Session expired. Please sign in again." });
    }
    return res.status(401).json({ message: "Invalid authentication token." });
  }
}

module.exports = { auth, signToken };
