const User = require('../models/User');
const Category = require('../models/Category');
const Skill = require('../models/Skill');
const ExchangeRequest = require('../models/ExchangeRequest');
const Project = require('../models/Project');
const Report = require('../models/Report');
const Review = require('../models/Review');
const Message = require('../models/Message');
const AuditLog = require('../models/AuditLog');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex, slugify } = require('../utils/sanitize');
const { logAudit } = require('../services/auditService');
const { createNotification } = require('../services/notificationService');

const getDashboardStats = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    activeUsers,
    suspendedUsers,
    totalSkills,
    activeSkills,
    totalCategories,
    totalProjects,
    openReports,
    exchangeByStatus,
    monthlyUsers,
    monthlyExchanges,
    recentAuditLogs,
  ] = await Promise.all([
    User.countDocuments({ status: { $ne: 'deactivated' } }),
    User.countDocuments({ status: 'active' }),
    User.countDocuments({ status: 'suspended' }),
    Skill.countDocuments({}),
    Skill.countDocuments({ isActive: true, kind: 'teach', moderationStatus: 'visible' }),
    Category.countDocuments({ isActive: true }),
    Project.countDocuments({}),
    Report.countDocuments({ status: { $in: ['open', 'in_review'] } }),
    ExchangeRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    User.aggregate([
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 6 },
    ]),
    ExchangeRequest.aggregate([
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 6 },
    ]),
    AuditLog.find({}).populate('actorId', 'name role').sort({ createdAt: -1 }).limit(10),
  ]);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const trendMap = new Map();

  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    trendMap.set(key, {
      month: `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`,
      users: 0,
      exchanges: 0,
    });
  }

  for (const row of monthlyUsers) {
    const key = `${row._id.year}-${row._id.month}`;
    if (trendMap.has(key)) trendMap.get(key).users = row.count;
  }
  for (const row of monthlyExchanges) {
    const key = `${row._id.year}-${row._id.month}`;
    if (trendMap.has(key)) trendMap.get(key).exchanges = row.count;
  }

  const exchangesSummary = {
    total: 0,
    pending: 0,
    accepted: 0,
    completed: 0,
    declined: 0,
    cancelled: 0,
    disputed: 0,
  };
  for (const item of exchangeByStatus) {
    if (exchangesSummary[item._id] !== undefined) {
      exchangesSummary[item._id] = item.count;
    }
    exchangesSummary.total += item.count;
  }

  return sendSuccess(res, 200, 'Admin statistics loaded.', {
    overview: {
      totalUsers,
      activeUsers,
      suspendedUsers,
      totalSkills,
      activeSkills,
      totalCategories,
      totalProjects,
      openReports,
      exchanges: exchangesSummary,
    },
    trends: Array.from(trendMap.values()),
    exchangeDistribution: exchangeByStatus.map((item) => ({ status: item._id, count: item.count })),
    recentAuditLogs,
  });
});

const listUsers = asyncHandler(async (req, res) => {
  const { q = '', status = '', role = '', page = '1', limit = '20' } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

  const filter = {};
  if (['active', 'suspended', 'pending', 'deactivated'].includes(status)) filter.status = status;
  if (['member', 'admin'].includes(role)) filter.role = role;
  if (String(q).trim()) {
    const rx = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { country: rx }];
  }

  const [total, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter).sort({ createdAt: -1 }).skip((pageNum - 1) * limitNum).limit(limitNum),
  ]);

  return sendSuccess(
    res,
    200,
    'Users loaded.',
    { users: users.map((u) => u.toSafeObject()) },
    { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) }
  );
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const { status, reason } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError(404, 'User not found.', 'NOT_FOUND');

  if (String(user._id) === String(req.user._id)) {
    throw new AppError(400, 'You cannot suspend your own administrator account.', 'SELF_MODERATION');
  }

  user.status = status;
  user.suspensionReason = status === 'suspended' ? reason : '';
  if (status === 'suspended') {
    user.tokenVersion += 1; // Immediately invalidate active sessions
  }
  await user.save();

  await logAudit({
    actorId: req.user._id,
    action: status === 'suspended' ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
    targetType: 'user',
    targetId: user._id,
    reason,
  });

  await createNotification({
    userId: user._id,
    type: 'moderation_update',
    title: status === 'suspended' ? 'Account Suspended' : 'Account Reactivated',
    body:
      status === 'suspended'
        ? `Your account has been suspended. Reason: ${reason}`
        : 'Your account has been restored and is now active.',
    referenceType: 'user',
    referenceId: user._id,
  });

  return sendSuccess(
    res,
    200,
    `User account ${status === 'suspended' ? 'suspended' : 'reactivated'}.`,
    { user: user.toSafeObject() }
  );
});

const listCategoriesAdmin = asyncHandler(async (_req, res) => {
  const categories = await Category.find({}).sort({ name: 1 });
  return sendSuccess(res, 200, 'Categories loaded.', { categories });
});

const createCategory = asyncHandler(async (req, res) => {
  const slug = slugify(req.body.name);
  const existing = await Category.findOne({ $or: [{ slug }, { name: req.body.name }] });
  if (existing) throw new AppError(409, 'A category with that name already exists.', 'DUPLICATE_CATEGORY');

  const category = await Category.create({ ...req.body, slug });
  await logAudit({
    actorId: req.user._id,
    action: 'CATEGORY_CREATED',
    targetType: 'category',
    targetId: category._id,
    reason: `Created category "${category.name}"`,
  });

  return sendSuccess(res, 201, 'Category created.', { category });
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new AppError(404, 'Category not found.', 'NOT_FOUND');

  if (req.body.name !== undefined) {
    category.name = req.body.name;
    category.slug = slugify(req.body.name);
  }
  if (req.body.description !== undefined) category.description = req.body.description;
  if (req.body.icon !== undefined) category.icon = req.body.icon;
  if (req.body.isActive !== undefined) category.isActive = req.body.isActive;

  await category.save();
  await logAudit({
    actorId: req.user._id,
    action: 'CATEGORY_UPDATED',
    targetType: 'category',
    targetId: category._id,
    reason: `Updated category "${category.name}" (active: ${category.isActive})`,
  });

  return sendSuccess(res, 200, 'Category updated.', { category });
});

const listReports = asyncHandler(async (req, res) => {
  const { status = '' } = req.query;
  const filter = {};
  if (['open', 'in_review', 'resolved', 'dismissed'].includes(status)) filter.status = status;

  const reports = await Report.find(filter)
    .populate('reporterId', 'name email')
    .populate('reviewedBy', 'name')
    .sort({ createdAt: -1 });

  // Attach concise summary of target content for admin context (Use Case 4.8)
  const enriched = await Promise.all(
    reports.map(async (r) => {
      let targetSummary = null;
      if (r.targetType === 'user') {
        const u = await User.findById(r.targetId).select('name email status');
        if (u) targetSummary = { label: u.name, status: u.status, detail: u.email };
      } else if (r.targetType === 'skill') {
        const s = await Skill.findById(r.targetId).select('title moderationStatus userId').populate('userId', 'name');
        if (s) targetSummary = { label: s.title, status: s.moderationStatus, detail: `Owner: ${s.userId?.name || 'Unknown'}` };
      } else if (r.targetType === 'message') {
        const m = await Message.findById(r.targetId).select('body moderationStatus senderId').populate('senderId', 'name');
        if (m) targetSummary = { label: `Message by ${m.senderId?.name || 'Unknown'}`, status: m.moderationStatus, detail: m.body };
      } else if (r.targetType === 'project') {
        const p = await Project.findById(r.targetId).select('title moderationStatus ownerId').populate('ownerId', 'name');
        if (p) targetSummary = { label: p.title, status: p.moderationStatus, detail: `Owner: ${p.ownerId?.name || 'Unknown'}` };
      } else if (r.targetType === 'review') {
        const rev = await Review.findById(r.targetId).select('rating comment moderationStatus reviewerId').populate('reviewerId', 'name');
        if (rev) targetSummary = { label: `${rev.rating}★ review by ${rev.reviewerId?.name || 'Unknown'}`, status: rev.moderationStatus, detail: rev.comment };
      }
      return { ...r.toObject(), targetSummary };
    })
  );

  return sendSuccess(res, 200, 'Reports loaded.', { reports: enriched });
});

const resolveReport = asyncHandler(async (req, res) => {
  const { status, resolutionNote, moderationAction } = req.body;
  const report = await Report.findById(req.params.id);
  if (!report) throw new AppError(404, 'Report not found.', 'NOT_FOUND');

  report.status = status;
  report.resolutionNote = resolutionNote || '';
  report.reviewedBy = req.user._id;
  if (status === 'resolved' || status === 'dismissed') {
    report.resolvedAt = new Date();
  }
  await report.save();

  // Execute optional proportionate moderation action
  if (moderationAction === 'hide_target' || moderationAction === 'restore_target') {
    const newModStatus = moderationAction === 'hide_target' ? 'hidden' : 'visible';
    const map = { skill: Skill, message: Message, project: Project, review: Review };
    const Model = map[report.targetType];
    if (Model) {
      await Model.findByIdAndUpdate(report.targetId, { $set: { moderationStatus: newModStatus } });
    }
  } else if (moderationAction === 'suspend_owner') {
    let ownerId = report.targetType === 'user' ? report.targetId : null;
    if (!ownerId && report.targetType === 'skill') ownerId = (await Skill.findById(report.targetId))?.userId;
    if (!ownerId && report.targetType === 'message') ownerId = (await Message.findById(report.targetId))?.senderId;
    if (!ownerId && report.targetType === 'project') ownerId = (await Project.findById(report.targetId))?.ownerId;
    if (!ownerId && report.targetType === 'review') ownerId = (await Review.findById(report.targetId))?.reviewerId;

    if (ownerId && String(ownerId) !== String(req.user._id)) {
      await User.findByIdAndUpdate(ownerId, {
        $set: { status: 'suspended', suspensionReason: resolutionNote || report.reason },
        $inc: { tokenVersion: 1 },
      });
    }
  }

  await logAudit({
    actorId: req.user._id,
    action: `REPORT_${status.toUpperCase()}`,
    targetType: 'report',
    targetId: report._id,
    reason: resolutionNote || `Report updated to ${status} (action: ${moderationAction})`,
    metadata: { reportTargetType: report.targetType, reportTargetId: report.targetId, moderationAction },
  });

  await createNotification({
    userId: report.reporterId,
    type: 'moderation_update',
    title: 'Report Status Updated',
    body: `A report you submitted has been updated to "${status.replace('_', ' ')}".`,
    referenceType: 'report',
    referenceId: report._id,
  });

  return sendSuccess(res, 200, 'Report updated.', { report });
});

const listAuditLogs = asyncHandler(async (_req, res) => {
  const logs = await AuditLog.find({})
    .populate('actorId', 'name email role')
    .sort({ createdAt: -1 })
    .limit(100);
  return sendSuccess(res, 200, 'Audit logs loaded.', { logs });
});

module.exports = {
  getDashboardStats,
  listUsers,
  updateUserStatus,
  listCategoriesAdmin,
  createCategory,
  updateCategory,
  listReports,
  resolveReport,
  listAuditLogs,
};
