const express = require('express');
const router = express.Router();
const propertyController = require('../controllers/propertyController');
const { requireApiKeyOrUserAuth, allowApiKeyOrRoles } = require('../middleware/auth');

router.get('/', propertyController.getAllProperties);
router.get('/search', propertyController.searchProperties);
router.get('/:id', propertyController.getPropertyById);

router.post(
  '/',
  requireApiKeyOrUserAuth,
  allowApiKeyOrRoles(['seller', 'landlord', 'agent', 'admin']),
  propertyController.createProperty
);
router.put(
  '/:id',
  requireApiKeyOrUserAuth,
  allowApiKeyOrRoles(['seller', 'landlord', 'agent', 'admin']),
  propertyController.updateProperty
);
router.delete(
  '/:id',
  requireApiKeyOrUserAuth,
  allowApiKeyOrRoles(['seller', 'landlord', 'agent', 'admin']),
  propertyController.deleteProperty
);

module.exports = router;
