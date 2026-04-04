const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');
const mongoose = require('mongoose');

const healthRoutes = require('../routes/healthRoutes');

function createApp() {
  const app = express();
  app.locals.isShuttingDown = false;
  app.use('/health', healthRoutes);
  return app;
}

test('GET /health/live responds alive', async () => {
  const app = createApp();
  const response = await request(app).get('/health/live');

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.status, 'alive');
});

test('GET /health exposes coarse readiness status without detailed production internals', async () => {
  const app = createApp();
  const response = await request(app).get('/health');

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.status, 'ok');
  assert.ok(typeof response.body.readinessStatus === 'string');
  assert.equal(response.body.productionReadiness, undefined);
});

test('GET /health/ready returns not_ready if shutting down', async () => {
  const app = createApp();
  app.locals.isShuttingDown = true;

  const response = await request(app).get('/health/ready');

  assert.equal(response.statusCode, 503);
  assert.equal(response.body.status, 'not_ready');
  assert.equal(response.body.appShuttingDown, true);
});

test('GET /health/ready returns not_ready when db is disconnected', async () => {
  const app = createApp();
  const originalReadyState = mongoose.connection.readyState;

  Object.defineProperty(mongoose.connection, 'readyState', {
    value: 0,
    configurable: true
  });

  const response = await request(app).get('/health/ready');

  assert.equal(response.statusCode, 503);
  assert.equal(response.body.status, 'not_ready');

  Object.defineProperty(mongoose.connection, 'readyState', {
    value: originalReadyState,
    configurable: true
  });
});
