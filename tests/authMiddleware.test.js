const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const { getUserFromToken } = require('../middleware/auth');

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
