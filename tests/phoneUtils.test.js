const test = require('node:test');
const assert = require('node:assert/strict');

const { normalizePhone } = require('../utils/phoneUtils');

test('normalizePhone normalizes Ethiopian local format', () => {
  assert.equal(normalizePhone('0911223344'), '+251911223344');
});

test('normalizePhone normalizes Ethiopian international format without plus', () => {
  assert.equal(normalizePhone('251911223344'), '+251911223344');
});

test('normalizePhone preserves valid plus format', () => {
  assert.equal(normalizePhone('+251911223344'), '+251911223344');
});

test('normalizePhone accepts global formatted numbers', () => {
  assert.equal(normalizePhone('+1 (202) 555-0123'), '+12025550123');
  assert.equal(normalizePhone('+44 20 7946 0958'), '+442079460958');
});

test('normalizePhone accepts 00-prefixed international numbers', () => {
  assert.equal(normalizePhone('0049 30 901820'), '+4930901820');
});

test('normalizePhone accepts global digits-only numbers', () => {
  assert.equal(normalizePhone('12025550123'), '+12025550123');
});

test('normalizePhone rejects invalid values', () => {
  assert.equal(normalizePhone('abc123'), null);
  assert.equal(normalizePhone(''), null);
  assert.equal(normalizePhone('+0012345'), null);
  assert.equal(normalizePhone('0012345'), null);
});
