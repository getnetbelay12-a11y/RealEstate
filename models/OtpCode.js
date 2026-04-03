const mongoose = require('mongoose');

const otpCodeSchema = new mongoose.Schema({
  phone: {
    type: String,
    required: true,
    index: true
  },
  purpose: {
    type: String,
    enum: ['login', 'signup', 'verify_phone'],
    default: 'login'
  },
  codeHash: {
    type: String,
    required: true
  },
  expiresAt: {
    type: Date,
    required: true
  },
  attempts: {
    type: Number,
    default: 0
  },
  consumedAt: {
    type: Date
  }
}, { timestamps: true });

otpCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
otpCodeSchema.index({ phone: 1, purpose: 1, createdAt: -1 });

module.exports = mongoose.model('OtpCode', otpCodeSchema);
