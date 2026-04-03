const mongoose = require('mongoose');

const inquirySchema = new mongoose.Schema({
  propertyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property'
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer'
  },
  leadId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lead'
  },
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true
  },
  phone: {
    type: String,
    required: true
  },
  telegramChatId: {
    type: String
  },
  message: {
    type: String
  },
  inquiryType: {
    type: String,
    enum: ['buying', 'selling', 'renting', 'renting_out', 'investing', 'general'],
    required: true
  },
  budgetMin: {
    type: Number
  },
  budgetMax: {
    type: Number
  },
  preferredLocation: {
    type: String
  },
  status: {
    type: String,
    enum: ['new', 'contacted', 'follow_up', 'qualified', 'converted', 'closed'],
    default: 'new'
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Agent'
  },
  notes: {
    type: String
  }
}, { timestamps: true });

inquirySchema.index({ propertyId: 1, createdAt: -1 });
inquirySchema.index({ email: 1, phone: 1 });
inquirySchema.index({ status: 1, inquiryType: 1 });
inquirySchema.index({ assignedTo: 1, status: 1 });

module.exports = mongoose.model('Inquiry', inquirySchema);
