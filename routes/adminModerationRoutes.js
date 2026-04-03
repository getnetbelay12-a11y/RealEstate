const express = require('express');
const router = express.Router();
const adminModerationController = require('../controllers/adminModerationController');
const { requireApiKeyOrUserAuth, allowApiKeyOrRoles } = require('../middleware/auth');

router.use(requireApiKeyOrUserAuth, allowApiKeyOrRoles(['admin']));

router.get('/queue', adminModerationController.getModerationQueue);
router.get('/summary', adminModerationController.getModerationSummary);
router.patch('/reports/:id', adminModerationController.updateReportDecision);
router.patch('/verifications/:id', adminModerationController.updateVerificationDecision);

module.exports = router;
