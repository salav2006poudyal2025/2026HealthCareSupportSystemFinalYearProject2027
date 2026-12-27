const mongoose = require("mongoose");

const permissionSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    documentId: { type: mongoose.Schema.Types.ObjectId, ref: "MedicalDocument", default: null },
    permissionType: { type: String, enum: ["PROFILE", "DOCUMENT"], required: true },
    grantedAt: { type: Date, default: Date.now },
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

permissionSchema.index({ patientId: 1, doctorId: 1, documentId: 1, permissionType: 1 });

module.exports = mongoose.model("PatientAccessPermission", permissionSchema);
