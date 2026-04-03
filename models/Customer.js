const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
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
  alternatePhone: {
    type: String
  },
  telegramChatId: {
    type: String
  },
  preferredLanguage: {
    type: String,
    enum: ['en', 'am'],
    default: 'en'
  },
  amharicName: {
    type: String
  },
  customerType: {
    type: String,
    enum: ['buyer', 'renter', 'investor', 'seller'],
    default: 'buyer'
  },
  budgetMin: {
    type: Number
  },
  budgetMax: {
    type: Number
  },
  preferredLocations: [{
    type: String
  }],
  preferredPropertyTypes: [{
    type: String
  }],
  status: {
    type: String,
    enum: ['active', 'inactive', 'blocked'],
    default: 'active'
  },
  source: {
    type: String,
    enum: ['website', 'referral', 'agent', 'advertisement', 'other'],
    default: 'website'
  },
  notes: {
    type: String
  },
  lastContactAt: {
    type: Date
  }
}, { timestamps: true });

customerSchema.index({ email: 1 }, { unique: true });
customerSchema.index({ phone: 1 });
customerSchema.index({ customerType: 1, status: 1 });
customerSchema.index({ telegramChatId: 1 });

module.exports = mongoose.model('Customer', customerSchema);
