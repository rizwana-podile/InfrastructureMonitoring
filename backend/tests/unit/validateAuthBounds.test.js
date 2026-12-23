const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { validateRegister, validateLogin } = require('../../middleware/validateAuth');

const mkRes = () => ({ statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } });

describe('InfraWatch validateAuth bounds', () => {
  it('rejects whitespace-only and oversized passwords or emails', () => {
    const r1 = mkRes();
    validateRegister({ body: { name: 'Alice', email: 'a@b.com', password: '      ' } }, r1, () => {});
    assert.equal(r1.statusCode, 400);

    const r2 = mkRes();
    validateLogin({ body: { email: 'a@b.com', password: 'x'.repeat(200) } }, r2, () => {});
    assert.equal(r2.statusCode, 400);

    let ok = false;
    validateRegister({ body: { name: 'Alice', email: 'alice@example.com', password: 'Password1!' } }, mkRes(), () => { ok = true; });
    assert.equal(ok, true);
  });
});
