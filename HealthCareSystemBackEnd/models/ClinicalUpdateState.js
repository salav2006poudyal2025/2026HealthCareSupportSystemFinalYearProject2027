const mongoose = require("mongoose");

const clinicalUpdateStateSchema = new mongoose.Schema(
  {
    updateId: { type: mongoose.Schema.Types.ObjectId, ref: "ClinicalUpdate", required: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    bookmarkedAt: { type: Date, default: null },
    hiddenAt: { type: Date, default: null },
  },
  { timestamps: true }
);

clinicalUpdateStateSchema.index({ updateId: 1, patientId: 1 }, { unique: true });

module.exports = mongoose.model("ClinicalUpdateState", clinicalUpdateStateSchema);
