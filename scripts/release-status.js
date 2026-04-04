#!/usr/bin/env node

require('dotenv').config();

const { buildProductionReadiness } = require('../config/productionReadiness');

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

async function main() {
  const readiness = buildProductionReadiness(process.env);
  const targetUrl = process.env.TARGET_URL;

  console.log(`Local production readiness: ${readiness.status.toUpperCase()}`);
  console.log(`- blockers: ${readiness.summary.blockerCount}`);
  console.log(`- warnings: ${readiness.summary.warningCount}`);

  if (targetUrl) {
    console.log(`\nRemote target: ${targetUrl}`);
    try {
      const [health, live, ready] = await Promise.all([
        fetchJson(`${targetUrl}/health`),
        fetchJson(`${targetUrl}/health/live`),
        fetchJson(`${targetUrl}/health/ready`)
      ]);

      console.log(`- /health: ${health.status}`);
      console.log(`- /health/live: ${live.status}`);
      console.log(`- /health/ready: ${ready.status}`);

      if (health.body?.productionReadiness) {
        console.log(`- remote production readiness: ${health.body.productionReadiness.status}`);
      }
    } catch (error) {
      console.error(`- remote health check failed: ${error.message}`);
      process.exit(1);
    }
  }

  if (readiness.blockers.length > 0) {
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
