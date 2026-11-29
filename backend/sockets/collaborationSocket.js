const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const Message = require('../models/Message');
const Discussion = require('../models/Discussion');
const Notification = require('../models/Notification');

const configureSockets = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }
      const decoded = jwt.verify(token, config.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (!user || !user.isActive) {
        return next(new Error('Authentication error: User not found or inactive'));
      }
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    console.log(`Socket connected: ${socket.user.name} (${userId})`);

    // Join user personal room for notifications & direct messages
    socket.join(`user:${userId}`);

    // Conversation join/leave
    socket.on('conversation:join', ({ recipientId }) => {
      if (!recipientId) return;
      // Room naming convention: sorted user IDs to ensure both join same room
      const roomId = [userId, recipientId].sort().join('-');
      socket.join(`chat:${roomId}`);
    });

    socket.on('conversation:leave', ({ recipientId }) => {
      if (!recipientId) return;
      const roomId = [userId, recipientId].sort().join('-');
      socket.leave(`chat:${roomId}`);
    });

    // Send Message
    socket.on('message:send', async ({ recipientId, content }, callback) => {
      try {
        if (!recipientId || !content || typeof content !== 'string' || content.trim() === '') {
          return callback({ error: 'Invalid message payload' });
        }
        if (content.length > 2000) {
          return callback({ error: 'Message exceeds 2000 characters' });
        }

        const recipient = await User.findById(recipientId);
        if (!recipient || !recipient.isActive) {
          return callback({ error: 'Recipient not found' });
        }

        // Save message to DB
        const message = new Message({
          sender: socket.user._id,
          recipient: recipient._id,
          content: content.trim()
        });
        await message.save();

        const populatedMessage = await Message.findById(message._id).populate('sender recipient', 'name email role');

        const roomId = [userId, recipientId].sort().join('-');

        // Emit to chat room
        io.to(`chat:${roomId}`).emit('message:new', populatedMessage);

        // Also emit notification to recipient personal room if not currently in room
        const notification = await Notification.create({
          user: recipient._id,
          title: `New message from ${socket.user.name}`,
          message: content.substring(0, 100),
          type: 'MESSAGE',
          relatedEntity: { entityType: 'User', entityId: socket.user._id }
        });

        io.to(`user:${recipientId}`).emit('notification:new', notification);

        if (typeof callback === 'function') {
          callback({ success: true, message: populatedMessage });
        }
      } catch (err) {
        console.error('message:send error:', err);
        if (typeof callback === 'function') {
          callback({ error: 'Server error sending message' });
        }
      }
    });

    // Mark as read
    socket.on('message:read', async ({ senderId }) => {
      try {
        await Message.updateMany(
          { sender: senderId, recipient: socket.user._id, isRead: false },
          { isRead: true, readAt: new Date() }
        );
        const roomId = [userId, senderId].sort().join('-');
        io.to(`chat:${roomId}`).emit('message:read', { readerId: userId, senderId });
      } catch (err) {
        console.error('message:read error:', err);
      }
    });

    // Project & Task Discussions
    socket.on('project:join', ({ projectId }) => {
      if (projectId) socket.join(`project:${projectId}`);
    });
    socket.on('project:leave', ({ projectId }) => {
      if (projectId) socket.leave(`project:${projectId}`);
    });

    socket.on('task:join', ({ taskId }) => {
      if (taskId) socket.join(`task:${taskId}`);
    });
    socket.on('task:leave', ({ taskId }) => {
      if (taskId) socket.leave(`task:${taskId}`);
    });

    socket.on('discussion:send', async ({ targetType, targetId, content }, callback) => {
      try {
        if (!['Project', 'Task'].includes(targetType) || !targetId || !content || content.trim() === '') {
          return callback({ error: 'Invalid discussion payload' });
        }
        if (content.length > 2000) {
          return callback({ error: 'Content exceeds 2000 characters' });
        }

        const discussion = new Discussion({
          targetType,
          targetId,
          sender: socket.user._id,
          content: content.trim()
        });
        await discussion.save();

        const populated = await Discussion.findById(discussion._id).populate('sender', 'name email role');
        const room = `${targetType.toLowerCase()}:${targetId}`;
        io.to(room).emit('discussion:new', populated);

        if (typeof callback === 'function') {
          callback({ success: true, discussion: populated });
        }
      } catch (err) {
        console.error('discussion:send error:', err);
        if (typeof callback === 'function') {
          callback({ error: 'Server error sending discussion' });
        }
      }
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${userId}`);
    });
  });
};

module.exports = configureSockets;
