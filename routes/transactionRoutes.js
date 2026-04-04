const express = require('express');
const router = express.Router();
const transactionController = require('../controllers/transactionController');
const { requireApiKeyOrUserAuth, allowApiKeyOrRoles } = require('../middleware/auth');

router.use(requireApiKeyOrUserAuth);
router.use(allowApiKeyOrRoles(['seller', 'landlord', 'agent', 'admin']));

router.post('/', transactionController.createTransaction);
router.get('/', transactionController.getAllTransactions);
router.get('/commissions', transactionController.getCommissions);
router.post('/calculate-commission', transactionController.calculateCommission);
router.get('/:id', transactionController.getTransactionById);
router.put('/:id', transactionController.updateTransaction);
router.patch('/:id/status', transactionController.updateStatus);
router.post('/:id/payment', transactionController.recordPayment);

module.exports = router;
