const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    username: { type: String, trim: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["ADMIN", "DOCTOR", "PATIENT"], required: true },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", default: null },
    department: { type: String, trim: true, default: null },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department", default: null },
    specialty: { type: String, trim: true, default: null },
    phone: { type: String, trim: true, maxlength: 30 },
    active: { type: Boolean, default: true },
    deactivatedAt: { type: Date, default: null },
    scheduledDeletionAt: { type: Date, default: null },
    mustChangePassword: { type: Boolean, default: false },
    sessionVersion: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

userSchema.index(
  { username: 1 },
  { unique: true, partialFilterExpression: { username: { $type: "string" } } }
);

userSchema.statics.findByNormalizedEmail = function findByNormalizedEmail(email) {
  return this.find({ email: String(email).trim() }).collation({ locale: "en", strength: 2 });
};

userSchema.methods.comparePassword = function comparePassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};

module.exports = mongoose.model("User", userSchema);
