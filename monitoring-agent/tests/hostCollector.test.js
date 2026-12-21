const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { collectHostMetrics } = require('../collector/hostCollector');

describe('hostCollector telemetry output', () => {
  it('returns valid bounded CPU/memory/disk metrics with override serverName', () => {
    const m = collectHostMetrics('TEST-NODE-01');
    assert.equal(m.serverName, 'TEST-NODE-01');
    assert.ok(m.cpu.usagePercent >= 0 && m.cpu.usagePercent <= 100);
    assert.ok(m.memory.usagePercent >= 0 && m.memory.usagePercent <= 100);
    assert.ok(m.disk.totalBytes > 0);
    assert.ok(typeof m.ipAddress === 'string' && m.ipAddress.length > 0);
  });
});
