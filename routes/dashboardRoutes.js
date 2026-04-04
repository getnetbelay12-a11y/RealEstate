const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { requireApiKeyOrUserAuth, allowApiKeyOrRoles } = require('../middleware/auth');

router.use(requireApiKeyOrUserAuth);
router.use(allowApiKeyOrRoles(['seller', 'landlord', 'agent', 'admin']));

router.get('/stats', dashboardController.getDashboardStats);
router.get('/agent/:agentId', dashboardController.getAgentStats);
router.get('/activity', dashboardController.getRecentActivity);
router.get('/performance', dashboardController.getPerformance);
router.get('/property/:propertyId', dashboardController.getPropertyStats);

module.exports = router;
