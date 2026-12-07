const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { authorize } = require('../../middleware/rbac');
const { app } = require('../../server');

function invokeApp(method, url) {
  return new Promise((resolve) => {
    const req = new EventEmitter();
    req.method = method;
    req.url = url;
    req.headers = { host: 'localhost' };
    req.socket = { remoteAddress: '127.0.0.1' };
    const chunks = [];
    const headers = {};
    const res = new EventEmitter();
    res.statusCode = 200;
    res.setHeader = (k, v) => { headers[k.toLowerCase()] = v; };
    res.getHeader = (k) => headers[k.toLowerCase()];
    res.removeHeader = (k) => { delete headers[k.toLowerCase()]; };
    res.writeHead = (c, h = {}) => { res.statusCode = c; Object.entries(h).forEach(([k, v]) => res.setHeader(k, v)); };
    res.write = (c) => { chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(String(c))); };
    res.end = (c) => {
      if (c) res.write(c);
      const raw = Buffer.concat(chunks).toString('utf8');
      resolve({ statusCode: res.statusCode, body: raw ? JSON.parse(raw) : null });
    };
    app(req, res);
  });
}

describe('InfraWatch RBAC middleware and /api/health', () => {
  it('enforces authorize roles (401/403/next)', () => {
    const res401 = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json() { return this; } };
    authorize('admin')({}, res401, () => {});
    assert.equal(res401.statusCode, 401);

    const res403 = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json() { return this; } };
    authorize('admin')({ user: { role: 'viewer' } }, res403, () => {});
    assert.equal(res403.statusCode, 403);

    let ok = false;
    authorize('admin', 'devops')({ user: { role: 'devops' } }, res401, () => { ok = true; });
    assert.equal(ok, true);
  });

  it('returns 200 healthy from /api/health', async () => {
    const health = await invokeApp('GET', '/api/health');
    assert.equal(health.statusCode, 200);
    assert.equal(health.body.status, 'healthy');
  });
});
