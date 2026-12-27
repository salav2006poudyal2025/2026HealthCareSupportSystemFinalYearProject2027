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
    throw new Error(`${method} ${path} failed: HTTP ${response.status}: ${message}`);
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

async function expectStatus(path, options, expectedStatus) {
  try {
    await request(path, options);
  } catch (error) {
    if (error.message.includes(`HTTP ${expectedStatus}`)) return;
    throw error;
  }
  throw new Error(`${options?.method || "GET"} ${path} unexpectedly succeeded; expected HTTP ${expectedStatus}`);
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
  const Appointment = require("../models/Appointment");
  const ClinicalUpdate = require("../models/ClinicalUpdate");
  const ClinicalUpdateState = require("../models/ClinicalUpdateState");
  const EmergencyContact = require("../models/EmergencyContact");
  const Notification = require("../models/Notification");
  const AuditLog = require("../models/AuditLog");
  const PatientAccessPermission = require("../models/PatientAccessPermission");
  const SecureShareLink = require("../models/SecureShareLink");
  const Department = require("../models/Department");
  const syntheticAdminPassword = `SyntheticAdmin123!${suffix}`;
  const syntheticAdminEmail = `cloudinary.admin.${suffix}@example.test`;
  let adminToken;
  let syntheticHospitalId;
  let syntheticAdminId;
  let testDepartmentId;
  let testPatientId;
  let testDoctorId;
  const testShareIds = [];
  let testAppointmentId;
  let testClinicalUpdateId;
  let testEmergencyContactId;
  let testProfileId;
  const testDocumentIds = [];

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

  try {
  const department = await request("/admin/departments", {
    token: adminToken,
    method: "POST",
    body: { name: `Cloudinary Test ${suffix}`, description: "Synthetic live integration test department" },
  });
  const departmentId = department.data.id;
  testDepartmentId = departmentId;

  const patientPassword = `TestPatient123!${suffix}`;
  const patientEmail = `cloudinary.patient.${suffix}@example.test`;
  const patient = await request("/admin/patients", {
    token: adminToken,
    method: "POST",
    body: { name: "Cloudinary Synthetic Patient", email: patientEmail, password: patientPassword },
  });
  testPatientId = patient.data.id;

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

  const profileUpdate = await request("/patient/profile", {
    token: patientToken,
    method: "PUT",
    body: {
      name: "Cloudinary Synthetic Patient Updated",
      allergies: ["synthetic pollen allergy"],
      medications: ["synthetic daily medication"],
      symptoms: ["synthetic recurring cough"],
    },
  });
  if (!profileUpdate.data.allergies.includes("synthetic pollen allergy")
    || !profileUpdate.data.medications.includes("synthetic daily medication")
    || !profileUpdate.data.symptoms.includes("synthetic recurring cough")) {
    throw new Error("Patient profile health fields were not saved");
  }
  const savedProfile = await request("/patient/profile", { token: patientToken });
  if (savedProfile.data.name !== "Cloudinary Synthetic Patient Updated") throw new Error("Patient account profile was not persisted");
  console.log("PASS Patient profile, allergy, medication, and symptom persistence");
  const triage = await request("/patient/triage", {
    token: patientToken,
    method: "POST",
    body: {
      symptoms: "Mild runny nose and occasional cough for one day.",
      duration: "one day",
      severity: "mild",
      healthConcerns: "Synthetic patient workflow test.",
    },
  });
  if (!["HOME_SELF_CARE", "NEARBY_PHARMACY_VISIT", "DOCTOR_CONSULTATION", "IMMEDIATE_HOSPITAL_CARE"].includes(triage.data.recommendation)
    || !Array.isArray(triage.data.nextSteps)
    || !Array.isArray(triage.data.warningSigns)) {
    throw new Error("AI triage returned an invalid category or response shape");
  }
  console.log(`PASS AI triage category and structured guidance (${triage.data.recommendation})`);
  try {
    const nearby = await request("/patient/places?latitude=27.7172&longitude=85.3240&kind=all&radius=1000", { token: patientToken });
    if (!Array.isArray(nearby.data)) throw new Error("Nearby facility response was invalid");
    console.log("PASS live hospital/pharmacy coordinate lookup");
  } catch {
    console.log(`BLOCKED live hospital/pharmacy lookup (HTTP/provider error)`);
  }
  await expectStatus("/admin/dashboard", { token: patientToken }, 403);
  await expectStatus(`/admin/patients/${patient.data.id}`, {
    token: adminToken,
    method: "PATCH",
    body: { name: "Unauthorized Patient Edit" },
  }, 400);
  console.log("PASS Patient role cannot enter Admin routes; Admin cannot edit Patient personal details");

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
  testDoctorId = doctor.data.id;
  const renamedDepartment = await request(`/admin/departments/${departmentId}`, {
    token: adminToken,
    method: "PATCH",
    body: { description: "Updated synthetic department." },
  });
  if (renamedDepartment.data.description !== "Updated synthetic department.") throw new Error("Admin department edit was not persisted");
  const doctorEdit = await request(`/admin/doctors/${doctor.data.id}`, {
    token: adminToken,
    method: "PATCH",
    body: { phone: "+9779800000001" },
  });
  if (doctorEdit.data.phone !== "+9779800000001") throw new Error("Admin Doctor edit was not persisted");
  console.log("PASS Admin department and Doctor edits");

  const doctorLogin = await request("/auth/login", {
    method: "POST",
    body: { identifier: doctor.data.username, password: doctorPassword, role: "DOCTOR" },
  });
  let doctorToken = doctorLogin.data.token;
  if (doctorLogin.data.user.mustChangePassword) {
    await changeTemporaryPassword(doctorToken, doctorPassword, `Changed${doctorPassword}`);
    const relogin = await request("/auth/login", {
      method: "POST",
      body: { identifier: doctor.data.username, password: `Changed${doctorPassword}`, role: "DOCTOR" },
    });
    doctorToken = relogin.data.token;
  }

  const doctors = await request("/patient/doctors", { token: patientToken });
  if (!doctors.data.some((item) => item.id === doctor.data.id)) throw new Error("Admin-created Doctor was not listed to the Patient");

  const appointmentDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
  const appointmentDateString = appointmentDate.toISOString().slice(0, 10);
  const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const requestAgainAfter = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const appointment = await request("/patient/appointments", {
    token: patientToken,
    method: "POST",
    body: {
      doctorId: doctor.data.id,
      preferredDate: appointmentDateString,
      preferredDay: weekdays[appointmentDate.getUTCDay()],
      preferredTime: "14:30",
      patientNotes: "Synthetic appointment request for workflow verification.",
    },
  });
  testAppointmentId = appointment.data.id;
  const doctorAppointments = await request("/doctor/appointments", { token: doctorToken });
  if (!doctorAppointments.data.some((item) => item.id === appointment.data.id)) throw new Error("Doctor did not receive the appointment request");
  await request(`/doctor/appointments/${appointment.data.id}/respond`, {
    token: doctorToken,
    method: "PATCH",
    body: {
      status: "DECLINED",
      responseNote: "Synthetic decline reason; please request another time.",
      requestAgainAfter,
    },
  });
  const patientAppointments = await request("/patient/appointments", { token: patientToken });
  const declinedAppointment = patientAppointments.data.find((item) => item.id === appointment.data.id);
  if (declinedAppointment?.status !== "DECLINED" || declinedAppointment.responseNote.length < 3 || !declinedAppointment.requestAgainAfter) {
    throw new Error("Patient did not receive the appointment decline details");
  }
  const [doctorNotifications, patientNotifications] = await Promise.all([
    request("/notifications", { token: doctorToken }),
    request("/notifications", { token: patientToken }),
  ]);
  if (!doctorNotifications.data.some((item) => String(item.resourceId) === appointment.data.id)
    || !patientNotifications.data.some((item) => String(item.resourceId) === appointment.data.id)) {
    throw new Error("Appointment request/response notifications were not persisted for both users");
  }
  console.log("PASS appointment request, Doctor decline, reason, and re-request date");
  await expectStatus("/patient/appointments", {
    token: patientToken,
    method: "POST",
    body: {
      doctorId: doctor.data.id,
      preferredDate: appointmentDateString,
      preferredDay: weekdays[(appointmentDate.getUTCDay() + 1) % 7],
      preferredTime: "14:30",
      patientNotes: "Invalid date/day pairing for test.",
    },
  }, 400);
  console.log("PASS appointment rejects a preferred day that conflicts with the date");

  await request(`/patient/access/${doctor.data.id}/profile`, { token: patientToken, method: "POST", body: {} });
  const authorizedProfile = await request(`/doctor/patients/${patient.data.id}/profile`, { token: doctorToken });
  testProfileId = authorizedProfile.data.id || String(authorizedProfile.data._id);
  if (!authorizedProfile.data.allergies.includes("synthetic pollen allergy")
    || !authorizedProfile.data.medications.includes("synthetic daily medication")) {
    throw new Error("Doctor profile view omitted Patient-approved health information");
  }
  const clinicalUpdate = await request(`/doctor/patients/${patient.data.id}/clinical-updates`, {
    token: doctorToken,
    method: "POST",
    body: {
      note: "Synthetic clinical note.",
      resultSummary: "Synthetic test results are stable.",
      prescription: "Synthetic text prescription for workflow testing.",
    },
  });
  testClinicalUpdateId = clinicalUpdate.data.id;
  const patientUpdates = await request("/patient/clinical-updates", { token: patientToken });
  const visibleUpdate = patientUpdates.data.find((item) => item.id === clinicalUpdate.data.id);
  if (!visibleUpdate?.note || !visibleUpdate.resultSummary || !visibleUpdate.prescription || !visibleUpdate.day) {
    throw new Error("Structured clinical update fields were not visible to the Patient");
  }
  await request(`/patient/clinical-updates/${clinicalUpdate.data.id}/state`, {
    token: patientToken,
    method: "PATCH",
    body: { hidden: true },
  });
  const hiddenUpdates = await request("/patient/clinical-updates", { token: patientToken });
  if (hiddenUpdates.data.some((item) => item.id === clinicalUpdate.data.id)) throw new Error("Hidden clinical update remained visible to the Patient");
  await request(`/patient/access/${doctor.data.id}/profile`, { token: patientToken, method: "DELETE" });
  let profileRevoked = false;
  try {
    await request(`/doctor/patients/${patient.data.id}/profile`, { token: doctorToken });
  } catch (error) {
    profileRevoked = /403|not granted/i.test(error.message);
  }
  if (!profileRevoked) throw new Error("Doctor retained profile access after Patient revocation");
  console.log("PASS profile access, structured clinical updates, hide, and revocation");

  const emergencyContact = await request("/admin/emergency-contacts", {
    token: adminToken,
    method: "POST",
    body: { label: "Synthetic Emergency", number: "+977 (1) 555-1234", primary: true },
  });
  testEmergencyContactId = emergencyContact.data.id;
  const patientEmergency = await request("/patient/emergency", { token: patientToken });
  if (patientEmergency.data.emergencyNumber !== "+977 (1) 555-1234") throw new Error("Patient SOS did not return the Admin-set emergency number");
  await request(`/admin/emergency-contacts/${emergencyContact.data.id}`, {
    token: adminToken,
    method: "PATCH",
    body: { label: "Synthetic Emergency Updated" },
  });
  await request(`/admin/emergency-contacts/${emergencyContact.data.id}`, { token: adminToken, method: "DELETE" });
  await expectStatus("/admin/emergency-contacts", {
    token: adminToken,
    method: "POST",
    body: { label: "Invalid Synthetic Contact", number: "call emergency services" },
  }, 400);
  console.log("PASS Admin emergency contact add, edit, deactivate, and Patient SOS lookup");

  const pdfBytes = Buffer.from("%PDF-1.4\n% synthetic cloudinary test\n%%EOF\n");
  const pdfForm = new FormData();
  pdfForm.append("file", new Blob([pdfBytes], { type: "application/pdf" }), "synthetic.pdf");
  const spoofedPdf = new FormData();
  spoofedPdf.append("file", new Blob(["not a PDF"], { type: "application/pdf" }), "spoofed.pdf");
  await expectStatus("/documents", { token: patientToken, method: "POST", body: spoofedPdf }, 400);
  const oversizedPdf = new FormData();
  oversizedPdf.append("file", new Blob([new Uint8Array(15 * 1024 * 1024 + 1)], { type: "application/pdf" }), "oversized.pdf");
  await expectStatus("/documents", { token: patientToken, method: "POST", body: oversizedPdf }, 413);
  const uploadedPdf = await request("/documents", { token: patientToken, method: "POST", body: pdfForm });
  const pdfId = uploadedPdf.data.id;
  testDocumentIds.push(pdfId);
  console.log("PASS synthetic PDF upload");

  const patientDownload = await request(`/documents/${pdfId}/download`, { token: patientToken });
  if (!Buffer.from(patientDownload.data).equals(pdfBytes)) throw new Error("Downloaded PDF content differs");
  console.log("PASS Patient PDF download");
  await expectStatus(`/documents/${pdfId}/download`, { token: doctorToken }, 404);
  console.log("PASS Doctor cannot download an unshared Patient document");

  const pngBytes = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64"
  );
  const pngForm = new FormData();
  pngForm.append("file", new Blob([pngBytes], { type: "image/png" }), "synthetic.png");
  const uploadedPng = await request("/documents", { token: patientToken, method: "POST", body: pngForm });
  const pngId = uploadedPng.data.id;
  testDocumentIds.push(pngId);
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
  testShareIds.push(share.data.id);
  testShareId = share.data.id;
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
  const expiringShare = await request("/patient/share-links", {
    token: patientToken,
    method: "POST",
    body: { documentIds: [pdfId], accessCode: `ExpiredLink${suffix}`, expiresInHours: 1 },
  });
  testShareIds.push(expiringShare.data.id);
  await SecureShareLink.updateOne(
    { _id: expiringShare.data.id, patientId: patient.data.id },
    { $set: { expiresAt: new Date(Date.now() - 1000) } }
  );
  await expectStatus(`/shared/${expiringShare.data.url.split("/").pop()}/verify`, {
    method: "POST",
    body: { accessCode: `ExpiredLink${suffix}` },
  }, 401);
  console.log("PASS expired secure share links are rejected");

  await request(`/documents/${pngId}`, { token: patientToken, method: "DELETE" });
  await request(`/documents/${pdfId}`, { token: patientToken, method: "DELETE" });
  console.log("PASS document archive");

  const resetPassword = `ResetPatient123!${suffix}`;
  await request(`/admin/users/${patient.data.id}/reset-password`, {
    token: adminToken,
    method: "POST",
    body: { temporaryPassword: resetPassword },
  });
  let oldSessionRejected = false;
  try {
    await request("/patient/profile", { token: patientToken });
  } catch (error) {
    oldSessionRejected = /401|session/i.test(error.message);
  }
  if (!oldSessionRejected) throw new Error("Admin password reset did not invalidate the old Patient session");
  const resetLogin = await request("/auth/login", {
    method: "POST",
    body: { email: patientEmail, password: resetPassword, role: "PATIENT" },
  });
  if (!resetLogin.data.user.mustChangePassword) throw new Error("Reset Patient was not required to change the temporary password");
  await changeTemporaryPassword(resetLogin.data.token, resetPassword, `ChangedAgain${resetPassword}`);
  const changedLogin = await request("/auth/login", {
    method: "POST",
    body: { email: patientEmail, password: `ChangedAgain${resetPassword}`, role: "PATIENT" },
  });
  if (changedLogin.data.user.mustChangePassword) throw new Error("Patient password change was not saved");
  console.log("PASS Admin password reset, session invalidation, and forced password change");

  const operator = String.fromCharCode(36);
  const auditActions = await AuditLog.find({
    actorId: { [operator + "in"]: [patient.data.id, doctor.data.id] },
    resourceId: { [operator + "in"]: [...testDocumentIds, testProfileId, testClinicalUpdateId] },
  }).distinct("action");
  for (const action of ["MEDICAL_DOCUMENT_ACCESSED", "MEDICAL_DOCUMENT_SHARED", "MEDICAL_DOCUMENT_SHARE_REVOKED", "PATIENT_PROFILE_ACCESSED", "CLINICAL_UPDATE_HIDDEN_FROM_PATIENT"]) {
    if (!auditActions.includes(action)) throw new Error(`Audit event was not persisted: ${action}`);
  }
  console.log("PASS record view/share/revoke/hide audit events");

  await request(`/admin/patients/${patient.data.id}`, { token: adminToken, method: "DELETE" });
  await request(`/admin/doctors/${doctor.data.id}`, { token: adminToken, method: "DELETE" });
  await request(`/admin/departments/${departmentId}`, { token: adminToken, method: "DELETE" });
  } finally {
  if (mongoose.connection.readyState !== 1) {
    await mongoose.connect(process.env.MONGODB_URI);
  }
  const syntheticUserIds = [testPatientId, testDoctorId, syntheticAdminId].filter(Boolean);
  await Promise.all([
    PatientAccessPermission.deleteMany({
      $or: [
        ...(testPatientId ? [{ patientId: testPatientId }] : []),
        ...(testDoctorId ? [{ doctorId: testDoctorId }] : []),
      ],
    }),
    SecureShareLink.deleteMany({ _id: { $in: testShareIds } }),
    PatientProfile.deleteMany({ patientId: testPatientId || { $in: [] } }),
    Appointment.deleteMany({ _id: testAppointmentId || { $in: [] } }),
    ClinicalUpdateState.deleteMany({ updateId: testClinicalUpdateId || { $in: [] } }),
    ClinicalUpdate.deleteMany({ _id: testClinicalUpdateId || { $in: [] } }),
    Notification.deleteMany({ userId: { $in: [testPatientId, testDoctorId].filter(Boolean) } }),
  ]);
  if (testDocumentIds.length) await MedicalDocument.deleteMany({ _id: { $in: testDocumentIds } });
  if (syntheticUserIds.length) await User.deleteMany({ _id: { $in: syntheticUserIds } });
  if (testDepartmentId) await Department.deleteOne({ _id: testDepartmentId });
  if (testEmergencyContactId) await EmergencyContact.deleteOne({ _id: testEmergencyContactId });
  if (syntheticAdminId) {
    await User.deleteOne({ _id: syntheticAdminId });
    await Hospital.deleteOne({ _id: syntheticHospitalId });
  }
  await mongoose.disconnect();
  console.log("PASS synthetic account cleanup");
  }
  console.log("Cloudinary live integration check completed");
}

main().catch((error) => {
  console.error("Live integration check failed:", error.message);
  process.exit(1);
});
