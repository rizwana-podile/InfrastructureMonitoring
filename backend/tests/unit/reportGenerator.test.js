const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const {
  parseDateRange,
  roundMetric,
  normalizeFleetMetricStats,
  normalizeServerMetricStats,
  calculateAverageAvailability,
} = require('../../reports/reportGenerator');
const { sanitizeCsvCell, exportCSV } = require('../../controllers/reportController');

describe('InfraWatch reportGenerator and reportController helpers', () => {
  it('validates date ranges and rejects malformed or inverted dates with 400', () => {
    const valid = parseDateRange('2026-01-01T00:00:00Z', '2026-01-02T00:00:00Z');
    assert.equal(valid.start.toISOString(), '2026-01-01T00:00:00.000Z');
    assert.equal(valid.end.toISOString(), '2026-01-02T00:00:00.000Z');

    assert.throws(() => parseDateRange('not-a-date', '2026-01-02T00:00:00Z'), {
      statusCode: 400,
    });
    assert.throws(() => parseDateRange('2026-01-02T00:00:00Z', 'bad-date'), {
      statusCode: 400,
    });
    assert.throws(() => parseDateRange('2026-01-05T00:00:00Z', '2026-01-02T00:00:00Z'), {
      statusCode: 400,
    });
  });

  it('normalizes empty or partial fleet and server metric stats to 0 instead of fake numbers', () => {
    assert.deepEqual(normalizeFleetMetricStats([]), {
      avgCpu: 0,
      maxCpu: 0,
      avgMemory: 0,
      maxMemory: 0,
      avgDisk: 0,
    });

    assert.deepEqual(normalizeFleetMetricStats([{ avgCpu: 33.36, maxCpu: null }]), {
      avgCpu: 33.4,
      maxCpu: 0,
      avgMemory: 0,
      maxMemory: 0,
      avgDisk: 0,
    });

    assert.deepEqual(normalizeServerMetricStats([]), {
      avgCpu: 0,
      minCpu: 0,
      maxCpu: 0,
      avgMemory: 0,
      maxMemory: 0,
      avgDisk: 0,
      totalMetricSamples: 0,
    });
  });

  it('preserves explicit 0% server availability and guards non-finite roundMetric inputs', () => {
    assert.equal(calculateAverageAvailability([]), 0);
    assert.equal(
      calculateAverageAvailability([{ availabilityPercent: 0 }, { availabilityPercent: 100 }]),
      50
    );
    assert.equal(roundMetric(NaN), 0);
    assert.equal(roundMetric(undefined), 0);
    assert.equal(roundMetric(12.345, 2), 12.35);
  });

  it('neutralizes CSV formula prefixes and rejects invalid export types', async () => {
    assert.equal(sanitizeCsvCell('=CMD("calc")'), '\'=CMD("calc")');
    assert.equal(sanitizeCsvCell('+1+1'), '\'+1+1');
    assert.equal(sanitizeCsvCell('-2+3'), '\'-2+3');
    assert.equal(sanitizeCsvCell('@SUM(A1:A2)'), '\'@SUM(A1:A2)');
    assert.equal(sanitizeCsvCell('WEB-SERVER-01'), 'WEB-SERVER-01');
    assert.equal(sanitizeCsvCell(null), '');

    let statusCode = null;
    let body = null;
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(payload) {
        body = payload;
        return this;
      },
    };

    await exportCSV({ query: { type: '../../etc/passwd' } }, res, () => {});
    assert.equal(statusCode, 400);
    assert.equal(body.success, false);
  });
});
