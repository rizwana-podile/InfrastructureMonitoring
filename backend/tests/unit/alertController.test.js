const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const Alert = require('../../models/Alert');
const { getAlerts, getAlertById, acknowledgeAlert } = require('../../controllers/alertController');

function mkRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
  };
}

describe('InfraWatch alertController query and ID hardening', () => {
  it('escapes regex metacharacters and clamps limit in getAlerts', async () => {
    const origFind = Alert.find;
    const origCount = Alert.countDocuments;
    let capturedQuery = null;
    let capturedLimit = null;
    Alert.find = (q) => {
      capturedQuery = q;
      return {
        sort: () => ({
          limit: async (n) => {
            capturedLimit = n;
            return [];
          },
        }),
      };
    };
    Alert.countDocuments = async () => 0;

    try {
      const res = mkRes();
      await getAlerts({ query: { search: 'cpu[99]+', limit: '99999' } }, res, () => {});
      assert.equal(res.statusCode, 200);
      assert.equal(capturedQuery.$or[0].alertId.$regex, 'cpu\\[99\\]\\+');
      assert.equal(capturedLimit, 500);
    } finally {
      Alert.find = origFind;
      Alert.countDocuments = origCount;
    }
  });

  it('rejects malformed ObjectId in serverId, getAlertById, and acknowledgeAlert', async () => {
    const r1 = mkRes();
    await getAlerts({ query: { serverId: 'bad-id' } }, r1, () => {});
    assert.equal(r1.statusCode, 400);

    const r2 = mkRes();
    await getAlertById({ params: { id: 'bad-id' } }, r2, () => {});
    assert.equal(r2.statusCode, 400);

    const r3 = mkRes();
    await acknowledgeAlert({ params: { id: 'bad-id' }, body: {}, user: { _id: 'u1', name: 'Ops' } }, r3, () => {});
    assert.equal(r3.statusCode, 400);
  });
});
