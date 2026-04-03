const mongoose = require('mongoose');

const notificationLogSchema = new mongoose.Schema({
  channel: {
    type: String,
    enum: ['email', 'sms', 'whatsapp', 'telegram'],
    required: true
  },
  eventType: {
    type: String,
    required: true
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer'
  },
  leadId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lead'
  },
  propertyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property'
  },
  destination: {
    type: String
  },
  status: {
    type: String,
    enum: ['PENDING', 'SENT', 'DELIVERED', 'FAILED', 'SKIPPED'],
    required: true
  },
  providerMessageId: {
    type: String
  },
  errorMessage: {
    type: String
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed
  },
  sentAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

notificationLogSchema.index({ customerId: 1, channel: 1, eventType: 1 });
notificationLogSchema.index({ status: 1, createdAt: 1 });
notificationLogSchema.index({ eventType: 1, createdAt: -1 });

module.exports = mongoose.model('NotificationLog', notificationLogSchema);
