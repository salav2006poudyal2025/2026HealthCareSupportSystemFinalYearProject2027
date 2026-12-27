require("dotenv").config();

const baseUrl = `http://localhost:${process.env.PORT || 5000}/api`;
const suffix = `${Date.now()}-${process.pid}`;

async function request(path, { token, method = "GET", body, headers } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body && !(body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });
  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json") ? await response.json() : await response.arrayBuffer();
  if (!response.ok) {
    const message = typeof data === "object" && data && "message" in data ? data.message : `HTTP ${response.status}`;
    throw new Error(`${method} ${path} failed: ${message}`);
  }
  return { status: response.status, data, response };
}

async function changeTemporaryPassword(token, currentPassword, newPassword) {
  await request("/auth/change-password", {
    token,
    method: "POST",
    body: { currentPassword, newPassword },
  });
}

async function main() {
  const names = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"];
  if (names.some((name) => !process.env[name])) {
    throw new Error("Cloudinary environment variables are not configured");
  }

  const cloudinary = require("cloudinary").v2;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  await cloudinary.api.ping();
  console.log("PASS Cloudinary authentication");

  const health = await request("/health");
  if (health.data.database !== "connected") throw new Error("MongoDB is not connected");
  console.log("PASS MongoDB connection");

  const mongoose = require("mongoose");
  const bcrypt = require("bcryptjs");
  const User = require("../models/User");
  const Hospital = require("../models/Hospital");
  const PatientProfile = require("../models/PatientProfile");
  const MedicalDocument = require("../models/MedicalDocument");
  const PatientAccessPermission = require("../models/PatientAccessPermission");
  const SecureShareLink = require("../models/SecureShareLink");
  const Department = require("../models/Department");
  const syntheticAdminPassword = `SyntheticAdmin123!${suffix}`;
  const syntheticAdminEmail = `cloudinary.admin.${suffix}@example.test`;
  let adminToken;
  let syntheticHospitalId;
  let syntheticAdminId;

  try {
    const adminLogin = await request("/auth/login", {
      method: "POST",
      body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_INITIAL_PASSWORD, role: "ADMIN" },
    });
    adminToken = adminLogin.data.token;
  } catch {
    await mongoose.connect(process.env.MONGODB_URI);
    const hospital = await Hospital.create({ name: `Cloudinary Synthetic Hospital ${suffix}` });
    syntheticHospitalId = hospital.id;
    const admin = await User.create({
      name: "Cloudinary Synthetic Admin",
      email: syntheticAdminEmail,
      passwordHash: await bcrypt.hash(syntheticAdminPassword, 12),
      role: "ADMIN",
      hospitalId: hospital.id,
      active: true,
      mustChangePassword: false,
    });
    syntheticAdminId = admin.id;
    const adminLogin = await request("/auth/login", {
      method: "POST",
      body: { email: syntheticAdminEmail, password: syntheticAdminPassword, role: "ADMIN" },
    });
    adminToken = adminLogin.data.token;
  }

  const department = await request("/admin/departments", {
    token: adminToken,
    method: "POST",
    body: { name: `Cloudinary Test ${suffix}`, description: "Synthetic live integration test department" },
  });
  const departmentId = department.data.id;

  const patientPassword = `TestPatient123!${suffix}`;
  const patientEmail = `cloudinary.patient.${suffix}@example.test`;
  const patient = await request("/admin/patients", {
    token: adminToken,
    method: "POST",
    body: { name: "Cloudinary Synthetic Patient", email: patientEmail, password: patientPassword },
  });

  const patientLogin = await request("/auth/login", {
    method: "POST",
    body: { email: patientEmail, password: patientPassword, role: "PATIENT" },
  });
  let patientToken = patientLogin.data.token;
  if (patientLogin.data.user.mustChangePassword) {
    await changeTemporaryPassword(patientToken, patientPassword, `Changed${patientPassword}`);
    const relogin = await request("/auth/login", {
      method: "POST",
      body: { email: patientEmail, password: `Changed${patientPassword}`, role: "PATIENT" },
    });
    patientToken = relogin.data.token;
  }
  console.log("PASS synthetic Patient account");

  const doctorPassword = `TestDoctor123!${suffix}`;
  const doctorEmail = `cloudinary.doctor.${suffix}@example.test`;
  const doctor = await request("/admin/doctors", {
    token: adminToken,
    method: "POST",
    body: {
      name: "Cloudinary Synthetic Doctor",
      email: doctorEmail,
      username: `clouddoctor${suffix.slice(-8)}`,
      password: doctorPassword,
      departmentId,
      specialty: "Synthetic Testing",
      phone: "+9779800000000",
    },
  });

  const doctorLogin = await request("/auth/login", {
    method: "POST",
    body: { email: doctorEmail, password: doctorPassword, role: "DOCTOR" },
  });
  let doctorToken = doctorLogin.data.token;
  if (doctorLogin.data.user.mustChangePassword) {
    await changeTemporaryPassword(doctorToken, doctorPassword, `Changed${doctorPassword}`);
    const relogin = await request("/auth/login", {
      method: "POST",
      body: { email: doctorEmail, password: `Changed${doctorPassword}`, role: "DOCTOR" },
    });
    doctorToken = relogin.data.token;
  }

  const pdfBytes = Buffer.from("%PDF-1.4\n% synthetic cloudinary test\n%%EOF\n");
  const pdfForm = new FormData();
  pdfForm.append("file", new Blob([pdfBytes], { type: "application/pdf" }), "synthetic.pdf");
  const uploadedPdf = await request("/documents", { token: patientToken, method: "POST", body: pdfForm });
  const pdfId = uploadedPdf.data.id;
  console.log("PASS synthetic PDF upload");

  const patientDownload = await request(`/documents/${pdfId}/download`, { token: patientToken });
  if (!Buffer.from(patientDownload.data).equals(pdfBytes)) throw new Error("Downloaded PDF content differs");
  console.log("PASS Patient PDF download");

  const pngBytes = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64"
  );
  const pngForm = new FormData();
  pngForm.append("file", new Blob([pngBytes], { type: "image/png" }), "synthetic.png");
  const uploadedPng = await request("/documents", { token: patientToken, method: "POST", body: pngForm });
  const pngId = uploadedPng.data.id;
  const pngDownload = await request(`/documents/${pngId}/download`, { token: patientToken });
  if (!Buffer.from(pngDownload.data).equals(pngBytes)) throw new Error("Downloaded PNG content differs");
  console.log("PASS synthetic PNG upload/download");

  await request(`/documents/${pdfId}/shares`, {
    token: patientToken,
    method: "POST",
    body: { doctorId: doctor.data.id },
  });
  const doctorDownload = await request(`/documents/${pdfId}/download`, { token: doctorToken });
  if (!Buffer.from(doctorDownload.data).equals(pdfBytes)) throw new Error("Doctor PDF content differs");
  console.log("PASS authorized Doctor PDF access");

  await request(`/documents/${pdfId}/shares/${doctor.data.id}`, {
    token: patientToken,
    method: "DELETE",
  });
  let revoked = false;
  try {
    await request(`/documents/${pdfId}/download`, { token: doctorToken });
  } catch (error) {
    revoked = /not found|404/i.test(error.message);
  }
  if (!revoked) throw new Error("Revoked Doctor access was not denied");
  console.log("PASS Doctor sharing revocation");

  const accessCode = `SyntheticLink${suffix}`;
  const share = await request("/patient/share-links", {
    token: patientToken,
    method: "POST",
    body: { documentIds: [pdfId], accessCode, expiresInHours: 24 },
  });
  const verified = await request(`/shared/${share.data.url.split("/").pop()}/verify`, {
    method: "POST",
    body: { accessCode },
  });
  const sharedDownload = await request(`/shared/documents/${pdfId}/download`, {
    token: undefined,
    headers: { Authorization: `Bearer ${verified.data.token}` },
  });
  if (!Buffer.from(sharedDownload.data).equals(pdfBytes)) throw new Error("External PDF content differs");
  console.log("PASS external share verification/download");

  await request(`/patient/share-links/${share.data.id}`, { token: patientToken, method: "DELETE" });
  console.log("PASS external share revocation");

  await request(`/documents/${pngId}`, { token: patientToken, method: "DELETE" });
  await request(`/documents/${pdfId}`, { token: patientToken, method: "DELETE" });
  console.log("PASS document archive");

  await request(`/admin/patients/${patient.data.id}`, { token: adminToken, method: "DELETE" });
  await request(`/admin/doctors/${doctor.data.id}`, { token: adminToken, method: "DELETE" });
  await request(`/admin/departments/${departmentId}`, { token: adminToken, method: "DELETE" });
  console.log("PASS synthetic account cleanup");
  if (mongoose.connection.readyState !== 1) {
    await mongoose.connect(process.env.MONGODB_URI);
  }
  const syntheticUsers = await User.find({
    email: { $regex: /^cloudinary\.(admin|patient|doctor)\./ },
  }).select("_id");
  const syntheticPatientIds = await User.find({
    email: { $regex: /^cloudinary\.patient\./ },
  }).distinct("_id");
  await Promise.all([
    PatientAccessPermission.deleteMany({
      $or: [
        { patientId: { $in: syntheticPatientIds } },
        { doctorId: { $in: syntheticUsers.map(({ id }) => id) } },
      ],
    }),
    SecureShareLink.deleteMany({ patientId: { $in: syntheticPatientIds } }),
    PatientProfile.deleteMany({ patientId: { $in: syntheticPatientIds } }),
  ]);
  await MedicalDocument.deleteMany({ originalName: { $in: ["synthetic.pdf", "synthetic.png"] } });
  await User.deleteMany({ email: { $regex: /^cloudinary\.(patient|doctor)\./ } });
  await Hospital.deleteMany({ name: { $regex: /^Cloudinary Synthetic Hospital / } });
  await Department.deleteMany({ name: { $regex: /^Cloudinary Test / } });
  if (syntheticAdminId) {
    await User.deleteOne({ _id: syntheticAdminId });
    await Hospital.deleteOne({ _id: syntheticHospitalId });
  }
  await mongoose.disconnect();
  console.log("Cloudinary live integration check completed");
}

main().catch((error) => {
  console.error("Live integration check failed:", error.message);
  process.exit(1);
});
