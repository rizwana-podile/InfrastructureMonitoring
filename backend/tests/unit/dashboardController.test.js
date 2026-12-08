const test = require('node:test');
const assert = require('node:assert/strict');
const dashboardController = require('../../controllers/dashboardController');

function createRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; }
  };
}

test('parseTimeRange validates allowed windows and rejects invalid ranges', () => {
  assert.equal(dashboardController._helpers.parseTimeRange('24h').error, null);
  assert.equal(dashboardController._helpers.parseTimeRange('7D').durationMs, 7 * 24 * 60 * 60 * 1000);
  assert.ok(dashboardController._helpers.parseTimeRange('999d').error);
});

test('roundMetric handles null, undefined, and NaN safely', () => {
  assert.equal(dashboardController._helpers.roundMetric(null), 0);
  assert.equal(dashboardController._helpers.roundMetric(undefined), 0);
  assert.equal(dashboardController._helpers.roundMetric(Number.NaN), 0);
  assert.equal(dashboardController._helpers.roundMetric(45.678), 45.7);
});

test('getExecutiveOverview returns 400 on invalid timeRange query parameter', async () => {
  const res = createRes();
  await dashboardController.getExecutiveOverview({ query: { timeRange: 'invalid' } }, res, (e) => { throw e; });
  assert.equal(res.statusCode, 400);
});
