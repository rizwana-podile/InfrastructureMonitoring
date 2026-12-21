const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { extractBearerToken, getJwtSecret } = require('../../middleware/auth');

describe('InfraWatch auth middleware', () => {
  const origEnv = process.env.NODE_ENV;
  const origSecret = process.env.JWT_SECRET;
  afterEach(() => {
    process.env.NODE_ENV = origEnv;
    if (origSecret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = origSecret;
  });

  it('strictly parses Bearer headers', () => {
    assert.equal(extractBearerToken('Bearer tok123'), 'tok123');
    assert.equal(extractBearerToken('Bearer a b'), null);
    assert.equal(extractBearerToken('Token abc'), null);
  });

  it('throws in production without JWT_SECRET', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.JWT_SECRET;
    assert.throws(() => getJwtSecret(), /JWT_SECRET/);
  });
});
