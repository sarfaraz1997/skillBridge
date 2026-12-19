const { sendSuccess } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { findMatchesForUser } = require('../services/matchingService');

const getSuggestedMatches = asyncHandler(async (req, res) => {
  const limit = Math.min(24, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const matches = await findMatchesForUser(req.user._id, { limit });

  return sendSuccess(res, 200, 'Suggested matches computed.', {
    matches,
    disclaimer:
      'Match suggestions are advisory and computed deterministically from overlapping learning goals, skill offers, and categories. Always confirm fit and schedules with your partner.',
  });
});

module.exports = { getSuggestedMatches };
