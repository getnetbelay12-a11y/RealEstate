const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  propertyType: {
    type: String,
    enum: ['apartment', 'house', 'condo', 'land', 'commercial', 'office', 'warehouse', 'villa'],
    required: true
  },
  listingType: {
    type: String,
    enum: ['sale', 'rent'],
    required: true
  },
  price: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    default: 'ETB'
  },
  area: {
    type: Number,
    required: true
  },
  areaUnit: {
    type: String,
    enum: ['sqm', 'sqft', 'hectare'],
    default: 'sqm'
  },
  bedrooms: {
    type: Number,
    default: 0
  },
  bathrooms: {
    type: Number,
    default: 0
  },
  floors: {
    type: Number,
    default: 1
  },
  yearBuilt: {
    type: Number
  },
  address: {
    street: String,
    city: { type: String, required: true },
    region: String,
    country: { type: String, default: 'Ethiopia' }
  },
  features: [{
    type: String
  }],
  images: [{
    url: String,
    caption: String
  }],
  status: {
    type: String,
    enum: ['available', 'sold', 'rented', 'pending', 'withdrawn', 'expired'],
    default: 'available'
  },
  verificationStatus: {
    type: String,
    enum: ['unverified', 'pending', 'verified', 'rejected'],
    default: 'unverified'
  },
  verifiedAt: {
    type: Date
  },
  verificationNotes: {
    type: String
  },
  expiresAt: {
    type: Date
  },
  lastActiveAt: {
    type: Date,
    default: Date.now
  },
  geoLocation: {
    type: {
      type: String,
      enum: ['Point']
    },
    coordinates: {
      type: [Number]
    }
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  featuredUntil: {
    type: Date
  },
  isBoosted: {
    type: Boolean,
    default: false
  },
  boostedUntil: {
    type: Date
  },
  agentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Agent'
  },
  listedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Agent'
  },
  ownerUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  listedAt: {
    type: Date,
    default: Date.now
  },
  views: {
    type: Number,
    default: 0
  },
  inquiryCount: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

propertySchema.pre('save', function setDefaults(next) {
  if (!this.expiresAt) {
    const baseDate = this.listedAt || new Date();
    this.expiresAt = new Date(baseDate.getTime() + 30 * 24 * 60 * 60 * 1000);
  }

  if (!this.lastActiveAt) {
    this.lastActiveAt = new Date();
  }

  next();
});

propertySchema.index({ propertyType: 1, listingType: 1, status: 1 });
propertySchema.index({ price: 1 });
propertySchema.index({ 'address.city': 1, status: 1 });
propertySchema.index({ agentId: 1, status: 1 });
propertySchema.index({ ownerUserId: 1, status: 1 });
propertySchema.index({ verificationStatus: 1, status: 1 });
propertySchema.index({ expiresAt: 1, status: 1 });
propertySchema.index({ geoLocation: '2dsphere' });

module.exports = mongoose.model('Property', propertySchema);
