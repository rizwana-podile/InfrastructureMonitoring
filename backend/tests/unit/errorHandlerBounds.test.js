const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const errorHandler = require('../../middleware/errorHandler');

function invoke(err) {
  const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
  errorHandler(err, {}, res, () => {});
  return res;
}

describe('InfraWatch errorHandler bounds', () => {
  it('clamps invalid status codes to 500 and handles primitive errors', () => {
    assert.equal(invoke({ statusCode: 200, message: 'bad' }).statusCode, 500);
    assert.equal(invoke('boom').statusCode, 500);
    assert.equal(invoke({ name: 'ValidationError', errors: { a: null, b: { message: 'bad b' } } }).statusCode, 400);
  });
});
