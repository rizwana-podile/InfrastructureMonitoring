const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createRateLimiter } = require('../../middleware/rateLimiter');
const { validateRegister, validateLogin } = require('../../middleware/validateAuth');

function mkRes() {
  return { statusCode: 200, headers: {}, body: null, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
}

describe('InfraWatch auth rate limiter and validators', () => {
  it('blocks excess requests with 429 and rejects invalid payloads', () => {
    const limiter = createRateLimiter({ windowMs: 60000, max: 1 });
    let count = 0;
    limiter({ ip: '8.8.8.8' }, mkRes(), () => { count += 1; });
    const blocked = mkRes();
    limiter({ ip: '8.8.8.8' }, blocked, () => { count += 1; });
    assert.equal(count, 1);
    assert.equal(blocked.statusCode, 429);

    const r1 = mkRes();
    validateRegister({ body: { name: 'A', email: 'bad', password: '123' } }, r1, () => {});
    assert.equal(r1.statusCode, 400);

    const r2 = mkRes();
    validateLogin({ body: { email: 'bad', password: '' } }, r2, () => {});
    assert.equal(r2.statusCode, 400);
  });
});
