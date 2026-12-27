require("dotenv").config();

const http = require("http");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");
mongoose.set("toJSON", { virtuals: true });
const bcrypt = require("bcryptjs");
const { rateLimit } = require("express-rate-limit");
const jwt = require("jsonwebtoken");
const { Server: SocketServer } = require("socket.io");
const User = require("./models/User");
const Hospital = require("./models/Hospital");
const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");
const patientRoutes = require("./routes/patient");
const doctorRoutes = require("./routes/doctor");
const documentRoutes = require("./routes/documents");
const notificationRoutes = require("./routes/notifications");
const sharingRoutes = require("./routes/sharing");

const app = express();
const httpServer = http.createServer(app);
const PORT = process.env.PORT || 5000;
const allowedOrigin = process.env.FRONTEND_URL || "http://localhost:5173";
const io = new SocketServer(httpServer, {
  cors: { origin: allowedOrigin, credentials: true },
});

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Authentication required"));
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub).select("_id active mustChangePassword");
    if (!user?.active) return next(new Error("Account is unavailable"));
    if (user.mustChangePassword) return next(new Error("Password change required"));
    socket.data.userId = user.id;
    return next();
  } catch {
    return next(new Error("Invalid or expired session"));
  }
});

io.on("connection", (socket) => {
  socket.join(`user:${socket.data.userId}`);
});
app.set("io", io);

function validateEnvironment() {
  const required = ["MONGODB_URI", "JWT_SECRET", "ADMIN_EMAIL", "ADMIN_INITIAL_PASSWORD"];
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
}

async function initializeAdmin() {
  const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
  let hospital = await Hospital.findOne({ name: "Default Hospital" });
  if (!hospital) {
    hospital = await Hospital.create({ name: "Default Hospital" });
  }
  const matches = await User.findByNormalizedEmail(email).limit(2);
  if (matches.length > 1) {
    throw new Error("Multiple accounts match the configured Admin email");
  }
  const existing = matches[0];

  if (existing) {
    if (existing.role !== "ADMIN") {
      throw new Error("The configured Admin email belongs to a non-admin account");
    }
    if (!existing.hospitalId) {
      existing.hospitalId = hospital.id;
      await existing.save();
    }
    return existing;
  }

  return User.create({
    name: "System Administrator",
    email,
    passwordHash: await bcrypt.hash(process.env.ADMIN_INITIAL_PASSWORD, 12),
    role: "ADMIN",
    hospitalId: hospital.id,
    active: true,
    mustChangePassword: true,
  });
}

app.use(helmet());
app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(
  "/api/",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  })
);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", database: mongoose.connection.readyState === 1 ? "connected" : "unavailable" });
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/patient", patientRoutes);
app.use("/api/doctor", doctorRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/patient/share-links", sharingRoutes.patientRouter);
app.use("/api/shared", sharingRoutes.publicRouter);

app.get("/", (req, res) => {
  res.json({ name: "Healthcare System API", status: "running" });
});

app.use((error, req, res, next) => {
  if (error.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body exceeds the allowed size" });
  }
  if (error instanceof SyntaxError && Object.hasOwn(error, "body")) {
    return res.status(400).json({ message: "Invalid JSON request body" });
  }
  console.error("Unhandled API error");
  res.status(500).json({ message: "An unexpected server error occurred" });
});

async function start() {
  try {
    validateEnvironment();
    await mongoose.connect(process.env.MONGODB_URI);
    await initializeAdmin();
    httpServer.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Startup failed; verify backend configuration and database availability.");
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`${signal} received`);
  io.close();
  await mongoose.disconnect();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

start();