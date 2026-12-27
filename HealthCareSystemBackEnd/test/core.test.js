const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { app } = require("../server");
const { verifyFileSignature } = require("../middleware/upload");
const { isValidPhoneNumber } = require("../utils/phoneNumber");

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
