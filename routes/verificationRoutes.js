const express = require('express');
const router = express.Router();
const verificationController = require('../controllers/verificationController');
const { requireApiKeyOrUserAuth, allowApiKeyOrRoles } = require('../middleware/auth');

router.post('/', requireApiKeyOrUserAuth, verificationController.createVerificationRequest);
router.get(
  '/',
  requireApiKeyOrUserAuth,
  allowApiKeyOrRoles(['admin']),
  verificationController.getVerificationRequests
);
router.get(
  '/:id',
  requireApiKeyOrUserAuth,
  allowApiKeyOrRoles(['admin']),
  verificationController.getVerificationRequestById
);
router.patch(
  '/:id/status',
  requireApiKeyOrUserAuth,
  allowApiKeyOrRoles(['admin']),
  verificationController.updateVerificationStatus
);

module.exports = router;
