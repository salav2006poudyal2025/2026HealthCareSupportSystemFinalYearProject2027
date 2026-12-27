const multer = require("multer");
const path = require("path");

const acceptedTypes = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);
const acceptedExtensions = new Set([".pdf", ".jpg", ".jpeg", ".png", ".webp"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 1 },
  fileFilter(req, file, callback) {
    if (!acceptedTypes.has(file.mimetype)) {
      callback(new Error("Only PDF, JPEG, PNG, and WebP files are supported"));
      return;
    }
    if (!acceptedExtensions.has(path.extname(file.originalname).toLowerCase())) {
      callback(new Error("File extension does not match a supported medical document"));
      return;
    }
    callback(null, true);
  },
});

function verifyFileSignature(file) {
  const buffer = file.buffer;
  if (file.mimetype === "application/pdf") return buffer.subarray(0, 5).toString() === "%PDF-";
  if (file.mimetype === "image/jpeg") return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (file.mimetype === "image/png") return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (file.mimetype === "image/webp") {
    return buffer.subarray(0, 4).toString() === "RIFF" && buffer.subarray(8, 12).toString() === "WEBP";
  }
  return false;
}

module.exports = { upload, verifyFileSignature };
