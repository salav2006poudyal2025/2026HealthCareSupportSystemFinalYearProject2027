const mongoose = require("mongoose");

const secureShareLinkSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true },
    documentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "MedicalDocument", required: true }],
    tokenHash: { type: String, required: true, unique: true, select: false },
    accessCodeHash: { type: String, required: true, select: false },
    expiresAt: { type: Date, required: true, index: true },
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SecureShareLink", secureShareLinkSchema);
