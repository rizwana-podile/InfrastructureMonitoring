const Metric = require('../models/Metric');
const Server = require('../models/Server');
const UptimeRecord = require('../models/UptimeRecord');
const { evaluateMetrics } = require('../alerts/alertEngine');
const { broadcastMetric } = require('../socket/socketHandler');

// Ingest metric payload, persist, evaluate alerts, and broadcast
const ingestMetricData = async (payload) => {
  try {
    let server = null;
    if (payload.serverId) {
      server = await Server.findById(payload.serverId);
    }
    if (!server && payload.serverName) {
      server = await Server.findOne({ name: { $regex: new RegExp(`^${payload.serverName}$`, 'i') } });
    }
    if (!server && payload.hostname) {
      server = await Server.findOne({ hostname: { $regex: new RegExp(`^${payload.hostname}$`, 'i') } });
    }

    // Auto-discover and register newly reporting host agent
    if (!server && (payload.serverName || payload.hostname)) {
      const newName = (payload.serverName || payload.hostname).toUpperCase();
      console.log(`[MetricCollector] Auto-registering new reporting agent host: ${newName}`);
      server = await Server.create({
        name: newName,
        hostname: payload.hostname || `${newName.toLowerCase()}.local`,
        ipAddress: payload.ipAddress || '127.0.0.1',
        serverType: 'Cloud Server',
        environment: 'Production',
        status: 'online',
        lastHeartbeat: new Date(),
        os: payload.os || 'Unknown Linux',
      });
    }

    if (!server) {
      throw new Error(`Server not found for identifier: ${payload.serverId || payload.serverName || payload.hostname}`);
    }

    if (!server.isMonitoringEnabled) {
      return { skipped: true, reason: 'Monitoring disabled for this server' };
    }

    // Update server heartbeat & uptime
    server.lastHeartbeat = new Date();
    if (payload.system && payload.system.uptimeSeconds) {
      server.uptimeSeconds = payload.system.uptimeSeconds;
    } else {
      server.uptimeSeconds = (server.uptimeSeconds || 0) + 5;
    }
    await server.save();

    // Create and save metric document
    const metricDoc = new Metric({
      serverId: server._id,
      serverName: server.name,
      timestamp: payload.timestamp ? new Date(payload.timestamp) : new Date(),
      cpu: {
        usagePercent: Math.round((payload.cpu?.usagePercent || 0) * 10) / 10,
        loadAvg1: payload.cpu?.loadAvg1 || 1.0,
        loadAvg5: payload.cpu?.loadAvg5 || 0.8,
        loadAvg15: payload.cpu?.loadAvg15 || 0.6,
        cores: payload.cpu?.cores || server.osDetails?.cores || 8,
      },
      memory: {
        totalBytes: payload.memory?.totalBytes || server.osDetails?.totalMemoryBytes || 34359738368,
        usedBytes: payload.memory?.usedBytes || 0,
        freeBytes: payload.memory?.freeBytes || 0,
        usagePercent: Math.round((payload.memory?.usagePercent || 0) * 10) / 10,
      },
      disk: {
        totalBytes: payload.disk?.totalBytes || server.osDetails?.totalDiskBytes || 536870912000,
        usedBytes: payload.disk?.usedBytes || 0,
        freeBytes: payload.disk?.freeBytes || 0,
        usagePercent: Math.round((payload.disk?.usagePercent || 0) * 10) / 10,
      },
      network: {
        inboundBytesPerSec: payload.network?.inboundBytesPerSec || 0,
        outboundBytesPerSec: payload.network?.outboundBytesPerSec || 0,
        packetsInPerSec: payload.network?.packetsInPerSec || 0,
        packetsOutPerSec: payload.network?.packetsOutPerSec || 0,
        totalInboundMB: payload.network?.totalInboundMB || 0,
        totalOutboundMB: payload.network?.totalOutboundMB || 0,
      },
      system: {
        uptimeSeconds: server.uptimeSeconds,
        processCount: payload.system?.processCount || 135,
        threadCount: payload.system?.threadCount || 520,
      },
    });

    const savedMetric = await metricDoc.save();

    // Broadcast live metric over WebSockets to dashboards
    broadcastMetric(savedMetric);

    // Evaluate alerts against thresholds
    await evaluateMetrics(server, savedMetric);

    return savedMetric;
  } catch (error) {
    console.error('[MetricCollector] Ingestion error:', error.message);
    throw error;
  }
};

module.exports = {
  ingestMetricData,
};
