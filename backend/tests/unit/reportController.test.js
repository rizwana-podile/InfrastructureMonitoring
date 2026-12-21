const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const controller = require('../../controllers/reportController');
const makeRes = () => ({ statusCode: 200, body: null, status(c){this.statusCode=c;return this;}, json(d){this.body=d;return this;} });

describe('reportController exportCSV guards', () => {
  it('rejects unsupported CSV export types with 400', async () => {
    const res = makeRes();
    await controller.exportCSV({ query: { type: 'secrets' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 400);
  });
});
