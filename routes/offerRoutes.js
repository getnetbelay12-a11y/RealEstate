const express = require('express');
const router = express.Router();
const offerController = require('../controllers/offerController');
const { requireApiKeyOrUserAuth, allowApiKeyOrRoles } = require('../middleware/auth');

router.use(requireApiKeyOrUserAuth);

router.post('/', allowApiKeyOrRoles(['buyer', 'admin']), offerController.createOffer);
router.get('/', allowApiKeyOrRoles(['buyer', 'seller', 'landlord', 'agent', 'admin']), offerController.getOffers);
router.get('/:id', allowApiKeyOrRoles(['buyer', 'seller', 'landlord', 'agent', 'admin']), offerController.getOfferById);
router.post('/:id/respond', allowApiKeyOrRoles(['buyer', 'seller', 'landlord', 'agent', 'admin']), offerController.respondOffer);

module.exports = router;
