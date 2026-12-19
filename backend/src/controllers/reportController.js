const Report = require('../models/Report');
const User = require('../models/User');
const Skill = require('../models/Skill');
const Message = require('../models/Message');
const Project = require('../models/Project');
const Review = require('../models/Review');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');

const MODEL_MAP = {
  user: User,
  skill: Skill,
  message: Message,
  project: Project,
  review: Review,
};

const createReport = asyncHandler(async (req, res) => {
  const { targetType, targetId, reason, details } = req.body;
  const Model = MODEL_MAP[targetType];
  if (!Model) throw new AppError(400, 'Invalid report target type.', 'INVALID_TARGET');

  const target = await Model.findById(targetId);
  if (!target) {
    throw new AppError(404, 'The reported item could not be found.', 'NOT_FOUND');
  }

  const report = await Report.create({
    reporterId: req.user._id,
    targetType,
    targetId,
    reason,
    details: details || '',
    status: 'open',
  });

  // FR-14.5: Reporter identity is never exposed to the reported user
  return sendSuccess(res, 201, 'Report submitted. Our moderation team will review it promptly.', {
    report: {
      _id: report._id,
      targetType: report.targetType,
      reason: report.reason,
      status: report.status,
      createdAt: report.createdAt,
    },
  });
});

module.exports = { createReport };
