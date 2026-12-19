const fs = require("fs");
const crypto = require("crypto");
const mongoose = require("mongoose");
const { getDbMode, JSON_DB_PATH, ensureJsonDbFile } = require("../config/db");

const User = require("../models/User");
const MoodLog = require("../models/MoodLog");
const JournalEntry = require("../models/JournalEntry");
const FocusSession = require("../models/FocusSession");
const CommunityPost = require("../models/CommunityPost");

function readJsonDb() {
  ensureJsonDbFile();
  return JSON.parse(fs.readFileSync(JSON_DB_PATH, "utf8"));
}

function writeJsonDb(data) {
  ensureJsonDbFile();
  const tempPath = `${JSON_DB_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tempPath, JSON_DB_PATH);
}

function makeId() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isMongo() {
  return getDbMode() === "mongodb";
}

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function sanitizeUser(doc) {
  if (!doc) return null;
  return {
    id: String(doc._id || doc.id),
    name: doc.name,
    email: doc.email,
    role: doc.role || "student",
    createdAt: doc.createdAt,
  };
}

function formatMood(doc) {
  return {
    id: String(doc._id || doc.id),
    moodScore: Number(doc.moodScore),
    note: doc.note || "",
    createdAt: doc.createdAt,
  };
}

function formatJournal(doc) {
  return {
    id: String(doc._id || doc.id),
    title: doc.title,
    body: doc.body,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt || doc.createdAt,
  };
}

function formatFocus(doc) {
  return {
    id: String(doc._id || doc.id),
    minutes: Number(doc.minutes),
    label: doc.label || "Study Session",
    createdAt: doc.createdAt,
  };
}

function formatPost(doc, viewerId) {
  const likedBy = Array.isArray(doc.likedBy) ? doc.likedBy.map(String) : [];
  return {
    id: String(doc._id || doc.id),
    author: doc.author,
    text: doc.text,
    likes: typeof doc.likes === "number" ? doc.likes : likedBy.length,
    liked: viewerId ? likedBy.includes(String(viewerId)) : false,
    canDelete: viewerId ? String(doc.userId || "") === String(viewerId) : false,
    createdAt: doc.createdAt,
  };
}

const dataStore = {
  /* ---------------- USERS ---------------- */
  async findUserByEmail(email) {
    const normalized = String(email || "").toLowerCase().trim();
    if (isMongo()) {
      return User.findOne({ email: normalized }).lean();
    }
    const db = readJsonDb();
    return db.users.find((u) => u.email === normalized) || null;
  },

  async findUserById(id) {
    if (isMongo()) {
      if (!isValidObjectId(id)) return null;
      return User.findById(id).lean();
    }
    const db = readJsonDb();
    return db.users.find((u) => String(u.id) === String(id)) || null;
  },

  async createUser({ name, email, passwordHash, role = "student" }) {
    const normalized = String(email || "").toLowerCase().trim();
    if (isMongo()) {
      const created = await User.create({ name, email: normalized, passwordHash, role });
      return created.toObject();
    }
    const db = readJsonDb();
    const user = {
      id: makeId(),
      name,
      email: normalized,
      passwordHash,
      role,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    writeJsonDb(db);
    return user;
  },

  /* ---------------- MOODS ---------------- */
  async listMoods(userId) {
    let logs;
    if (isMongo()) {
      const rows = await MoodLog.find({ userId }).sort({ createdAt: -1 }).limit(100).lean();
      logs = rows.map(formatMood);
    } else {
      const db = readJsonDb();
      logs = db.moods
        .filter((m) => String(m.userId) === String(userId))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map(formatMood);
    }
    const averageMood = logs.length
      ? Number((logs.reduce((sum, item) => sum + Number(item.moodScore || 0), 0) / logs.length).toFixed(1))
      : null;
    return { averageMood, count: logs.length, logs };
  },

  async createMood({ userId, moodScore, note = "" }) {
    if (isMongo()) {
      const created = await MoodLog.create({ userId, moodScore, note });
      return formatMood(created);
    }
    const db = readJsonDb();
    const entry = {
      id: makeId(),
      userId: String(userId),
      moodScore: Number(moodScore),
      note,
      createdAt: new Date().toISOString(),
    };
    db.moods.unshift(entry);
    writeJsonDb(db);
    return formatMood(entry);
  },

  async deleteMood({ id, userId }) {
    if (isMongo()) {
      if (!isValidObjectId(id)) return false;
      const deleted = await MoodLog.findOneAndDelete({ _id: id, userId });
      return Boolean(deleted);
    }
    const db = readJsonDb();
    const before = db.moods.length;
    db.moods = db.moods.filter((m) => !(String(m.id) === String(id) && String(m.userId) === String(userId)));
    if (db.moods.length === before) return false;
    writeJsonDb(db);
    return true;
  },

  /* ---------------- JOURNALS ---------------- */
  async listJournals(userId) {
    if (isMongo()) {
      const rows = await JournalEntry.find({ userId }).sort({ createdAt: -1 }).limit(100).lean();
      return rows.map(formatJournal);
    }
    const db = readJsonDb();
    return db.journals
      .filter((j) => String(j.userId) === String(userId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(formatJournal);
  },

  async createJournal({ userId, title, body }) {
    if (isMongo()) {
      const created = await JournalEntry.create({ userId, title, body });
      return formatJournal(created);
    }
    const db = readJsonDb();
    const now = new Date().toISOString();
    const entry = {
      id: makeId(),
      userId: String(userId),
      title,
      body,
      createdAt: now,
      updatedAt: now,
    };
    db.journals.unshift(entry);
    writeJsonDb(db);
    return formatJournal(entry);
  },

  async updateJournal({ id, userId, title, body }) {
    if (isMongo()) {
      if (!isValidObjectId(id)) return null;
      const updated = await JournalEntry.findOneAndUpdate(
        { _id: id, userId },
        { $set: { title, body } },
        { new: true, runValidators: true }
      ).lean();
      return updated ? formatJournal(updated) : null;
    }
    const db = readJsonDb();
    const idx = db.journals.findIndex((j) => String(j.id) === String(id) && String(j.userId) === String(userId));
    if (idx === -1) return null;
    db.journals[idx] = {
      ...db.journals[idx],
      title,
      body,
      updatedAt: new Date().toISOString(),
    };
    writeJsonDb(db);
    return formatJournal(db.journals[idx]);
  },

  async deleteJournal({ id, userId }) {
    if (isMongo()) {
      if (!isValidObjectId(id)) return false;
      const deleted = await JournalEntry.findOneAndDelete({ _id: id, userId });
      return Boolean(deleted);
    }
    const db = readJsonDb();
    const before = db.journals.length;
    db.journals = db.journals.filter((j) => !(String(j.id) === String(id) && String(j.userId) === String(userId)));
    if (db.journals.length === before) return false;
    writeJsonDb(db);
    return true;
  },

  /* ---------------- FOCUS SESSIONS ---------------- */
  async listFocusSessions(userId) {
    if (isMongo()) {
      const rows = await FocusSession.find({ userId }).sort({ createdAt: -1 }).limit(100).lean();
      return rows.map(formatFocus);
    }
    const db = readJsonDb();
    return db.focusSessions
      .filter((f) => String(f.userId) === String(userId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(formatFocus);
  },

  async createFocusSession({ userId, minutes, label }) {
    if (isMongo()) {
      const created = await FocusSession.create({ userId, minutes, label });
      return formatFocus(created);
    }
    const db = readJsonDb();
    const session = {
      id: makeId(),
      userId: String(userId),
      minutes: Number(minutes),
      label,
      createdAt: new Date().toISOString(),
    };
    db.focusSessions.unshift(session);
    writeJsonDb(db);
    return formatFocus(session);
  },

  async deleteFocusSession({ id, userId }) {
    if (isMongo()) {
      if (!isValidObjectId(id)) return false;
      const deleted = await FocusSession.findOneAndDelete({ _id: id, userId });
      return Boolean(deleted);
    }
    const db = readJsonDb();
    const before = db.focusSessions.length;
    db.focusSessions = db.focusSessions.filter(
      (f) => !(String(f.id) === String(id) && String(f.userId) === String(userId))
    );
    if (db.focusSessions.length === before) return false;
    writeJsonDb(db);
    return true;
  },

  /* ---------------- COMMUNITY POSTS ---------------- */
  async listPosts(viewerId) {
    if (isMongo()) {
      const rows = await CommunityPost.find({}).sort({ createdAt: -1 }).limit(100).lean();
      return rows.map((p) => formatPost(p, viewerId));
    }
    const db = readJsonDb();
    return db.communityPosts
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((p) => formatPost(p, viewerId));
  },

  async createPost({ userId, author, text }) {
    if (isMongo()) {
      const created = await CommunityPost.create({
        userId: isValidObjectId(userId) ? userId : undefined,
        author,
        text,
        likedBy: [],
        likes: 0,
      });
      return formatPost(created, userId);
    }
    const db = readJsonDb();
    const post = {
      id: makeId(),
      userId: String(userId),
      author,
      text,
      likedBy: [],
      likes: 0,
      createdAt: new Date().toISOString(),
    };
    db.communityPosts.unshift(post);
    writeJsonDb(db);
    return formatPost(post, userId);
  },

  async togglePostLike({ id, userId }) {
    const uid = String(userId);
    if (isMongo()) {
      if (!isValidObjectId(id)) return null;
      const post = await CommunityPost.findById(id);
      if (!post) return null;
      const existing = post.likedBy.map(String);
      if (existing.includes(uid)) {
        post.likedBy = existing.filter((x) => x !== uid);
        post.likes = Math.max(0, (post.likes || 0) - 1);
      } else {
        post.likedBy = [...existing, uid];
        post.likes = (post.likes || 0) + 1;
      }
      await post.save();
      return formatPost(post, uid);
    }
    const db = readJsonDb();
    const idx = db.communityPosts.findIndex((p) => String(p.id) === String(id));
    if (idx === -1) return null;
    const post = db.communityPosts[idx];
    const likedBy = Array.isArray(post.likedBy) ? post.likedBy.map(String) : [];
    if (likedBy.includes(uid)) {
      post.likedBy = likedBy.filter((x) => x !== uid);
      post.likes = Math.max(0, (post.likes || 0) - 1);
    } else {
      post.likedBy = [...likedBy, uid];
      post.likes = (post.likes || 0) + 1;
    }
    writeJsonDb(db);
    return formatPost(post, uid);
  },

  async deletePost({ id, userId }) {
    if (isMongo()) {
      if (!isValidObjectId(id)) return false;
      const deleted = await CommunityPost.findOneAndDelete({ _id: id, userId });
      return Boolean(deleted);
    }
    const db = readJsonDb();
    const before = db.communityPosts.length;
    db.communityPosts = db.communityPosts.filter(
      (p) => !(String(p.id) === String(id) && String(p.userId) === String(userId))
    );
    if (db.communityPosts.length === before) return false;
    writeJsonDb(db);
    return true;
  },
};

module.exports = { dataStore, sanitizeUser };
