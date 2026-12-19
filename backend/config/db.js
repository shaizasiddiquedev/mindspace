const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const JSON_DB_PATH = path.resolve(__dirname, "../data/db.json");

let activeMode = "json";

function ensureJsonDbFile() {
  const dir = path.dirname(JSON_DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(JSON_DB_PATH)) {
    const initialData = {
      users: [],
      moods: [],
      journals: [],
      focusSessions: [],
      communityPosts: [
        {
          id: "seed-post-1",
          userId: "seed-user",
          author: "Ayesha Khan",
          text: "Aaj 2 deep-focus sessions complete kiye — steady progress feels great!",
          likes: 3,
          likedBy: [],
          createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
        },
        {
          id: "seed-post-2",
          userId: "seed-user",
          author: "Anonymous Peer",
          text: "Finals stress feels heavy sometimes, but taking a 5-minute walk really helped reset.",
          likes: 5,
          likedBy: [],
          createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
        },
      ],
    };
    fs.writeFileSync(JSON_DB_PATH, JSON.stringify(initialData, null, 2), "utf8");
  }
}

async function connectDB() {
  const mongoUri = (process.env.MONGO_URI || "").trim();

  if (!mongoUri) {
    ensureJsonDbFile();
    activeMode = "json";
    console.log(`[DB] MONGO_URI not set — using persistent JSON store (${JSON_DB_PATH})`);
    return activeMode;
  }

  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
    activeMode = "mongodb";
    console.log("[DB] Connected to MongoDB via Mongoose");
  } catch (err) {
    ensureJsonDbFile();
    activeMode = "json";
    console.warn(`[DB] MongoDB unavailable (${err.message}). Falling back to JSON store (${JSON_DB_PATH})`);
  }

  return activeMode;
}

function getDbMode() {
  return activeMode;
}

module.exports = { connectDB, getDbMode, JSON_DB_PATH, ensureJsonDbFile };
