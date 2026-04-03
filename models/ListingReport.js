const mongoose = require('mongoose');

const listingReportSchema = new mongoose.Schema({
  propertyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: true
  },
  reporterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer'
  },
  reporterUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reporterContact: {
    name: String,
    phone: String,
    email: String
  },
  reason: {
    type: String,
    enum: ['fake_listing', 'duplicate', 'wrong_price', 'spam', 'scam', 'offensive', 'other'],
    required: true
  },
  details: {
    type: String
  },
  evidenceUrls: [{
    type: String
  }],
  status: {
    type: String,
    enum: ['new', 'under_review', 'resolved', 'dismissed'],
    default: 'new'
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Agent'
  },
  resolutionNote: {
    type: String
  },
  resolvedAt: {
    type: Date
  }
}, { timestamps: true });

listingReportSchema.index({ propertyId: 1, createdAt: -1 });
listingReportSchema.index({ status: 1, createdAt: -1 });
listingReportSchema.index({ reporterId: 1, createdAt: -1 });
listingReportSchema.index({ reporterUserId: 1, createdAt: -1 });

module.exports = mongoose.model('ListingReport', listingReportSchema);
