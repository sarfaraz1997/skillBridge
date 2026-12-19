const Project = require('../models/Project');
const ProjectMember = require('../models/ProjectMember');
const User = require('../models/User');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');

const listProjects = asyncHandler(async (req, res) => {
  const { scope = 'all', status = '' } = req.query;
  const userId = req.user._id;

  let filter = { moderationStatus: 'visible' };
  if (['planning', 'active', 'paused', 'completed', 'archived'].includes(status)) {
    filter.status = status;
  }

  const myMemberships = await ProjectMember.find({ userId }).lean();
  const myMembershipMap = new Map(myMemberships.map((m) => [String(m.projectId), m]));

  if (scope === 'mine') {
    const ids = myMemberships.filter((m) => m.invitationStatus === 'accepted').map((m) => m.projectId);
    filter._id = { $in: ids };
  } else if (scope === 'invitations') {
    const ids = myMemberships.filter((m) => m.invitationStatus === 'pending').map((m) => m.projectId);
    filter._id = { $in: ids };
  }

  const projects = await Project.find(filter)
    .populate('ownerId', 'name avatarUrl')
    .populate('categoryId', 'name slug')
    .sort({ updatedAt: -1 });

  const projectIds = projects.map((p) => p._id);
  const countsAgg = projectIds.length
    ? await ProjectMember.aggregate([
        { $match: { projectId: { $in: projectIds }, invitationStatus: 'accepted' } },
        { $group: { _id: '$projectId', count: { $sum: 1 } } },
      ])
    : [];
  const countMap = new Map(countsAgg.map((c) => [String(c._id), c.count]));

  const payload = projects.map((p) => {
    const membership = myMembershipMap.get(String(p._id));
    return {
      ...p.toObject(),
      memberCount: countMap.get(String(p._id)) || 1,
      myRole: membership ? membership.role : null,
      myInvitationStatus: membership ? membership.invitationStatus : null,
    };
  });

  return sendSuccess(res, 200, 'Projects loaded.', { projects: payload });
});

const getProjectById = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id)
    .populate('ownerId', 'name avatarUrl')
    .populate('categoryId', 'name slug')
    .populate('activityLog.actorId', 'name');

  if (!project || (project.moderationStatus === 'hidden' && req.user.role !== 'admin')) {
    throw new AppError(404, 'Project not found.', 'NOT_FOUND');
  }

  const members = await ProjectMember.find({ projectId: project._id })
    .populate('userId', 'name avatarUrl country timeZone privacySettings')
    .populate('invitedBy', 'name')
    .sort({ createdAt: 1 });

  const safeMembers = members.map((m) => ({
    _id: m._id,
    role: m.role,
    invitationStatus: m.invitationStatus,
    invitedBy: m.invitedBy,
    user: m.userId ? m.userId.toPublicProfile() : null,
    createdAt: m.createdAt,
  }));

  const myMembership = members.find((m) => String(m.userId?._id) === String(req.user._id)) || null;

  return sendSuccess(res, 200, 'Project loaded.', {
    project,
    members: safeMembers,
    myMembership: myMembership
      ? { role: myMembership.role, invitationStatus: myMembership.invitationStatus }
      : null,
  });
});

const createProject = asyncHandler(async (req, res) => {
  const { title, description, categoryId, status, milestones } = req.body;

  const project = await Project.create({
    ownerId: req.user._id,
    title,
    description,
    categoryId: categoryId || null,
    status: status || 'planning',
    progress: 0,
    milestones: (milestones || []).map((m) => ({ title: m.title, isCompleted: false })),
    activityLog: [{ actorId: req.user._id, action: `Created project "${title}"` }],
  });

  await ProjectMember.create({
    projectId: project._id,
    userId: req.user._id,
    role: 'owner',
    invitationStatus: 'accepted',
  });

  await project.populate([
    { path: 'ownerId', select: 'name avatarUrl' },
    { path: 'categoryId', select: 'name slug' },
  ]);

  return sendSuccess(res, 201, 'Project created successfully.', { project });
});

const updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw new AppError(404, 'Project not found.', 'NOT_FOUND');

  // FR-10.5: Owner or accepted collaborator may update progress/status; owner may edit metadata
  const membership = await ProjectMember.findOne({
    projectId: project._id,
    userId: req.user._id,
    invitationStatus: 'accepted',
  });
  if (!membership) {
    throw new AppError(403, 'Only active project members can update this project.', 'FORBIDDEN');
  }

  const actions = [];
  if (req.body.title !== undefined && membership.role === 'owner') {
    project.title = req.body.title;
    actions.push('Updated project title');
  }
  if (req.body.description !== undefined && membership.role === 'owner') {
    project.description = req.body.description;
  }
  if (req.body.categoryId !== undefined && membership.role === 'owner') {
    project.categoryId = req.body.categoryId || null;
  }
  if (req.body.status !== undefined && req.body.status !== project.status) {
    const oldStatus = project.status;
    project.status = req.body.status;
    actions.push(`Changed status from ${oldStatus} to ${req.body.status}`);
  }
  if (req.body.milestones !== undefined) {
    project.milestones = req.body.milestones.map((m) => ({
      title: m.title,
      isCompleted: Boolean(m.isCompleted),
      completedAt: m.isCompleted ? new Date() : null,
    }));
    const completed = project.milestones.filter((m) => m.isCompleted).length;
    if (project.milestones.length > 0 && req.body.progress === undefined) {
      project.progress = Math.round((completed / project.milestones.length) * 100);
    }
    actions.push('Updated project milestones');
  }
  if (req.body.progress !== undefined) {
    project.progress = Math.round(req.body.progress);
    actions.push(`Updated progress to ${project.progress}%`);
  }

  for (const act of actions) {
    project.activityLog.push({ actorId: req.user._id, action: act });
  }
  if (project.activityLog.length > 40) {
    project.activityLog = project.activityLog.slice(-40);
  }

  await project.save();

  // Notify other accepted members about status/progress changes (FR-12.4)
  if (actions.length > 0) {
    const others = await ProjectMember.find({
      projectId: project._id,
      userId: { $ne: req.user._id },
      invitationStatus: 'accepted',
    });
    for (const m of others) {
      await createNotification({
        userId: m.userId,
        type: 'project_update',
        title: 'Project Updated',
        body: `${req.user.name} updated "${project.title}": ${actions[0]}.`,
        referenceType: 'project',
        referenceId: project._id,
      });
    }
  }

  return sendSuccess(res, 200, 'Project updated.', { project });
});

const inviteMember = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw new AppError(404, 'Project not found.', 'NOT_FOUND');

  if (String(project.ownerId) !== String(req.user._id)) {
    throw new AppError(403, 'Only the project owner can invite members.', 'FORBIDDEN');
  }

  const invitee = await User.findOne({ _id: req.body.userId, status: 'active' });
  if (!invitee) throw new AppError(404, 'Invited member not found or unavailable.', 'NOT_FOUND');

  if (String(invitee._id) === String(req.user._id)) {
    throw new AppError(400, 'You are already the owner of this project.', 'SELF_INVITE');
  }

  const existing = await ProjectMember.findOne({ projectId: project._id, userId: invitee._id });
  if (existing && existing.invitationStatus !== 'declined') {
    throw new AppError(409, 'This member has already been invited or joined the project.', 'ALREADY_INVITED');
  }

  let membership;
  if (existing) {
    existing.invitationStatus = 'pending';
    existing.invitedBy = req.user._id;
    membership = await existing.save();
  } else {
    membership = await ProjectMember.create({
      projectId: project._id,
      userId: invitee._id,
      role: 'collaborator',
      invitationStatus: 'pending',
      invitedBy: req.user._id,
    });
  }

  project.activityLog.push({ actorId: req.user._id, action: `Invited ${invitee.name} to collaborate` });
  await project.save();

  await createNotification({
    userId: invitee._id,
    type: 'project_invitation',
    title: 'Project Invitation',
    body: `${req.user.name} invited you to join "${project.title}".`,
    referenceType: 'project',
    referenceId: project._id,
  });

  return sendSuccess(res, 201, `Invitation sent to ${invitee.name}.`, { membership });
});

const respondToInvitation = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw new AppError(404, 'Project not found.', 'NOT_FOUND');

  const membership = await ProjectMember.findOne({
    projectId: project._id,
    userId: req.user._id,
  });
  if (!membership || membership.invitationStatus !== 'pending') {
    throw new AppError(404, 'No pending invitation found for this project.', 'INVITATION_NOT_FOUND');
  }

  const { decision } = req.body;
  membership.invitationStatus = decision === 'accept' ? 'accepted' : 'declined';
  await membership.save();

  project.activityLog.push({
    actorId: req.user._id,
    action: decision === 'accept' ? `${req.user.name} joined the project` : `${req.user.name} declined the invitation`,
  });
  await project.save();

  await createNotification({
    userId: project.ownerId,
    type: 'project_update',
    title: decision === 'accept' ? 'Invitation Accepted' : 'Invitation Declined',
    body: `${req.user.name} ${decision === 'accept' ? 'joined' : 'declined to join'} "${project.title}".`,
    referenceType: 'project',
    referenceId: project._id,
  });

  return sendSuccess(
    res,
    200,
    decision === 'accept' ? 'You have joined the project!' : 'Invitation declined.',
    { membership }
  );
});

const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw new AppError(404, 'Project not found.', 'NOT_FOUND');

  if (String(project.ownerId) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new AppError(403, 'Only the project owner can delete this project.', 'FORBIDDEN');
  }

  await ProjectMember.deleteMany({ projectId: project._id });
  await project.deleteOne();
  return sendSuccess(res, 200, 'Project deleted successfully.');
});

module.exports = {
  listProjects,
  getProjectById,
  createProject,
  updateProject,
  inviteMember,
  respondToInvitation,
  deleteProject,
};
