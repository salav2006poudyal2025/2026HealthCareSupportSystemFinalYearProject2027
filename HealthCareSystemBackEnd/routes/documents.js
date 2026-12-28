const express = require("express");
const mongoose = require("mongoose");
const { z } = require("zod");
const MedicalDocument = require("../models/MedicalDocument");
const PatientAccessPermission = require("../models/PatientAccessPermission");
const SecureShareLink = require("../models/SecureShareLink");
const User = require("../models/User");
const { authenticate } = require("../middleware/auth");
const { upload, verifyFileSignature } = require("../middleware/upload");
const { auditAction } = require("../services/audit");
const {
  configureCloudinary,
  deletePrivateDocument,
  streamPrivateDocument,
  uploadPrivateDocument,
} = require("../services/cloudinary");

const router = express.Router();
router.use(authenticate);

function cloudinaryUnavailable(res) {
  return res.status(503).json({ message: "Secure document storage is not configured" });
}

async function canReadDocument(user, document) {
  if (user.role === "PATIENT") return String(document.patientId) === user.id;
  if (user.role !== "DOCTOR" || String(user.hospitalId) !== String(document.hospitalId)) return false;
  return Boolean(
    await PatientAccessPermission.exists({
      patientId: document.patientId,
      doctorId: user.id,
      documentId: document.id,
      permissionType: "DOCUMENT",
      revokedAt: null,
    })
  );
}

router.get("/", async (req, res, next) => {
  try {
    if (req.user.role === "PATIENT") {
      const documents = await MedicalDocument.find({ patientId: req.user.id, archivedAt: null })
        .select("-cloudinaryPublicId")
        .sort({ createdAt: -1 });
      await Promise.all(documents.map((document) => auditAction({
        actorId: req.user.id,
        hospitalId: req.user.hospitalId,
        action: "MEDICAL_DOCUMENT_VIEWED",
        resourceType: "MedicalDocument",
        resourceId: document._id,
      })));
      return res.json(documents);
    }
    if (req.user.role !== "DOCTOR") return res.status(403).json({ message: "Insufficient permissions" });

    const permissions = await PatientAccessPermission.find({
      doctorId: req.user.id,
      permissionType: "DOCUMENT",
      revokedAt: null,
    }).select("patientId documentId");
    const documentIds = permissions.map(({ documentId }) => documentId).filter(Boolean);
    const documents = await MedicalDocument.find({
      _id: { $in: documentIds },
      hospitalId: req.user.hospitalId,
      archivedAt: null,
    })
      .select("-cloudinaryPublicId")
      .sort({ createdAt: -1 });
    await Promise.all(documents.map((document) => auditAction({
      actorId: req.user.id,
      hospitalId: req.user.hospitalId,
      action: "SHARED_MEDICAL_DOCUMENT_VIEWED",
      resourceType: "MedicalDocument",
      resourceId: document._id,
    })));
    return res.json(documents);
  } catch (error) {
    return next(error);
  }
});

router.post("/", (req, res, next) => {
  if (req.user.role !== "PATIENT") return res.status(403).json({ message: "Only Patients can upload documents" });
  upload.single("file")(req, res, async (uploadError) => {
    if (uploadError) {
      const isSizeLimit = uploadError.code === "LIMIT_FILE_SIZE";
      return res.status(isSizeLimit ? 413 : 400).json({
        message: isSizeLimit ? "File exceeds the 15 MB upload limit" : "Unsupported or invalid file upload",
      });
    }
    try {
      if (!req.file) return res.status(400).json({ message: "Select a PDF or image to upload" });
      if (!req.file.buffer.length) return res.status(400).json({ message: "The selected file is empty" });
      if (!req.file.originalname || req.file.originalname.length > 255) {
        return res.status(400).json({ message: "The file name is invalid or too long" });
      }
      if (!verifyFileSignature(req.file)) return res.status(400).json({ message: "File contents do not match the selected file type" });
      if (!req.user.hospitalId) return res.status(409).json({ message: "Your account is not assigned to a hospital" });
      if (!configureCloudinary()) return cloudinaryUnavailable(res);

      const uploaded = await uploadPrivateDocument(req.file, req.user.id);
      let document;
      try {
        document = await MedicalDocument.create({
          patientId: req.user.id,
          hospitalId: req.user.hospitalId,
          originalName: req.file.originalname,
          cloudinaryPublicId: uploaded.public_id,
          resourceType: uploaded.resource_type,
          format: uploaded.format || (req.file.mimetype === "application/pdf" ? "pdf" : req.file.mimetype.split("/")[1]),
          bytes: uploaded.bytes,
          contentType: req.file.mimetype,
        });
      } catch (error) {
        await deletePrivateDocument(uploaded.public_id, uploaded.resource_type).catch(() => {
          console.error("Failed to remove an unreferenced Cloudinary upload");
        });
        throw error;
      }

      await auditAction({
        actorId: req.user.id,
        hospitalId: req.user.hospitalId,
        action: "MEDICAL_DOCUMENT_UPLOADED",
        resourceType: "MedicalDocument",
        resourceId: document._id,
      });
      return res.status(201).json({
        id: document.id,
        originalName: document.originalName,
        bytes: document.bytes,
        contentType: document.contentType,
        createdAt: document.createdAt,
      });
    } catch (error) {
      return next(error);
    }
  });
});

router.get("/:id/download", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Document not found" });
    if (!configureCloudinary()) return cloudinaryUnavailable(res);
    const document = await MedicalDocument.findOne({ _id: req.params.id, archivedAt: null }).select("+cloudinaryPublicId");
    if (!document || !(await canReadDocument(req.user, document))) {
      return res.status(404).json({ message: "Document not found" });
    }
    const expiresAt = Math.floor(Date.now() / 1000) + 180;
    await auditAction({
      actorId: req.user.id,
      hospitalId: document.hospitalId,
      action: "MEDICAL_DOCUMENT_ACCESSED",
      resourceType: "MedicalDocument",
      resourceId: document._id,
    });
    return streamPrivateDocument(document, res, expiresAt);
  } catch (error) {
    return next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    if (req.user.role !== "PATIENT") return res.status(403).json({ message: "Only the owning Patient can delete documents" });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Document not found" });
    const candidate = await MedicalDocument.findOne({
      _id: req.params.id,
      patientId: req.user.id,
      archivedAt: null,
    }).select("+cloudinaryPublicId");
    if (!candidate) return res.status(404).json({ message: "Document not found" });
    if (!configureCloudinary()) return cloudinaryUnavailable(res);

    // Remove the private file first so a successful response means storage is gone too.
    await deletePrivateDocument(candidate.cloudinaryPublicId, candidate.resourceType);
    const document = await MedicalDocument.findOneAndDelete({
      _id: candidate._id,
      patientId: req.user.id,
      archivedAt: null,
    }).select("+cloudinaryPublicId");
    if (!document) return res.status(404).json({ message: "Document not found" });

    const revokedAt = new Date();
    await Promise.all([
      PatientAccessPermission.updateMany(
        { documentId: document.id, revokedAt: null },
        { $set: { revokedAt } }
      ),
      SecureShareLink.updateMany(
        { documentIds: document._id, revokedAt: null },
        { $set: { revokedAt } }
      ),
    ]);
    await auditAction({
      actorId: req.user.id,
      hospitalId: document.hospitalId,
      action: "MEDICAL_DOCUMENT_DELETED",
      resourceType: "MedicalDocument",
      resourceId: document._id,
    });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

router.get("/:id/shares", async (req, res, next) => {
  try {
    if (req.user.role !== "PATIENT") return res.status(403).json({ message: "Only the owning Patient can view shares" });
    const document = await MedicalDocument.findOne({
      _id: req.params.id,
      patientId: req.user.id,
      archivedAt: null,
    });
    if (!document) return res.status(404).json({ message: "Document not found" });
    const permissions = await PatientAccessPermission.find({
      patientId: req.user.id,
      documentId: document.id,
      permissionType: "DOCUMENT",
      revokedAt: null,
    }).populate("doctorId", "name department specialty");
    return res.json(permissions);
  } catch (error) {
    return next(error);
  }
});

router.post("/:id/shares", async (req, res, next) => {
  try {
    if (req.user.role !== "PATIENT") return res.status(403).json({ message: "Only the owning Patient can share documents" });
    const input = z.object({ doctorId: z.string().min(1) }).parse(req.body);
    if (!mongoose.isValidObjectId(input.doctorId)) return res.status(400).json({ message: "Invalid doctor" });
    const [document, doctor] = await Promise.all([
      MedicalDocument.findOne({ _id: req.params.id, patientId: req.user.id, archivedAt: null }),
      User.findOne({
        _id: input.doctorId,
        role: "DOCTOR",
        active: true,
        hospitalId: req.user.hospitalId,
      }).select("_id"),
    ]);
    if (!document) return res.status(404).json({ message: "Document not found" });
    if (!doctor) return res.status(404).json({ message: "Doctor not found in your hospital" });
    const permission = await PatientAccessPermission.findOneAndUpdate(
      {
        patientId: req.user.id,
        doctorId: doctor.id,
        documentId: document.id,
        permissionType: "DOCUMENT",
      },
      { $set: { revokedAt: null, grantedAt: new Date() } },
      { returnDocument: "after", upsert: true, runValidators: true }
    );
    await auditAction({
      actorId: req.user.id,
      hospitalId: req.user.hospitalId,
      action: "MEDICAL_DOCUMENT_SHARED",
      resourceType: "MedicalDocument",
      resourceId: document._id,
    });
    return res.status(201).json(permission);
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid document share" });
    return next(error);
  }
});

router.delete("/:id/shares/:doctorId", async (req, res, next) => {
  try {
    if (req.user.role !== "PATIENT") return res.status(403).json({ message: "Only the owning Patient can revoke shares" });
    const permission = await PatientAccessPermission.findOneAndUpdate(
      {
        patientId: req.user.id,
        doctorId: req.params.doctorId,
        documentId: req.params.id,
        permissionType: "DOCUMENT",
        revokedAt: null,
      },
      { $set: { revokedAt: new Date() } },
      { returnDocument: "after" }
    );
    if (!permission) return res.status(404).json({ message: "Active document share not found" });
    await auditAction({
      actorId: req.user.id,
      hospitalId: req.user.hospitalId,
      action: "MEDICAL_DOCUMENT_SHARE_REVOKED",
      resourceType: "MedicalDocument",
      resourceId: req.params.id,
    });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
