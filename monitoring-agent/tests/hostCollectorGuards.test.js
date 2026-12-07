const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const os = require('os');
const { collectHostMetrics } = require('../collector/hostCollector');

describe('InfraWatch hostCollector edge-case guards', () => {
  it('guards against zero totalmem and empty networkInterfaces/cpus without NaN', () => {
    const origTotalMem = os.totalmem;
    const origFreeMem = os.freemem;
    const origNet = os.networkInterfaces;
    const origCpus = os.cpus;
    os.totalmem = () => 0;
    os.freemem = () => 0;
    os.networkInterfaces = () => ({ eth0: undefined });
    os.cpus = () => [];
    try {
      const snapshot = collectHostMetrics('zero-host');
      assert.equal(snapshot.memory.usagePercent, 0);
      assert.equal(snapshot.ipAddress, '127.0.0.1');
      assert.equal(snapshot.cpu.cores, 1);
    } finally {
      os.totalmem = origTotalMem;
      os.freemem = origFreeMem;
      os.networkInterfaces = origNet;
      os.cpus = origCpus;
    }
  });
});
