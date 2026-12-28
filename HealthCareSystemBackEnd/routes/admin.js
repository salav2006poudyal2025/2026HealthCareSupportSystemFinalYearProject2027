const express = require("express");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { z } = require("zod");
const User = require("../models/User");
const PatientProfile = require("../models/PatientProfile");
const Hospital = require("../models/Hospital");
const Department = require("../models/Department");
const EmergencyContact = require("../models/EmergencyContact");
const PatientAccessPermission = require("../models/PatientAccessPermission");
const SecureShareLink = require("../models/SecureShareLink");
const Appointment = require("../models/Appointment");
const MedicalDocument = require("../models/MedicalDocument");
const ClinicalUpdate = require("../models/ClinicalUpdate");
const ClinicalUpdateState = require("../models/ClinicalUpdateState");
const Notification = require("../models/Notification");
const { configureCloudinary, deletePrivateDocument } = require("../services/cloudinary");
const { authenticate, authorize } = require("../middleware/auth");
const { isValidPhoneNumber } = require("../utils/phoneNumber");
const { auditAction } = require("../services/audit");

const router = express.Router();
router.use(authenticate, authorize("ADMIN"));

// Serialize contact-primary transactions per hospital to prevent concurrent write skew.
async function lockHospitalContactUpdates(hospitalId, session) {
  const result = await Hospital.updateOne({ _id: hospitalId }, { $inc: { __v: 1 } }, { session });
  return result.matchedCount === 1;
}

async function lockActiveDepartment(departmentId, hospitalId, session) {
  const result = await Department.updateOne(
    { _id: departmentId, hospitalId, active: true },
    { $inc: { __v: 1 } },
    { session }
  );
  return result.matchedCount === 1;
}

router.get("/dashboard", async (req, res, next) => {
  try {
    const hospitalFilter = { hospitalId: req.user.hospitalId };
    const [doctors, patients, activeDoctors, activePatients, hospitals] = await Promise.all([
      User.countDocuments({ ...hospitalFilter, role: "DOCTOR" }),
      User.countDocuments({ ...hospitalFilter, role: "PATIENT" }),
      User.countDocuments({ ...hospitalFilter, role: "DOCTOR", active: true }),
      User.countDocuments({ ...hospitalFilter, role: "PATIENT", active: true }),
      Hospital.countDocuments({ _id: req.user.hospitalId }),
    ]);
    return res.json({ doctors, patients, activeDoctors, activePatients, hospitals });
  } catch (error) {
    return next(error);
  }
});

router.get("/doctors", async (req, res, next) => {
  try {
    const filter = { role: "DOCTOR", hospitalId: req.user.hospitalId };
    if (req.query.departmentId) {
      if (!mongoose.Types.ObjectId.isValid(req.query.departmentId)) {
        return res.status(400).json({ message: "Select a valid department" });
      }
      const department = await Department.findOne({
        _id: req.query.departmentId,
        hospitalId: req.user.hospitalId,
      });
      if (!department) return res.status(400).json({ message: "Select a department from this hospital" });
      filter.department = department.name;
    } else if (req.query.department) {
      filter.department = req.query.department;
    }
    if (req.query.search) {
      const escaped = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.name = { $regex: escaped, $options: "i" };
    }
    const doctors = await User.find(filter).select("-passwordHash").sort({ name: 1 });
    return res.json(doctors);
  } catch (error) {
    return next(error);
  }
});

router.post("/doctors", async (req, res, next) => {
  try {
    const data = z
      .object({
        name: z.string().trim().min(2),
        email: z.string().email().trim().toLowerCase(),
        username: z.string().trim().toLowerCase().min(3).max(30).regex(/^[a-z0-9_.-]+$/),
        password: z.string().min(12),
        departmentId: z.string().regex(/^[a-f\d]{24}$/i),
        specialty: z.string().trim().min(2),
        phone: z.string().trim().min(7).max(30),
      })
      .parse(req.body);

    if (
      (await User.findByNormalizedEmail(data.email).limit(1)).length > 0 ||
      (await User.exists({ username: data.username }))
    ) {
      return res.status(409).json({ message: "Email or username already exists" });
    }
    const passwordHash = await bcrypt.hash(data.password, 12);
    const session = await mongoose.startSession();
    let department;
    let doctor;
    try {
      await session.withTransaction(async () => {
        if (!await lockActiveDepartment(data.departmentId, req.user.hospitalId, session)) return;
        department = await Department.findOne({
          _id: data.departmentId,
          hospitalId: req.user.hospitalId,
          active: true,
        }).session(session);
        if (!department) return;
        [doctor] = await User.create(
          [{
            name: data.name,
            email: data.email,
            username: data.username,
            passwordHash,
            role: "DOCTOR",
            department: department.name,
            departmentId: department.id,
            specialty: data.specialty,
            phone: data.phone,
            hospitalId: req.user.hospitalId,
            mustChangePassword: true,
          }],
          { session }
        );
      });
    } finally {
      await session.endSession();
    }
    if (!doctor) return res.status(400).json({ message: "Select an active department" });
    return res.status(201).json({
      id: doctor.id,
      name: doctor.name,
      username: doctor.username,
      email: doctor.email,
      phone: doctor.phone,
      department: doctor.department,
      departmentId: doctor.departmentId,
      role: doctor.role,
    });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid doctor details" });
    if (error.code === 11000) return res.status(409).json({ message: "Email or username already exists" });
    return next(error);
  }
});

router.patch("/doctors/:id", async (req, res, next) => {
  try {
    const data = z
      .object({
        name: z.string().trim().min(2).optional(),
        email: z.string().email().trim().toLowerCase().optional(),
        username: z.string().trim().toLowerCase().min(3).max(30).regex(/^[a-z0-9_.-]+$/).optional(),
        phone: z.string().trim().min(7).max(30).optional(),
        departmentId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
        department: z.string().trim().min(2).optional(),
        specialty: z.string().trim().min(2).optional(),
        active: z.boolean().optional(),
      })
      .parse(req.body);
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "Invalid Doctor ID" });
    const currentDoctor = await User.findOne({
      _id: req.params.id,
      role: "DOCTOR",
      hospitalId: req.user.hospitalId,
    }).select("department departmentId");
    if (!currentDoctor) return res.status(404).json({ message: "Doctor not found" });
    if (data.active === true) {
      data.deactivatedAt = null;
      data.scheduledDeletionAt = null;
    }
    if (data.email) {
      const conflictingAccounts = await User.findByNormalizedEmail(data.email)
        .where("_id")
        .ne(req.params.id)
        .limit(1);
      if (conflictingAccounts.length) return res.status(409).json({ message: "Email or username already exists" });
    }
    if (data.username && await User.exists({ username: data.username, _id: { $ne: req.params.id } })) {
      return res.status(409).json({ message: "Username already exists" });
    }
    let department;
    if (data.departmentId || data.department) {
      department = await Department.findOne({
        ...(data.departmentId ? { _id: data.departmentId } : { name: data.department }),
        hospitalId: req.user.hospitalId,
        active: true,
      });
      if (!department) return res.status(400).json({ message: "Select an active department" });
      data.department = department.name;
      data.departmentId = department.id;
    } else if (data.active === true) {
      department = await Department.findOne({
        ...(currentDoctor.departmentId
          ? { _id: currentDoctor.departmentId }
          : { name: currentDoctor.department }),
        hospitalId: req.user.hospitalId,
        active: true,
      });
      if (!department) return res.status(400).json({ message: "Select an active department before reactivating this Doctor" });
      data.department = department.name;
      data.departmentId = department.id;
    }
    let doctor;
    if (department) {
      const session = await mongoose.startSession();
      let departmentAvailable = true;
      try {
        await session.withTransaction(async () => {
          departmentAvailable = await lockActiveDepartment(department.id, req.user.hospitalId, session);
          if (!departmentAvailable) return;
          doctor = await User.findOneAndUpdate(
            { _id: req.params.id, role: "DOCTOR", hospitalId: req.user.hospitalId },
            { $set: data },
            { returnDocument: "after", runValidators: true, session }
          ).select("-passwordHash");
        });
      } finally {
        await session.endSession();
      }
      if (!departmentAvailable) return res.status(400).json({ message: "Select an active department" });
    } else {
      doctor = await User.findOneAndUpdate(
        { _id: req.params.id, role: "DOCTOR", hospitalId: req.user.hospitalId },
        { $set: data },
        { returnDocument: "after", runValidators: true }
      ).select("-passwordHash");
    }
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });
    return res.json(doctor);
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid doctor details" });
    if (error.code === 11000) return res.status(409).json({ message: "Username already exists" });
    return next(error);
  }
});

router.delete("/doctors/:id", async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "Invalid Doctor ID" });
    const doctor = await User.findOneAndUpdate(
      { _id: req.params.id, role: "DOCTOR", hospitalId: req.user.hospitalId },
      { $set: { active: false, deactivatedAt: new Date(), scheduledDeletionAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) } },
      { returnDocument: "after" }
    );
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

router.get("/patients", async (req, res, next) => {
  try {
    const filter = { role: "PATIENT", hospitalId: req.user.hospitalId };
    if (req.query.search) {
      const escaped = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.name = { $regex: escaped, $options: "i" };
    }
    const patients = await User.find(filter).select("-passwordHash").sort({ name: 1 });
    return res.json(patients);
  } catch (error) {
    return next(error);
  }
});

router.post("/patients", async (req, res, next) => {
  try {
    const data = z
      .object({
        name: z.string().trim().min(2),
        email: z.string().email().trim().toLowerCase(),
        password: z.string().min(12),
      })
      .parse(req.body);
    if ((await User.findByNormalizedEmail(data.email).limit(1)).length > 0) {
      return res.status(409).json({ message: "An account already uses this email" });
    }
    if (!req.user.hospitalId) return res.status(409).json({ message: "Admin is not assigned to a hospital" });
    const session = await mongoose.startSession();
    let patient;
    try {
      await session.withTransaction(async () => {
        [patient] = await User.create(
          [{
            name: data.name,
            email: data.email,
            passwordHash: await bcrypt.hash(data.password, 12),
            role: "PATIENT",
            hospitalId: req.user.hospitalId,
            mustChangePassword: true,
          }],
          { session }
        );
        await PatientProfile.create(
          [{ patientId: patient.id, hospitalId: req.user.hospitalId }],
          { session }
        );
      });
    } finally {
      await session.endSession();
    }
    return res.status(201).json({ id: patient.id, name: patient.name, email: patient.email, role: patient.role });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid patient details" });
    if (error.code === 11000) return res.status(409).json({ message: "An account already uses this email" });
    return next(error);
  }
});

router.patch("/patients/:id", async (req, res, next) => {
  try {
    const data = z.object({ active: z.boolean() }).parse(req.body);
    const patient = await User.findOneAndUpdate(
      { _id: req.params.id, role: "PATIENT", hospitalId: req.user.hospitalId },
      { $set: { active: data.active } },
      { returnDocument: "after" }
    ).select("-passwordHash");
    if (!patient) return res.status(404).json({ message: "Patient not found" });
    return res.json(patient);
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid patient details" });
    return next(error);
  }
});

router.delete("/patients/:id", async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid Patient ID" });
    }
    const patient = await User.findOne({ _id: req.params.id, role: "PATIENT", hospitalId: req.user.hospitalId }).select("_id");
    if (!patient) return res.status(404).json({ message: "Patient not found" });
    const patientId = patient._id;
    const documents = await MedicalDocument.find({ patientId }).select("+cloudinaryPublicId resourceType");
    if (documents.length && !configureCloudinary()) {
      return res.status(503).json({ message: "Secure document storage is unavailable; patient deletion was not completed" });
    }
    await Promise.all(documents.map((document) => deletePrivateDocument(document.cloudinaryPublicId, document.resourceType)));
    const updateIds = await ClinicalUpdate.find({ patientId }).distinct("_id");
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        await PatientProfile.deleteMany({ patientId }, { session });
        await Appointment.deleteMany({ patientId }, { session });
        await MedicalDocument.deleteMany({ patientId }, { session });
        await ClinicalUpdate.deleteMany({ patientId }, { session });
        await ClinicalUpdateState.deleteMany({ patientId, updateId: { $in: updateIds } }, { session });
        await PatientAccessPermission.deleteMany({ patientId }, { session });
        await SecureShareLink.deleteMany({ patientId }, { session });
        await Notification.deleteMany({ userId: patientId }, { session });
        await User.deleteOne({ _id: patientId, role: "PATIENT", hospitalId: req.user.hospitalId }, { session });
      });
    } finally {
      await session.endSession();
    }
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

router.post("/users/:id/reset-password", async (req, res, next) => {
  try {
    const input = z.object({ temporaryPassword: z.string().min(12).max(128) }).parse(req.body);
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Account not found" });
    const passwordHash = await bcrypt.hash(input.temporaryPassword, 12);
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: { $in: ["DOCTOR", "PATIENT"] }, hospitalId: req.user.hospitalId },
      { $set: { passwordHash, mustChangePassword: true }, $inc: { sessionVersion: 1 } },
      { returnDocument: "after", runValidators: true }
    ).select("_id role");
    if (!user) return res.status(404).json({ message: "Account not found" });
    await auditAction({
      actorId: req.user.id,
      hospitalId: req.user.hospitalId,
      action: "ACCOUNT_PASSWORD_RESET",
      resourceType: "User",
      resourceId: user._id,
    });
    return res.json({ message: "Temporary password set; the user must change it at next sign-in." });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ message: "Temporary password must be 12 to 128 characters" });
    return next(error);
  }
});

router.put("/emergency", async (req, res, next) => {
  try {
    const data = z.object({ name: z.string().trim().min(2), emergencyNumber: z.string().trim().min(3).max(40).refine(isValidPhoneNumber) }).parse(req.body);
    const hospital = req.user.hospitalId
      ? await Hospital.findByIdAndUpdate(req.user.hospitalId, data, { returnDocument: "after", upsert: true })
      : await Hospital.create(data);
    if (!req.user.hospitalId) {
      await User.findByIdAndUpdate(req.user.id, { hospitalId: hospital.id });
    }
    return res.json(hospital);
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid emergency details" });
    return next(error);
  }
});

router.get("/departments", async (req, res, next) => {
  try {
    const departments = await Department.find({ hospitalId: req.user.hospitalId }).sort({ name: 1 });
    return res.json(departments);
  } catch (error) {
    return next(error);
  }
});

router.post("/departments", async (req, res, next) => {
  try {
    const input = z.object({
      name: z.string().trim().min(2).max(100),
      description: z.string().trim().max(500).optional().default(""),
    }).parse(req.body);
    const department = await Department.create({ hospitalId: req.user.hospitalId, ...input });
    return res.status(201).json(department);
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid department" });
    if (error.code === 11000) return res.status(409).json({ message: "Department already exists" });
    return next(error);
  }
});

router.patch("/departments/:id", async (req, res, next) => {
  try {
    const input = z
      .object({
        name: z.string().trim().min(2).max(100).optional(),
        description: z.string().trim().max(500).optional(),
        active: z.boolean().optional(),
      })
      .refine((data) => Object.keys(data).length > 0)
      .parse(req.body);
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "Invalid department ID" });
    const session = await mongoose.startSession();
    let department;
    let assignedDoctor = false;
    try {
      await session.withTransaction(async () => {
        const lock = await Department.updateOne(
          { _id: req.params.id, hospitalId: req.user.hospitalId },
          { $inc: { __v: 1 } },
          { session }
        );
        if (lock.matchedCount !== 1) return;
        const existing = await Department.findOne({
          _id: req.params.id,
          hospitalId: req.user.hospitalId,
        }).session(session);
        if (!existing) return;
        if (input.active === false) {
          assignedDoctor = Boolean(await User.exists({
            hospitalId: req.user.hospitalId,
            role: "DOCTOR",
            active: true,
            $or: [{ departmentId: existing.id }, { department: existing.name }],
          }).session(session));
          if (assignedDoctor) return;
        }
        const previousName = existing.name;
        department = await Department.findOneAndUpdate(
          { _id: req.params.id, hospitalId: req.user.hospitalId },
          { $set: input },
          { returnDocument: "after", runValidators: true, session }
        );
        if (input.name && input.name !== previousName) {
          await User.updateMany(
            { hospitalId: req.user.hospitalId, role: "DOCTOR", department: previousName },
            { $set: { department: input.name, departmentId: existing.id } },
            { session }
          );
        }
      });
    } finally {
      await session.endSession();
    }
    if (assignedDoctor) {
      return res.status(409).json({ message: "Move or deactivate assigned Doctors before deactivating this department" });
    }
    if (!department) return res.status(404).json({ message: "Department not found" });
    return res.json(department);
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid department update" });
    if (error.code === 11000) return res.status(409).json({ message: "Department name already exists" });
    return next(error);
  }
});

router.delete("/departments/:id", async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "Invalid department ID" });
    const session = await mongoose.startSession();
    let department;
    let assignedDoctor = false;
    try {
      await session.withTransaction(async () => {
        const lock = await Department.updateOne(
          { _id: req.params.id, hospitalId: req.user.hospitalId },
          { $inc: { __v: 1 } },
          { session }
        );
        if (lock.matchedCount !== 1) return;
        const existing = await Department.findOne({
          _id: req.params.id,
          hospitalId: req.user.hospitalId,
        }).session(session);
        if (!existing) return;
        assignedDoctor = Boolean(await User.exists({
          hospitalId: req.user.hospitalId,
          role: "DOCTOR",
          active: true,
          $or: [{ departmentId: existing.id }, { department: existing.name }],
        }).session(session));
        if (assignedDoctor) return;
        department = await Department.findOneAndUpdate(
          { _id: req.params.id, hospitalId: req.user.hospitalId },
          { $set: { active: false } },
          { returnDocument: "after", session }
        );
      });
    } finally {
      await session.endSession();
    }
    if (assignedDoctor) {
      return res.status(409).json({ message: "Move or deactivate assigned Doctors before deactivating this department" });
    }
    if (!department) return res.status(404).json({ message: "Department not found" });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

router.get("/emergency-contacts", async (req, res, next) => {
  try {
    const contacts = await EmergencyContact.find({ hospitalId: req.user.hospitalId }).sort({ primary: -1, label: 1 });
    return res.json(contacts);
  } catch (error) {
    return next(error);
  }
});

router.post("/emergency-contacts", async (req, res, next) => {
  try {
    const input = z
      .object({
        label: z.string().trim().min(2).max(80),
        number: z.string().trim().min(3).max(40).refine(isValidPhoneNumber),
        primary: z.boolean().optional().default(false),
      })
      .parse(req.body);
    const session = await mongoose.startSession();
    let contact;
    let hospitalFound = true;
    try {
      await session.withTransaction(async () => {
        if (input.primary) {
          hospitalFound = await lockHospitalContactUpdates(req.user.hospitalId, session);
          if (!hospitalFound) return;
          await EmergencyContact.updateMany(
            { hospitalId: req.user.hospitalId },
            { $set: { primary: false } },
            { session }
          );
        }
        [contact] = await EmergencyContact.create(
          [{ ...input, hospitalId: req.user.hospitalId }],
          { session }
        );
      });
    } finally {
      await session.endSession();
    }
    if (!hospitalFound) return res.status(409).json({ message: "Admin hospital was not found" });
    return res.status(201).json(contact);
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid emergency contact" });
    return next(error);
  }
});

router.patch("/emergency-contacts/:id", async (req, res, next) => {
  try {
    const input = z
      .object({
        label: z.string().trim().min(2).max(80).optional(),
        number: z.string().trim().min(3).max(40).refine(isValidPhoneNumber).optional(),
        primary: z.boolean().optional(),
        active: z.boolean().optional(),
      })
      .refine((data) => Object.keys(data).length > 0)
      .parse(req.body);
    if (input.primary && input.active === false) {
      return res.status(400).json({ message: "An inactive contact cannot be primary" });
    }
    const session = await mongoose.startSession();
    let contact;
    let hospitalFound = true;
    try {
      await session.withTransaction(async () => {
        const existing = await EmergencyContact.findOne({
          _id: req.params.id,
          hospitalId: req.user.hospitalId,
        }).session(session);
        if (!existing) return;
        if (input.primary || input.active === false) {
          hospitalFound = await lockHospitalContactUpdates(req.user.hospitalId, session);
          if (!hospitalFound) return;
        }
        if (input.primary) {
          await EmergencyContact.updateMany(
            { hospitalId: req.user.hospitalId, _id: { $ne: req.params.id } },
            { $set: { primary: false } },
            { session }
          );
        }
        contact = await EmergencyContact.findOneAndUpdate(
          { _id: req.params.id, hospitalId: req.user.hospitalId },
          { $set: {
            ...input,
            ...(input.primary ? { active: true } : {}),
            ...(input.active === false ? { primary: false } : {}),
          } },
          { returnDocument: "after", runValidators: true, session }
        );
      });
    } finally {
      await session.endSession();
    }
    if (!hospitalFound) return res.status(409).json({ message: "Admin hospital was not found" });
    if (!contact) return res.status(404).json({ message: "Emergency contact not found" });
    return res.json(contact);
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid emergency contact" });
    return next(error);
  }
});

router.delete("/emergency-contacts/:id", async (req, res, next) => {
  try {
    const session = await mongoose.startSession();
    let contact;
    let hospitalFound = true;
    try {
      await session.withTransaction(async () => {
        const existing = await EmergencyContact.findOne({
          _id: req.params.id,
          hospitalId: req.user.hospitalId,
        }).session(session);
        if (!existing) return;
        hospitalFound = await lockHospitalContactUpdates(req.user.hospitalId, session);
        if (!hospitalFound) return;
        contact = await EmergencyContact.findOneAndUpdate(
          { _id: req.params.id, hospitalId: req.user.hospitalId },
          { $set: { active: false, primary: false } },
          { returnDocument: "after", session }
        );
      });
    } finally {
      await session.endSession();
    }
    if (!hospitalFound) return res.status(409).json({ message: "Admin hospital was not found" });
    if (!contact) return res.status(404).json({ message: "Emergency contact not found" });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
