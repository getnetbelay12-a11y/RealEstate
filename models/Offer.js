const mongoose = require('mongoose');

const offerSchema = new mongoose.Schema({
  propertyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: true
  },
  buyerUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  sellerUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  amount: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    default: 'ETB'
  },
  message: {
    type: String
  },
  status: {
    type: String,
    enum: ['sent', 'countered', 'accepted', 'rejected', 'withdrawn'],
    default: 'sent'
  },
  parentOfferId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Offer'
  },
  latestCounterOfferId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Offer'
  },
  expiresAt: {
    type: Date
  }
}, { timestamps: true });

offerSchema.index({ propertyId: 1, createdAt: -1 });
offerSchema.index({ buyerUserId: 1, status: 1, createdAt: -1 });
offerSchema.index({ sellerUserId: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Offer', offerSchema);
