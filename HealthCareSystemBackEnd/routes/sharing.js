const crypto = require("crypto");
const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { z } = require("zod");
const { rateLimit } = require("express-rate-limit");
const MedicalDocument = require("../models/MedicalDocument");
const SecureShareLink = require("../models/SecureShareLink");
const PatientProfile = require("../models/PatientProfile");
const { authenticate, authorize } = require("../middleware/auth");
const { auditAction } = require("../services/audit");
const { configureCloudinary, streamPrivateDocument } = require("../services/cloudinary");

const patientRouter = express.Router();
const publicRouter = express.Router();
const verifyLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

patientRouter.use(authenticate, authorize("PATIENT"));

patientRouter.get("/", async (req, res, next) => {
  try {
    const links = await SecureShareLink.find({
      patientId: req.user.id,
      revokedAt: null,
    })
      .select("-tokenHash -accessCodeHash")
      .sort({ createdAt: -1 });
    return res.json(links);
  } catch (error) {
    return next(error);
  }
});

patientRouter.post("/", async (req, res, next) => {
  try {
    const input = z
      .object({
        documentIds: z.array(z.string()).min(1).max(10),
        accessCode: z.string().regex(/^\d{8}$/),
        expiresInHours: z.number().int().min(1).max(168),
      })
      .parse(req.body);
    const profile = await PatientProfile.findOne({ patientId: req.user.id }).select("recipientAccessCode");
    if (!profile?.recipientAccessCode || input.accessCode !== profile.recipientAccessCode) {
      return res.status(400).json({ message: "Use your current Recipient Access Code to create a secure link" });
    }
    if (!input.documentIds.every(mongoose.isValidObjectId)) {
      return res.status(400).json({ message: "One or more document IDs are invalid" });
    }

    const documents = await MedicalDocument.find({
      _id: { $in: input.documentIds },
      patientId: req.user.id,
      hospitalId: req.user.hospitalId,
      archivedAt: null,
    }).select("_id");
    if (documents.length !== new Set(input.documentIds).size) {
      return res.status(404).json({ message: "One or more selected documents were not found" });
    }

    const rawToken = crypto.randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + input.expiresInHours * 60 * 60 * 1000);
    const link = await SecureShareLink.create({
      patientId: req.user.id,
      hospitalId: req.user.hospitalId,
      documentIds: documents.map(({ id }) => id),
      tokenHash: crypto.createHash("sha256").update(rawToken).digest("hex"),
      accessCodeHash: await bcrypt.hash(input.accessCode, 12),
      expiresAt,
    });
    await auditAction({
      actorId: req.user.id,
      hospitalId: req.user.hospitalId,
      action: "EXTERNAL_RECORD_LINK_CREATED",
      resourceType: "SecureShareLink",
      resourceId: link._id,
    });
    return res.status(201).json({
      id: link.id,
      url: `${process.env.FRONTEND_URL || "http://localhost:5173"}/shared/${rawToken}`,
      expiresAt,
      documentCount: documents.length,
    });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ message: "Invalid secure share request" });
    return next(error);
  }
});

patientRouter.delete("/:id", async (req, res, next) => {
  try {
    const link = await SecureShareLink.findOneAndUpdate(
      { _id: req.params.id, patientId: req.user.id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
      { returnDocument: "after" }
    );
    if (!link) return res.status(404).json({ message: "Active share link not found" });
    await auditAction({
      actorId: req.user.id,
      hospitalId: req.user.hospitalId,
      action: "EXTERNAL_RECORD_LINK_REVOKED",
      resourceType: "SecureShareLink",
      resourceId: link._id,
    });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

publicRouter.post("/:token/verify", verifyLimiter, async (req, res, next) => {
  try {
    const input = z.object({ accessCode: z.string().min(1).max(128) }).parse(req.body);
    const tokenHash = crypto.createHash("sha256").update(req.params.token).digest("hex");
    const link = await SecureShareLink.findOne({
      tokenHash,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    }).select("+accessCodeHash");
    if (!link || !(await bcrypt.compare(input.accessCode, link.accessCodeHash))) {
      return res.status(401).json({ message: "The share link or access code is invalid or expired" });
    }
    const accessToken = jwt.sign({ scope: "record-share" }, process.env.JWT_SECRET, {
      subject: link.id,
      audience: "record-share",
      expiresIn: "5m",
    });
    return res.json({ token: accessToken, expiresIn: 300 });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ message: "An access code is required" });
    return next(error);
  }
});

publicRouter.get("/documents", async (req, res, next) => {
  try {
    if (!req.headers.authorization?.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Share-link verification is required" });
    }
    const payload = jwt.verify(req.headers.authorization.slice(7), process.env.JWT_SECRET, {
      audience: "record-share",
    });
    if (payload.scope !== "record-share") return res.status(401).json({ message: "Invalid share session" });
    const link = await SecureShareLink.findOne({
      _id: payload.sub,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    });
    if (!link) return res.status(401).json({ message: "Share link is revoked or expired" });
    const documents = await MedicalDocument.find({
      _id: { $in: link.documentIds },
      patientId: link.patientId,
      hospitalId: link.hospitalId,
      archivedAt: null,
    }).select("-cloudinaryPublicId");
    return res.json(documents);
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Share session is invalid or expired" });
    }
    return next(error);
  }
});

publicRouter.get("/documents/:documentId/download", async (req, res, next) => {
  try {
    if (!req.headers.authorization?.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Share-link verification is required" });
    }
    const payload = jwt.verify(req.headers.authorization.slice(7), process.env.JWT_SECRET, {
      audience: "record-share",
    });
    if (payload.scope !== "record-share" || !mongoose.isValidObjectId(req.params.documentId)) {
      return res.status(401).json({ message: "Invalid share session" });
    }
    const link = await SecureShareLink.findOne({
      _id: payload.sub,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
      documentIds: req.params.documentId,
    });
    if (!link) return res.status(404).json({ message: "Shared document not found or access expired" });
    if (!configureCloudinary()) {
      return res.status(503).json({ message: "Secure document storage is not configured" });
    }
    const document = await MedicalDocument.findOne({
      _id: req.params.documentId,
      patientId: link.patientId,
      hospitalId: link.hospitalId,
      archivedAt: null,
    }).select("+cloudinaryPublicId");
    if (!document) return res.status(404).json({ message: "Shared document not found" });

    const expiresAt = Math.min(Math.floor(Date.now() / 1000) + 120, Math.floor(link.expiresAt.getTime() / 1000));
    await auditAction({
      hospitalId: link.hospitalId,
      action: "EXTERNAL_SHARED_DOCUMENT_ACCESSED",
      resourceType: "MedicalDocument",
      resourceId: document._id,
    });
    return streamPrivateDocument(document, res, expiresAt);
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Share session is invalid or expired" });
    }
    return next(error);
  }
});

module.exports = { patientRouter, publicRouter };
