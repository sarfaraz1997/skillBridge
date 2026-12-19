const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { authenticate } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { createReportSchema } = require('../utils/validationSchemas');

router.post('/', authenticate, validateBody(createReportSchema), reportController.createReport);

module.exports = router;
