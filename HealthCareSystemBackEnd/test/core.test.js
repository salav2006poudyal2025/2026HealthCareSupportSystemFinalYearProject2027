const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { app } = require("../server");
const { verifyFileSignature } = require("../middleware/upload");
const { isValidPhoneNumber } = require("../utils/phoneNumber");
const { hasEmergencyWarningSigns, createTriageUnavailableFallback } = require("../utils/triageSafety");

test("API root identifies the running service", async () => {
  const response = await request(app).get("/");
  assert.equal(response.status, 200);
  assert.equal(response.body.status, "running");
});

test("Unknown API routes return a consistent 404 response", async () => {
  const response = await request(app).get("/api/not-a-route");
  assert.equal(response.status, 404);
  assert.equal(response.body.message, "API route not found");
});

test("PDF file signature is accepted", () => {
  const result = verifyFileSignature({
    mimetype: "application/pdf",
    buffer: Buffer.from("%PDF-1.7 synthetic test"),
  });
  assert.equal(result, true);
});

test("JPEG with spoofed signature is rejected", () => {
  const result = verifyFileSignature({
    mimetype: "image/jpeg",
    buffer: Buffer.from("not a jpeg"),
  });
  assert.equal(result, false);
});

test("PNG signature is accepted", () => {
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0]);
  const result = verifyFileSignature({ mimetype: "image/png", buffer: png });
  assert.equal(result, true);
});

test("emergency phone validation accepts formatted international numbers", () => {
  assert.equal(isValidPhoneNumber("+977 (1) 555-1234"), true);
});

test("emergency phone validation accepts short emergency codes", () => {
  assert.equal(isValidPhoneNumber("1234"), true);
});

test("emergency phone validation rejects malformed numbers", () => {
  assert.equal(isValidPhoneNumber("12"), false);
  assert.equal(isValidPhoneNumber("+1234567890123456"), false);
  assert.equal(isValidPhoneNumber("call 1234567"), false);
});

test("server-side triage rules catch every required emergency warning sign", () => {
  for (const symptoms of [
    "I have chest pain",
    "trouble breathing",
    "stroke signs started suddenly",
    "heavy bleeding that will not stop",
    "loss of consciousness",
    "thoughts of self-harm",
  ]) {
    assert.equal(hasEmergencyWarningSigns(symptoms), true, symptoms);
  }
  assert.equal(hasEmergencyWarningSigns("mild headache and a runny nose"), false);
});

test("triage provider failure fallback is structured and does not invent an assessment", () => {
  const fallback = createTriageUnavailableFallback();
  assert.equal(fallback.recommendation, "DOCTOR_CONSULTATION");
  assert.match(fallback.explanation, /not a clinical assessment/i);
  assert.equal(fallback.fallback, true);
  assert.ok(fallback.nextSteps.some((step) => /immediate hospital care/i.test(step)));
});

test("Doctor can sign in with the username assigned by an Admin", async () => {
  const User = require("../models/User");
  const originalFind = User.find;
  const originalSecret = process.env.JWT_SECRET;
  const doctor = {
    id: "doctor-test-id",
    name: "Test Doctor",
    email: "doctor@example.test",
    role: "DOCTOR",
    mustChangePassword: true,
    active: true,
    comparePassword: async (password) => password === "temporary-password",
  };
  let receivedFilter;
  User.find = (filter) => {
    receivedFilter = filter;
    const query = {
      select() { return this; },
      limit() { return Promise.resolve([doctor]); },
    };
    return query;
  };
  process.env.JWT_SECRET = "isolated-test-signing-secret";
  try {
    const response = await request(app).post("/api/auth/login").send({
      identifier: "TEST.Doctor_1",
      password: "temporary-password",
      role: "DOCTOR",
    });
    assert.equal(response.status, 200);
    assert.equal(receivedFilter.username, "test.doctor_1");
    assert.equal(response.body.user.mustChangePassword, true);
    assert.equal(typeof response.body.token, "string");
  } finally {
    User.find = originalFind;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});

test("unrecognized Doctor username and password are rejected", async () => {
  const User = require("../models/User");
  const originalFind = User.find;
  User.find = () => ({ select() { return this; }, limit() { return Promise.resolve([]); } });
  try {
    const response = await request(app).post("/api/auth/login").send({
      identifier: "unknown.doctor",
      password: "wrong-password",
      role: "DOCTOR",
    });
    assert.equal(response.status, 401);
    assert.equal(response.body.message, "Invalid email or password");
  } finally {
    User.find = originalFind;
  }
});

test("Patient login requires explicit Terms and Conditions acceptance", async () => {
  const User = require("../models/User");
  const originalFind = User.findByNormalizedEmail;
  const patient = {
    id: "patient-test-id",
    name: "Test Patient",
    email: "patient@example.test",
    role: "PATIENT",
    active: true,
    comparePassword: async (password) => password === "patient-password",
  };
  User.findByNormalizedEmail = () => ({
    select() { return this; },
    limit() { return Promise.resolve([patient]); },
  });
  try {
    const response = await request(app).post("/api/auth/login").send({
      identifier: "patient@example.test",
      password: "patient-password",
      role: "PATIENT",
    });
    assert.equal(response.status, 400);
    assert.match(response.body.message, /accept the Terms and Conditions/);
  } finally {
    User.findByNormalizedEmail = originalFind;
  }
});

test("emergency triage is returned before AI configuration is required", async () => {
  const User = require("../models/User");
  const PatientProfile = require("../models/PatientProfile");
  const originalFindById = User.findById;
  const originalProfileFind = PatientProfile.findOne;
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "isolated-test-signing-secret";
  User.findById = async () => ({
    id: "patient-test-id",
    role: "PATIENT",
    active: true,
    mustChangePassword: false,
    hospitalId: "hospital-test-id",
  });
  PatientProfile.findOne = async () => null;
  try {
    const jwt = require("jsonwebtoken");
    const token = jwt.sign({ role: "PATIENT" }, process.env.JWT_SECRET, { subject: "patient-test-id", expiresIn: "1m" });
    const response = await request(app)
      .post("/api/patient/triage")
      .set("Authorization", `Bearer ${token}`)
      .send({ symptoms: "I am having heavy bleeding" });
    assert.equal(response.status, 200);
    assert.equal(response.body.recommendation, "IMMEDIATE_HOSPITAL_CARE");
    assert.equal(response.body.requiresUrgentCare, true);
  } finally {
    User.findById = originalFindById;
    PatientProfile.findOne = originalProfileFind;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});

test("triage without Groq returns one safe fallback recommendation", async () => {
  const User = require("../models/User");
  const PatientProfile = require("../models/PatientProfile");
  const originals = {
    findById: User.findById,
    profileFind: PatientProfile.findOne,
    secret: process.env.JWT_SECRET,
    groqKey: process.env.GROQ_API_KEY,
  };
  process.env.JWT_SECRET = "isolated-test-signing-secret";
  delete process.env.GROQ_API_KEY;
  User.findById = async () => ({
    id: "patient-test-id",
    role: "PATIENT",
    active: true,
    mustChangePassword: false,
    hospitalId: "hospital-test-id",
  });
  PatientProfile.findOne = async () => null;
  try {
    const jwt = require("jsonwebtoken");
    const token = jwt.sign({ role: "PATIENT" }, process.env.JWT_SECRET, { subject: "patient-test-id", expiresIn: "1m" });
    const response = await request(app)
      .post("/api/patient/triage")
      .set("Authorization", `Bearer ${token}`)
      .send({ symptoms: "A mild headache since this morning" });
    assert.equal(response.status, 200);
    assert.equal(response.body.recommendation, "DOCTOR_CONSULTATION");
    assert.equal(response.body.fallback, true);
    assert.match(response.body.explanation, /not a clinical assessment/i);
    assert.equal(response.body.nextSteps.length > 0, true);
  } finally {
    User.findById = originals.findById;
    PatientProfile.findOne = originals.profileFind;
    if (originals.secret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originals.secret;
    if (originals.groqKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originals.groqKey;
  }
});

test("triage connection failure returns the structured safe fallback", async () => {
  const User = require("../models/User");
  const PatientProfile = require("../models/PatientProfile");
  const Groq = require("groq-sdk");
  const probe = new Groq({ apiKey: "isolated-test-key" });
  const completionPrototype = Object.getPrototypeOf(probe.chat.completions);
  const originals = {
    findById: User.findById,
    profileFind: PatientProfile.findOne,
    create: completionPrototype.create,
    secret: process.env.JWT_SECRET,
    groqKey: process.env.GROQ_API_KEY,
  };
  process.env.JWT_SECRET = "isolated-test-signing-secret";
  process.env.GROQ_API_KEY = "isolated-test-key";
  User.findById = async () => ({
    id: "patient-test-id",
    role: "PATIENT",
    active: true,
    mustChangePassword: false,
    hospitalId: "hospital-test-id",
  });
  PatientProfile.findOne = async () => null;
  completionPrototype.create = async () => { throw new Error("provider connection failed"); };
  try {
    const jwt = require("jsonwebtoken");
    const token = jwt.sign({ role: "PATIENT" }, process.env.JWT_SECRET, { subject: "patient-test-id", expiresIn: "1m" });
    const response = await request(app)
      .post("/api/patient/triage")
      .set("Authorization", `Bearer ${token}`)
      .send({ symptoms: "A mild headache since this morning" });
    assert.equal(response.status, 200);
    assert.equal(response.body.recommendation, "DOCTOR_CONSULTATION");
    assert.equal(response.body.fallback, true);
  } finally {
    User.findById = originals.findById;
    PatientProfile.findOne = originals.profileFind;
    completionPrototype.create = originals.create;
    if (originals.secret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originals.secret;
    if (originals.groqKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originals.groqKey;
  }
});

test("Admin password reset is hospital-scoped and increments the session version", async () => {
  const User = require("../models/User");
  const AuditLog = require("../models/AuditLog");
  const jwt = require("jsonwebtoken");
  const originals = {
    findById: User.findById,
    findOneAndUpdate: User.findOneAndUpdate,
    auditCreate: AuditLog.create,
    secret: process.env.JWT_SECRET,
  };
  process.env.JWT_SECRET = "isolated-test-signing-secret";
  let capturedFilter;
  let capturedUpdate;
  User.findById = async () => ({
    id: "admin-test-id",
    role: "ADMIN",
    hospitalId: "hospital-test-id",
    active: true,
    mustChangePassword: false,
    sessionVersion: 4,
  });
  User.findOneAndUpdate = (filter, update) => {
    capturedFilter = filter;
    capturedUpdate = update;
    return { select: async () => ({ _id: "patient-test-id", role: "PATIENT" }) };
  };
  AuditLog.create = async () => ({});
  try {
    const token = jwt.sign({ role: "ADMIN", sessionVersion: 4 }, process.env.JWT_SECRET, { subject: "admin-test-id" });
    const response = await request(app)
      .post("/api/admin/users/507f1f77bcf86cd799439011/reset-password")
      .set("Authorization", `Bearer ${token}`)
      .send({ temporaryPassword: "temporary-password-123" });
    assert.equal(response.status, 200);
    assert.equal(capturedFilter.hospitalId, "hospital-test-id");
    assert.deepEqual(capturedFilter.role, { $in: ["DOCTOR", "PATIENT"] });
    assert.equal(capturedUpdate.$inc.sessionVersion, 1);
    assert.equal(capturedUpdate.$set.mustChangePassword, true);
  } finally {
    User.findById = originals.findById;
    User.findOneAndUpdate = originals.findOneAndUpdate;
    AuditLog.create = originals.auditCreate;
    if (originals.secret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originals.secret;
  }
});

test("stale password-reset sessions are rejected", async () => {
  const User = require("../models/User");
  const jwt = require("jsonwebtoken");
  const originalFindById = User.findById;
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "isolated-test-signing-secret";
  User.findById = async () => ({
    id: "patient-test-id",
    role: "PATIENT",
    active: true,
    mustChangePassword: false,
    sessionVersion: 2,
  });
  try {
    const token = jwt.sign({ role: "PATIENT", sessionVersion: 1 }, process.env.JWT_SECRET, { subject: "patient-test-id" });
    const response = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    assert.equal(response.status, 401);
    assert.match(response.body.message, /Session is no longer valid/);
  } finally {
    User.findById = originalFindById;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});

test("Doctor cannot read a Patient profile from another hospital by changing the ID", async () => {
  const User = require("../models/User");
  const PatientProfile = require("../models/PatientProfile");
  const jwt = require("jsonwebtoken");
  const originals = {
    findById: User.findById,
    findOne: User.findOne,
    profileFindOne: PatientProfile.findOne,
    secret: process.env.JWT_SECRET,
  };
  process.env.JWT_SECRET = "isolated-test-signing-secret";
  let patientFilter;
  User.findById = async () => ({
    id: "doctor-test-id",
    role: "DOCTOR",
    active: true,
    mustChangePassword: false,
    hospitalId: "hospital-a",
    sessionVersion: 0,
  });
  User.findOne = (filter) => {
    patientFilter = filter;
    return { select: async () => null };
  };
  PatientProfile.findOne = () => {
    throw new Error("A cross-hospital profile query must not run");
  };
  try {
    const token = jwt.sign({ role: "DOCTOR", sessionVersion: 0 }, process.env.JWT_SECRET, { subject: "doctor-test-id" });
    const response = await request(app)
      .get("/api/doctor/patients/507f1f77bcf86cd799439011/profile")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(response.status, 403);
    assert.equal(patientFilter.hospitalId, "hospital-a");
    assert.equal(patientFilter.role, "PATIENT");
  } finally {
    User.findById = originals.findById;
    User.findOne = originals.findOne;
    PatientProfile.findOne = originals.profileFindOne;
    if (originals.secret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originals.secret;
  }
});

test("session-version migration only backfills missing fields and is repeatable", async () => {
  const migration = require("../migrations/001-session-version");
  let collectionName;
  let filter;
  let update;
  const result = await migration.up({
    db: {
      collection(name) {
        collectionName = name;
        return {
          updateMany(nextFilter, nextUpdate) {
            filter = nextFilter;
            update = nextUpdate;
            return Promise.resolve({ modifiedCount: 2 });
          },
        };
      },
    },
  });
  assert.equal(migration.id, "001-session-version");
  assert.equal(collectionName, "users");
  assert.deepEqual(filter, { sessionVersion: { $exists: false } });
  assert.deepEqual(update, { $set: { sessionVersion: 0 } });
  assert.equal(result.modifiedCount, 2);
});
