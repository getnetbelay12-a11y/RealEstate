const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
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
  interestType: {
    type: String,
    enum: ['buy', 'rent', 'sell', 'invest'],
    required: true
  },
  propertyType: {
    type: String,
    enum: ['apartment', 'house', 'condo', 'land', 'commercial', 'office', 'warehouse', 'villa', 'any']
  },
  budgetMin: {
    type: Number
  },
  budgetMax: {
    type: Number
  },
  location: {
    type: String
  },
  message: {
    type: String
  },
  source: {
    type: String,
    enum: ['website', 'facebook', 'instagram', 'telegram', 'phone', 'referral', 'other'],
    default: 'website'
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Agent'
  },
  status: {
    type: String,
    enum: ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'closed_won', 'closed_lost'],
    default: 'new'
  },
  followUpDate: {
    type: Date
  },
  notes: {
    type: String
  },
  convertedToCustomer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer'
  }
}, { timestamps: true });

leadSchema.index({ status: 1 });
leadSchema.index({ assignedTo: 1, status: 1 });
leadSchema.index({ phone: 1 });
leadSchema.index({ source: 1, status: 1 });

module.exports = mongoose.model('Lead', leadSchema);
