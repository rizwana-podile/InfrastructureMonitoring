const Server = require('../models/Server');
const Service = require('../models/Service');
const Log = require('../models/Log');
const { ingestMetricData } = require('./metricCollector');
const { broadcastServiceStatus } = require('../socket/socketHandler');

let simulatorTimer = null;
let isSimulatorRunning = false;
let simulationInterval = parseInt(process.env.SIMULATOR_INTERVAL_MS || '5000', 10);

// Maintain server load state
const serverStates = {};

const initializeServerState = (server) => {
  return {
    cpuBase: Math.floor(25 + Math.random() * 25), // 25% - 50%
    memBase: Math.floor(40 + Math.random() * 25), // 40% - 65%
    diskBase: Math.floor(55 + Math.random() * 20), // 55% - 75%
    phase: 0,
    spikeState: 'idle', // idle, rising_warning, rising_critical, recovering
    spikeStep: 0,
    totalInboundMB: Math.floor(100 + Math.random() * 500),
    totalOutboundMB: Math.floor(50 + Math.random() * 300),
  };
};

const simulateTick = async () => {
  try {
    const servers = await Server.find({ isMonitoringEnabled: true });
    if (!servers || servers.length === 0) return;

    for (const server of servers) {
      const id = server._id.toString();
      if (!serverStates[id]) {
        serverStates[id] = initializeServerState(server);
      }

      const state = serverStates[id];
      state.phase += 0.1;

      // Handle Spikes
      let cpu = state.cpuBase + Math.sin(state.phase) * 8 + (Math.random() * 6 - 3);
      let memory = state.memBase + Math.sin(state.phase * 0.5) * 4 + (Math.random() * 4 - 2);
      let disk = state.diskBase + (Math.random() * 0.4 - 0.2);

      // Trigger random spike on 5% chance if idle
      if (state.spikeState === 'idle' && Math.random() < 0.04) {
        state.spikeState = 'rising_warning';
        state.spikeStep = 0;
      }

      if (state.spikeState === 'rising_warning') {
        cpu = 72 + Math.random() * 10; // 72-82%
        state.spikeStep++;
        if (state.spikeStep >= 2) {
          state.spikeState = 'rising_critical';
          state.spikeStep = 0;
        }
      } else if (state.spikeState === 'rising_critical') {
        cpu = 92 + Math.random() * 7; // 92-99%
        state.spikeStep++;
        if (state.spikeStep >= 3) {
          state.spikeState = 'recovering';
          state.spikeStep = 0;
        }
      } else if (state.spikeState === 'recovering') {
        cpu = 68 + Math.random() * 8; // 68-76%
        state.spikeStep++;
        if (state.spikeStep >= 2) {
          state.spikeState = 'idle';
          state.spikeStep = 0;
        }
      }

      // Clamp values
      cpu = Math.max(5, Math.min(99.5, cpu));
      memory = Math.max(15, Math.min(98.5, memory));
      disk = Math.max(20, Math.min(99.0, disk));

      const totalMem = server.osDetails?.totalMemoryBytes || 34359738368;
      const usedMem = Math.floor((totalMem * memory) / 100);
      const freeMem = totalMem - usedMem;

      const totalDisk = server.osDetails?.totalDiskBytes || 536870912000;
      const usedDisk = Math.floor((totalDisk * disk) / 100);
      const freeDisk = totalDisk - usedDisk;

      const inBps = Math.floor(500000 + Math.random() * 8000000);
      const outBps = Math.floor(300000 + Math.random() * 6000000);
      state.totalInboundMB += (inBps / 1048576) * 5;
      state.totalOutboundMB += (outBps / 1048576) * 5;

      const metricPayload = {
        serverId: server._id,
        serverName: server.name,
        timestamp: new Date(),
        cpu: {
          usagePercent: cpu,
          loadAvg1: (cpu / 100) * (server.osDetails?.cores || 8),
          loadAvg5: ((cpu * 0.9) / 100) * (server.osDetails?.cores || 8),
          loadAvg15: ((cpu * 0.8) / 100) * (server.osDetails?.cores || 8),
          cores: server.osDetails?.cores || 8,
        },
        memory: {
          totalBytes: totalMem,
          usedBytes: usedMem,
          freeBytes: freeMem,
          usagePercent: memory,
        },
        disk: {
          totalBytes: totalDisk,
          usedBytes: usedDisk,
          freeBytes: freeDisk,
          usagePercent: disk,
        },
        network: {
          inboundBytesPerSec: inBps,
          outboundBytesPerSec: outBps,
          packetsInPerSec: Math.floor(inBps / 800),
          packetsOutPerSec: Math.floor(outBps / 800),
          totalInboundMB: Math.round(state.totalInboundMB),
          totalOutboundMB: Math.round(state.totalOutboundMB),
        },
        system: {
          uptimeSeconds: (server.uptimeSeconds || 10000) + 5,
          processCount: 130 + Math.floor(Math.random() * 20),
          threadCount: 480 + Math.floor(Math.random() * 50),
        },
      };

      await ingestMetricData(metricPayload);

      // Generate occasional logs based on behavior
      if (state.spikeState === 'rising_critical' && Math.random() < 0.4) {
        await Log.create({
          serverId: server._id,
          serverName: server.name,
          serviceName: 'kernel',
          level: 'CRITICAL',
          message: `High CPU utilization anomaly detected on core #0-3. Throttling applied.`,
          source: 'kernel',
        });
      } else if (state.spikeState === 'rising_warning' && Math.random() < 0.3) {
        await Log.create({
          serverId: server._id,
          serverName: server.name,
          serviceName: 'nginx',
          level: 'WARNING',
          message: `Elevated request backlog observed. Upstream response queue size: 142.`,
          source: 'app',
        });
      }
    }

    // Also update a few services
    const services = await Service.find().limit(5);
    for (const s of services) {
      let latency = Math.floor(10 + Math.random() * 45);
      let status = 'RUNNING';
      if (Math.random() < 0.05) {
        latency = Math.floor(280 + Math.random() * 200);
        status = 'SLOW';
      }
      s.responseTimeMs = latency;
      s.status = status;
      s.lastChecked = new Date();
      await s.save();
      broadcastServiceStatus(s);
    }
  } catch (error) {
    console.error('[SimulatorEngine] Error in simulation tick:', error.message);
  }
};

const startSimulator = (interval = simulationInterval) => {
  if (isSimulatorRunning) return;
  simulationInterval = interval;
  isSimulatorRunning = true;
  simulatorTimer = setInterval(simulateTick, simulationInterval);
  console.log(`[SimulatorEngine] Monitoring Simulator started (interval: ${simulationInterval}ms)`);
};

const stopSimulator = () => {
  if (!isSimulatorRunning) return;
  clearInterval(simulatorTimer);
  simulatorTimer = null;
  isSimulatorRunning = false;
  console.log('[SimulatorEngine] Monitoring Simulator stopped.');
};

const getSimulatorStatus = () => {
  return {
    isRunning: isSimulatorRunning,
    intervalMs: simulationInterval,
  };
};

module.exports = {
  startSimulator,
  stopSimulator,
  getSimulatorStatus,
  simulateTick,
};
