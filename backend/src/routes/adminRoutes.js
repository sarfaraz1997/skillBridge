const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { validateBody, validateObjectIdParam } = require('../middleware/validate');
const {
  categorySchema,
  suspendUserSchema,
  resolveReportSchema,
} = require('../utils/validationSchemas');

// FR-13.1: Strict admin role enforcement on every admin endpoint
router.use(authenticate, requireRole('admin'));

router.get('/stats', adminController.getDashboardStats);
router.get('/users', adminController.listUsers);
router.patch('/users/:id/status', validateObjectIdParam('id'), validateBody(suspendUserSchema), adminController.updateUserStatus);
router.get('/categories', adminController.listCategoriesAdmin);
router.post('/categories', validateBody(categorySchema), adminController.createCategory);
router.patch('/categories/:id', validateObjectIdParam('id'), validateBody(categorySchema.partial()), adminController.updateCategory);
router.get('/reports', adminController.listReports);
router.patch('/reports/:id', validateObjectIdParam('id'), validateBody(resolveReportSchema), adminController.resolveReport);
router.get('/audit-logs', adminController.listAuditLogs);

module.exports = router;
