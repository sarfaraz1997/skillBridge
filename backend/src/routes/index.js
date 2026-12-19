const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const categoryRoutes = require('./categoryRoutes');
const skillRoutes = require('./skillRoutes');
const matchRoutes = require('./matchRoutes');
const exchangeRoutes = require('./exchangeRoutes');
const conversationRoutes = require('./conversationRoutes');
const projectRoutes = require('./projectRoutes');
const reviewRoutes = require('./reviewRoutes');
const notificationRoutes = require('./notificationRoutes');
const reportRoutes = require('./reportRoutes');
const adminRoutes = require('./adminRoutes');

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    message: 'SkillBridge API is running',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/categories', categoryRoutes);
router.use('/skills', skillRoutes);
router.use('/matches', matchRoutes);
router.use('/exchanges', exchangeRoutes);
router.use('/conversations', conversationRoutes);
router.use('/projects', projectRoutes);
router.use('/reviews', reviewRoutes);
router.use('/notifications', notificationRoutes);
router.use('/reports', reportRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
