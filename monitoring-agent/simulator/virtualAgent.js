const round2 = (n) => Math.round(n * 100) / 100;

const generateVirtualServerMetric = (serverName, options = {}) => {
  const safeName = (typeof serverName === 'string' && serverName.trim()) ? serverName.trim() : 'VIRTUAL-NODE-01';
  const isSpike = Boolean(options && options.isSpike);
  let cpu = isSpike ? 94.2 + Math.random() * 4 : 28 + Math.random() * 30;
  let mem = isSpike ? 88.5 + Math.random() * 5 : 45 + Math.random() * 25;
  let disk = 55 + Math.random() * 10;

  cpu = Math.round(Math.min(99.5, Math.max(5, cpu)) * 10) / 10;
  mem = Math.round(Math.min(99.0, Math.max(10, mem)) * 10) / 10;
  disk = Math.round(Math.min(99.0, Math.max(10, disk)) * 10) / 10;

  const totalMem = 34359738368;
  const usedMem = Math.floor((totalMem * mem) / 100);
  const totalDisk = 536870912000;
  const usedDisk = Math.floor((totalDisk * disk) / 100);

  return {
    serverName: safeName,
    hostname: `${safeName.toLowerCase().replace(/[^a-z0-9-]+/g, '-')}.internal.infrawatch.io`,
    timestamp: new Date().toISOString(),
    cpu: {
      usagePercent: cpu,
      loadAvg1: round2((cpu / 100) * 8),
      loadAvg5: round2((cpu / 100) * 8 * 0.9),
      loadAvg15: round2((cpu / 100) * 8 * 0.8),
      cores: 8,
    },
    memory: { totalBytes: totalMem, usedBytes: usedMem, freeBytes: totalMem - usedMem, usagePercent: mem },
    disk: { totalBytes: totalDisk, usedBytes: usedDisk, freeBytes: totalDisk - usedDisk, usagePercent: disk },
    network: {
      inboundBytesPerSec: Math.floor(500000 + Math.random() * 4000000),
      outboundBytesPerSec: Math.floor(300000 + Math.random() * 3000000),
      packetsInPerSec: Math.floor(400 + Math.random() * 1000),
      packetsOutPerSec: Math.floor(300 + Math.random() * 800),
      totalInboundMB: 250,
      totalOutboundMB: 180,
    },
    system: { uptimeSeconds: 150000, processCount: 138, threadCount: 490 },
  };
};

module.exports = { generateVirtualServerMetric };
