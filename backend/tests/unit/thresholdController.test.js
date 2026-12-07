const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const Threshold = require('../../models/Threshold');
const { updateGlobalThresholds, updateServerThreshold, deleteServerThreshold } = require('../../controllers/thresholdController');

function mkRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
  };
}

describe('InfraWatch thresholdController validation', () => {
  it('rejects out-of-range percentages and inverted warning/critical thresholds', async () => {
    const origFindOne = Threshold.findOne;
    Threshold.findOne = async () => ({ cpuWarning: 70, cpuCritical: 90, save: async () => {} });
    try {
      const r1 = mkRes();
      await updateGlobalThresholds({ body: { cpuWarning: 120 } }, r1, () => {});
      assert.equal(r1.statusCode, 400);

      const r2 = mkRes();
      await updateGlobalThresholds({ body: { cpuWarning: 95, cpuCritical: 80 } }, r2, () => {});
      assert.equal(r2.statusCode, 400);

      const r3 = mkRes();
      await updateGlobalThresholds({ body: { memoryWarning: -5 } }, r3, () => {});
      assert.equal(r3.statusCode, 400);
    } finally {
      Threshold.findOne = origFindOne;
    }
  });

  it('validates ObjectId format on server threshold endpoints', async () => {
    const r1 = mkRes();
    await updateServerThreshold({ params: { serverId: 'bad-id' }, body: {} }, r1, () => {});
    assert.equal(r1.statusCode, 400);

    const r2 = mkRes();
    await deleteServerThreshold({ params: { serverId: 'bad-id' } }, r2, () => {});
    assert.equal(r2.statusCode, 400);
  });
});
