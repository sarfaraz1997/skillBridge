const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const Skill = require('../models/Skill');
const Review = require('../models/Review');
const ExchangeRequest = require('../models/ExchangeRequest');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { logAudit } = require('../services/auditService');
const config = require('../config/env');

const getPublicProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user || user.status === 'deactivated') {
    throw new AppError(404, 'Member profile not found.', 'NOT_FOUND');
  }
  if (user.status === 'suspended' && (!req.user || req.user.role !== 'admin')) {
    throw new AppError(404, 'Member profile is currently unavailable.', 'NOT_FOUND');
  }

  const isOwn = req.user && String(req.user._id) === String(user._id);
  const [skills, reviews, completedCount] = await Promise.all([
    Skill.find({
      userId: user._id,
      moderationStatus: 'visible',
      ...(isOwn ? {} : { isActive: true }),
    })
      .populate('categoryId', 'name slug icon')
      .sort({ createdAt: -1 }),
    Review.find({ revieweeId: user._id, moderationStatus: 'visible' })
      .populate('reviewerId', 'name avatarUrl')
      .sort({ createdAt: -1 })
      .limit(20),
    ExchangeRequest.countDocuments({
      status: 'completed',
      $or: [{ requesterId: user._id }, { recipientId: user._id }],
    }),
  ]);

  const ratingCount = reviews.length;
  const averageRating =
    ratingCount > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / ratingCount).toFixed(1))
      : null;

  return sendSuccess(res, 200, 'Profile retrieved.', {
    user: isOwn ? user.toSafeObject() : user.toPublicProfile(),
    skills,
    reviews,
    stats: {
      completedExchanges: completedCount,
      ratingCount,
      averageRating,
      teachCount: skills.filter((s) => s.kind === 'teach').length,
      learnCount: skills.filter((s) => s.kind === 'learn').length,
    },
  });
});

const updateOwnProfile = asyncHandler(async (req, res) => {
  const allowed = ['name', 'bio', 'country', 'city', 'timeZone', 'privacySettings'];
  const user = await User.findById(req.user._id);
  if (!user) throw new AppError(404, 'Account not found.', 'NOT_FOUND');

  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      if (field === 'privacySettings') {
        user.privacySettings = {
          ...(user.privacySettings ? user.privacySettings.toObject() : {}),
          ...req.body.privacySettings,
        };
      } else {
        user[field] = req.body[field];
      }
    }
  }

  await user.save();
  return sendSuccess(res, 200, 'Profile updated successfully.', { user: user.toSafeObject() });
});

const uploadUserAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError(400, 'Please select a valid JPEG, PNG, or WebP image file.', 'FILE_REQUIRED');
  }

  const user = await User.findById(req.user._id);
  if (!user) throw new AppError(404, 'Account not found.', 'NOT_FOUND');

  // Clean up previous local avatar if present
  if (!config.isVercel && user.avatarUrl && user.avatarUrl.startsWith('/uploads/avatar-')) {
    const oldPath = path.join(config.uploadDir, path.basename(user.avatarUrl));
    if (fs.existsSync(oldPath)) {
      fs.unlinkSync(oldPath);
    }
  }

  user.avatarUrl = config.isVercel
    ? `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`
    : `/uploads/${req.file.filename}`;
  await user.save();

  return sendSuccess(res, 200, 'Profile photo updated.', {
    avatarUrl: user.avatarUrl,
    user: user.toSafeObject(),
  });
});

const listMembersDirectory = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 60);
  const filter = { status: 'active', role: 'member' };
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.name = new RegExp(escaped, 'i');
  }

  const members = await User.find(filter).limit(30).sort({ name: 1 });
  return sendSuccess(res, 200, 'Members loaded.', {
    members: members.map((m) => m.toPublicProfile()),
  });
});

const deactivateOwnAccount = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw new AppError(404, 'Account not found.', 'NOT_FOUND');

  const mode = req.body.mode === 'delete' ? 'delete' : 'deactivate';
  const originalEmail = user.email;

  if (mode === 'delete') {
    // SRS 6.7: Anonymize personal data while preserving integrity of audit/exchange records
    user.name = 'Deleted Member';
    user.email = `deleted-${user._id}@anonymized.local`;
    user.bio = '';
    user.country = '';
    user.city = '';
    user.avatarUrl = '';
    user.status = 'deactivated';
    user.deletionRequestedAt = new Date();
  } else {
    user.status = 'deactivated';
    user.deletionRequestedAt = new Date();
  }
  user.tokenVersion += 1;
  await user.save();

  // Hide all active listings from marketplace
  await Skill.updateMany({ userId: user._id }, { $set: { isActive: false } });

  await logAudit({
    actorId: user._id,
    action: mode === 'delete' ? 'ACCOUNT_DELETED_ANONYMIZED' : 'ACCOUNT_DEACTIVATED',
    targetType: 'user',
    targetId: user._id,
    reason: `Self-service account ${mode} request`,
    metadata: { formerEmailDomain: originalEmail.split('@')[1] || '' },
  });

  res.clearCookie('sb_token', {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProduction,
  });

  return sendSuccess(
    res,
    200,
    mode === 'delete'
      ? 'Your personal data has been removed and your account closed.'
      : 'Your account has been deactivated and listings hidden.'
  );
});

module.exports = {
  getPublicProfile,
  updateOwnProfile,
  uploadUserAvatar,
  listMembersDirectory,
  deactivateOwnAccount,
};
