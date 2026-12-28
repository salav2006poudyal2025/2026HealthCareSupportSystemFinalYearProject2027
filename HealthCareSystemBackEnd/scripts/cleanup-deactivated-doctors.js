require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");
const Appointment = require("../models/Appointment");
const ClinicalUpdate = require("../models/ClinicalUpdate");
const ClinicalUpdateState = require("../models/ClinicalUpdateState");
const PatientAccessPermission = require("../models/PatientAccessPermission");
const Notification = require("../models/Notification");

async function cleanup() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required");
  await mongoose.connect(process.env.MONGODB_URI);
  try {
    const cutoff = new Date();
    const expired = await User.find({ role: "DOCTOR", active: false, scheduledDeletionAt: { $lte: cutoff } }).select("_id").lean();
    for (const doctor of expired) {
      const updateIds = await ClinicalUpdate.find({ doctorId: doctor._id }).distinct("_id");
      await Promise.all([
        Appointment.deleteMany({ doctorId: doctor._id }),
        ClinicalUpdate.deleteMany({ doctorId: doctor._id }),
        ClinicalUpdateState.deleteMany({ updateId: { $in: updateIds } }),
        PatientAccessPermission.deleteMany({ doctorId: doctor._id }),
        Notification.deleteMany({ userId: doctor._id }),
      ]);
      await User.deleteOne({ _id: doctor._id, role: "DOCTOR", active: false, scheduledDeletionAt: { $lte: cutoff } });
      console.log(`Permanently deleted expired Doctor ${doctor._id}`);
    }
    console.log(`Doctor cleanup complete. Deleted ${expired.length} account(s).`);
  } finally {
    await mongoose.disconnect();
  }
}

cleanup().catch((error) => {
  console.error(`Doctor cleanup failed: ${error.message}`);
  process.exitCode = 1;
});
