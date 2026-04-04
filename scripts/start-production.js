#!/usr/bin/env node

require('dotenv').config();

const { spawn } = require('node:child_process');
const {
  assertProductionReadiness,
  shouldEnforceProductionReadiness,
} = require('../config/productionReadiness');

if (shouldEnforceProductionReadiness(process.env)) {
  try {
    const readiness = assertProductionReadiness(process.env);
    if (readiness.warnings.length > 0) {
      console.warn('Production readiness warnings:');
      readiness.warnings.forEach((item) => console.warn(` - ${item.message}`));
    }
  } catch (error) {
    console.error(error.message);
    console.error('\nIf you must bypass this temporarily, set ALLOW_UNSAFE_START=true.');
    process.exit(1);
  }
}

const child = spawn(process.execPath, ['server.js'], {
  stdio: 'inherit',
  cwd: process.cwd(),
  env: process.env,
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
