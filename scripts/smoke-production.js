#!/usr/bin/env node

const requiredTarget = process.env.TARGET_URL;

const remediationByCode = {
  mongo_uri: 'Set a valid production MONGO_URI and confirm database access from the deployed host.',
  jwt_secret: 'Set JWT_SECRET to a strong production secret before starting the API.',
  cors_origin: 'Configure CORS_ORIGIN with the real production web and admin origins.',
  cors_origin_local: 'Replace localhost-only CORS_ORIGIN values with real deployed origins.',
  api_keys: 'Set API_KEYS to strong values if API key auth is enabled.',
  sms_disabled: 'Enable SMS in production so OTP login can work for real users.',
  twilio_account_sid: 'Set TWILIO_ACCOUNT_SID for the live SMS provider.',
  twilio_auth_token: 'Set TWILIO_AUTH_TOKEN for the live SMS provider.',
  twilio_phone_number: 'Set TWILIO_PHONE_NUMBER for outbound OTP delivery.',
  otp_debug: 'Disable OTP_DEBUG and OTP_DEBUG_EXPOSE in production.',
  redis_url: 'Set REDIS_URL if BullMQ is enabled in production.',
  search_engine: 'Set SEARCH_ENGINE_URL if search sync is enabled.',
  cloudinary: 'Configure Cloudinary credentials before enabling live media uploads.',
  admin_bootstrap: 'Replace ADMIN_BOOTSTRAP_PHONES placeholder with real admin numbers.',
  mobile_api_base: 'Set EXPO_PUBLIC_API_BASE_URL to the deployed API origin for release builds.',
};

async function fetchJson(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(10000),
    headers: { Accept: 'application/json' }
  });

  let body = null;
  try {
    body = await response.json();
  } catch (_error) {
    body = null;
  }

  return { ok: response.ok, status: response.status, body };
}

function printReadiness(readiness) {
  console.log(`production readiness -> ${readiness.status}`);

  if (readiness.blockers?.length) {
    console.log('\nRemote blockers:');
    readiness.blockers.forEach((item) => {
      console.log(`- ${item.message}`);
      if (remediationByCode[item.code]) {
        console.log(`  fix: ${remediationByCode[item.code]}`);
      }
    });
  }

  if (readiness.warnings?.length) {
    console.log('\nRemote warnings:');
    readiness.warnings.forEach((item) => {
      console.log(`- ${item.message}`);
      if (remediationByCode[item.code]) {
        console.log(`  fix: ${remediationByCode[item.code]}`);
      }
    });
  }
}

function printReadyEndpoint(body) {
  if (!body) return;

  console.log('\nReadiness details:');
  console.log(`- dbReady: ${body.dbReady}`);
  console.log(`- appShuttingDown: ${body.appShuttingDown}`);
}

async function main() {
  if (!requiredTarget) {
    console.error('TARGET_URL is required, for example TARGET_URL=https://api.example.com');
    process.exit(1);
  }

  const health = await fetchJson(`${requiredTarget}/health`);
  const live = await fetchJson(`${requiredTarget}/health/live`);
  const ready = await fetchJson(`${requiredTarget}/health/ready`);

  console.log(`/health -> ${health.status}`);
  console.log(`/health/live -> ${live.status}`);
  console.log(`/health/ready -> ${ready.status}`);

  if (health.body?.productionReadiness) {
    printReadiness(health.body.productionReadiness);
  }

  if (!ready.ok) {
    printReadyEndpoint(ready.body);
  }

  if (!health.ok || !live.ok || !ready.ok) {
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
