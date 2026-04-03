const mongoose = require('mongoose');

const propertyViewingSchema = new mongoose.Schema({
  propertyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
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
  agentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Agent'
  },
  requesterUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  hostUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  scheduledAt: {
    type: Date,
    required: true
  },
  duration: {
    type: Number,
    default: 30
  },
  status: {
    type: String,
    enum: ['scheduled', 'confirmed', 'completed', 'cancelled', 'no_show'],
    default: 'scheduled'
  },
  notes: {
    type: String
  },
  feedback: {
    type: String
  },
  rating: {
    type: Number,
    min: 1,
    max: 5
  },
  completedAt: {
    type: Date
  }
}, { timestamps: true });

propertyViewingSchema.index({ propertyId: 1, scheduledAt: 1 });
propertyViewingSchema.index({ customerId: 1, status: 1 });
propertyViewingSchema.index({ agentId: 1, scheduledAt: 1 });
propertyViewingSchema.index({ requesterUserId: 1, scheduledAt: 1 });
propertyViewingSchema.index({ hostUserId: 1, scheduledAt: 1 });
propertyViewingSchema.index({ status: 1, scheduledAt: 1 });

module.exports = mongoose.model('PropertyViewing', propertyViewingSchema);
