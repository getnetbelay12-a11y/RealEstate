#!/usr/bin/env node

require('dotenv').config();

const { buildProductionReadiness } = require('../config/productionReadiness');

const readiness = buildProductionReadiness(process.env);

console.log(`Production readiness: ${readiness.status.toUpperCase()}`);

if (readiness.blockers.length > 0) {
  console.log('\nBlockers:');
  readiness.blockers.forEach((item) => console.log(`- ${item.message}`));
}

if (readiness.warnings.length > 0) {
  console.log('\nWarnings:');
  readiness.warnings.forEach((item) => console.log(`- ${item.message}`));
}

process.exit(readiness.blockers.length > 0 ? 1 : 0);
