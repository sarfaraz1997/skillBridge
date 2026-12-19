const express = require('express');
const router = express.Router();
const conversationController = require('../controllers/conversationController');
const { authenticate } = require('../middleware/auth');
const { validateBody, validateObjectIdParam } = require('../middleware/validate');
const { sendMessageSchema } = require('../utils/validationSchemas');

router.use(authenticate);

router.get('/', conversationController.listConversations);
router.get('/:id/messages', validateObjectIdParam('id'), conversationController.getConversationMessages);
router.post('/:id/messages', validateObjectIdParam('id'), validateBody(sendMessageSchema), conversationController.sendMessage);

module.exports = router;
