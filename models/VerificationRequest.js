const mongoose = require('mongoose');

const verificationRequestSchema = new mongoose.Schema({
  requestType: {
    type: String,
    enum: ['listing', 'agent', 'seller_identity', 'buyer_identity'],
    required: true
  },
  propertyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property'
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer'
  },
  agentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Agent'
  },
  submittedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer'
  },
  submittedByUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  documents: [{
    docType: {
      type: String
    },
    url: {
      type: String
    }
  }],
  notes: {
    type: String
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'needs_info'],
    default: 'pending'
  },
  reviewedBy: {
    type: String
  },
  reviewedAt: {
    type: Date
  },
  rejectionReason: {
    type: String
  }
}, { timestamps: true });

verificationRequestSchema.index({ requestType: 1, status: 1, createdAt: -1 });
verificationRequestSchema.index({ propertyId: 1, status: 1 });
verificationRequestSchema.index({ userId: 1, status: 1 });
verificationRequestSchema.index({ agentId: 1, status: 1 });
verificationRequestSchema.index({ submittedByUserId: 1, status: 1 });

module.exports = mongoose.model('VerificationRequest', verificationRequestSchema);
