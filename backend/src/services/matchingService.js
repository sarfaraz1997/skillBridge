const Skill = require('../models/Skill');
const { normalizeTokenSet } = require('../utils/sanitize');

function skillsMatch(learnSkill, teachSkill) {
  const learnTitle = learnSkill.title.toLowerCase().trim();
  const teachTitle = teachSkill.title.toLowerCase().trim();

  // Exact or substring match
  if (learnTitle === teachTitle) {
    return { score: 35, exact: true, reason: `Direct match on "${teachSkill.title}"` };
  }
  if (learnTitle.includes(teachTitle) || teachTitle.includes(learnTitle)) {
    return { score: 26, exact: false, reason: `Close match between "${learnSkill.title}" and "${teachSkill.title}"` };
  }

  // Token overlap across title + tags
  const learnTokens = normalizeTokenSet(`${learnSkill.title} ${(learnSkill.tags || []).join(' ')}`);
  const teachTokens = normalizeTokenSet(`${teachSkill.title} ${(teachSkill.tags || []).join(' ')}`);
  let overlap = 0;
  for (const token of learnTokens) {
    if (teachTokens.has(token)) overlap += 1;
  }
  if (overlap > 0) {
    return {
      score: Math.min(24, overlap * 10),
      exact: false,
      reason: `Shared topic keywords with "${teachSkill.title}"`,
    };
  }

  // Same category fallback
  if (
    learnSkill.categoryId &&
    teachSkill.categoryId &&
    String(learnSkill.categoryId._id || learnSkill.categoryId) ===
      String(teachSkill.categoryId._id || teachSkill.categoryId)
  ) {
    const catName = teachSkill.categoryId.name || 'same category';
    return { score: 8, exact: false, reason: `Both relate to ${catName}` };
  }

  return null;
}

/**
 * Deterministic, testable skill matching engine (FR-07.1 - FR-07.6).
 * Compares the current member's learning goals with other active members' teach offers,
 * awarding extra score for reciprocal exchanges.
 */
async function findMatchesForUser(currentUserId, { limit = 12 } = {}) {
  const mySkills = await Skill.find({
    userId: currentUserId,
    isActive: true,
    moderationStatus: 'visible',
  }).populate('categoryId', 'name slug isActive');

  const myLearnGoals = mySkills.filter((s) => s.kind === 'learn');
  const myTeachOffers = mySkills.filter((s) => s.kind === 'teach');

  if (myLearnGoals.length === 0 && myTeachOffers.length === 0) {
    return [];
  }

  const otherSkills = await Skill.find({
    userId: { $ne: currentUserId },
    isActive: true,
    moderationStatus: 'visible',
  })
    .populate('categoryId', 'name slug isActive')
    .populate('userId', 'name avatarUrl bio country city timeZone status privacySettings createdAt role');

  // Group skills by active, non-suspended owner
  const byUser = new Map();
  for (const skill of otherSkills) {
    const owner = skill.userId;
    if (!owner || owner.status !== 'active') continue;
    if (skill.categoryId && skill.categoryId.isActive === false) continue;

    const uid = String(owner._id);
    if (!byUser.has(uid)) {
      byUser.set(uid, { owner, teach: [], learn: [] });
    }
    byUser.get(uid)[skill.kind].push(skill);
  }

  const results = [];

  for (const { owner, teach, learn } of byUser.values()) {
    let score = 0;
    const reasons = [];
    const theyCanTeachMe = [];
    const iCanTeachThem = [];
    const seenReasons = new Set();

    // Forward match: what I want to learn vs what they offer to teach
    for (const myGoal of myLearnGoals) {
      for (const theirOffer of teach) {
        const hit = skillsMatch(myGoal, theirOffer);
        if (hit && hit.score >= 8) {
          score += hit.score;
          theyCanTeachMe.push({
            _id: theirOffer._id,
            title: theirOffer.title,
            level: theirOffer.level,
            category: theirOffer.categoryId ? theirOffer.categoryId.name : '',
            matchQuality: hit.exact ? 'exact' : hit.score >= 20 ? 'strong' : 'category',
          });
          const msg = `Teaches ${theirOffer.title} (matches your goal: ${myGoal.title})`;
          if (!seenReasons.has(msg)) {
            seenReasons.add(msg);
            reasons.push(msg);
          }
        }
      }
    }

    // Reverse match (reciprocal): what they want to learn vs what I offer to teach
    for (const theirGoal of learn) {
      for (const myOffer of myTeachOffers) {
        const hit = skillsMatch(theirGoal, myOffer);
        if (hit && hit.score >= 10) {
          score += hit.score;
          iCanTeachThem.push({
            _id: myOffer._id,
            title: myOffer.title,
            level: myOffer.level,
            category: myOffer.categoryId ? myOffer.categoryId.name : '',
            partnerGoal: theirGoal.title,
          });
          const msg = `Wants to learn ${theirGoal.title} (you offer: ${myOffer.title})`;
          if (!seenReasons.has(msg)) {
            seenReasons.add(msg);
            reasons.push(msg);
          }
        }
      }
    }

    // Deduplicate skill lists by ID
    const uniqueTeach = Array.from(new Map(theyCanTeachMe.map((s) => [String(s._id), s])).values());
    const uniqueLearn = Array.from(new Map(iCanTeachThem.map((s) => [String(s._id), s])).values());

    if (uniqueTeach.length === 0 && uniqueLearn.length === 0) continue;

    const isReciprocal = uniqueTeach.length > 0 && uniqueLearn.length > 0;
    if (isReciprocal) {
      score += 30;
      reasons.unshift('Reciprocal exchange: you can teach each other directly!');
    }

    // Small cap and clean percentage indicator (deterministic)
    const normalizedScore = Math.min(99, Math.round(score));

    results.push({
      partner: owner.toPublicProfile(),
      score: normalizedScore,
      isReciprocal,
      reasons: reasons.slice(0, 4),
      theyCanTeachMe: uniqueTeach.slice(0, 4),
      iCanTeachThem: uniqueLearn.slice(0, 4),
    });
  }

  // Deterministic tie-breaking by score desc, reciprocal desc, name asc
  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.isReciprocal !== a.isReciprocal) return b.isReciprocal ? 1 : -1;
    return a.partner.name.localeCompare(b.partner.name);
  });

  return results.slice(0, limit);
}

module.exports = { findMatchesForUser, skillsMatch };
