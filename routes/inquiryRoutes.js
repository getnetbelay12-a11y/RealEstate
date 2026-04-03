const express = require('express');
const router = express.Router();
const inquiryController = require('../controllers/inquiryController');
const { requireApiKey } = require('../middleware/auth');

router.use(requireApiKey);

router.post('/', inquiryController.createInquiry);
router.get('/', inquiryController.getAllInquiries);
router.get('/:id', inquiryController.getInquiryById);
router.put('/:id', inquiryController.updateInquiry);
router.post('/:id/assign', inquiryController.assignInquiry);
router.post('/:id/note', inquiryController.addNoteToInquiry);

module.exports = router;
