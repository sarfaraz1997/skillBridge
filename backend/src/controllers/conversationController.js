const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');

const listConversations = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const conversations = await Conversation.find({ participants: userId })
    .populate('participants', 'name avatarUrl status')
    .populate({
      path: 'exchangeId',
      select: 'status skillId offeredSkillId',
      populate: [
        { path: 'skillId', select: 'title' },
        { path: 'offeredSkillId', select: 'title' },
      ],
    })
    .sort({ lastMessageAt: -1, updatedAt: -1 });

  // Attach unread message counts per conversation (FR-09.6)
  const convIds = conversations.map((c) => c._id);
  const unreadAgg = convIds.length
    ? await Message.aggregate([
        {
          $match: {
            conversationId: { $in: convIds },
            senderId: { $ne: userId },
            readAt: null,
            moderationStatus: 'visible',
          },
        },
        { $group: { _id: '$conversationId', count: { $sum: 1 } } },
      ])
    : [];
  const unreadMap = new Map(unreadAgg.map((a) => [String(a._id), a.count]));

  const payload = conversations.map((conv) => {
    const other = conv.participants.find((p) => String(p._id) !== String(userId)) || null;
    return {
      _id: conv._id,
      exchange: conv.exchangeId,
      otherParticipant: other,
      lastMessageAt: conv.lastMessageAt,
      lastMessagePreview: conv.lastMessagePreview,
      unreadCount: unreadMap.get(String(conv._id)) || 0,
      createdAt: conv.createdAt,
    };
  });

  return sendSuccess(res, 200, 'Conversations loaded.', { conversations: payload });
});

const getConversationMessages = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id)
    .populate('participants', 'name avatarUrl')
    .populate({ path: 'exchangeId', select: 'status skillId', populate: { path: 'skillId', select: 'title' } });

  if (!conversation) {
    throw new AppError(404, 'Conversation not found.', 'NOT_FOUND');
  }

  // FR-09.4: Strict server-side participant authorization
  const isParticipant = conversation.participants.some((p) => String(p._id) === String(req.user._id));
  if (!isParticipant) {
    throw new AppError(403, 'You are not a participant in this conversation.', 'FORBIDDEN');
  }

  const messages = await Message.find({
    conversationId: conversation._id,
    moderationStatus: 'visible',
  })
    .populate('senderId', 'name avatarUrl')
    .sort({ createdAt: 1 });

  // Mark incoming messages as read
  await Message.updateMany(
    {
      conversationId: conversation._id,
      senderId: { $ne: req.user._id },
      readAt: null,
    },
    { $set: { readAt: new Date() } }
  );

  return sendSuccess(res, 200, 'Messages loaded.', {
    conversation,
    messages,
  });
});

const sendMessage = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) {
    throw new AppError(404, 'Conversation not found.', 'NOT_FOUND');
  }

  // FR-09.4: Strict participant check
  const isParticipant = conversation.participants.some((p) => String(p) === String(req.user._id));
  if (!isParticipant) {
    throw new AppError(403, 'You are not a participant in this conversation.', 'FORBIDDEN');
  }

  const body = req.body.body.trim();
  const message = await Message.create({
    conversationId: conversation._id,
    senderId: req.user._id,
    body,
  });

  conversation.lastMessageAt = message.createdAt;
  conversation.lastMessagePreview = body.length > 110 ? `${body.slice(0, 107)}...` : body;
  await conversation.save();

  const recipientId = conversation.participants.find((p) => String(p) !== String(req.user._id));

  // FR-12.3 & FR-12.6: Notify recipient without exposing private message content!
  await createNotification({
    userId: recipientId,
    type: 'new_message',
    title: 'New Message',
    body: `You received a new message from ${req.user.name}.`,
    referenceType: 'conversation',
    referenceId: conversation._id,
  });

  await message.populate('senderId', 'name avatarUrl');
  return sendSuccess(res, 201, 'Message sent.', { message });
});

module.exports = {
  listConversations,
  getConversationMessages,
  sendMessage,
};
