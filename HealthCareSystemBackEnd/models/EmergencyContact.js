const mongoose = require("mongoose");

const emergencyContactSchema = new mongoose.Schema(
  {
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true, index: true },
    label: { type: String, required: true, trim: true, maxlength: 80 },
    number: { type: String, required: true, trim: true, maxlength: 40 },
    primary: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("EmergencyContact", emergencyContactSchema);
