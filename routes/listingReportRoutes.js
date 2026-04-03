const express = require('express');
const router = express.Router();
const listingReportController = require('../controllers/listingReportController');
const { requireApiKeyOrUserAuth, allowApiKeyOrRoles } = require('../middleware/auth');

router.post('/', requireApiKeyOrUserAuth, listingReportController.createReport);
router.get(
  '/',
  requireApiKeyOrUserAuth,
  allowApiKeyOrRoles(['admin']),
  listingReportController.getAllReports
);
router.get(
  '/:id',
  requireApiKeyOrUserAuth,
  allowApiKeyOrRoles(['admin']),
  listingReportController.getReportById
);
router.patch(
  '/:id/status',
  requireApiKeyOrUserAuth,
  allowApiKeyOrRoles(['admin']),
  listingReportController.updateReportStatus
);

module.exports = router;
