const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const { authenticate } = require('../middleware/auth');
const { validateBody, validateObjectIdParam } = require('../middleware/validate');
const {
  createProjectSchema,
  updateProjectSchema,
  inviteProjectMemberSchema,
  respondInvitationSchema,
} = require('../utils/validationSchemas');

router.use(authenticate);

router.get('/', projectController.listProjects);
router.post('/', validateBody(createProjectSchema), projectController.createProject);
router.get('/:id', validateObjectIdParam('id'), projectController.getProjectById);
router.patch('/:id', validateObjectIdParam('id'), validateBody(updateProjectSchema), projectController.updateProject);
router.delete('/:id', validateObjectIdParam('id'), projectController.deleteProject);
router.post('/:id/invite', validateObjectIdParam('id'), validateBody(inviteProjectMemberSchema), projectController.inviteMember);
router.patch('/:id/invitation', validateObjectIdParam('id'), validateBody(respondInvitationSchema), projectController.respondToInvitation);

module.exports = router;
