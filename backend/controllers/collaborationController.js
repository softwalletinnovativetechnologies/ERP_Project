const Message = require('../models/Message');
const Notification = require('../models/Notification');
const User = require('../models/User');

const getConversations = async (req, res) => {
  try {
    const userId = req.user._id;
    // Find all users except current user, or users with whom there are messages
    const users = await User.find({ _id: { $ne: userId }, isActive: true }).select('name email role');
    
    // For each user, get last message and unread count
    const conversations = await Promise.all(users.map(async (u) => {
      const lastMessage = await Message.findOne({
        $or: [
          { sender: userId, recipient: u._id },
          { sender: u._id, recipient: userId }
        ]
      }).sort({ createdAt: -1 });

      const unreadCount = await Message.countDocuments({
        sender: u._id,
        recipient: userId,
        isRead: false
      });

      return {
        user: u,
        lastMessage: lastMessage ? lastMessage.content : null,
        lastMessageTime: lastMessage ? lastMessage.createdAt : null,
        unreadCount
      };
    }));

    // Sort by lastMessageTime descending
    conversations.sort((a, b) => {
      if (!a.lastMessageTime) return 1;
      if (!b.lastMessageTime) return -1;
      return new Date(b.lastMessageTime) - new Date(a.lastMessageTime);
    });

    res.json(conversations);
  } catch (error) {
    console.error('getConversations error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getMessages = async (req, res) => {
  try {
    const userId = req.user._id;
    const otherUserId = req.params.userId;

    const messages = await Message.find({
      $or: [
        { sender: userId, recipient: otherUserId },
        { sender: otherUserId, recipient: userId }
      ]
    }).sort({ createdAt: 1 }).populate('sender recipient', 'name email role');

    res.json(messages);
  } catch (error) {
    console.error('getMessages error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const markMessagesAsRead = async (req, res) => {
  try {
    const userId = req.user._id;
    const otherUserId = req.params.userId;

    await Message.updateMany(
      { sender: otherUserId, recipient: userId, isRead: false },
      { isRead: true, readAt: new Date() }
    );

    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    console.error('markMessagesAsRead error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getConversations,
  getMessages,
  markMessagesAsRead
};
