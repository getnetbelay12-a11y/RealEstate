const test = require('node:test');
const assert = require('node:assert/strict');

const {
  buildProductionReadiness,
  shouldEnforceProductionReadiness,
} = require('../config/productionReadiness');

function makeEnv(overrides = {}) {
  return {
    NODE_ENV: 'production',
    PORT: '6001',
    MONGO_URI: 'mongodb+srv://user:pass@cluster.mongodb.net/realestate',
    JWT_SECRET: 'super-long-production-secret-123456789',
    CORS_ORIGIN: 'https://app.example.com,https://admin.example.com',
    ENABLE_API_KEY_AUTH: 'true',
    API_KEYS: 'prod-key-1,prod-key-2',
    SMS_ENABLED: 'true',
    TWILIO_ACCOUNT_SID: 'AC123456789',
    TWILIO_AUTH_TOKEN: 'auth-token',
    TWILIO_PHONE_NUMBER: '+15555555555',
    OTP_DEBUG: 'false',
    OTP_DEBUG_EXPOSE: 'false',
    BULLMQ_ENABLED: 'false',
    SEARCH_SYNC_ENABLED: 'false',
    CLOUDINARY_CLOUD_NAME: 'cloud-name',
    ADMIN_BOOTSTRAP_PHONES: '+251911223344',
    EXPO_PUBLIC_API_BASE_URL: 'https://api.example.com',
    ...overrides,
  };
}

test('buildProductionReadiness reports ready for a complete production env', () => {
  const readiness = buildProductionReadiness(makeEnv());
  assert.equal(readiness.status, 'ready');
  assert.equal(readiness.blockers.length, 0);
});

test('buildProductionReadiness blocks missing SMS production setup', () => {
  const readiness = buildProductionReadiness(makeEnv({ SMS_ENABLED: 'false' }));
  assert.equal(readiness.status, 'blocked');
  assert.ok(readiness.blockers.some((item) => item.code === 'sms_disabled'));
});

test('buildProductionReadiness blocks local-only origins', () => {
  const readiness = buildProductionReadiness(
    makeEnv({ CORS_ORIGIN: 'http://localhost:3000,http://127.0.0.1:5173' })
  );
  assert.ok(readiness.blockers.some((item) => item.code === 'cors_origin_local'));
});

test('buildProductionReadiness warns on missing optional production services', () => {
  const readiness = buildProductionReadiness(
    makeEnv({
      CLOUDINARY_CLOUD_NAME: '',
      ADMIN_BOOTSTRAP_PHONES: '+2519XXXXXXXX',
      EXPO_PUBLIC_API_BASE_URL: 'http://localhost:6001',
    })
  );

  assert.equal(readiness.status, 'warning');
  assert.ok(readiness.warnings.some((item) => item.code === 'cloudinary'));
  assert.ok(readiness.warnings.some((item) => item.code === 'admin_bootstrap'));
  assert.ok(readiness.warnings.some((item) => item.code === 'mobile_api_base'));
});

test('shouldEnforceProductionReadiness only enforces in production by default', () => {
  assert.equal(shouldEnforceProductionReadiness({ NODE_ENV: 'production' }), true);
  assert.equal(shouldEnforceProductionReadiness({ NODE_ENV: 'development' }), false);
  assert.equal(
    shouldEnforceProductionReadiness({ NODE_ENV: 'production', ALLOW_UNSAFE_START: 'true' }),
    false
  );
});
