const AuditLog = require("../models/AuditLog");

function auditAction({ actorId, hospitalId, action, resourceType, resourceId = null }) {
  return AuditLog.create({ actorId, hospitalId, action, resourceType, resourceId });
}

module.exports = { auditAction };
