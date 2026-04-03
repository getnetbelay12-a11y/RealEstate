const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customerController');
const { requireApiKey } = require('../middleware/auth');

router.use(requireApiKey);

router.post('/', customerController.createCustomer);
router.get('/', customerController.getAllCustomers);
router.get('/:id', customerController.getCustomerById);
router.put('/:id', customerController.updateCustomer);
router.post('/link-telegram', customerController.linkTelegram);

module.exports = router;
