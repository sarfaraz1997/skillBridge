const express = require('express');
const router = express.Router();
const matchController = require('../controllers/matchController');
const { authenticate } = require('../middleware/auth');

router.get('/', authenticate, matchController.getSuggestedMatches);

module.exports = router;
