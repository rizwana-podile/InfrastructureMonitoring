const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const errorHandler = require('../../middleware/errorHandler');

function runErr(err) {
  const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
  errorHandler(err, {}, res, () => {});
  return res;
}

describe('InfraWatch errorHandler', () => {
  it('maps malformed JSON to 400, E11000 to 409, and masks 500s in production', () => {
    const syntax = new SyntaxError('Unexpected token');
    syntax.status = 400;
    syntax.body = '{';
    assert.equal(runErr(syntax).statusCode, 400);
    assert.equal(runErr({ code: 11000, message: 'dup' }).statusCode, 409);

    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const prod = runErr(new Error('sensitive db string'));
    process.env.NODE_ENV = prev;
    assert.equal(prod.statusCode, 500);
    assert.equal(prod.body.message, 'Internal Server Error');
  });
});
