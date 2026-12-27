const mongoose = require("mongoose");

const clinicalUpdateSchema = new mongoose.Schema(
  {
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true, index: true },
    content: { type: String, required: true, trim: true, maxlength: 5000 },
    day: {
      type: String,
      enum: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ClinicalUpdate", clinicalUpdateSchema);
