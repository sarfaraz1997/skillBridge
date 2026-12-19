const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Category = require('../models/Category');
const Skill = require('../models/Skill');
const ExchangeRequest = require('../models/ExchangeRequest');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Project = require('../models/Project');
const ProjectMember = require('../models/ProjectMember');
const Review = require('../models/Review');
const Notification = require('../models/Notification');
const Report = require('../models/Report');
const AuditLog = require('../models/AuditLog');
const { slugify } = require('../utils/sanitize');

async function seedDatabase({ force = false } = {}) {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !force) {
    return { seeded: false, reason: 'Database already populated' };
  }

  if (force) {
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Skill.deleteMany({}),
      ExchangeRequest.deleteMany({}),
      Conversation.deleteMany({}),
      Message.deleteMany({}),
      Project.deleteMany({}),
      ProjectMember.deleteMany({}),
      Review.deleteMany({}),
      Notification.deleteMany({}),
      Report.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);
  }

  // 1. Seed Categories
  const categoryData = [
    { name: 'Software Development', description: 'Web, mobile, backend APIs, databases, and software engineering.', icon: 'code' },
    { name: 'Design & UX', description: 'UI/UX design, Figma prototyping, typography, and graphic design.', icon: 'palette' },
    { name: 'Languages', description: 'Conversational practice, grammar, pronunciation, and translation.', icon: 'globe' },
    { name: 'Data & AI', description: 'Data analysis, Python, SQL, statistics, and machine learning basics.', icon: 'chart' },
    { name: 'Music & Audio', description: 'Instruments, music theory, songwriting, and audio production.', icon: 'music' },
    { name: 'Writing & Communication', description: 'Technical writing, public speaking, editing, and storytelling.', icon: 'pen' },
    { name: 'Business & Productivity', description: 'Project planning, spreadsheets, presentations, and career prep.', icon: 'briefcase' },
    { name: 'Photography & Video', description: 'Composition, lighting, video editing, and visual storytelling.', icon: 'camera' },
  ];

  const categories = {};
  for (const cat of categoryData) {
    const doc = await Category.create({ ...cat, slug: slugify(cat.name), isActive: true });
    categories[cat.name] = doc;
  }

  // 2. Seed Users (passwords securely hashed with bcrypt)
  const memberHash = await bcrypt.hash('SkillBridge123!', 10);
  const adminHash = await bcrypt.hash('AdminBridge123!', 10);

  const usersSpec = [
    {
      name: 'Ayesha Khan',
      email: 'ayesha@skillbridge.demo',
      passwordHash: memberHash,
      role: 'member',
      bio: 'Full-stack JavaScript developer helping peers build clean React & Node.js applications. Currently eager to improve my Spanish and UI design eye.',
      country: 'Pakistan',
      city: 'Lahore',
      timeZone: 'Asia/Karachi',
      isEmailVerified: true,
      privacySettings: { showBio: true, showCountry: true, showCity: true, showTimeZone: true, showEmail: false },
    },
    {
      name: 'Mateo Rivera',
      email: 'mateo@skillbridge.demo',
      passwordHash: memberHash,
      role: 'member',
      bio: 'Product designer and native Spanish speaker based in Madrid. I enjoy teaching Figma systems and conversational Spanish in exchange for coding mentorship.',
      country: 'Spain',
      city: 'Madrid',
      timeZone: 'Europe/Madrid',
      isEmailVerified: true,
      privacySettings: { showBio: true, showCountry: true, showCity: false, showTimeZone: true, showEmail: false },
    },
    {
      name: 'Hana Sato',
      email: 'hana@skillbridge.demo',
      passwordHash: memberHash,
      role: 'member',
      bio: 'Data analyst working with Python, SQL, and visualization dashboards. Looking to practice public speaking and learn acoustic guitar basics.',
      country: 'Japan',
      city: 'Osaka',
      timeZone: 'Asia/Tokyo',
      isEmailVerified: true,
      privacySettings: { showBio: true, showCountry: true, showCity: true, showTimeZone: true, showEmail: false },
    },
    {
      name: 'Lucas Bennett',
      email: 'lucas@skillbridge.demo',
      passwordHash: memberHash,
      role: 'member',
      bio: 'Indie guitarist and technical writer passionate about clear documentation and storytelling. Hoping to learn Python data analysis and photography.',
      country: 'Canada',
      city: 'Toronto',
      timeZone: 'America/Toronto',
      isEmailVerified: true,
      privacySettings: { showBio: true, showCountry: true, showCity: false, showTimeZone: true, showEmail: false },
    },
    {
      name: 'Amira Osei',
      email: 'amira@skillbridge.demo',
      passwordHash: memberHash,
      role: 'member',
      bio: 'Visual storyteller and portrait photographer teaching Lightroom editing, framing, and mobile videography. Interested in React and UX research.',
      country: 'Ghana',
      city: 'Accra',
      timeZone: 'Africa/Accra',
      isEmailVerified: true,
      privacySettings: { showBio: true, showCountry: true, showCity: true, showTimeZone: true, showEmail: false },
    },
    {
      name: 'Daniel Nowak',
      email: 'daniel@skillbridge.demo',
      passwordHash: memberHash,
      role: 'member',
      bio: 'Database engineer specializing in MongoDB, Express REST APIs, and Excel automation. Excited to practice conversational Japanese and design fundamentals.',
      country: 'Poland',
      city: 'Krakow',
      timeZone: 'Europe/Warsaw',
      isEmailVerified: true,
      privacySettings: { showBio: true, showCountry: true, showCity: false, showTimeZone: true, showEmail: false },
    },
    {
      name: 'SkillBridge Admin',
      email: 'admin@skillbridge.demo',
      passwordHash: adminHash,
      role: 'admin',
      bio: 'Platform administrator ensuring a safe, respectful, and high-trust learning exchange community.',
      country: 'United Kingdom',
      city: 'London',
      timeZone: 'Europe/London',
      isEmailVerified: true,
      privacySettings: { showBio: true, showCountry: false, showCity: false, showTimeZone: true, showEmail: false },
    },
  ];

  const users = {};
  const monthsAgo = (m) => {
    const d = new Date();
    d.setMonth(d.getMonth() - m);
    return d;
  };

  for (let i = 0; i < usersSpec.length; i += 1) {
    const u = await User.create({
      ...usersSpec[i],
      createdAt: monthsAgo(Math.max(0, 5 - (i % 5))),
    });
    users[u.email] = u;
  }

  const ayesha = users['ayesha@skillbridge.demo'];
  const mateo = users['mateo@skillbridge.demo'];
  const hana = users['hana@skillbridge.demo'];
  const lucas = users['lucas@skillbridge.demo'];
  const amira = users['amira@skillbridge.demo'];
  const daniel = users['daniel@skillbridge.demo'];
  const admin = users['admin@skillbridge.demo'];

  // 3. Seed Skills (Teach offers & Learn goals with strong reciprocal overlaps!)
  const skillSpecs = [
    // Ayesha
    { userId: ayesha._id, title: 'React.js Fundamentals', categoryId: categories['Software Development']._id, kind: 'teach', level: 'advanced', description: 'Components, hooks, routing, state management, and clean architecture for real projects.', tags: ['react', 'javascript', 'frontend'] },
    { userId: ayesha._id, title: 'Node.js & Express APIs', categoryId: categories['Software Development']._id, kind: 'teach', level: 'intermediate', description: 'Designing RESTful JSON APIs with validation, authentication, and MongoDB.', tags: ['node', 'express', 'api'] },
    { userId: ayesha._id, title: 'UI/UX Design in Figma', categoryId: categories['Design & UX']._id, kind: 'learn', level: 'beginner', description: 'Want to design clean wireframes and responsive interfaces before coding.', tags: ['figma', 'ui', 'ux'] },
    { userId: ayesha._id, title: 'Conversational Spanish', categoryId: categories['Languages']._id, kind: 'learn', level: 'beginner', description: 'Looking for weekly 30-minute speaking practice sessions.', tags: ['spanish', 'speaking'] },

    // Mateo (Strong reciprocal match with Ayesha!)
    { userId: mateo._id, title: 'UI/UX Design in Figma', categoryId: categories['Design & UX']._id, kind: 'teach', level: 'advanced', description: 'Auto-layout, design tokens, accessible typography, and interactive prototypes.', tags: ['figma', 'ui', 'ux', 'design'] },
    { userId: mateo._id, title: 'Conversational Spanish', categoryId: categories['Languages']._id, kind: 'teach', level: 'advanced', description: 'Natural everyday Spanish for travel, study, and professional settings.', tags: ['spanish', 'speaking', 'language'] },
    { userId: mateo._id, title: 'React.js Fundamentals', categoryId: categories['Software Development']._id, kind: 'learn', level: 'beginner', description: 'As a designer, I want to prototype directly in React.', tags: ['react', 'frontend'] },

    // Hana
    { userId: hana._id, title: 'Python for Data Analysis', categoryId: categories['Data & AI']._id, kind: 'teach', level: 'advanced', description: 'Pandas, NumPy, cleaning real datasets, and reproducible notebooks.', tags: ['python', 'data', 'pandas'] },
    { userId: hana._id, title: 'SQL & Relational Databases', categoryId: categories['Data & AI']._id, kind: 'teach', level: 'intermediate', description: 'Joins, aggregations, window functions, and query optimization.', tags: ['sql', 'database', 'analytics'] },
    { userId: hana._id, title: 'Conversational Japanese', categoryId: categories['Languages']._id, kind: 'teach', level: 'advanced', description: 'Friendly JLPT N5-N3 conversation practice and cultural tips.', tags: ['japanese', 'speaking'] },
    { userId: hana._id, title: 'Acoustic Guitar Basics', categoryId: categories['Music & Audio']._id, kind: 'learn', level: 'beginner', description: 'Open chords, strumming rhythms, and learning my first songs.', tags: ['guitar', 'music'] },
    { userId: hana._id, title: 'Public Speaking', categoryId: categories['Writing & Communication']._id, kind: 'learn', level: 'beginner', description: 'Structuring concise technical talks with confidence.', tags: ['speaking', 'presentations'] },

    // Lucas (Reciprocal with Hana!)
    { userId: lucas._id, title: 'Acoustic Guitar Basics', categoryId: categories['Music & Audio']._id, kind: 'teach', level: 'advanced', description: 'Fingerstyle fundamentals, chord transitions, and songwriting patterns.', tags: ['guitar', 'chords', 'music'] },
    { userId: lucas._id, title: 'Technical Writing & Documentation', categoryId: categories['Writing & Communication']._id, kind: 'teach', level: 'advanced', description: 'READMEs, API references, SRS documents, and clear editing techniques.', tags: ['writing', 'documentation', 'srs'] },
    { userId: lucas._id, title: 'Python for Data Analysis', categoryId: categories['Data & AI']._id, kind: 'learn', level: 'beginner', description: 'Want to analyze survey data and automate CSV reports.', tags: ['python', 'data'] },
    { userId: lucas._id, title: 'Portrait Photography', categoryId: categories['Photography & Video']._id, kind: 'learn', level: 'beginner', description: 'Natural light composition and color grading basics.', tags: ['photography', 'lightroom'] },

    // Amira
    { userId: amira._id, title: 'Portrait Photography', categoryId: categories['Photography & Video']._id, kind: 'teach', level: 'advanced', description: 'Framing, natural lighting, Lightroom presets, and visual storytelling.', tags: ['photography', 'lightroom', 'portraits'] },
    { userId: amira._id, title: 'Short-Form Video Editing', categoryId: categories['Photography & Video']._id, kind: 'teach', level: 'intermediate', description: 'Pacing, color balance, captions, and sound design for tutorials.', tags: ['video', 'editing'] },
    { userId: amira._id, title: 'React.js Fundamentals', categoryId: categories['Software Development']._id, kind: 'learn', level: 'beginner', description: 'Building my own interactive photography portfolio site.', tags: ['react', 'portfolio'] },

    // Daniel
    { userId: daniel._id, title: 'MongoDB Schema Design', categoryId: categories['Software Development']._id, kind: 'teach', level: 'advanced', description: 'Indexing, aggregation pipelines, data modeling, and performance tuning.', tags: ['mongodb', 'database', 'nosql'] },
    { userId: daniel._id, title: 'Excel & Spreadsheet Automation', categoryId: categories['Business & Productivity']._id, kind: 'teach', level: 'advanced', description: 'Pivot tables, dynamic formulas, dashboards, and clean reporting.', tags: ['excel', 'spreadsheets', 'productivity'] },
    { userId: daniel._id, title: 'Conversational Japanese', categoryId: categories['Languages']._id, kind: 'learn', level: 'beginner', description: 'Preparing for an upcoming trip to Kyoto and Osaka.', tags: ['japanese', 'travel'] },
  ];

  const createdSkills = [];
  for (const s of skillSpecs) {
    createdSkills.push(await Skill.create({ ...s, isActive: true, moderationStatus: 'visible' }));
  }

  const findSkill = (ownerId, title) =>
    createdSkills.find((s) => String(s.userId) === String(ownerId) && s.title === title);

  // 4. Seed Exchanges & Conversations
  const ex1 = await ExchangeRequest.create({
    requesterId: ayesha._id,
    recipientId: mateo._id,
    skillId: findSkill(mateo._id, 'UI/UX Design in Figma')._id,
    offeredSkillId: findSkill(ayesha._id, 'React.js Fundamentals')._id,
    message: 'Hi Mateo! I would love to trade React hooks lessons for a Figma component systems walkthrough.',
    status: 'accepted',
    statusHistory: [
      { status: 'pending', changedBy: ayesha._id, note: 'Initial request sent', changedAt: new Date(Date.now() - 86400000 * 5) },
      { status: 'accepted', changedBy: mateo._id, note: 'Excited to collaborate!', changedAt: new Date(Date.now() - 86400000 * 4) },
    ],
  });

  const conv1 = await Conversation.create({
    exchangeId: ex1._id,
    participants: [ayesha._id, mateo._id],
    lastMessageAt: new Date(Date.now() - 3600000 * 3),
    lastMessagePreview: 'Saturday at 14:00 UTC works great for me! I will share my Figma file.',
  });
  ex1.conversationId = conv1._id;
  await ex1.save();

  await Message.insertMany([
    {
      conversationId: conv1._id,
      senderId: mateo._id,
      body: 'Hey Ayesha! Thanks for reaching out. Would Saturday afternoon work for our first Figma + React session?',
      readAt: new Date(Date.now() - 3600000 * 10),
      createdAt: new Date(Date.now() - 3600000 * 12),
    },
    {
      conversationId: conv1._id,
      senderId: ayesha._id,
      body: 'Hi Mateo! Yes, Saturday works nicely. I prepared a small React starter repo we can style together.',
      readAt: new Date(Date.now() - 3600000 * 5),
      createdAt: new Date(Date.now() - 3600000 * 6),
    },
    {
      conversationId: conv1._id,
      senderId: mateo._id,
      body: 'Saturday at 14:00 UTC works great for me! I will share my Figma file.',
      readAt: null,
      createdAt: new Date(Date.now() - 3600000 * 3),
    },
  ]);

  // Completed exchange + reviews
  const ex2 = await ExchangeRequest.create({
    requesterId: hana._id,
    recipientId: lucas._id,
    skillId: findSkill(lucas._id, 'Acoustic Guitar Basics')._id,
    offeredSkillId: findSkill(hana._id, 'Python for Data Analysis')._id,
    message: 'Hi Lucas, happy to walk through Pandas basics in exchange for learning my first guitar chords!',
    status: 'completed',
    completionConfirmedBy: [hana._id, lucas._id],
    completedAt: new Date(Date.now() - 86400000 * 2),
    statusHistory: [
      { status: 'pending', changedBy: hana._id, note: 'Exchange proposed', changedAt: new Date(Date.now() - 86400000 * 20) },
      { status: 'accepted', changedBy: lucas._id, note: 'Sounds awesome!', changedAt: new Date(Date.now() - 86400000 * 19) },
      { status: 'completed', changedBy: hana._id, note: 'Both sessions finished and went great.', changedAt: new Date(Date.now() - 86400000 * 2) },
    ],
  });

  await Review.insertMany([
    {
      exchangeId: ex2._id,
      reviewerId: hana._id,
      revieweeId: lucas._id,
      rating: 5,
      comment: 'Lucas is a super patient guitar teacher! I can finally play smooth transitions between G, C, and D chords.',
    },
    {
      exchangeId: ex2._id,
      reviewerId: lucas._id,
      revieweeId: hana._id,
      rating: 5,
      comment: 'Hana made Pandas DataFrames click immediately with practical examples. Highly recommended learning partner!',
    },
  ]);

  // Pending request for Ayesha to respond to
  const ex3 = await ExchangeRequest.create({
    requesterId: amira._id,
    recipientId: ayesha._id,
    skillId: findSkill(ayesha._id, 'React.js Fundamentals')._id,
    offeredSkillId: findSkill(amira._id, 'Portrait Photography')._id,
    message: 'Hi Ayesha! I would love help setting up a clean React gallery for my photography portfolio. Happy to teach Lightroom & lighting tips in return!',
    status: 'pending',
    statusHistory: [
      { status: 'pending', changedBy: amira._id, note: 'Request created', changedAt: new Date(Date.now() - 86400000 * 1) },
    ],
  });

  // 5. Seed Collaborative Projects
  const proj1 = await Project.create({
    ownerId: ayesha._id,
    title: 'Accessible Design System & React Kit',
    description: 'Building an open, WCAG-friendly library of UI components pairing Figma design tokens with React implementation.',
    categoryId: categories['Design & UX']._id,
    status: 'active',
    progress: 60,
    milestones: [
      { title: 'Define typography and contrast color tokens', isCompleted: true, completedAt: new Date(Date.now() - 86400000 * 6) },
      { title: 'Create Figma component library', isCompleted: true, completedAt: new Date(Date.now() - 86400000 * 3) },
      { title: 'Implement Button, Modal, and FormField in React', isCompleted: true, completedAt: new Date(Date.now() - 86400000 * 1) },
      { title: 'Keyboard focus and accessibility audit', isCompleted: false },
      { title: 'Publish project documentation', isCompleted: false },
    ],
    activityLog: [
      { actorId: ayesha._id, action: 'Created project "Accessible Design System & React Kit"' },
      { actorId: mateo._id, action: 'Joined project as collaborator' },
      { actorId: ayesha._id, action: 'Updated progress to 60%' },
    ],
  });

  await ProjectMember.insertMany([
    { projectId: proj1._id, userId: ayesha._id, role: 'owner', invitationStatus: 'accepted' },
    { projectId: proj1._id, userId: mateo._id, role: 'collaborator', invitationStatus: 'accepted', invitedBy: ayesha._id },
    { projectId: proj1._id, userId: amira._id, role: 'collaborator', invitationStatus: 'pending', invitedBy: ayesha._id },
  ]);

  const proj2 = await Project.create({
    ownerId: hana._id,
    title: 'Open Study Data Dashboard',
    description: 'Collaborative project turning public educational CSV data into interactive visual stories with Python and clear writeups.',
    categoryId: categories['Data & AI']._id,
    status: 'planning',
    progress: 25,
    milestones: [
      { title: 'Select clean open dataset', isCompleted: true, completedAt: new Date(Date.now() - 86400000 * 2) },
      { title: 'Exploratory analysis notebook in Python', isCompleted: false },
      { title: 'Draft visual narrative and README', isCompleted: false },
    ],
    activityLog: [
      { actorId: hana._id, action: 'Created project "Open Study Data Dashboard"' },
      { actorId: lucas._id, action: 'Joined project as collaborator' },
    ],
  });

  await ProjectMember.insertMany([
    { projectId: proj2._id, userId: hana._id, role: 'owner', invitationStatus: 'accepted' },
    { projectId: proj2._id, userId: lucas._id, role: 'collaborator', invitationStatus: 'accepted', invitedBy: hana._id },
    { projectId: proj2._id, userId: ayesha._id, role: 'collaborator', invitationStatus: 'pending', invitedBy: hana._id },
  ]);

  // 6. Seed Notifications
  await Notification.insertMany([
    {
      userId: ayesha._id,
      type: 'exchange_request',
      title: 'New Exchange Request',
      body: 'Amira Osei requested an exchange for "React.js Fundamentals".',
      referenceType: 'exchange',
      referenceId: ex3._id,
    },
    {
      userId: ayesha._id,
      type: 'new_message',
      title: 'New Message',
      body: 'You received a new message from Mateo Rivera in your exchange conversation.', // FR-12.6: no private content exposed!
      referenceType: 'conversation',
      referenceId: conv1._id,
    },
    {
      userId: ayesha._id,
      type: 'project_invitation',
      title: 'Project Invitation',
      body: 'Hana Sato invited you to join "Open Study Data Dashboard".',
      referenceType: 'project',
      referenceId: proj2._id,
    },
    {
      userId: mateo._id,
      type: 'exchange_accepted',
      title: 'Exchange Active',
      body: 'Your exchange with Ayesha Khan is active. You can now message each other.',
      referenceType: 'exchange',
      referenceId: ex1._id,
      readAt: new Date(),
    },
  ]);

  // 7. Seed a Sample Report & Audit Log for Admin Moderation Demo
  await Report.create({
    reporterId: lucas._id,
    targetType: 'skill',
    targetId: findSkill(daniel._id, 'Excel & Spreadsheet Automation')._id,
    reason: 'misleading_info',
    details: 'Sample report for academic moderation workflow demonstration: please verify listing description clarity.',
    status: 'open',
  });

  await AuditLog.insertMany([
    {
      actorId: admin._id,
      action: 'CATEGORY_CREATED',
      targetType: 'category',
      targetId: categories['Software Development']._id,
      reason: 'Initial platform category setup',
    },
    {
      actorId: admin._id,
      action: 'PLATFORM_INITIALIZED',
      targetType: 'system',
      reason: 'Seeded initial academic demo records',
    },
  ]);

  return {
    seeded: true,
    counts: {
      users: Object.keys(users).length,
      categories: Object.keys(categories).length,
      skills: createdSkills.length,
      exchanges: 3,
      projects: 2,
      reviews: 2,
    },
  };
}

module.exports = { seedDatabase };
