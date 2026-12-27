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
    const user = await User.findById(payload.sub).select("_id active mustChangePassword sessionVersion");
    if (!user?.active) return next(new Error("Account is unavailable"));
    if (user.mustChangePassword) return next(new Error("Password change required"));
    if ((payload.sessionVersion || 0) !== (user.sessionVersion || 0)) return next(new Error("Session is no longer valid"));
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
  if (process.env.NODE_ENV === "production") {
    const frontendUrl = new URL(process.env.FRONTEND_URL || "http://localhost:5173");
    if (frontendUrl.protocol !== "https:") {
      throw new Error("FRONTEND_URL must use HTTPS in production");
    }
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
if (process.env.NODE_ENV === "production") {
  // Production TLS terminates at the trusted reverse proxy. Set this service's
  // network policy so clients cannot bypass that proxy and reach HTTP directly.
  app.set("trust proxy", 1);
  app.use((req, res, next) => {
    if (!req.secure) return res.status(400).json({ message: "HTTPS is required" });
    return next();
  });
}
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

app.use((req, res) => {
  res.status(404).json({ message: "API route not found" });
});

app.use((error, req, res, next) => {
  if (error.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body exceeds the allowed size" });
  }
  if (error instanceof SyntaxError && Object.hasOwn(error, "body")) {
    return res.status(400).json({ message: "Invalid JSON request body" });
  }
  const safeMessage = typeof error?.message === "string"
    ? error.message
        .replace(/mongodb(?:\+srv):\/\/[^\s"'<>]+/gi, "[REDACTED_MONGODB_URI]")
        .replace(/([?&](?:api_key|api_secret|password|token)=)[^&\s]+/gi, "$1[REDACTED]")
    : "Unknown error";
  console.error("Unhandled API error", {
    name: error?.name || "UnknownError",
    code: error?.code || error?.http_code || null,
    message: safeMessage,
  });
  res.status(500).json({ message: "An unexpected server error occurred" });
});

async function start() {
  let stage = "environment validation";
  try {
    validateEnvironment();
    stage = "MongoDB connection";
    await mongoose.connect(process.env.MONGODB_URI);
    stage = "Admin initialization";
    await initializeAdmin();
    stage = "HTTP server listen";
    await new Promise((resolve, reject) => {
      const onError = (error) => {
        httpServer.off("listening", onListening);
        reject(error);
      };
      const onListening = () => {
        httpServer.off("error", onError);
        console.log(`Server running on port ${PORT}`);
        resolve();
      };
      httpServer.once("error", onError);
      httpServer.once("listening", onListening);
      httpServer.listen(PORT);
    });
  } catch (error) {
    const secrets = [
      process.env.MONGODB_URI,
      process.env.JWT_SECRET,
      process.env.ADMIN_INITIAL_PASSWORD,
      process.env.GROQ_API_KEY,
      process.env.CLOUDINARY_API_KEY,
      process.env.CLOUDINARY_API_SECRET,
      process.env.ADMIN_RECOVERY_PASSWORD,
      process.env.ADMIN_RECOVERY_CONFIRM,
    ].filter(Boolean);
    const redact = (value) => {
      let message = String(value).replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, "[REDACTED_MONGODB_URI]");
      for (const secret of secrets) {
        message = message.split(secret).join("[REDACTED]");
      }
      return message;
    };
    console.error(`Startup failed during ${stage}.`);
    const seenErrors = new Set();
    const loggedDiagnostics = new Set();
    let diagnosticCount = 0;
    const logErrorDetails = (detail, label, depth = 0) => {
      if (!detail || depth > 4 || diagnosticCount >= 12) return;
      if (typeof detail === "object" && seenErrors.has(detail)) return;
      if (typeof detail === "object") seenErrors.add(detail);
      if (detail instanceof Map) {
        for (const description of detail.values()) {
          logErrorDetails(description.error, "MongoDB server connection", depth + 1);
        }
        return;
      }
      if (detail.message || detail.code || detail.name) {
        const name = detail.name || "Error";
        const safeCode = detail.code ? redact(detail.code) : "";
        const safeMessage = detail.message ? redact(detail.message) : "";
        const signature = `${label}|${name}|${safeCode}|${safeMessage}`;
        if (!loggedDiagnostics.has(signature)) {
          const code = safeCode ? ` (${safeCode})` : "";
          const message = safeMessage ? `: ${safeMessage}` : "";
          console.error(`${label}: ${name}${code}${message}`);
          loggedDiagnostics.add(signature);
          diagnosticCount += 1;
        }
      }
      logErrorDetails(detail.cause, "Underlying cause", depth + 1);
      logErrorDetails(detail.reason, "MongoDB topology", depth + 1);
      if (detail.reason?.servers instanceof Map) {
        logErrorDetails(detail.reason.servers, "MongoDB servers", depth + 1);
      }
    };
    logErrorDetails(error, "Startup error");
    if (!diagnosticCount) {
      console.error("Startup failed with an error that contained no diagnostic message.");
    }
    if (mongoose.connection.readyState !== 0) {
      try {
        await mongoose.disconnect();
      } catch (disconnectError) {
        console.error(`MongoDB cleanup failed: ${redact(disconnectError.message || disconnectError)}`);
      }
    }
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`${signal} received`);
  io.close();
  await mongoose.disconnect();
}

if (require.main === module) {
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  start();
}

module.exports = { app, httpServer, start, shutdown };
