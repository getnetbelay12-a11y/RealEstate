const express = require('express');
const router = express.Router();
const mediaController = require('../controllers/mediaController');
const { requireApiKeyOrUserAuth, allowApiKeyOrRoles } = require('../middleware/auth');

router.get('/status', mediaController.getMediaStatus);
router.get('/optimize', mediaController.getOptimizedImage);

router.post(
  '/sign-upload',
  requireApiKeyOrUserAuth,
  allowApiKeyOrRoles(['buyer', 'seller', 'landlord', 'agent', 'admin']),
  mediaController.createUploadSignature
);

router.post(
  '/delete',
  requireApiKeyOrUserAuth,
  allowApiKeyOrRoles(['admin']),
  mediaController.deleteMediaAsset
);

module.exports = router;
