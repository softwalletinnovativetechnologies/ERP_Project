const mongoose = require('mongoose');

const discussionSchema = new mongoose.Schema({
  targetType: { type: String, enum: ['Project', 'Task'], required: true },
  targetId: { type: mongoose.Schema.Types.ObjectId, required: true, refPath: 'targetType' },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true, maxlength: 2000 }
}, { timestamps: true });

discussionSchema.index({ targetType: 1, targetId: 1 });

module.exports = mongoose.model('Discussion', discussionSchema);
