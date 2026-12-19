const router = require("express").Router();
const { auth } = require("../middleware/auth");
const { asyncHandler } = require("../middleware/errorHandler");
const { dataStore } = require("../services/dataStore");

// GET /api/focus
router.get(
  "/",
  auth,
  asyncHandler(async (req, res) => {
    const sessions = await dataStore.listFocusSessions(req.user.id);
    return res.json(sessions);
  })
);

// POST /api/focus
router.post(
  "/",
  auth,
  asyncHandler(async (req, res) => {
    const minutes = Number(req.body?.minutes ?? 25);
    const label = String(req.body?.label || "Study Session").trim() || "Study Session";

    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 180) {
      return res.status(400).json({ message: "Minutes must be between 1 and 180." });
    }
    if (label.length > 100) {
      return res.status(400).json({ message: "Label cannot exceed 100 characters." });
    }

    const session = await dataStore.createFocusSession({
      userId: req.user.id,
      minutes: Math.round(minutes),
      label,
    });
    return res.status(201).json(session);
  })
);

// DELETE /api/focus/:id
router.delete(
  "/:id",
  auth,
  asyncHandler(async (req, res) => {
    const deleted = await dataStore.deleteFocusSession({ id: req.params.id, userId: req.user.id });
    if (!deleted) {
      return res.status(404).json({ message: "Focus session not found." });
    }
    return res.json({ deleted: true });
  })
);

module.exports = router;
