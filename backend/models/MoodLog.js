const mongoose = require("mongoose");

const moodLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    moodScore: { type: Number, required: true, min: 1, max: 5 },
    note: { type: String, default: "", maxlength: 400, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("MoodLog", moodLogSchema);
