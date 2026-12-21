const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { authorize } = require('../../middleware/rbac');
const makeRes = () => ({ statusCode: 200, body: null, status(c){this.statusCode=c;return this;}, json(d){this.body=d;return this;} });

describe('RBAC authorize middleware', () => {
  it('returns 401 when req.user is absent and 403 for wrong role', () => {
    const r1 = makeRes();
    authorize('admin')({}, r1, () => { throw new Error('should not pass'); });
    assert.equal(r1.statusCode, 401);

    const r2 = makeRes();
    authorize('admin')({ user: { role: 'viewer' } }, r2, () => { throw new Error('should not pass'); });
    assert.equal(r2.statusCode, 403);
  });

  it('calls next when role is authorized', () => {
    let called = false;
    authorize('admin', 'devops')({ user: { role: 'devops' } }, makeRes(), () => { called = true; });
    assert.equal(called, true);
  });
});
