const express = require('express');
const router = express.Router();
const savedListingController = require('../controllers/savedListingController');
const { requireApiKeyOrUserAuth } = require('../middleware/auth');

router.use(requireApiKeyOrUserAuth);

router.post('/', savedListingController.saveListing);
router.get('/', savedListingController.getSavedListings);
router.delete('/:id', savedListingController.removeSavedListing);

module.exports = router;
