const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { generateVirtualServerMetric } = require('../simulator/virtualAgent');

describe('virtualAgent metric generator', () => {
  it('handles missing serverName and returns bounded CPU/memory metrics', () => {
    const m = generateVirtualServerMetric(null, { isSpike: true });
    assert.equal(m.serverName, 'VIRTUAL-NODE-01');
    assert.ok(m.cpu.usagePercent >= 90 && m.cpu.usagePercent <= 99.5);
    assert.equal(m.memory.usedBytes + m.memory.freeBytes, m.memory.totalBytes);
  });
});
