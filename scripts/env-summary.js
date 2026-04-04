#!/usr/bin/env node

require('dotenv').config();

const { buildProductionReadiness } = require('../config/productionReadiness');

function present(value) {
  return value ? 'set' : 'missing';
}

function boolStatus(value) {
  return ['true', '1', 'yes', 'on'].includes(String(value || '').toLowerCase()) ? 'enabled' : 'disabled';
}

const readiness = buildProductionReadiness(process.env);

console.log('Environment summary');
console.log(`- readiness: ${readiness.status}`);
console.log(`- node env: ${process.env.NODE_ENV || 'unset'}`);
console.log(`- port: ${process.env.PORT || 'unset'}`);
console.log(`- mongo uri: ${present(process.env.MONGO_URI)}`);
console.log(`- jwt secret: ${present(process.env.JWT_SECRET)}`);
console.log(`- cors origin: ${present(process.env.CORS_ORIGIN)}`);
console.log(`- api key auth: ${boolStatus(process.env.ENABLE_API_KEY_AUTH)}`);
console.log(`- api keys: ${present(process.env.API_KEYS)}`);
console.log(`- sms: ${boolStatus(process.env.SMS_ENABLED)}`);
console.log(`- twilio sid: ${present(process.env.TWILIO_ACCOUNT_SID)}`);
console.log(`- twilio auth token: ${present(process.env.TWILIO_AUTH_TOKEN)}`);
console.log(`- twilio phone: ${present(process.env.TWILIO_PHONE_NUMBER)}`);
console.log(`- otp debug: ${boolStatus(process.env.OTP_DEBUG || process.env.OTP_DEBUG_EXPOSE)}`);
console.log(`- redis: ${present(process.env.REDIS_URL)}`);
console.log(`- bullmq: ${boolStatus(process.env.BULLMQ_ENABLED)}`);
console.log(`- search sync: ${boolStatus(process.env.SEARCH_SYNC_ENABLED)}`);
console.log(`- search engine: ${present(process.env.SEARCH_ENGINE_URL)}`);
console.log(`- cloudinary: ${present(process.env.CLOUDINARY_CLOUD_NAME)}`);
console.log(`- mobile api base: ${process.env.EXPO_PUBLIC_API_BASE_URL || 'unset'}`);
console.log(`- mobile api key: ${present(process.env.EXPO_PUBLIC_API_KEY)}`);

if (readiness.blockers.length > 0) {
  console.log('\nBlockers:');
  readiness.blockers.forEach((item) => console.log(`- ${item.message}`));
}

if (readiness.warnings.length > 0) {
  console.log('\nWarnings:');
  readiness.warnings.forEach((item) => console.log(`- ${item.message}`));
}

process.exit(0);
