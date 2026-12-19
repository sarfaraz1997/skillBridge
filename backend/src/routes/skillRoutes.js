const express = require('express');
const router = express.Router();
const skillController = require('../controllers/skillController');
const { authenticate, optionalAuthenticate } = require('../middleware/auth');
const { validateBody, validateObjectIdParam } = require('../middleware/validate');
const { skillSchema, updateSkillSchema } = require('../utils/validationSchemas');

router.get('/', optionalAuthenticate, skillController.listSkills);
router.get('/facets', skillController.getSkillFacets);
router.get('/mine', authenticate, skillController.getMySkills);
router.get('/:id', optionalAuthenticate, validateObjectIdParam('id'), skillController.getSkillById);
router.post('/', authenticate, validateBody(skillSchema), skillController.createSkill);
router.patch('/:id', authenticate, validateObjectIdParam('id'), validateBody(updateSkillSchema), skillController.updateSkill);
router.delete('/:id', authenticate, validateObjectIdParam('id'), skillController.deleteSkill);

module.exports = router;
