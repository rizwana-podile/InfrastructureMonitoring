const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { getJwtSecret } = require('../../config/jwt');

describe('InfraWatch JWT configuration', () => {
  const prevSecret = process.env.JWT_SECRET;
  const prevEnv = process.env.NODE_ENV;

  afterEach(() => {
    if (prevSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = prevSecret;
    if (prevEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevEnv;
  });

  it('throws in production when JWT_SECRET is unset', () => {
    delete process.env.JWT_SECRET;
    process.env.NODE_ENV = 'production';
    assert.throws(() => getJwtSecret(), /JWT_SECRET environment variable must be set in production/);
  });

  it('uses explicit secret when set and ephemeral secret in dev', () => {
    delete process.env.JWT_SECRET;
    process.env.NODE_ENV = 'development';
    assert.ok(getJwtSecret().length >= 32);
    process.env.JWT_SECRET = 'infrawatch-test-secret';
    assert.equal(getJwtSecret(), 'infrawatch-test-secret');
  });
});
