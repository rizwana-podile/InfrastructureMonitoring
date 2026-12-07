const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const Server = require('../../models/Server');
const { getServers, getServerById, createServer } = require('../../controllers/serverController');

function mkRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
  };
}

describe('InfraWatch serverController search and validation', () => {
  it('escapes regex metacharacters in getServers search', async () => {
    const origFind = Server.find;
    let capturedQuery = null;
    Server.find = (q) => {
      capturedQuery = q;
      return { sort: async () => [] };
    };

    try {
      const res = mkRes();
      await getServers({ query: { search: '10.0.0.[1]+' } }, res, () => {});
      assert.equal(res.statusCode, 200);
      assert.equal(capturedQuery.$or[2].ipAddress.$regex, '10\\.0\\.0\\.\\[1\\]\\+');
    } finally {
      Server.find = origFind;
    }
  });

  it('rejects malformed ObjectId, blank fields, and out-of-range monitoringInterval', async () => {
    const r1 = mkRes();
    await getServerById({ params: { id: 'not-valid' } }, r1, () => {});
    assert.equal(r1.statusCode, 400);

    const r2 = mkRes();
    await createServer({ body: { name: '   ', hostname: 'h1', ipAddress: '10.0.0.1' }, user: { name: 'Ops' } }, r2, () => {});
    assert.equal(r2.statusCode, 400);

    const r3 = mkRes();
    await createServer({ body: { name: 'web1', hostname: 'h1', ipAddress: '10.0.0.1', monitoringInterval: 1 }, user: { name: 'Ops' } }, r3, () => {});
    assert.equal(r3.statusCode, 400);
  });
});
