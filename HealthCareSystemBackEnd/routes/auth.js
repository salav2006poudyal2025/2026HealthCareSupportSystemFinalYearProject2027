const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { z } = require("zod");
const { rateLimit } = require("express-rate-limit");
const User = require("../models/User");
const { authenticate } = require("../middleware/auth");

const router = express.Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many sign-in attempts; try again later" },
});

router.post("/login", loginLimiter, async (req, res, next) => {
  try {
    const credentials = z
      .object({
        identifier: z.string().trim().min(3).max(254).optional(),
        // Keep email clients compatible while Doctor sign-in moves to the
        // username assigned by an Admin.
        email: z.string().trim().min(3).max(254).optional(),
        password: z.string().min(8),
        role: z.enum(["ADMIN", "DOCTOR", "PATIENT"]).optional(),
        termsAccepted: z.boolean().optional(),
      })
      .refine((data) => Boolean(data.identifier || data.email), { path: ["identifier"] })
      .parse(req.body);

    const identifier = credentials.identifier || credentials.email;
    const isEmail = z.string().email().safeParse(identifier).success;
    const accountQuery = isEmail
      ? User.findByNormalizedEmail(identifier.toLowerCase())
      : User.find({ username: identifier.toLowerCase() });
    const matches = await accountQuery.select("+passwordHash").limit(2);
    const user = matches.length === 1 ? matches[0] : null;
    if (
      !user ||
      !user.active ||
      (credentials.role && credentials.role !== user.role) ||
      !(await user.comparePassword(credentials.password))
    ) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    if (user.role === "PATIENT" && credentials.termsAccepted !== true) {
      return res.status(400).json({ message: "You must accept the Terms and Conditions to sign in." });
    }

    const token = jwt.sign({ role: user.role, sessionVersion: user.sessionVersion || 0 }, process.env.JWT_SECRET, {
      subject: user.id,
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    });

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid login details" });
    }
    return next(error);
  }
});

router.get("/me", authenticate, (req, res) => {
  res.json({
    id: req.user.id,
    name: req.user.name,
    email: req.user.email,
    role: req.user.role,
    mustChangePassword: req.user.mustChangePassword,
  });
});

router.post("/change-password", authenticate, async (req, res, next) => {
  try {
    const data = z
      .object({
        currentPassword: z.string().min(8),
        newPassword: z.string().min(12),
      })
      .parse(req.body);
    const user = await User.findById(req.user.id).select("+passwordHash");
    if (!(await user.comparePassword(data.currentPassword))) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }
    user.passwordHash = await bcrypt.hash(data.newPassword, 12);
    user.mustChangePassword = false;
    user.sessionVersion = (user.sessionVersion || 0) + 1;
    await user.save();
    const token = jwt.sign({ role: user.role, sessionVersion: user.sessionVersion }, process.env.JWT_SECRET, {
      subject: user.id,
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    });
    return res.json({ message: "Password changed", token });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid password details" });
    }
    return next(error);
  }
});

module.exports = router;
