const Notification = require("../models/Notification");

async function notifyUser(io, userId, type, message, resourceId = null) {
  const notification = await Notification.create({ userId, type, message, resourceId });
  io?.to(`user:${userId}`).emit("notification", {
    id: notification.id,
    type: notification.type,
    message: notification.message,
    resourceId: notification.resourceId,
    createdAt: notification.createdAt,
  });
  return notification;
}

module.exports = { notifyUser };
