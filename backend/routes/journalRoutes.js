const router = require("express").Router();
const { auth } = require("../middleware/auth");
const { asyncHandler } = require("../middleware/errorHandler");
const { dataStore } = require("../services/dataStore");

// GET /api/journals
router.get(
  "/",
  auth,
  asyncHandler(async (req, res) => {
    const entries = await dataStore.listJournals(req.user.id);
    return res.json(entries);
  })
);

// POST /api/journals
router.post(
  "/",
  auth,
  asyncHandler(async (req, res) => {
    const title = String(req.body?.title || "").trim();
    const body = String(req.body?.body || "").trim();

    if (!title) {
      return res.status(400).json({ message: "Journal title is required." });
    }
    if (!body) {
      return res.status(400).json({ message: "Journal body is required." });
    }
    if (title.length > 140) {
      return res.status(400).json({ message: "Title cannot exceed 140 characters." });
    }
    if (body.length > 5000) {
      return res.status(400).json({ message: "Body cannot exceed 5000 characters." });
    }

    const entry = await dataStore.createJournal({
      userId: req.user.id,
      title,
      body,
    });
    return res.status(201).json(entry);
  })
);

// PUT /api/journals/:id
router.put(
  "/:id",
  auth,
  asyncHandler(async (req, res) => {
    const title = String(req.body?.title || "").trim();
    const body = String(req.body?.body || "").trim();

    if (!title || !body) {
      return res.status(400).json({ message: "Title and body are required." });
    }

    const updated = await dataStore.updateJournal({
      id: req.params.id,
      userId: req.user.id,
      title,
      body,
    });
    if (!updated) {
      return res.status(404).json({ message: "Journal entry not found." });
    }
    return res.json(updated);
  })
);

// DELETE /api/journals/:id
router.delete(
  "/:id",
  auth,
  asyncHandler(async (req, res) => {
    const deleted = await dataStore.deleteJournal({ id: req.params.id, userId: req.user.id });
    if (!deleted) {
      return res.status(404).json({ message: "Journal entry not found." });
    }
    return res.json({ deleted: true });
  })
);

module.exports = router;
