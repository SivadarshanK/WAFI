const mongoose = require('mongoose');

const responseSchema = new mongoose.Schema({
  formId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Form',
    required: true
  },
  answers: [{
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    answer: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },
    confidence: {
      type: Number,
      default: 1.0
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed
    }
  }],
  submittedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  submittedAt: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['draft', 'in-progress', 'submitted', 'completed'],
    default: 'in-progress'
  },
  conversationHistory: [{
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true
    },
    content: {
      type: String,
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed
    }
  }],
  summary: {
    type: String
  }
}, {
  timestamps: true
});

// Index for faster queries
responseSchema.index({ formId: 1, submittedAt: -1 });
responseSchema.index({ submittedBy: 1 });

// Method to add a conversation entry
responseSchema.methods.addConversationEntry = function(role, content, metadata = {}) {
  this.conversationHistory.push({
    role,
    content,
    metadata
  });
  return this.save();
};

const Response = mongoose.model('Response', responseSchema);

module.exports = Response; 