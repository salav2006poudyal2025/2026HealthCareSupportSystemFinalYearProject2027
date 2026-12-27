const mongoose = require("mongoose");

const medicalDocumentSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true, index: true },
    originalName: { type: String, required: true, trim: true, maxlength: 255 },
    cloudinaryPublicId: { type: String, required: true, select: false },
    resourceType: { type: String, enum: ["image", "raw"], required: true },
    format: { type: String, required: true },
    bytes: { type: Number, required: true, min: 1 },
    contentType: { type: String, required: true },
    archivedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("MedicalDocument", medicalDocumentSchema);
