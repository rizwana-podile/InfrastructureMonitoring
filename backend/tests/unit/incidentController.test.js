const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const Incident = require('../../models/Incident');
const { getIncidents, getIncidentById, createIncident, updateIncidentStatus } = require('../../controllers/incidentController');

function mkRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
  };
}

describe('InfraWatch incidentController validation and regex escaping', () => {
  it('escapes regex metacharacters in getIncidents search', async () => {
    const origFind = Incident.find;
    const origCount = Incident.countDocuments;
    let capturedQuery = null;
    Incident.find = (q) => {
      capturedQuery = q;
      return { sort: async () => [] };
    };
    Incident.countDocuments = async () => 0;

    try {
      const res = mkRes();
      await getIncidents({ query: { search: 'db[0]+(err)' } }, res, () => {});
      assert.equal(res.statusCode, 200);
      assert.equal(capturedQuery.$or[0].incidentId.$regex, 'db\\[0\\]\\+\\(err\\)');
    } finally {
      Incident.find = origFind;
      Incident.countDocuments = origCount;
    }
  });

  it('rejects malformed ObjectId, blank title, invalid severity, and invalid status', async () => {
    const r1 = mkRes();
    await getIncidentById({ params: { id: 'bad-id' } }, r1, () => {});
    assert.equal(r1.statusCode, 400);

    const r2 = mkRes();
    await createIncident({ body: { title: '   ', description: 'Outage' }, user: { name: 'Ops', _id: 'u1' } }, r2, () => {});
    assert.equal(r2.statusCode, 400);

    const r3 = mkRes();
    await createIncident({ body: { title: 'Outage', description: 'Down', severity: 'EXTREME' }, user: { name: 'Ops', _id: 'u1' } }, r3, () => {});
    assert.equal(r3.statusCode, 400);

    const r4 = mkRes();
    await updateIncidentStatus({ params: { id: '507f1f77bcf86cd799439011' }, body: { status: 'Deleted' }, user: { name: 'Ops' } }, r4, () => {});
    assert.equal(r4.statusCode, 400);
  });
});
