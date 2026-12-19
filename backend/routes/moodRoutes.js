const router = require("express").Router();
const { auth } = require("../middleware/auth");
const { asyncHandler } = require("../middleware/errorHandler");
const { dataStore } = require("../services/dataStore");

// GET /api/moods
router.get(
  "/",
  auth,
  asyncHandler(async (req, res) => {
    const summary = await dataStore.listMoods(req.user.id);
    return res.json(summary);
  })
);

// POST /api/moods
router.post(
  "/",
  auth,
  asyncHandler(async (req, res) => {
    const moodScore = Number(req.body?.moodScore);
    const note = String(req.body?.note || "").trim();

    if (!Number.isInteger(moodScore) || moodScore < 1 || moodScore > 5) {
      return res.status(400).json({ message: "moodScore must be an integer between 1 and 5." });
    }
    if (note.length > 400) {
      return res.status(400).json({ message: "Note cannot exceed 400 characters." });
    }

    const entry = await dataStore.createMood({
      userId: req.user.id,
      moodScore,
      note,
    });
    return res.status(201).json(entry);
  })
);

// DELETE /api/moods/:id
router.delete(
  "/:id",
  auth,
  asyncHandler(async (req, res) => {
    const deleted = await dataStore.deleteMood({ id: req.params.id, userId: req.user.id });
    if (!deleted) {
      return res.status(404).json({ message: "Mood log not found." });
    }
    return res.json({ deleted: true });
  })
);

module.exports = router;
