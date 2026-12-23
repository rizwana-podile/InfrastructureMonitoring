const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createRateLimiter } = require('../../middleware/rateLimiter');

const mkRes = () => ({
  statusCode: 200, headers: {},
  setHeader(k, v) { this.headers[k] = v; },
  status(c) { this.statusCode = c; return this; },
  json(b) { this.body = b; return this; }
});

describe('InfraWatch rateLimiter eviction', () => {
  it('emits X-RateLimit headers and blocks after max hits', () => {
    const limiter = createRateLimiter({ windowMs: 60000, max: 2 });
    const r1 = mkRes(); const r2 = mkRes(); const r3 = mkRes();
    limiter({ ip: '1.1.1.1' }, r1, () => {});
    limiter({ ip: '1.1.1.1' }, r2, () => {});
    limiter({ ip: '1.1.1.1' }, r3, () => {});
    assert.equal(r1.headers['X-RateLimit-Remaining'], '1');
    assert.equal(r3.statusCode, 429);
  });

  it('evicts expired IP keys', async () => {
    const limiter = createRateLimiter({ windowMs: 25, max: 5 });
    limiter({ ip: '2.2.2.2' }, mkRes(), () => {});
    assert.equal(limiter.getTrackedKeyCount(), 1);
    await new Promise((r) => setTimeout(r, 40));
    limiter.pruneExpired();
    assert.equal(limiter.getTrackedKeyCount(), 0);
  });
});
