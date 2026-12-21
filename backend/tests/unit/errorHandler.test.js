const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const errorHandler = require('../../middleware/errorHandler');
const makeRes = () => ({ statusCode: 200, body: null, status(c){this.statusCode=c;return this;}, json(d){this.body=d;return this;} });

describe('InfraWatch errorHandler', () => {
  const origEnv = process.env.NODE_ENV;
  afterEach(() => { process.env.NODE_ENV = origEnv; });

  it('returns 400 for malformed JSON SyntaxError and masks 500 in production', () => {
    process.env.NODE_ENV = 'test';
    const r1 = makeRes();
    const syntax = new SyntaxError('Unexpected token');
    syntax.status = 400;
    syntax.body = '{bad';
    errorHandler(syntax, {}, r1, () => {});
    assert.equal(r1.statusCode, 400);

    process.env.NODE_ENV = 'production';
    const r2 = makeRes();
    errorHandler(new Error('secret db url'), {}, r2, () => {});
    assert.equal(r2.statusCode, 500);
    assert.equal(r2.body.message, 'Internal Server Error');
  });
});
