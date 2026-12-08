const test = require('node:test');
const assert = require('node:assert/strict');
const serviceController = require('../../controllers/serviceController');

function createRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; }
  };
}

test('validateServiceInput enforces name, ObjectId, port 1..65535, and checkType allowlist', () => {
  assert.ok(serviceController._helpers.validateServiceInput({ name: ' ', serverId: '507f1f77bcf86cd799439011', port: 80 }).error);
  assert.ok(serviceController._helpers.validateServiceInput({ name: 'nginx', serverId: 'bad', port: 80 }).error);
  assert.ok(serviceController._helpers.validateServiceInput({ name: 'nginx', serverId: '507f1f77bcf86cd799439011', port: 70000 }).error);
  assert.ok(serviceController._helpers.validateServiceInput({ name: 'nginx', serverId: '507f1f77bcf86cd799439011', port: 80, checkType: 'BAD' }).error);

  const ok = serviceController._helpers.validateServiceInput({
    name: '  nginx  ',
    serverId: '507f1f77bcf86cd799439011',
    port: 443,
    checkType: 'https'
  });
  assert.equal(ok.error, null);
  assert.equal(ok.data.name, 'nginx');
  assert.equal(ok.data.checkType, 'HTTPS');
});

test('checkServiceHealth and deleteService return 400 for malformed service IDs', async () => {
  const resHealth = createRes();
  await serviceController.checkServiceHealth({ params: { id: 'bad-id' } }, resHealth, (e) => { throw e; });
  assert.equal(resHealth.statusCode, 400);

  const resDel = createRes();
  await serviceController.deleteService({ params: { id: 'bad-id' } }, resDel, (e) => { throw e; });
  assert.equal(resDel.statusCode, 400);
});
