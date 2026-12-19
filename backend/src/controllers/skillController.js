const Skill = require('../models/Skill');
const Category = require('../models/Category');
const User = require('../models/User');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex, isValidObjectId } = require('../utils/sanitize');

const listSkills = asyncHandler(async (req, res) => {
  const {
    q = '',
    category = '',
    level = '',
    kind = 'teach',
    country = '',
    timeZone = '',
    sort = 'newest',
    page = '1',
    limit = '12',
    owner = '',
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));

  const filter = {
    isActive: true,
    moderationStatus: 'visible',
  };

  if (kind === 'teach' || kind === 'learn') {
    filter.kind = kind;
  }

  if (category) {
    if (isValidObjectId(category)) {
      filter.categoryId = category;
    } else {
      const cat = await Category.findOne({ slug: String(category).toLowerCase(), isActive: true });
      if (!cat) {
        return sendSuccess(res, 200, 'No listings match this category.', { skills: [] }, {
          page: pageNum,
          limit: limitNum,
          total: 0,
          totalPages: 0,
        });
      }
      filter.categoryId = cat._id;
    }
  }

  if (['beginner', 'intermediate', 'advanced'].includes(level)) {
    filter.level = level;
  }

  if (owner && isValidObjectId(owner)) {
    filter.userId = owner;
  }

  const trimmedQ = String(q).trim().slice(0, 80);
  if (trimmedQ) {
    const safeRegex = new RegExp(escapeRegex(trimmedQ), 'i');
    filter.$or = [
      { title: safeRegex },
      { description: safeRegex },
      { tags: safeRegex },
    ];
  }

  // Respect member status & privacy settings when filtering by country or timeZone (FR-06.4)
  const userFilter = { status: 'active' };
  const trimmedCountry = String(country).trim().slice(0, 60);
  const trimmedTimeZone = String(timeZone).trim().slice(0, 60);

  if (trimmedCountry) {
    userFilter.country = new RegExp(`^${escapeRegex(trimmedCountry)}$`, 'i');
    userFilter['privacySettings.showCountry'] = { $ne: false };
  }
  if (trimmedTimeZone) {
    userFilter.timeZone = new RegExp(`^${escapeRegex(trimmedTimeZone)}$`, 'i');
    userFilter['privacySettings.showTimeZone'] = { $ne: false };
  }

  const eligibleUsers = await User.find(userFilter).select('_id');
  const eligibleIds = eligibleUsers.map((u) => u._id);

  if (eligibleIds.length === 0) {
    return sendSuccess(res, 200, 'No listings matched your filters.', { skills: [] }, {
      page: pageNum,
      limit: limitNum,
      total: 0,
      totalPages: 0,
    });
  }

  // Exclude skills belonging to inactive categories
  const activeCategories = await Category.find({ isActive: true }).select('_id');
  const activeCatIds = activeCategories.map((c) => c._id);

  filter.userId = filter.userId
    ? eligibleIds.some((id) => String(id) === String(filter.userId))
      ? filter.userId
      : null
    : { $in: eligibleIds };

  if (filter.userId === null) {
    return sendSuccess(res, 200, 'No listings matched your filters.', { skills: [] }, {
      page: pageNum,
      limit: limitNum,
      total: 0,
      totalPages: 0,
    });
  }

  if (filter.categoryId) {
    if (!activeCatIds.some((id) => String(id) === String(filter.categoryId))) {
      return sendSuccess(res, 200, 'No listings matched your filters.', { skills: [] }, {
        page: pageNum,
        limit: limitNum,
        total: 0,
        totalPages: 0,
      });
    }
  } else {
    filter.categoryId = { $in: activeCatIds };
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    title: { title: 1 },
  };
  const sortOrder = sortMap[sort] || sortMap.newest;

  const [total, rawSkills] = await Promise.all([
    Skill.countDocuments(filter),
    Skill.find(filter)
      .populate('categoryId', 'name slug icon')
      .populate('userId', 'name avatarUrl bio country city timeZone status privacySettings role createdAt')
      .sort(sortOrder)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
  ]);

  const skills = rawSkills.map((s) => ({
    ...s.toObject(),
    owner: s.userId ? s.userId.toPublicProfile() : null,
    userId: s.userId ? s.userId._id : null,
  }));

  return sendSuccess(res, 200, 'Skills loaded.', { skills }, {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
  });
});

const getSkillFacets = asyncHandler(async (_req, res) => {
  const users = await User.find({ status: 'active' }).select('country timeZone privacySettings');
  const countries = new Set();
  const timeZones = new Set();

  for (const u of users) {
    const p = u.privacySettings || {};
    if (p.showCountry !== false && u.country) countries.add(u.country);
    if (p.showTimeZone !== false && u.timeZone) timeZones.add(u.timeZone);
  }

  return sendSuccess(res, 200, 'Filter options loaded.', {
    countries: Array.from(countries).sort(),
    timeZones: Array.from(timeZones).sort(),
  });
});

const getMySkills = asyncHandler(async (req, res) => {
  const skills = await Skill.find({ userId: req.user._id })
    .populate('categoryId', 'name slug icon isActive')
    .sort({ createdAt: -1 });
  return sendSuccess(res, 200, 'Your skills loaded.', { skills });
});

const getSkillById = asyncHandler(async (req, res) => {
  const skill = await Skill.findById(req.params.id)
    .populate('categoryId', 'name slug icon isActive')
    .populate('userId', 'name avatarUrl bio country city timeZone status privacySettings role createdAt');

  if (!skill) {
    throw new AppError(404, 'Skill listing not found.', 'NOT_FOUND');
  }

  const isOwner = req.user && String(req.user._id) === String(skill.userId?._id);
  const isAdmin = req.user && req.user.role === 'admin';

  if (
    (!skill.isActive || skill.moderationStatus === 'hidden' || skill.userId?.status !== 'active') &&
    !isOwner &&
    !isAdmin
  ) {
    throw new AppError(404, 'This skill listing is currently unavailable.', 'NOT_FOUND');
  }

  return sendSuccess(res, 200, 'Skill retrieved.', {
    skill: {
      ...skill.toObject(),
      owner: skill.userId ? skill.userId.toPublicProfile() : null,
      userId: skill.userId ? skill.userId._id : null,
    },
  });
});

const createSkill = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ _id: req.body.categoryId, isActive: true });
  if (!category) {
    throw new AppError(400, 'Selected category does not exist or is inactive.', 'INVALID_CATEGORY');
  }

  const cleanTags = (req.body.tags || []).map((t) => t.toLowerCase()).slice(0, 8);

  const skill = await Skill.create({
    userId: req.user._id,
    title: req.body.title,
    categoryId: category._id,
    kind: req.body.kind,
    level: req.body.level,
    description: req.body.description || '',
    tags: cleanTags,
    isActive: req.body.isActive !== undefined ? req.body.isActive : true,
  });

  await skill.populate('categoryId', 'name slug icon');

  return sendSuccess(res, 201, 'Skill saved successfully.', { skill });
});

const updateSkill = asyncHandler(async (req, res) => {
  const skill = await Skill.findById(req.params.id);
  if (!skill) throw new AppError(404, 'Skill listing not found.', 'NOT_FOUND');

  if (String(skill.userId) !== String(req.user._id)) {
    throw new AppError(403, 'You can only edit your own skill records.', 'FORBIDDEN');
  }

  if (req.body.categoryId) {
    const category = await Category.findOne({ _id: req.body.categoryId, isActive: true });
    if (!category) {
      throw new AppError(400, 'Selected category does not exist or is inactive.', 'INVALID_CATEGORY');
    }
    skill.categoryId = category._id;
  }

  const updatable = ['title', 'kind', 'level', 'description', 'isActive'];
  for (const field of updatable) {
    if (req.body[field] !== undefined) skill[field] = req.body[field];
  }
  if (req.body.tags !== undefined) {
    skill.tags = req.body.tags.map((t) => t.toLowerCase()).slice(0, 8);
  }

  await skill.save();
  await skill.populate('categoryId', 'name slug icon');

  return sendSuccess(res, 200, 'Skill updated successfully.', { skill });
});

const deleteSkill = asyncHandler(async (req, res) => {
  const skill = await Skill.findById(req.params.id);
  if (!skill) throw new AppError(404, 'Skill listing not found.', 'NOT_FOUND');

  if (String(skill.userId) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new AppError(403, 'You can only remove your own skill records.', 'FORBIDDEN');
  }

  await skill.deleteOne();
  return sendSuccess(res, 200, 'Skill removed successfully.');
});

module.exports = {
  listSkills,
  getSkillFacets,
  getMySkills,
  getSkillById,
  createSkill,
  updateSkill,
  deleteSkill,
};
