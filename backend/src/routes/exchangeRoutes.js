const express = require('express');
const router = express.Router();
const exchangeController = require('../controllers/exchangeController');
const { authenticate } = require('../middleware/auth');
const { validateBody, validateObjectIdParam } = require('../middleware/validate');
const { createExchangeSchema, exchangeActionNoteSchema } = require('../utils/validationSchemas');

router.use(authenticate);

router.get('/', exchangeController.listExchanges);
router.post('/', validateBody(createExchangeSchema), exchangeController.createExchangeRequest);
router.get('/:id', validateObjectIdParam('id'), exchangeController.getExchangeById);
router.patch('/:id/accept', validateObjectIdParam('id'), validateBody(exchangeActionNoteSchema), exchangeController.acceptExchange);
router.patch('/:id/decline', validateObjectIdParam('id'), validateBody(exchangeActionNoteSchema), exchangeController.declineExchange);
router.patch('/:id/cancel', validateObjectIdParam('id'), validateBody(exchangeActionNoteSchema), exchangeController.cancelExchange);
router.patch('/:id/complete', validateObjectIdParam('id'), validateBody(exchangeActionNoteSchema), exchangeController.completeExchange);
router.patch('/:id/dispute', validateObjectIdParam('id'), validateBody(exchangeActionNoteSchema), exchangeController.disputeExchange);

module.exports = router;
