const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const { getUserFromToken, allowApiKeyOrRoles } = require('../middleware/auth');

test('getUserFromToken decodes JWT payload into user object', () => {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret';

  const token = jwt.sign(
    {
      sub: 'user-id-123',
      phone: '+251911223344',
      roles: ['seller'],
      primaryRole: 'seller'
    },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  const user = getUserFromToken(token);
  assert.equal(user.userId, 'user-id-123');
  assert.equal(user.phone, '+251911223344');
  assert.deepEqual(user.roles, ['seller']);
  assert.equal(user.primaryRole, 'seller');

  process.env.JWT_SECRET = previous;
});

test('allowApiKeyOrRoles blocks seller when only agent and admin are allowed', () => {
  const middleware = allowApiKeyOrRoles(['agent', 'admin']);
  const req = {
    authType: 'user',
    user: {
      roles: ['seller'],
    },
  };

  let statusCode = null;
  let responseBody = null;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    },
  };

  let nextCalled = false;
  middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(statusCode, 403);
  assert.deepEqual(responseBody, { message: 'Forbidden' });
});

test('allowApiKeyOrRoles allows agent when agent role is permitted', () => {
  const middleware = allowApiKeyOrRoles(['agent', 'admin']);
  const req = {
    authType: 'user',
    user: {
      roles: ['agent'],
    },
  };

  const res = {
    status() {
      throw new Error('status should not be called');
    },
    json() {
      throw new Error('json should not be called');
    },
  };

  let nextCalled = false;
  middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
});
