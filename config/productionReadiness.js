function parseBoolean(value) {
  return ['true', '1', 'yes', 'on'].includes(String(value || '').toLowerCase());
}

function isPlaceholder(value) {
  if (!value) return true;

  const normalized = String(value).toLowerCase();
  return (
    normalized.includes('replace-with') ||
    normalized.includes('your_') ||
    normalized.includes('example') ||
    normalized.includes('username:password') ||
    normalized.includes('changeme')
  );
}

function hasOnlyLocalOrigins(value) {
  const origins = String(value || '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  if (origins.length === 0) return true;

  return origins.every((origin) =>
    origin.includes('localhost') ||
    origin.includes('127.0.0.1') ||
    origin.includes('10.0.2.2')
  );
}

function addIssue(target, severity, code, message) {
  target.push({ severity, code, message });
}

function buildProductionReadiness(env = process.env) {
  const blockers = [];
  const warnings = [];

  const mongoUri = env.MONGO_URI;
  const jwtSecret = env.JWT_SECRET;
  const corsOrigin = env.CORS_ORIGIN;
  const apiKeys = env.API_KEYS;
  const smsEnabled = parseBoolean(env.SMS_ENABLED);
  const otpDebug = parseBoolean(env.OTP_DEBUG) || parseBoolean(env.OTP_DEBUG_EXPOSE);
  const bullmqEnabled = parseBoolean(env.BULLMQ_ENABLED);
  const searchSyncEnabled = parseBoolean(env.SEARCH_SYNC_ENABLED);

  if (!mongoUri || isPlaceholder(mongoUri)) {
    addIssue(blockers, 'blocker', 'mongo_uri', 'MONGO_URI is missing or still uses a placeholder value.');
  }

  if (!jwtSecret || isPlaceholder(jwtSecret) || String(jwtSecret).length < 24) {
    addIssue(blockers, 'blocker', 'jwt_secret', 'JWT_SECRET must be set to a strong production secret.');
  }

  if (!corsOrigin) {
    addIssue(blockers, 'blocker', 'cors_origin', 'CORS_ORIGIN must be configured for production clients.');
  } else if (hasOnlyLocalOrigins(corsOrigin)) {
    addIssue(blockers, 'blocker', 'cors_origin_local', 'CORS_ORIGIN still points only to local development origins.');
  }

  if (parseBoolean(env.ENABLE_API_KEY_AUTH) && (!apiKeys || isPlaceholder(apiKeys))) {
    addIssue(blockers, 'blocker', 'api_keys', 'API_KEYS must be configured when API key auth is enabled.');
  }

  if (!smsEnabled) {
    addIssue(blockers, 'blocker', 'sms_disabled', 'SMS_ENABLED is false, so OTP login is not production-ready.');
  }

  if (smsEnabled) {
    ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_PHONE_NUMBER'].forEach((key) => {
      if (!env[key] || isPlaceholder(env[key])) {
        addIssue(blockers, 'blocker', key.toLowerCase(), `${key} must be configured when SMS is enabled.`);
      }
    });
  }

  if (otpDebug) {
    addIssue(blockers, 'blocker', 'otp_debug', 'OTP debug exposure must be disabled in production.');
  }

  if (bullmqEnabled && (!env.REDIS_URL || isPlaceholder(env.REDIS_URL))) {
    addIssue(blockers, 'blocker', 'redis_url', 'REDIS_URL must be configured when BullMQ is enabled.');
  }

  if (searchSyncEnabled && (!env.SEARCH_ENGINE_URL || isPlaceholder(env.SEARCH_ENGINE_URL))) {
    addIssue(blockers, 'blocker', 'search_engine', 'SEARCH_ENGINE_URL must be configured when search sync is enabled.');
  }

  if (!env.CLOUDINARY_CLOUD_NAME || isPlaceholder(env.CLOUDINARY_CLOUD_NAME)) {
    addIssue(warnings, 'warning', 'cloudinary', 'Cloudinary is not configured, so media uploads will not be production-ready.');
  }

  if (!env.ADMIN_BOOTSTRAP_PHONES || String(env.ADMIN_BOOTSTRAP_PHONES).includes('XXXXXXXX')) {
    addIssue(warnings, 'warning', 'admin_bootstrap', 'ADMIN_BOOTSTRAP_PHONES still looks like a placeholder.');
  }

  if (!env.EXPO_PUBLIC_API_BASE_URL || String(env.EXPO_PUBLIC_API_BASE_URL).includes('localhost')) {
    addIssue(warnings, 'warning', 'mobile_api_base', 'EXPO_PUBLIC_API_BASE_URL is missing or still points at localhost.');
  }

  return {
    status: blockers.length > 0 ? 'blocked' : warnings.length > 0 ? 'warning' : 'ready',
    blockers,
    warnings,
    checkedAt: new Date().toISOString(),
    summary: {
      blockerCount: blockers.length,
      warningCount: warnings.length,
      smsEnabled,
      bullmqEnabled,
      searchSyncEnabled
    }
  };
}

function assertProductionReadiness(env = process.env) {
  const readiness = buildProductionReadiness(env);
  if (readiness.blockers.length > 0) {
    const error = new Error(
      `Production readiness failed:\n${readiness.blockers.map((item) => ` - ${item.message}`).join('\n')}`
    );
    error.readiness = readiness;
    throw error;
  }
  return readiness;
}

function shouldEnforceProductionReadiness(env = process.env) {
  return String(env.NODE_ENV).toLowerCase() === 'production' && !parseBoolean(env.ALLOW_UNSAFE_START);
}

module.exports = {
  buildProductionReadiness,
  assertProductionReadiness,
  shouldEnforceProductionReadiness,
  parseBoolean,
  isPlaceholder,
};
