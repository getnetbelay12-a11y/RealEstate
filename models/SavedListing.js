const mongoose = require('mongoose');

const savedListingSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    required: true
  },
  propertyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: true
  },
  notes: {
    type: String
  }
}, { timestamps: true });

savedListingSchema.index({ userId: 1, propertyId: 1 }, { unique: true });
savedListingSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('SavedListing', savedListingSchema);
