const test = require('node:test');
const assert = require('node:assert/strict');

const { parseAllowedOrigins, buildCorsOptions } = require('../config/cors');

test('parseAllowedOrigins parses comma-separated origins', () => {
  const previous = process.env.CORS_ORIGIN;
  process.env.CORS_ORIGIN = 'http://localhost:3000, https://shega.et';

  const origins = parseAllowedOrigins();
  assert.deepEqual(origins, ['http://localhost:3000', 'https://shega.et']);

  process.env.CORS_ORIGIN = previous;
});

test('buildCorsOptions allows matching origin and blocks unknown origin', async () => {
  const previous = process.env.CORS_ORIGIN;
  process.env.CORS_ORIGIN = 'https://app.shega.et';
  const options = buildCorsOptions();

  await new Promise((resolve, reject) => {
    options.origin('https://app.shega.et', (err, allowed) => {
      if (err) return reject(err);
      assert.equal(allowed, true);
      resolve();
    });
  });

  await new Promise((resolve) => {
    options.origin('https://evil.example', (err) => {
      assert.ok(err);
      resolve();
    });
  });

  process.env.CORS_ORIGIN = previous;
});
