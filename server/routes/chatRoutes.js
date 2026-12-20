const express = require('express');
const { body } = require('express-validator');
const authenticateToken = require('../middleware/authenticateToken');
const handleValidation = require('../middleware/validate');
const ctrl = require('../controllers/chatController');

const router = express.Router();
router.use(authenticateToken);

router.get('/users', ctrl.getChatUsers);
router.get('/conversations', ctrl.getConversations);
router.post('/conversations', ctrl.getOrCreateConversation);
router.get('/messages/:conversationId', ctrl.getMessages);
router.post(
  '/messages',
  [body('body').trim().isLength({ min: 1, max: 3000 }).withMessage('Message must be between 1 and 3000 characters'), handleValidation],
  ctrl.sendMessage
);
router.put('/messages/:id/read', ctrl.markMessageRead);

module.exports = router;
