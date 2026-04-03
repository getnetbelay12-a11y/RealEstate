const mongoose = require('mongoose');

const agentSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: true
  },
  lastName: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  phone: {
    type: String,
    required: true
  },
  telegramChatId: {
    type: String
  },
  licenseNumber: {
    type: String
  },
  specialization: [{
    type: String,
    enum: ['residential', 'commercial', 'land', 'rental', 'investment']
  }],
  bio: {
    type: String
  },
  profileImage: {
    type: String
  },
  activeListings: {
    type: Number,
    default: 0
  },
  soldProperties: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended'],
    default: 'active'
  },
  joinedAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

agentSchema.index({ email: 1 }, { unique: true });
agentSchema.index({ phone: 1 });
agentSchema.index({ status: 1 });

module.exports = mongoose.model('Agent', agentSchema);
