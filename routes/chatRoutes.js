const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { requireUserAuth } = require('../middleware/auth');

router.use(requireUserAuth);

router.post('/conversations', chatController.createConversation);
router.get('/conversations', chatController.getConversations);
router.get('/conversations/:id/messages', chatController.getMessages);
router.post('/conversations/:id/messages', chatController.sendMessage);
router.post('/conversations/:id/read', chatController.markConversationRead);

module.exports = router;
