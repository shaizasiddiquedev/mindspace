require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

const { connectDB, getDbMode } = require("./config/db");
const { apiNotFound, errorHandler } = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const moodRoutes = require("./routes/moodRoutes");
const journalRoutes = require("./routes/journalRoutes");
const focusRoutes = require("./routes/focusRoutes");
const communityRoutes = require("./routes/communityRoutes");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "Mind Space API running",
    dbMode: getDbMode(),
    time: new Date().toISOString(),
  });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/moods", moodRoutes);
app.use("/api/journals", journalRoutes);
app.use("/api/focus", focusRoutes);
app.use("/api/community", communityRoutes);

// 404 for unknown /api routes
app.use("/api/*", apiNotFound);

// Static React build + SPA fallback
const distPath = path.resolve(__dirname, "../frontend/dist");
if (!fs.existsSync(path.join(distPath, "index.html"))) {
  console.warn("Warning: frontend/dist/index.html not found. Run `npm run build` in frontend.");
} else {
  app.use(express.static(distPath));
  app.get("*", (req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
}

// Central Error Handler
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT} (DB mode: ${getDbMode()})`);
  });
});
