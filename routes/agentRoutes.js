const express = require('express');
const router = express.Router();
const agentController = require('../controllers/agentController');
const { requireApiKey } = require('../middleware/auth');

router.use(requireApiKey);

router.post('/', agentController.createAgent);
router.get('/', agentController.getAllAgents);
router.get('/:id', agentController.getAgentById);
router.put('/:id', agentController.updateAgent);
router.post('/link-telegram', agentController.linkTelegram);
router.get('/:id/performance', agentController.getAgentPerformance);

module.exports = router;
