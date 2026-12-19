const ExchangeRequest = require('../models/ExchangeRequest');
const Skill = require('../models/Skill');
const Conversation = require('../models/Conversation');
const Review = require('../models/Review');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');

const createExchangeRequest = asyncHandler(async (req, res) => {
  const { skillId, offeredSkillId, message } = req.body;

  const skill = await Skill.findById(skillId).populate('userId', 'name status');
  if (!skill || skill.kind !== 'teach' || !skill.isActive || skill.moderationStatus !== 'visible') {
    throw new AppError(400, 'This skill listing is no longer available. Please refresh the page.', 'SKILL_UNAVAILABLE');
  }
  if (!skill.userId || skill.userId.status !== 'active') {
    throw new AppError(400, 'The owner of this listing is not currently accepting requests.', 'USER_UNAVAILABLE');
  }
  if (String(skill.userId._id) === String(req.user._id)) {
    throw new AppError(400, 'You cannot send an exchange request for your own skill listing.', 'SELF_REQUEST');
  }

  let validOfferedId = null;
  if (offeredSkillId) {
    const offered = await Skill.findOne({ _id: offeredSkillId, userId: req.user._id, kind: 'teach' });
    if (!offered) {
      throw new AppError(400, 'The offered skill must be one of your own teachable skills.', 'INVALID_OFFERED_SKILL');
    }
    validOfferedId = offered._id;
  }

  // FR-08.4: Prevent duplicate active requests for the same pair & skill
  const duplicate = await ExchangeRequest.findOne({
    requesterId: req.user._id,
    recipientId: skill.userId._id,
    skillId: skill._id,
    status: { $in: ['pending', 'accepted'] },
  });
  if (duplicate) {
    throw new AppError(
      409,
      'You already have an active exchange request for this listing.',
      'DUPLICATE_REQUEST'
    );
  }

  const exchange = await ExchangeRequest.create({
    requesterId: req.user._id,
    recipientId: skill.userId._id,
    skillId: skill._id,
    offeredSkillId: validOfferedId,
    message: message || '',
    status: 'pending',
    statusHistory: [
      {
        status: 'pending',
        changedBy: req.user._id,
        note: 'Exchange request submitted',
      },
    ],
  });

  await createNotification({
    userId: skill.userId._id,
    type: 'exchange_request',
    title: 'New Exchange Request',
    body: `${req.user.name} requested an exchange for "${skill.title}".`,
    referenceType: 'exchange',
    referenceId: exchange._id,
  });

  await exchange.populate([
    { path: 'requesterId', select: 'name avatarUrl' },
    { path: 'recipientId', select: 'name avatarUrl' },
    { path: 'skillId', select: 'title level categoryId' },
    { path: 'offeredSkillId', select: 'title level' },
  ]);

  return sendSuccess(res, 201, 'Exchange request sent successfully.', { exchange });
});

const listExchanges = asyncHandler(async (req, res) => {
  const { role = 'all', status = '' } = req.query;
  const userId = req.user._id;

  const filter = {};
  if (role === 'sent') {
    filter.requesterId = userId;
  } else if (role === 'received') {
    filter.recipientId = userId;
  } else {
    filter.$or = [{ requesterId: userId }, { recipientId: userId }];
  }

  if (['pending', 'accepted', 'declined', 'cancelled', 'completed', 'disputed'].includes(status)) {
    filter.status = status;
  }

  const exchanges = await ExchangeRequest.find(filter)
    .populate('requesterId', 'name avatarUrl timeZone')
    .populate('recipientId', 'name avatarUrl timeZone')
    .populate({ path: 'skillId', select: 'title level kind categoryId', populate: { path: 'categoryId', select: 'name' } })
    .populate('offeredSkillId', 'title level')
    .sort({ updatedAt: -1 });

  // Attach whether the current user has already reviewed each completed exchange
  const completedIds = exchanges.filter((e) => e.status === 'completed').map((e) => e._id);
  const myReviews = completedIds.length
    ? await Review.find({ exchangeId: { $in: completedIds }, reviewerId: userId }).select('exchangeId rating')
    : [];
  const reviewMap = new Map(myReviews.map((r) => [String(r.exchangeId), r]));

  const payload = exchanges.map((ex) => ({
    ...ex.toObject(),
    hasMyReview: reviewMap.has(String(ex._id)),
    myReview: reviewMap.get(String(ex._id)) || null,
  }));

  return sendSuccess(res, 200, 'Exchanges loaded.', { exchanges: payload });
});

const getExchangeById = asyncHandler(async (req, res) => {
  const exchange = await ExchangeRequest.findById(req.params.id)
    .populate('requesterId', 'name avatarUrl timeZone')
    .populate('recipientId', 'name avatarUrl timeZone')
    .populate({ path: 'skillId', select: 'title level description categoryId', populate: { path: 'categoryId', select: 'name' } })
    .populate('offeredSkillId', 'title level')
    .populate('statusHistory.changedBy', 'name');

  if (!exchange) throw new AppError(404, 'Exchange request not found.', 'NOT_FOUND');

  const isParticipant =
    String(exchange.requesterId._id) === String(req.user._id) ||
    String(exchange.recipientId._id) === String(req.user._id);
  if (!isParticipant && req.user.role !== 'admin') {
    throw new AppError(403, 'You do not have access to this exchange.', 'FORBIDDEN');
  }

  return sendSuccess(res, 200, 'Exchange loaded.', { exchange });
});

const acceptExchange = asyncHandler(async (req, res) => {
  const exchange = await ExchangeRequest.findById(req.params.id).populate('skillId', 'title');
  if (!exchange) throw new AppError(404, 'Exchange request not found.', 'NOT_FOUND');

  if (String(exchange.recipientId) !== String(req.user._id)) {
    throw new AppError(403, 'Only the recipient can accept this request.', 'FORBIDDEN');
  }
  if (exchange.status !== 'pending') {
    throw new AppError(400, `Cannot accept a request with status "${exchange.status}".`, 'INVALID_TRANSITION');
  }

  // Create linked conversation automatically when accepted (FR-09.1)
  let conversation = await Conversation.findOne({ exchangeId: exchange._id });
  if (!conversation) {
    conversation = await Conversation.create({
      exchangeId: exchange._id,
      participants: [exchange.requesterId, exchange.recipientId],
    });
  }

  exchange.status = 'accepted';
  exchange.conversationId = conversation._id;
  exchange.statusHistory.push({
    status: 'accepted',
    changedBy: req.user._id,
    note: req.body.note || 'Request accepted',
  });
  await exchange.save();

  await createNotification({
    userId: exchange.requesterId,
    type: 'exchange_accepted',
    title: 'Exchange Request Accepted',
    body: `${req.user.name} accepted your request for "${exchange.skillId?.title || 'a skill'}". You can now start messaging.`,
    referenceType: 'exchange',
    referenceId: exchange._id,
  });

  return sendSuccess(res, 200, 'Exchange accepted! A private conversation has been opened.', {
    exchange,
    conversationId: conversation._id,
  });
});

const declineExchange = asyncHandler(async (req, res) => {
  const exchange = await ExchangeRequest.findById(req.params.id).populate('skillId', 'title');
  if (!exchange) throw new AppError(404, 'Exchange request not found.', 'NOT_FOUND');

  if (String(exchange.recipientId) !== String(req.user._id)) {
    throw new AppError(403, 'Only the recipient can decline this request.', 'FORBIDDEN');
  }
  if (exchange.status !== 'pending') {
    throw new AppError(400, `Cannot decline a request with status "${exchange.status}".`, 'INVALID_TRANSITION');
  }

  exchange.status = 'declined';
  exchange.statusHistory.push({
    status: 'declined',
    changedBy: req.user._id,
    note: req.body.note || 'Request declined',
  });
  await exchange.save();

  await createNotification({
    userId: exchange.requesterId,
    type: 'exchange_declined',
    title: 'Exchange Request Declined',
    body: `${req.user.name} declined your exchange request for "${exchange.skillId?.title || 'a skill'}".`,
    referenceType: 'exchange',
    referenceId: exchange._id,
  });

  return sendSuccess(res, 200, 'Exchange request declined.', { exchange });
});

const cancelExchange = asyncHandler(async (req, res) => {
  const exchange = await ExchangeRequest.findById(req.params.id).populate('skillId', 'title');
  if (!exchange) throw new AppError(404, 'Exchange request not found.', 'NOT_FOUND');

  if (String(exchange.requesterId) !== String(req.user._id)) {
    throw new AppError(403, 'Only the requester can cancel a pending request.', 'FORBIDDEN');
  }
  if (exchange.status !== 'pending') {
    throw new AppError(400, `Cannot cancel a request with status "${exchange.status}".`, 'INVALID_TRANSITION');
  }

  exchange.status = 'cancelled';
  exchange.statusHistory.push({
    status: 'cancelled',
    changedBy: req.user._id,
    note: req.body.note || 'Cancelled by requester',
  });
  await exchange.save();

  await createNotification({
    userId: exchange.recipientId,
    type: 'exchange_cancelled',
    title: 'Exchange Request Cancelled',
    body: `${req.user.name} cancelled their exchange request for "${exchange.skillId?.title || 'a skill'}".`,
    referenceType: 'exchange',
    referenceId: exchange._id,
  });

  return sendSuccess(res, 200, 'Exchange request cancelled.', { exchange });
});

const completeExchange = asyncHandler(async (req, res) => {
  const exchange = await ExchangeRequest.findById(req.params.id).populate('skillId', 'title');
  if (!exchange) throw new AppError(404, 'Exchange request not found.', 'NOT_FOUND');

  const isRequester = String(exchange.requesterId) === String(req.user._id);
  const isRecipient = String(exchange.recipientId) === String(req.user._id);
  if (!isRequester && !isRecipient) {
    throw new AppError(403, 'Only exchange participants can mark it complete.', 'FORBIDDEN');
  }
  if (exchange.status !== 'accepted') {
    throw new AppError(400, 'Only accepted exchanges can be marked completed.', 'INVALID_TRANSITION');
  }

  if (!exchange.completionConfirmedBy.some((id) => String(id) === String(req.user._id))) {
    exchange.completionConfirmedBy.push(req.user._id);
  }

  exchange.status = 'completed';
  exchange.completedAt = new Date();
  exchange.statusHistory.push({
    status: 'completed',
    changedBy: req.user._id,
    note: req.body.note || 'Exchange marked as completed',
  });
  await exchange.save();

  const otherUserId = isRequester ? exchange.recipientId : exchange.requesterId;
  await createNotification({
    userId: otherUserId,
    type: 'exchange_completed',
    title: 'Exchange Completed',
    body: `${req.user.name} marked your exchange for "${exchange.skillId?.title || 'a skill'}" as completed. You can now leave feedback.`,
    referenceType: 'exchange',
    referenceId: exchange._id,
  });

  return sendSuccess(res, 200, 'Exchange marked as completed! You can now leave a review.', { exchange });
});

const disputeExchange = asyncHandler(async (req, res) => {
  const exchange = await ExchangeRequest.findById(req.params.id).populate('skillId', 'title');
  if (!exchange) throw new AppError(404, 'Exchange request not found.', 'NOT_FOUND');

  const isRequester = String(exchange.requesterId) === String(req.user._id);
  const isRecipient = String(exchange.recipientId) === String(req.user._id);
  if (!isRequester && !isRecipient) {
    throw new AppError(403, 'Only exchange participants can flag a disagreement.', 'FORBIDDEN');
  }
  if (exchange.status !== 'accepted') {
    throw new AppError(400, 'Only active accepted exchanges can be flagged for review.', 'INVALID_TRANSITION');
  }

  exchange.status = 'disputed';
  exchange.statusHistory.push({
    status: 'disputed',
    changedBy: req.user._id,
    note: req.body.note || 'Flagged for review due to disagreement',
  });
  await exchange.save();

  const otherUserId = isRequester ? exchange.recipientId : exchange.requesterId;
  await createNotification({
    userId: otherUserId,
    type: 'exchange_disputed',
    title: 'Exchange Flagged for Review',
    body: `Your exchange for "${exchange.skillId?.title || 'a skill'}" was flagged for review.`,
    referenceType: 'exchange',
    referenceId: exchange._id,
  });

  return sendSuccess(res, 200, 'Exchange flagged for review.', { exchange });
});

module.exports = {
  createExchangeRequest,
  listExchanges,
  getExchangeById,
  acceptExchange,
  declineExchange,
  cancelExchange,
  completeExchange,
  disputeExchange,
};
