const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const Log = require('../../models/Log');
const { getLogs, createLog } = require('../../controllers/logController');

function mkRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
  };
}

describe('InfraWatch logController validation and pagination', () => {
  it('rejects malformed or inverted date ranges', async () => {
    const r1 = mkRes();
    await getLogs({ query: { startDate: 'not-a-date' } }, r1, () => {});
    assert.equal(r1.statusCode, 400);

    const r2 = mkRes();
    await getLogs({ query: { startDate: '2026-12-10', endDate: '2026-12-01' } }, r2, () => {});
    assert.equal(r2.statusCode, 400);
  });

  it('clamps pagination and escapes search regex', async () => {
    const origFind = Log.find;
    const origCount = Log.countDocuments;
    let capturedQuery = null;
    let capturedSkip = null;
    let capturedLimit = null;
    Log.countDocuments = async () => 0;
    Log.find = (q) => {
      capturedQuery = q;
      return {
        sort: () => ({
          skip: (s) => {
            capturedSkip = s;
            return {
              limit: async (l) => {
                capturedLimit = l;
                return [];
              },
            };
          },
        }),
      };
    };

    try {
      const res = mkRes();
      await getLogs({ query: { search: 'err[500]+', page: '-2', limit: '99999' } }, res, () => {});
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.page, 1);
      assert.equal(capturedSkip, 0);
      assert.equal(capturedLimit, 500);
      assert.equal(capturedQuery.$or[0].message.$regex, 'err\\[500\\]\\+');
    } finally {
      Log.find = origFind;
      Log.countDocuments = origCount;
    }
  });

  it('rejects blank message and invalid log levels in createLog', async () => {
    const r1 = mkRes();
    await createLog({ body: { message: '   ' } }, r1, () => {});
    assert.equal(r1.statusCode, 400);

    const r2 = mkRes();
    await createLog({ body: { message: 'disk full', level: 'TRACE' } }, r2, () => {});
    assert.equal(r2.statusCode, 400);
  });
});
