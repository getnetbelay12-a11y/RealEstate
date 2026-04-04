const express = require('express');
const router = express.Router();
const leadController = require('../controllers/leadController');
const { requireApiKeyOrUserAuth, allowApiKeyOrRoles } = require('../middleware/auth');

router.use(requireApiKeyOrUserAuth);
router.use(allowApiKeyOrRoles(['seller', 'landlord', 'agent', 'admin']));

router.post('/', leadController.createLead);
router.get('/', leadController.getAllLeads);
router.get('/:id', leadController.getLeadById);
router.put('/:id', leadController.updateLead);
router.post('/:id/assign', leadController.assignLead);
router.post('/:id/convert', leadController.convertToCustomer);

module.exports = router;
