const rateLimit = require('express-rate-limit');

function getNumberEnv(key, fallback) {
  const parsed = Number(process.env[key]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const globalApiLimiter = rateLimit({
  windowMs: getNumberEnv('GLOBAL_RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000),
  limit: getNumberEnv('GLOBAL_RATE_LIMIT_MAX', 1000),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many requests, please try again later.'
  }
});

const otpRequestLimiter = rateLimit({
  windowMs: getNumberEnv('OTP_REQUEST_RATE_LIMIT_WINDOW_MS', 10 * 60 * 1000),
  limit: getNumberEnv('OTP_REQUEST_RATE_LIMIT_MAX', 5),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many OTP requests. Please wait before trying again.'
  }
});

const otpVerifyLimiter = rateLimit({
  windowMs: getNumberEnv('OTP_VERIFY_RATE_LIMIT_WINDOW_MS', 10 * 60 * 1000),
  limit: getNumberEnv('OTP_VERIFY_RATE_LIMIT_MAX', 20),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many OTP verification attempts. Please wait before trying again.'
  }
});

module.exports = {
  globalApiLimiter,
  otpRequestLimiter,
  otpVerifyLimiter
};
