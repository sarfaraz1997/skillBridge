const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { authenticate } = require('../middleware/auth');
const { validateBody, validateObjectIdParam } = require('../middleware/validate');
const { createReviewSchema } = require('../utils/validationSchemas');

router.get('/user/:userId', validateObjectIdParam('userId'), reviewController.listReviewsForUser);
router.post('/', authenticate, validateBody(createReviewSchema), reviewController.createReview);

module.exports = router;
