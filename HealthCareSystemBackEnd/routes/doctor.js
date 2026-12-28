const express = require("express");
const mongoose = require("mongoose");
const { z } = require("zod");
const Appointment = require("../models/Appointment");
const ClinicalUpdate = require("../models/ClinicalUpdate");
const PatientAccessPermission = require("../models/PatientAccessPermission");
const PatientProfile = require("../models/PatientProfile");
const User = require("../models/User");
const { authenticate, authorize } = require("../middleware/auth");
const { auditAction } = require("../services/audit");
const { notifyUser } = require("../services/notifications");

const router = express.Router();
router.use(authenticate, authorize("DOCTOR"));

async function hasProfilePermission(doctor, patientId) {
  const patient = await User.findOne({
    _id: patientId,
    role: "PATIENT",
    active: true,
    hospitalId: doctor.hospitalId,
  }).select("_id");
  if (!patient) return false;
  return Boolean(
    await PatientAccessPermission.exists({
      patientId,
      doctorId: doctor.id,
      permissionType: "PROFILE",
      revokedAt: null,
    })
  );
}

router.get("/dashboard", async (req, res, next) => {
  try {
    const authorizedPatientIds = await PatientAccessPermission.find({
      doctorId: req.user.id,
      permissionType: "PROFILE",
      revokedAt: null,
    }).distinct("patientId");
    const sharedPatientCount = await User.countDocuments({
      _id: { $in: authorizedPatientIds },
      role: "PATIENT",
      active: true,
      hospitalId: req.user.hospitalId,
    });
    const [pendingAppointments, sharedPatients, clinicalUpdates] = await Promise.all([
      Appointment.countDocuments({ doctorId: req.user.id, hospitalId: req.user.hospitalId, status: "PENDING" }),
      Promise.resolve(sharedPatientCount),
      ClinicalUpdate.countDocuments({ doctorId: req.user.id, hospitalId: req.user.hospitalId }),
    ]);
    return res.json({ pendingAppointments, sharedPatients, clinicalUpdates });
  } catch (error) {
    return next(error);
  }
});

router.get("/patients", async (req, res, next) => {
  try {
    const permissions = await PatientAccessPermission.find({
      doctorId: req.user.id,
      permissionType: "PROFILE",
      revokedAt: null,
    }).select("patientId");
    const patientIds = [...new Set(permissions.map(({ patientId }) => String(patientId)))];
    // The permission is the source of truth. Do not require a profile document
    // to exist, because Patients are still eligible for clinical updates before
    // they complete every optional profile field.
    const patients = await User.find({
      _id: { $in: patientIds },
      role: "PATIENT",
      active: true,
      hospitalId: req.user.hospitalId,
    }).select("name email");
    const profiles = await PatientProfile.find({
      patientId: { $in: patients.map(({ _id }) => _id) },
      hospitalId: req.user.hospitalId,
    }).populate("patientId", "name email");
    const profilesByPatientId = new Map(
      profiles.map((profile) => [String(profile.patientId?._id || profile.patientId), profile])
    );
    const eligiblePatients = patients.map((patient) => {
      const profile = profilesByPatientId.get(String(patient._id));
      return profile
        ? profile
        : {
            patientId: patient,
            allergies: [],
            medications: [],
            chronicConditions: [],
          };
    });
    return res.json(eligiblePatients);
  } catch (error) {
    return next(error);
  }
});

router.get("/patients/:patientId/profile", async (req, res, next) => {
  try {
    if (!(await hasProfilePermission(req.user, req.params.patientId))) {
      return res.status(403).json({ message: "Patient profile access was not granted" });
    }
    const profile = await PatientProfile.findOne({
      patientId: req.params.patientId,
      hospitalId: req.user.hospitalId,
    }).populate("patientId", "name email");
    if (!profile) return res.status(404).json({ message: "Patient profile not found" });
    await auditAction({
      actorId: req.user.id,
      hospitalId: req.user.hospitalId,
      action: "PATIENT_PROFILE_ACCESSED",
      resourceType: "PatientProfile",
      resourceId: profile._id,
    });
    return res.json(profile);
  } catch (error) {
    return next(error);
  }
});

router.get("/appointments", async (req, res, next) => {
  try {
    const appointments = await Appointment.find({
      doctorId: req.user.id,
      hospitalId: req.user.hospitalId,
      clearedByDoctorAt: null,
    })
      .populate("patientId", "name")
      .sort({ submittedAt: -1 });
    return res.json(appointments);
  } catch (error) {
    return next(error);
  }
});

router.patch("/appointments/:id/clear", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Appointment not found" });
    }
    const appointment = await Appointment.findOneAndUpdate(
      {
        _id: req.params.id,
        doctorId: req.user.id,
        hospitalId: req.user.hospitalId,
        status: { $in: ["ACCEPTED", "DECLINED"] },
        clearedByDoctorAt: null,
      },
      { $set: { clearedByDoctorAt: new Date() } },
      { returnDocument: "after" }
    );
    if (!appointment) return res.status(404).json({ message: "Completed appointment not found" });
    await auditAction({
      actorId: req.user.id,
      hospitalId: req.user.hospitalId,
      action: "APPOINTMENT_CLEARED_FROM_DOCTOR_LIST",
      resourceType: "Appointment",
      resourceId: appointment._id,
    });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

router.patch("/appointments/:id/respond", async (req, res, next) => {
  try {
    const input = z
      .object({
        status: z.enum(["ACCEPTED", "DECLINED"]),
        responseNote: z.string().trim().max(1500).optional().default(""),
        requestAgainAfter: z.string().date().optional(),
      })
      .refine((data) => data.status !== "DECLINED" || data.responseNote.length >= 3, {
        message: "A decline reason and helpful guidance are required",
      })
      .parse(req.body);
    if (input.status === "DECLINED" && (!input.responseNote || !input.requestAgainAfter)) {
      return res.status(400).json({ message: "A decline reason and next-request date are required" });
    }
    const requestAgainAfter = input.requestAgainAfter ? new Date(`${input.requestAgainAfter}T12:00:00.000Z`) : null;
    if (requestAgainAfter && requestAgainAfter < new Date()) {
      return res.status(400).json({ message: "The next-request date must not be in the past" });
    }

    const appointment = await Appointment.findOneAndUpdate(
      {
        _id: req.params.id,
        doctorId: req.user.id,
        hospitalId: req.user.hospitalId,
        status: "PENDING",
      },
      {
        $set: {
          status: input.status,
          responseNote: input.responseNote,
          requestAgainAfter,
          respondedAt: new Date(),
        },
      },
      { returnDocument: "after", runValidators: true }
    );
    if (!appointment) return res.status(404).json({ message: "Pending appointment not found" });

    await notifyUser(
      req.app.get("io"),
      appointment.patientId,
      "APPOINTMENT_RESPONSE",
      input.status === "ACCEPTED" ? "Your appointment was accepted." : "Your appointment request was declined.",
      appointment.id
    );
    await auditAction({
      actorId: req.user.id,
      hospitalId: req.user.hospitalId,
      action: `APPOINTMENT_${input.status}`,
      resourceType: "Appointment",
      resourceId: appointment._id,
    });
    return res.json(appointment);
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid appointment response" });
    return next(error);
  }
});

router.post("/patients/:patientId/clinical-updates", async (req, res, next) => {
  try {
    const input = z.object({
      content: z.string().trim().max(5000).optional().default(""),
      note: z.string().trim().max(5000).optional().default(""),
      resultSummary: z.string().trim().max(5000).optional().default(""),
      prescription: z.string().trim().max(5000).optional().default(""),
    }).refine((data) => [data.content, data.note, data.resultSummary, data.prescription].some((value) => value.trim().length >= 3), {
      message: "Add a note, result summary, or text prescription",
    }).parse(req.body);
    if (!(await hasProfilePermission(req.user, req.params.patientId))) {
      return res.status(403).json({ message: "Patient profile access was not granted" });
    }
    const update = await ClinicalUpdate.create({
      doctorId: req.user.id,
      patientId: req.params.patientId,
      hospitalId: req.user.hospitalId,
      content: input.content || [
        input.note && `Clinical note: ${input.note}`,
        input.resultSummary && `Result summary: ${input.resultSummary}`,
        input.prescription && `Text prescription: ${input.prescription}`,
      ].filter(Boolean).join("\n\n"),
      note: input.note,
      resultSummary: input.resultSummary,
      prescription: input.prescription,
      day: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][new Date().getDay()],
    });
    await notifyUser(
      req.app.get("io"),
      req.params.patientId,
      "CLINICAL_UPDATE",
      "Your doctor added a clinical update.",
      update.id
    );
    await auditAction({
      actorId: req.user.id,
      hospitalId: req.user.hospitalId,
      action: "CLINICAL_UPDATE_CREATED",
      resourceType: "ClinicalUpdate",
      resourceId: update._id,
    });
    return res.status(201).json(update);
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid clinical update" });
    return next(error);
  }
});

module.exports = router;
