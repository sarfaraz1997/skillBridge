process.env.NODE_ENV = 'test';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/app');
const User = require('../src/models/User');
const Category = require('../src/models/Category');
const Skill = require('../src/models/Skill');
const Notification = require('../src/models/Notification');
const { seedDatabase } = require('../src/services/seedService');

let mongod;
let aliceToken;
let bobToken;
let charlieToken;
let adminToken;
let aliceId;
let bobId;
let categoryId;
let bobTeachSkillId;
let aliceTeachSkillId;
let exchangeId;
let conversationId;
let projectId;

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri('skillbridge_test'));
  await seedDatabase({ force: true });

  const cat = await Category.findOne({ isActive: true });
  categoryId = String(cat._id);

  // Sign in seeded admin
  const adminRes = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'admin@skillbridge.demo', password: 'AdminBridge123!' });
  assert.equal(adminRes.status, 200);
  adminToken = adminRes.body.data.token;
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('FR-01 & FR-02: Registration, Authentication & Session Security', () => {
  it('rejects weak password and invalid email with field-level errors', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: 'weak' });
    assert.equal(res.status, 400);
    assert.equal(res.body.code, 'VALIDATION_ERROR');
    assert.ok(Array.isArray(res.body.details) && res.body.details.length >= 2);
  });

  it('registers Alice, Bob, and Charlie securely without exposing passwordHash', async () => {
    const aliceRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Alice Tester', email: 'alice@test.edu', password: 'Password123' });
    assert.equal(aliceRes.status, 201);
    assert.equal(aliceRes.body.data.user.passwordHash, undefined);
    aliceToken = aliceRes.body.data.token;
    aliceId = aliceRes.body.data.user._id;

    const dbUser = await User.findById(aliceId).select('+passwordHash');
    assert.notEqual(dbUser.passwordHash, 'Password123');
    assert.ok(dbUser.passwordHash.startsWith('$2'));

    const bobRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Bob Tester', email: 'bob@test.edu', password: 'Password123' });
    assert.equal(bobRes.status, 201);
    bobToken = bobRes.body.data.token;
    bobId = bobRes.body.data.user._id;

    const charlieRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Charlie Outsider', email: 'charlie@test.edu', password: 'Password123' });
    assert.equal(charlieRes.status, 201);
    charlieToken = charlieRes.body.data.token;
  });

  it('rejects duplicate email registration (FR-01.3)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Alice Clone', email: 'ALICE@test.edu', password: 'Password123' });
    assert.equal(res.status, 409);
  });

  it('returns generic error for invalid login credentials (FR-02.2)', async () => {
    const wrongPass = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'alice@test.edu', password: 'WrongPassword99' });
    const wrongEmail = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@test.edu', password: 'WrongPassword99' });
    assert.equal(wrongPass.status, 401);
    assert.equal(wrongEmail.status, 401);
    assert.equal(wrongPass.body.message, wrongEmail.body.message);
  });

  it('rejects unauthenticated access to protected endpoints with 401 (FR-02.5)', async () => {
    const res = await request(app).get('/api/v1/exchanges');
    assert.equal(res.status, 401);
  });

  it('invalidates session token on logout and allows re-login (FR-02.4)', async () => {
    const tempLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'charlie@test.edu', password: 'Password123' });
    const tok = tempLogin.body.data.token;

    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${tok}`);
    assert.equal(logoutRes.status, 200);

    const revoked = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${tok}`);
    assert.equal(revoked.status, 401);

    // Refresh charlieToken for subsequent tests
    const reLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'charlie@test.edu', password: 'Password123' });
    charlieToken = reLogin.body.data.token;
  });
});

describe('FR-03 & FR-04: Profiles, Privacy & Skills Ownership', () => {
  it('hides private email on public profile by default (SRS 7.3)', async () => {
    const res = await request(app).get(`/api/v1/users/${aliceId}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.user.email, undefined);
  });

  it('creates reciprocal teach/learn skills for Alice and Bob', async () => {
    const aTeach = await request(app)
      .post('/api/v1/skills')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ title: 'TypeScript Mastery', categoryId, kind: 'teach', level: 'advanced', tags: ['typescript', 'js'] });
    assert.equal(aTeach.status, 201);
    aliceTeachSkillId = aTeach.body.data.skill._id;

    const aLearn = await request(app)
      .post('/api/v1/skills')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ title: 'Docker Containers', categoryId, kind: 'learn', level: 'beginner', tags: ['docker'] });
    assert.equal(aLearn.status, 201);

    const bTeach = await request(app)
      .post('/api/v1/skills')
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ title: 'Docker Containers', categoryId, kind: 'teach', level: 'advanced', tags: ['docker', 'devops'] });
    assert.equal(bTeach.status, 201);
    bobTeachSkillId = bTeach.body.data.skill._id;

    const bLearn = await request(app)
      .post('/api/v1/skills')
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ title: 'TypeScript Mastery', categoryId, kind: 'learn', level: 'beginner', tags: ['typescript'] });
    assert.equal(bLearn.status, 201);
  });

  it('prevents Bob from editing Alice skill listing (403 ownership check)', async () => {
    const res = await request(app)
      .patch(`/api/v1/skills/${aliceTeachSkillId}`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ title: 'Hijacked Skill' });
    assert.equal(res.status, 403);
  });

  it('handles special regex characters safely in marketplace search (FR-06.6)', async () => {
    const res = await request(app).get('/api/v1/skills?q=.*+?%5E%24%7B%7D()%7C%5B%5D');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.skills.length, 0);
  });

  it('excludes inactive skills from marketplace discovery (FR-05.5)', async () => {
    const hidden = await Skill.create({
      userId: aliceId,
      title: 'Secret Inactive Course',
      categoryId,
      kind: 'teach',
      level: 'beginner',
      isActive: false,
    });
    const res = await request(app).get('/api/v1/skills?q=Secret%20Inactive');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.skills.length, 0);
    await hidden.deleteOne();
  });
});

describe('FR-07: Deterministic Reciprocal Skill Matching', () => {
  it('ranks Bob as a reciprocal match for Alice with clear reasons', async () => {
    const res = await request(app)
      .get('/api/v1/matches')
      .set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(res.status, 200);
    const bobMatch = res.body.data.matches.find((m) => String(m.partner._id) === String(bobId));
    assert.ok(bobMatch, 'Expected Bob to appear in Alice matches');
    assert.equal(bobMatch.isReciprocal, true);
    assert.ok(bobMatch.reasons.some((r) => r.includes('Reciprocal')));
  });
});

describe('FR-08, FR-09, FR-11 & FR-12: Exchanges, Messaging, Reviews & Notifications', () => {
  it('creates an exchange request and prevents duplicates (FR-08.4)', async () => {
    const createRes = await request(app)
      .post('/api/v1/exchanges')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        skillId: bobTeachSkillId,
        offeredSkillId: aliceTeachSkillId,
        message: 'Hi Bob, want to trade TypeScript for Docker?',
      });
    assert.equal(createRes.status, 201);
    exchangeId = createRes.body.data.exchange._id;

    const dupRes = await request(app)
      .post('/api/v1/exchanges')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ skillId: bobTeachSkillId });
    assert.equal(dupRes.status, 409);
  });

  it('forbids requester from accepting their own request (FR-08.2)', async () => {
    const res = await request(app)
      .patch(`/api/v1/exchanges/${exchangeId}/accept`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({});
    assert.equal(res.status, 403);
  });

  it('allows Bob to accept, opening a private conversation', async () => {
    const res = await request(app)
      .patch(`/api/v1/exchanges/${exchangeId}/accept`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ note: 'Let us start this weekend!' });
    assert.equal(res.status, 200);
    conversationId = res.body.data.conversationId;
    assert.ok(conversationId);
  });

  it('allows participants to message and blocks non-participant Charlie with 403 (FR-09.4)', async () => {
    const secretText = 'CONFIDENTIAL_STUDY_LINK_XYZ';
    const sendRes = await request(app)
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ body: secretText });
    assert.equal(sendRes.status, 201);

    // FR-12.6: Notification must NOT leak private message body
    const notif = await Notification.findOne({ userId: bobId, type: 'new_message' }).sort({ createdAt: -1 });
    assert.ok(notif);
    assert.ok(!notif.body.includes(secretText), 'Notification must not leak private message content');

    const outsiderRead = await request(app)
      .get(`/api/v1/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${charlieToken}`);
    assert.equal(outsiderRead.status, 403);
  });

  it('rejects review before completion, allows after completion, prevents duplicates (FR-11)', async () => {
    const earlyRev = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ exchangeId, rating: 5, comment: 'Too early' });
    assert.equal(earlyRev.status, 400);

    const completeRes = await request(app)
      .patch(`/api/v1/exchanges/${exchangeId}/complete`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({});
    assert.equal(completeRes.status, 200);

    const outsiderRev = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${charlieToken}`)
      .send({ exchangeId, rating: 1, comment: 'I was not in this exchange' });
    assert.equal(outsiderRev.status, 403);

    const rev1 = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ exchangeId, rating: 5, comment: 'Awesome Docker mentor!' });
    assert.equal(rev1.status, 201);

    const revDup = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ exchangeId, rating: 4, comment: 'Duplicate review attempt' });
    assert.equal(revDup.status, 409);
  });
});

describe('FR-10: Project Collaboration', () => {
  it('creates project, invites Bob, and accepts invitation', async () => {
    const createRes = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'Docker TypeScript Starter',
        description: 'Building a reusable containerized TypeScript API template together.',
        categoryId,
        milestones: [{ title: 'Write Dockerfile' }, { title: 'Add Express health endpoint' }],
      });
    assert.equal(createRes.status, 201);
    projectId = createRes.body.data.project._id;

    const inviteRes = await request(app)
      .post(`/api/v1/projects/${projectId}/invite`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ userId: bobId });
    assert.equal(inviteRes.status, 201);

    const acceptRes = await request(app)
      .patch(`/api/v1/projects/${projectId}/invitation`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ decision: 'accept' });
    assert.equal(acceptRes.status, 200);
  });
});

describe('FR-13 & FR-14: RBAC Administration, Reporting & Moderation', () => {
  it('forbids regular member from accessing admin routes (403)', async () => {
    const res = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(res.status, 403);
  });

  it('allows member to submit report and admin to resolve it with audit log', async () => {
    const repRes = await request(app)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        targetType: 'skill',
        targetId: bobTeachSkillId,
        reason: 'other',
        details: 'Integration test report',
      });
    assert.equal(repRes.status, 201);
    const reportId = repRes.body.data.report._id;

    const adminStats = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminStats.status, 200);
    assert.ok(adminStats.body.data.overview.totalUsers >= 3);

    const resolveRes = await request(app)
      .patch(`/api/v1/admin/reports/${reportId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'dismissed', moderationAction: 'none', resolutionNote: 'Verified test case' });
    assert.equal(resolveRes.status, 200);

    const auditRes = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(auditRes.status, 200);
    assert.ok(auditRes.body.data.logs.some((l) => l.action === 'REPORT_DISMISSED'));
  });
});
