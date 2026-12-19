const router = require("express").Router();
const { auth } = require("../middleware/auth");
const { asyncHandler } = require("../middleware/errorHandler");
const { dataStore } = require("../services/dataStore");

// GET /api/community
router.get(
  "/",
  auth,
  asyncHandler(async (req, res) => {
    const posts = await dataStore.listPosts(req.user.id);
    return res.json(posts);
  })
);

// POST /api/community
router.post(
  "/",
  auth,
  asyncHandler(async (req, res) => {
    const text = String(req.body?.text || "").trim();
    const author = String(req.body?.author || req.user.name || "Student").trim().slice(0, 80);

    if (!text) {
      return res.status(400).json({ message: "Post content is required." });
    }
    if (text.length > 500) {
      return res.status(400).json({ message: "Post cannot exceed 500 characters." });
    }

    const post = await dataStore.createPost({
      userId: req.user.id,
      author,
      text,
    });
    return res.status(201).json(post);
  })
);

// POST /api/community/:id/like
router.post(
  "/:id/like",
  auth,
  asyncHandler(async (req, res) => {
    const updated = await dataStore.togglePostLike({
      id: req.params.id,
      userId: req.user.id,
    });
    if (!updated) {
      return res.status(404).json({ message: "Post not found." });
    }
    return res.json(updated);
  })
);

// DELETE /api/community/:id
router.delete(
  "/:id",
  auth,
  asyncHandler(async (req, res) => {
    const deleted = await dataStore.deletePost({
      id: req.params.id,
      userId: req.user.id,
    });
    if (!deleted) {
      return res.status(404).json({ message: "Post not found or you cannot delete it." });
    }
    return res.json({ deleted: true });
  })
);

module.exports = router;
