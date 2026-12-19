const mongoose = require("mongoose");

const focusSessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    minutes: { type: Number, required: true, min: 1, max: 180 },
    label: { type: String, default: "Study Session", trim: true, maxlength: 100 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("FocusSession", focusSessionSchema);
