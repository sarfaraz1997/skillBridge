const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { escapeRegex, sanitizeObject, slugify, normalizeTokenSet } = require('../src/utils/sanitize');
const { skillsMatch } = require('../src/services/matchingService');
const {
  registerSchema,
  skillSchema,
  createReviewSchema,
  sendMessageSchema,
  suspendUserSchema,
} = require('../src/utils/validationSchemas');

describe('Security & Sanitization Utilities', () => {
  it('escapes regex metacharacters so search input is treated as literal data (FR-06.6)', () => {
    assert.equal(escapeRegex('c++ (pro)*?'), 'c\\+\\+ \\(pro\\)\\*\\?');
    assert.equal(escapeRegex('node.js'), 'node\\.js');
  });

  it('strips MongoDB operator keys ($) and dotted keys recursively', () => {
    const dirty = {
      email: 'alice@example.com',
      $gt: '',
      nested: { 'role.admin': true, safeKey: 'ok' },
    };
    assert.deepEqual(sanitizeObject(dirty), {
      email: 'alice@example.com',
      nested: { safeKey: 'ok' },
    });
  });

  it('slugifies category names cleanly', () => {
    assert.equal(slugify('Design & UX Systems!'), 'design-ux-systems');
  });

  it('normalizes skill tokens and removes stop words', () => {
    const tokens = normalizeTokenSet('Learn React.js Basics for your Project');
    assert.ok(tokens.has('react.js'));
    assert.ok(tokens.has('project'));
    assert.ok(!tokens.has('learn'));
    assert.ok(!tokens.has('the'));
  });
});

describe('Deterministic Matching Scorer (FR-07.6)', () => {
  it('scores exact matches highest', () => {
    const result = skillsMatch(
      { title: 'React.js Fundamentals', categoryId: { _id: '1', name: 'Dev' }, tags: ['react'] },
      { title: 'React.js Fundamentals', categoryId: { _id: '1', name: 'Dev' }, tags: ['react'] }
    );
    assert.equal(result.exact, true);
    assert.ok(result.score >= 30);
  });

  it('scores same-category fallback deterministically', () => {
    const result = skillsMatch(
      { title: 'Rust Systems', categoryId: { _id: '1', name: 'Dev' }, tags: [] },
      { title: 'Elixir Phoenix', categoryId: { _id: '1', name: 'Dev' }, tags: [] }
    );
    assert.equal(result.exact, false);
    assert.equal(result.score, 8);
    assert.match(result.reason, /Dev/);
  });

  it('returns null when unrelated across different categories', () => {
    const result = skillsMatch(
      { title: 'Acoustic Guitar', categoryId: { _id: '2', name: 'Music' }, tags: ['guitar'] },
      { title: 'SQL Databases', categoryId: { _id: '1', name: 'Data' }, tags: ['sql'] }
    );
    assert.equal(result, null);
  });
});

describe('Zod Validation Schemas (FR-01, FR-04, FR-09, FR-11, FR-13)', () => {
  it('validates registration fields and normalizes email', () => {
    assert.equal(registerSchema.safeParse({ name: 'A', email: 'bad', password: '123' }).success, false);
    const ok = registerSchema.safeParse({ name: 'Alice Smith', email: 'ALICE@edu.org', password: 'Password123' });
    assert.equal(ok.success, true);
    assert.equal(ok.data.email, 'alice@edu.org');
  });

  it('rejects empty skill titles or ratings outside 1-5', () => {
    assert.equal(skillSchema.safeParse({ title: '', categoryId: '507f1f77bcf86cd799439011', kind: 'teach' }).success, false);
    assert.equal(createReviewSchema.safeParse({ exchangeId: '507f1f77bcf86cd799439011', rating: 6 }).success, false);
    assert.equal(createReviewSchema.safeParse({ exchangeId: '507f1f77bcf86cd799439011', rating: 5 }).success, true);
  });

  it('rejects empty messages and suspension without reason', () => {
    assert.equal(sendMessageSchema.safeParse({ body: '   ' }).success, false);
    assert.equal(suspendUserSchema.safeParse({ status: 'suspended', reason: '' }).success, false);
  });
});
