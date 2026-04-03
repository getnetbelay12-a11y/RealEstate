const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  phone: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  firstName: {
    type: String
  },
  lastName: {
    type: String
  },
  email: {
    type: String,
    lowercase: true,
    trim: true
  },
  roles: [{
    type: String,
    enum: ['buyer', 'seller', 'landlord', 'agent', 'admin']
  }],
  primaryRole: {
    type: String,
    enum: ['buyer', 'seller', 'landlord', 'agent', 'admin'],
    default: 'buyer'
  },
  isPhoneVerified: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['active', 'blocked', 'inactive'],
    default: 'active'
  },
  preferredLanguage: {
    type: String,
    enum: ['en', 'am', 'om'],
    default: 'en'
  },
  lastLoginAt: {
    type: Date
  }
}, { timestamps: true });

userSchema.pre('save', function ensureRole(next) {
  if (!this.roles || this.roles.length === 0) {
    this.roles = [this.primaryRole || 'buyer'];
  }

  if (!this.primaryRole || !this.roles.includes(this.primaryRole)) {
    this.primaryRole = this.roles[0];
  }

  next();
});

userSchema.index({ status: 1, primaryRole: 1 });

module.exports = mongoose.model('User', userSchema);
