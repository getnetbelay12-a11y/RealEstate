const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  propertyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: true
  },
  buyerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer'
  },
  sellerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer'
  },
  agentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Agent'
  },
  transactionType: {
    type: String,
    enum: ['sale', 'rent', 'lease'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'negotiation', 'documenting', 'completed', 'cancelled', 'failed'],
    default: 'pending'
  },
  agreedPrice: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    default: 'ETB'
  },
  commission: {
    type: Number,
    default: 0
  },
  commissionRate: {
    type: Number,
    default: 2
  },
  startDate: {
    type: Date
  },
  endDate: {
    type: Date
  },
  notes: {
    type: String
  },
  documents: [{
    name: String,
    url: String,
    uploadedAt: Date
  }],
  payments: [{
    amount: Number,
    paymentType: { type: String, enum: ['deposit', 'partial', 'final', 'full'] },
    paidBy: String,
    notes: String,
    paidAt: { type: Date, default: Date.now }
  }],
  completedAt: {
    type: Date
  }
}, { timestamps: true });

transactionSchema.index({ propertyId: 1, status: 1 });
transactionSchema.index({ buyerId: 1, status: 1 });
transactionSchema.index({ agentId: 1, status: 1 });
transactionSchema.index({ transactionType: 1, status: 1 });

module.exports = mongoose.model('Transaction', transactionSchema);
