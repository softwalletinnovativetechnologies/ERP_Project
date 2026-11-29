const express = require('express');
const router = express.Router();
const { authenticateUser } = require('../middleware/authMiddleware');
const {
  getConversations,
  getMessages,
  markMessagesAsRead
} = require('../controllers/collaborationController');
const Discussion = require('../models/Discussion');
const Project = require('../models/Project');
const Task = require('../models/Task');

router.use(authenticateUser);

router.get('/conversations', getConversations);
router.get('/messages/:userId', getMessages);
router.put('/messages/:userId/read', markMessagesAsRead);

// Discussions
router.get('/discussions/:targetType/:targetId', async (req, res) => {
  try {
    const { targetType, targetId } = req.params;
    if (!['Project', 'Task'].includes(targetType)) {
      return res.status(400).json({ message: 'Invalid target type' });
    }

    // Permission check
    if (targetType === 'Project') {
      const project = await Project.findById(targetId);
      if (!project) return res.status(404).json({ message: 'Project not found' });
      // If not SUPER_ADMIN/MANAGER, verify membership if needed
    } else if (targetType === 'Task') {
      const task = await Task.findById(targetId);
      if (!task) return res.status(404).json({ message: 'Task not found' });
    }

    const discussions = await Discussion.find({ targetType, targetId })
      .sort({ createdAt: 1 })
      .populate('sender', 'name email role');

    res.json(discussions);
  } catch (error) {
    console.error('Get discussions error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/discussions', async (req, res) => {
  try {
    const { targetType, targetId, content } = req.body;
    if (!['Project', 'Task'].includes(targetType) || !content) {
      return res.status(400).json({ message: 'Invalid payload' });
    }

    const discussion = new Discussion({
      targetType,
      targetId,
      sender: req.user._id,
      content
    });

    await discussion.save();
    const populated = await Discussion.findById(discussion._id).populate('sender', 'name email role');
    res.status(201).json(populated);
  } catch (error) {
    console.error('Create discussion error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
