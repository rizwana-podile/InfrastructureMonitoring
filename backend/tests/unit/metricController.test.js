const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const Metric = require('../../models/Metric');
const { ingestMetric, getMetrics, getLatestMetrics } = require('../../controllers/metricController');

function mkRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
  };
}

describe('InfraWatch metricController query and payload validation', () => {
  it('rejects non-object payloads, invalid serverIds, and unsupported timeRanges', async () => {
    const r1 = mkRes();
    await ingestMetric({ body: ['invalid'] }, r1, () => {});
    assert.equal(r1.statusCode, 400);

    const r2 = mkRes();
    await getMetrics({ query: { serverId: 'bad-id' } }, r2, () => {});
    assert.equal(r2.statusCode, 400);

    const r3 = mkRes();
    await getMetrics({ query: { timeRange: '999y' } }, r3, () => {});
    assert.equal(r3.statusCode, 400);

    const r4 = mkRes();
    await getLatestMetrics({ query: { serverId: 'bad-id' } }, r4, () => {});
    assert.equal(r4.statusCode, 400);
  });

  it('clamps limit to 1000 in getMetrics', async () => {
    const origFind = Metric.find;
    let capturedLimit = null;
    Metric.find = () => ({
      sort: () => ({
        limit: async (n) => {
          capturedLimit = n;
          return [];
        },
      }),
    });
    try {
      const res = mkRes();
      await getMetrics({ query: { timeRange: '6h', limit: '50000' } }, res, () => {});
      assert.equal(res.statusCode, 200);
      assert.equal(capturedLimit, 1000);
    } finally {
      Metric.find = origFind;
    }
  });
});
