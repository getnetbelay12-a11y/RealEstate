const express = require('express');
const router = express.Router();
const inquiryController = require('../controllers/inquiryController');
const { requireApiKeyOrUserAuth, allowApiKeyOrRoles } = require('../middleware/auth');

router.use(requireApiKeyOrUserAuth);
router.use(allowApiKeyOrRoles(['seller', 'landlord', 'agent', 'admin']));

router.post('/', inquiryController.createInquiry);
router.get('/', inquiryController.getAllInquiries);
router.get('/:id', inquiryController.getInquiryById);
router.put('/:id', inquiryController.updateInquiry);
router.post('/:id/assign', inquiryController.assignInquiry);
router.post('/:id/note', inquiryController.addNoteToInquiry);

module.exports = router;
