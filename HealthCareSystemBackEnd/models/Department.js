const mongoose = require("mongoose");

const departmentSchema = new mongoose.Schema(
  {
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 500, default: "" },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

departmentSchema.index({ hospitalId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model("Department", departmentSchema);
