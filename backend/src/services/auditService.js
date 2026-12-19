const AuditLog = require('../models/AuditLog');

async function logAudit({ actorId, action, targetType, targetId = null, reason = '', metadata = {} }) {
  try {
    return await AuditLog.create({
      actorId,
      action,
      targetType,
      targetId,
      reason,
      metadata,
    });
  } catch (err) {
    console.error('[AUDIT] Failed to record audit log:', err.message);
    return null;
  }
}

module.exports = { logAudit };
