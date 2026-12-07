const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { securityHeaders, buildCorsOptions } = require('../../middleware/securityHeaders');

describe('InfraWatch security headers and CORS allowlist', () => {
  it('sets defensive headers and blocks unlisted origins', () => {
    const headers = {};
    securityHeaders({}, { setHeader: (k, v) => { headers[k] = v; } }, () => {});
    assert.equal(headers['X-Content-Type-Options'], 'nosniff');
    assert.equal(headers['X-Frame-Options'], 'DENY');

    const opts = buildCorsOptions('https://infrawatch.example.com');
    let err = null;
    opts.origin('https://evil.example.com', (e) => { err = e; });
    assert.ok(err instanceof Error);
  });
});
