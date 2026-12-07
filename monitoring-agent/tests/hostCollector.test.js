const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { collectHostMetrics } = require('../collector/hostCollector');

describe('InfraWatch monitoring-agent hostCollector', () => {
  it('collects bounded CPU, memory, disk, and network metrics across repeated samples', () => {
    const first = collectHostMetrics('edge-node-01');
    assert.equal(first.serverName, 'edge-node-01');
    assert.ok(first.cpu.usagePercent >= 0 && first.cpu.usagePercent <= 100);
    assert.ok(first.memory.usagePercent >= 0 && first.memory.usagePercent <= 100);
    assert.ok(first.disk.usagePercent >= 0 && first.disk.usagePercent <= 100);
    assert.equal(typeof first.ipAddress, 'string');

    const second = collectHostMetrics('edge-node-01');
    assert.ok(second.cpu.usagePercent >= 0 && second.cpu.usagePercent <= 100);
    assert.ok(second.cpu.cores >= 1);
  });
});
