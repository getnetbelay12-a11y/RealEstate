const express = require('express');
const router = express.Router();
const propertyViewingController = require('../controllers/propertyViewingController');
const { requireApiKeyOrUserAuth } = require('../middleware/auth');

router.use(requireApiKeyOrUserAuth);

router.post('/', propertyViewingController.scheduleViewing);
router.get('/', propertyViewingController.getViewings);
router.get('/:id', propertyViewingController.getViewingById);
router.put('/:id', propertyViewingController.updateViewing);
router.post('/:id/complete', propertyViewingController.completeViewing);

module.exports = router;
