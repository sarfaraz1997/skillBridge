const Review = require('../models/Review');
const ExchangeRequest = require('../models/ExchangeRequest');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');

const createReview = asyncHandler(async (req, res) => {
  const { exchangeId, rating, comment } = req.body;

  const exchange = await ExchangeRequest.findById(exchangeId);
  if (!exchange) {
    throw new AppError(404, 'Exchange not found.', 'NOT_FOUND');
  }

  // FR-11.1: Must be completed
  if (exchange.status !== 'completed') {
    throw new AppError(400, 'You can only review an exchange after it is marked completed.', 'EXCHANGE_NOT_COMPLETED');
  }

  // FR-11.4: Reviewer must be a participant
  const isRequester = String(exchange.requesterId) === String(req.user._id);
  const isRecipient = String(exchange.recipientId) === String(req.user._id);
  if (!isRequester && !isRecipient) {
    throw new AppError(403, 'You can only review exchanges in which you participated.', 'FORBIDDEN');
  }

  // FR-11.5: Prevent duplicate reviews
  const existing = await Review.findOne({ exchangeId, reviewerId: req.user._id });
  if (existing) {
    throw new AppError(409, 'You have already submitted a review for this exchange.', 'DUPLICATE_REVIEW');
  }

  const revieweeId = isRequester ? exchange.recipientId : exchange.requesterId;

  const review = await Review.create({
    exchangeId,
    reviewerId: req.user._id,
    revieweeId,
    rating,
    comment: comment || '',
  });

  await createNotification({
    userId: revieweeId,
    type: 'review_received',
    title: 'New Exchange Review',
    body: `${req.user.name} left a ${rating}-star review for your completed exchange.`,
    referenceType: 'review',
    referenceId: review._id,
  });

  await review.populate('reviewerId', 'name avatarUrl');
  return sendSuccess(res, 201, 'Thank you! Your review has been published.', { review });
});

const listReviewsForUser = asyncHandler(async (req, res) => {
  const reviews = await Review.find({
    revieweeId: req.params.userId,
    moderationStatus: 'visible',
  })
    .populate('reviewerId', 'name avatarUrl')
    .sort({ createdAt: -1 });

  const count = reviews.length;
  const averageRating = count ? Number((reviews.reduce((acc, r) => acc + r.rating, 0) / count).toFixed(1)) : null;

  return sendSuccess(res, 200, 'Reviews loaded.', {
    reviews,
    summary: { count, averageRating },
  });
});

module.exports = { createReview, listReviewsForUser };
