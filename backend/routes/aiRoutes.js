const express = require('express');
const router = express.Router();
const { chat } = require('../controllers/aiController');
const { authenticateUser } = require('../middleware/authMiddleware');

router.post('/chat', authenticateUser, chat);

module.exports = router;
