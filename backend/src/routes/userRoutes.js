const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate, optionalAuthenticate } = require('../middleware/auth');
const { validateBody, validateObjectIdParam } = require('../middleware/validate');
const { uploadAvatar } = require('../middleware/upload');
const { updateProfileSchema } = require('../utils/validationSchemas');

router.get('/', authenticate, userController.listMembersDirectory);
router.patch('/me', authenticate, validateBody(updateProfileSchema), userController.updateOwnProfile);
router.post('/me/avatar', authenticate, uploadAvatar.single('avatar'), userController.uploadUserAvatar);
router.post('/me/deactivate', authenticate, userController.deactivateOwnAccount);
router.get('/:id', optionalAuthenticate, validateObjectIdParam('id'), userController.getPublicProfile);

module.exports = router;
