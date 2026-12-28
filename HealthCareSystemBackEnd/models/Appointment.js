const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true, index: true },
    preferredDate: { type: Date, required: true },
    preferredDay: {
      type: String,
      enum: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      required: true,
    },
    preferredTime: { type: String, required: true, trim: true },
    patientNotes: { type: String, trim: true, minlength: 3, maxlength: 1500, required: true },
    status: { type: String, enum: ["PENDING", "ACCEPTED", "DECLINED"], default: "PENDING", index: true },
    responseNote: { type: String, trim: true, maxlength: 1500, default: "" },
    requestAgainAfter: { type: Date, default: null },
    clearedByPatientAt: { type: Date, default: null },
    clearedByDoctorAt: { type: Date, default: null },
    submittedAt: { type: Date, default: Date.now, immutable: true },
    respondedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Appointment", appointmentSchema);
