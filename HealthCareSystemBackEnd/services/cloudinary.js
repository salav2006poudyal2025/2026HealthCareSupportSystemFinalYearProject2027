const cloudinary = require("cloudinary").v2;

function configureCloudinary() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    return false;
  }
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
  return true;
}

function uploadPrivateDocument(file, patientId) {
  const resourceType = file.mimetype === "application/pdf" ? "raw" : "image";
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "healthcare/medical-records",
        resource_type: resourceType,
        type: "authenticated",
        access_mode: "authenticated",
        context: { patient_id: String(patientId) },
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        if (!result) {
          reject(new Error("Cloudinary returned no upload result"));
          return;
        }
        resolve(result);
      }
    );
    stream.end(file.buffer);
  });
}

function privateDownloadUrl(document, expiresAt) {
  return cloudinary.utils.private_download_url(document.cloudinaryPublicId, document.format, {
    resource_type: document.resourceType,
    type: "authenticated",
    expires_at: expiresAt,
    attachment: true,
    secure: true,
  });
}

async function streamPrivateDocument(document, res, expiresAt) {
  const url = privateDownloadUrl(document, expiresAt);
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Private Cloudinary download failed");
  const content = Buffer.from(await response.arrayBuffer());
  const safeName = document.originalName.replace(/[^\x20-\x7E]|["\\]/g, "_");
  res.set({
    "Cache-Control": "private, no-store",
    "Content-Disposition": `inline; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(document.originalName)}`,
    "Content-Length": String(content.length),
    "Content-Type": document.contentType,
    "X-Content-Type-Options": "nosniff",
  });
  return res.send(content);
}

async function deletePrivateDocument(publicId, resourceType) {
  return cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
    type: "authenticated",
    invalidate: true,
  });
}

module.exports = {
  configureCloudinary,
  deletePrivateDocument,
  privateDownloadUrl,
  streamPrivateDocument,
  uploadPrivateDocument,
};
