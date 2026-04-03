const express = require('express');
const router = express.Router();
const leadController = require('../controllers/leadController');
const { requireApiKey } = require('../middleware/auth');

router.use(requireApiKey);

router.post('/', leadController.createLead);
router.get('/', leadController.getAllLeads);
router.get('/:id', leadController.getLeadById);
router.put('/:id', leadController.updateLead);
router.post('/:id/assign', leadController.assignLead);
router.post('/:id/convert', leadController.convertToCustomer);

module.exports = router;
