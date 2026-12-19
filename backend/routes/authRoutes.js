const router = require("express").Router();
const bcrypt = require("bcryptjs");
const { auth, signToken } = require("../middleware/auth");
const { asyncHandler } = require("../middleware/errorHandler");
const { dataStore, sanitizeUser } = require("../services/dataStore");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/auth/register
router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "").toLowerCase().trim();
    const password = String(req.body?.password || "");

    if (!name || name.length < 2) {
      return res.status(400).json({ message: "Name must be at least 2 characters." });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ message: "Please provide a valid email address." });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters." });
    }

    const existing = await dataStore.findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userDoc = await dataStore.createUser({ name, email, passwordHash });
    const user = sanitizeUser(userDoc);
    const token = signToken(user);

    return res.status(201).json({ token, user });
  })
);

// POST /api/auth/login
router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const email = String(req.body?.email || "").toLowerCase().trim();
    const password = String(req.body?.password || "");

    if (!EMAIL_RE.test(email) || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const userDoc = await dataStore.findUserByEmail(email);
    if (!userDoc) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const valid = await bcrypt.compare(password, userDoc.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const user = sanitizeUser(userDoc);
    const token = signToken(user);
    return res.json({ token, user });
  })
);

// POST /api/auth/demo — issues a real signed JWT for the demo student account
router.post(
  "/demo",
  asyncHandler(async (req, res) => {
    const demoEmail = "demo@mindspace.edu";
    let userDoc = await dataStore.findUserByEmail(demoEmail);

    if (!userDoc) {
      const passwordHash = await bcrypt.hash("MindSpaceDemo!2026", 10);
      userDoc = await dataStore.createUser({
        name: "Demo Student",
        email: demoEmail,
        passwordHash,
      });
    }

    const user = sanitizeUser(userDoc);
    const token = signToken(user);
    return res.json({ token, user });
  })
);

// GET /api/auth/me
router.get(
  "/me",
  auth,
  asyncHandler(async (req, res) => {
    return res.json({ user: req.user });
  })
);

module.exports = router;
