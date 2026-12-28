const mongoose = require("mongoose");

const patientProfileSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    recipientAccessCode: { type: String, match: /^\d{8}$/, default: undefined },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true },
    dateOfBirth: Date,
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    emergencyContact: { type: String, trim: true },
    bloodGroup: { type: String, trim: true },
    allergies: [{ type: String, trim: true }],
    medications: [{ type: String, trim: true }],
    symptoms: [{ type: String, trim: true }],
    chronicConditions: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

patientProfileSchema.index({ recipientAccessCode:  1 }, { unique: true, sparse: true });

module.exports = mongoose.model("PatientProfile", patientProfileSchema);
