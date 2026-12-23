const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { getAllowedOrigins, buildCorsOptions } = require('../../middleware/securityHeaders');

describe('InfraWatch securityHeaders CORS guards', () => {
  it('strips wildcard origin in production and returns 403 for disallowed origins', () => {
    assert.deepEqual(getAllowedOrigins('*, https://ops.example.com', 'production'), ['https://ops.example.com']);
    const opts = buildCorsOptions('https://ops.example.com', 'production');
    let err = null;
    opts.origin('https://evil.example.com', (e) => { err = e; });
    assert.equal(err.statusCode, 403);
  });
});
