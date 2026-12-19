const mongoose = require('mongoose');

/**
 * Escapes regex metacharacters so user search input is treated strictly as literal data (FR-06.6).
 */
function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Strips MongoDB operator keys ($..., keys with '.') recursively from request objects
 * to guard against NoSQL injection (SRS 7.2 / 8.4).
 */
function sanitizeObject(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObject(item));
  }
  const clean = {};
  for (const [key, value] of Object.entries(obj)) {
    if (key.startsWith('$') || key.includes('.')) continue;
    clean[key] = sanitizeObject(value);
  }
  return clean;
}

function isValidObjectId(id) {
  return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id);
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeTokenSet(text) {
  return new Set(
    String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s+#.]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 2 && !STOP_WORDS.has(t))
  );
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'into', 'your', 'about', 'learn',
  'learning', 'teach', 'teaching', 'skill', 'skills', 'basic', 'basics',
  'intro', 'introduction', 'how', 'course', 'practice', 'level', 'want',
]);

module.exports = {
  escapeRegex,
  sanitizeObject,
  isValidObjectId,
  slugify,
  normalizeTokenSet,
};
