const Notification = require('../models/Notification');

async function createNotification({ userId, type, title, body = '', referenceType = null, referenceId = null }) {
  if (!userId) return null;
  return Notification.create({
    userId,
    type,
    title,
    body,
    referenceType,
    referenceId,
  });
}

module.exports = { createNotification };
