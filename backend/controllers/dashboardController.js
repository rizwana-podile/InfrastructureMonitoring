const Server = require('../models/Server');
const Metric = require('../models/Metric');
const Alert = require('../models/Alert');
const Incident = require('../models/Incident');
const Service = require('../models/Service');

const TIME_RANGE_MS = {
  '1h': 1 * 60 * 60 * 1000,
  '6h': 6 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
};

function parseTimeRange(raw = '24h') {
  const key = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (!Object.prototype.hasOwnProperty.call(TIME_RANGE_MS, key)) {
    return { error: `Invalid timeRange. Allowed: ${Object.keys(TIME_RANGE_MS).join(', ')}` };
  }
  return { durationMs: TIME_RANGE_MS[key], error: null };
}

function roundMetric(val) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0;
}

// @desc    Dashboard 1 – Executive Infrastructure Overview
// @route   GET /api/dashboard/overview
// @access  Private
exports.getExecutiveOverview = async (req, res, next) => {
  try {
    const { timeRange = '24h' } = req.query;
    const parsedRange = parseTimeRange(timeRange);
    if (parsedRange.error) {
      return res.status(400).json({ success: false, message: parsedRange.error });
    }

    const now = Date.now();
    const durationMs = parsedRange.durationMs;
    const startTime = new Date(now - durationMs);

    // Fetch servers and service statuses
    const servers = await Server.find();
    const services = await Service.find();

    const totalServers = servers.length;
    const onlineServers = servers.filter((s) => s.status === 'online').length;
    const warningServers = servers.filter((s) => s.status === 'warning').length;
    const criticalServers = servers.filter((s) => s.status === 'critical').length;
    const offlineServers = servers.filter((s) => s.status === 'offline').length;

    const totalServices = services.length;
    const healthyServices = services.filter((s) => s.status === 'RUNNING').length;

    // Fetch alert counts
    const activeAlerts = await Alert.countDocuments({ status: { $in: ['OPEN', 'ACKNOWLEDGED'] } });
    const criticalAlerts = await Alert.countDocuments({
      status: { $in: ['OPEN', 'ACKNOWLEDGED'] },
      severity: 'CRITICAL',
    });
    const warningAlerts = await Alert.countDocuments({
      status: { $in: ['OPEN', 'ACKNOWLEDGED'] },
      severity: 'WARNING',
    });

    // Infrastructure Health Score (100 - penalties)
    let healthScore = 100;
    healthScore -= criticalServers * 15;
    healthScore -= warningServers * 5;
    healthScore -= offlineServers * 20;
    healthScore -= criticalAlerts * 5;
    healthScore = Math.max(10, Math.min(100, Math.round(healthScore)));

    // Aggregate average CPU over all servers
    const latestMetrics = await Metric.aggregate([
      { $sort: { timestamp: -1 } },
      { $group: { _id: '$serverId', latestMetric: { $first: '$$ROOT' } } },
    ]);

    let avgCpu = 0;
    if (latestMetrics.length > 0) {
      const sumCpu = latestMetrics.reduce(
        (acc, item) => acc + (item.latestMetric?.cpu?.usagePercent || 0),
        0
      );
      avgCpu = Math.round((sumCpu / latestMetrics.length) * 10) / 10;
    }

    // Historical trends for charts: Aggregate metrics grouped by time buckets
    const bucketInterval = durationMs > 24 * 3600 * 1000 ? 3600 * 1000 : 300 * 1000; // 1hr or 5min buckets
    const timeTrend = await Metric.aggregate([
      { $match: { timestamp: { $gte: startTime } } },
      {
        $group: {
          _id: {
            $toDate: {
              $subtract: [
                { $toLong: '$timestamp' },
                { $mod: [{ $toLong: '$timestamp' }, bucketInterval] },
              ],
            },
          },
          avgCpu: { $avg: '$cpu.usagePercent' },
          avgMemory: { $avg: '$memory.usagePercent' },
          avgDisk: { $avg: '$disk.usagePercent' },
          inboundTraffic: { $avg: '$network.inboundBytesPerSec' },
          outboundTraffic: { $avg: '$network.outboundBytesPerSec' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const formattedTrend = timeTrend.map((t) => ({
      timestamp: t._id,
      cpu: roundMetric(t.avgCpu),
      memory: roundMetric(t.avgMemory),
      disk: roundMetric(t.avgDisk),
      networkInMbps: roundMetric((Number(t.inboundTraffic) || 0) * 8 / 1000000),
      networkOutMbps: roundMetric((Number(t.outboundTraffic) || 0) * 8 / 1000000),
    }));

    // Server Health Grid status cards
    const serverHealthGrid = await Promise.all(
      servers.map(async (server) => {
        const lastMetric = await Metric.findOne({ serverId: server._id }).sort({ timestamp: -1 });
        return {
          id: server._id,
          name: server.name,
          hostname: server.hostname,
          ipAddress: server.ipAddress,
          type: server.serverType,
          environment: server.environment,
          status: server.status,
          cpuUsage: lastMetric ? Math.round(lastMetric.cpu.usagePercent) : 0,
          memoryUsage: lastMetric ? Math.round(lastMetric.memory.usagePercent) : 0,
          diskUsage: lastMetric ? Math.round(lastMetric.disk.usagePercent) : 0,
          lastHeartbeat: server.lastHeartbeat,
        };
      })
    );

    // Alerts distribution over time
    const alertsTimeline = await Alert.aggregate([
      { $match: { createdAt: { $gte: startTime } } },
      {
        $group: {
          _id: {
            severity: '$severity',
            date: {
              $dateToString: { format: '%Y-%m-%d %H:00', date: '$createdAt' },
            },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.date': 1 } },
    ]);

    res.status(200).json({
      success: true,
      timeRange,
      kpis: {
        totalServers,
        onlineServers,
        offlineServers,
        warningServers,
        criticalServers,
        totalServices,
        healthyServices,
        activeAlerts,
        criticalAlerts,
        warningAlerts,
        healthScore,
        avgCpu,
      },
      charts: {
        resourceTrends: formattedTrend,
        serverHealthGrid,
        alertsTimeline,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Dashboard 2 – Server Monitoring Dashboard
// @route   GET /api/dashboard/server/:id
// @access  Private
exports.getServerDashboard = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { timeRange = '1h' } = req.query;

    const server = await Server.findById(id);
    if (!server) {
      return res.status(404).json({ success: false, message: 'Server not found' });
    }

    const now = Date.now();
    let durationMs = 1 * 60 * 60 * 1000;
    if (timeRange === '1h') durationMs = 1 * 60 * 60 * 1000;
    else if (timeRange === '6h') durationMs = 6 * 60 * 60 * 1000;
    else if (timeRange === '24h') durationMs = 24 * 60 * 60 * 1000;

    const startTime = new Date(now - durationMs);

    // Fetch time-series metrics for charts
    const metrics = await Metric.find({
      serverId: server._id,
      timestamp: { $gte: startTime },
    }).sort({ timestamp: 1 });

    const latestMetric = metrics.length > 0 ? metrics[metrics.length - 1] : await Metric.findOne({ serverId: server._id }).sort({ timestamp: -1 });

    // Aggregate CPU stats
    const cpuAgg = await Metric.aggregate([
      { $match: { serverId: server._id, timestamp: { $gte: startTime } } },
      {
        $group: {
          _id: null,
          avgCpu: { $avg: '$cpu.usagePercent' },
          maxCpu: { $max: '$cpu.usagePercent' },
          minCpu: { $min: '$cpu.usagePercent' },
        },
      },
    ]);

    const cpuStats = cpuAgg[0] || {
      avgCpu: latestMetric ? latestMetric.cpu.usagePercent : 0,
      maxCpu: latestMetric ? latestMetric.cpu.usagePercent : 0,
      minCpu: latestMetric ? latestMetric.cpu.usagePercent : 0,
    };

    // Services running on this server
    const services = await Service.find({ serverId: server._id });

    // Active alerts for this server
    const activeAlerts = await Alert.find({
      serverId: server._id,
      status: { $in: ['OPEN', 'ACKNOWLEDGED'] },
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      server: {
        id: server._id,
        name: server.name,
        hostname: server.hostname,
        ipAddress: server.ipAddress,
        os: server.os,
        serverType: server.serverType,
        environment: server.environment,
        location: server.location,
        status: server.status,
        lastHeartbeat: server.lastHeartbeat,
        uptimeSeconds: server.uptimeSeconds,
        availabilityPercent: server.availabilityPercent,
        isMonitoringEnabled: server.isMonitoringEnabled,
      },
      currentMetrics: latestMetric || {
        cpu: { usagePercent: 0, loadAvg1: 0 },
        memory: { usedBytes: 0, totalBytes: 34359738368, freeBytes: 34359738368, usagePercent: 0 },
        disk: { usedBytes: 0, totalBytes: 536870912000, freeBytes: 536870912000, usagePercent: 0 },
        network: { inboundBytesPerSec: 0, outboundBytesPerSec: 0, packetsInPerSec: 0 },
      },
      cpuStats: {
        current: latestMetric ? Math.round(latestMetric.cpu.usagePercent * 10) / 10 : 0,
        average: Math.round(cpuStats.avgCpu * 10) / 10,
        maximum: Math.round(cpuStats.maxCpu * 10) / 10,
        minimum: Math.round(cpuStats.minCpu * 10) / 10,
      },
      timeSeries: metrics.map((m) => ({
        timestamp: m.timestamp,
        cpu: m.cpu.usagePercent,
        memory: m.memory.usagePercent,
        disk: m.disk.usagePercent,
        networkIn: Math.round((m.network.inboundBytesPerSec * 8) / 1000000 * 10) / 10,
        networkOut: Math.round((m.network.outboundBytesPerSec * 8) / 1000000 * 10) / 10,
        loadAvg: m.cpu.loadAvg1,
      })),
      services,
      activeAlerts,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Dashboard 3 – Alerts & Incidents Analytics
// @route   GET /api/dashboard/alerts-incidents
// @access  Private
exports.getAlertsIncidentsSummary = async (req, res, next) => {
  try {
    const totalAlerts = await Alert.countDocuments();
    const openAlerts = await Alert.countDocuments({ status: 'OPEN' });
    const ackAlerts = await Alert.countDocuments({ status: 'ACKNOWLEDGED' });
    const resolvedAlerts = await Alert.countDocuments({ status: 'RESOLVED' });

    const criticalAlerts = await Alert.countDocuments({
      status: { $in: ['OPEN', 'ACKNOWLEDGED'] },
      severity: 'CRITICAL',
    });
    const warningAlerts = await Alert.countDocuments({
      status: { $in: ['OPEN', 'ACKNOWLEDGED'] },
      severity: 'WARNING',
    });

    const totalIncidents = await Incident.countDocuments();
    const activeIncidents = await Incident.countDocuments({ status: { $ne: 'Resolved' } });
    const resolvedIncidents = await Incident.countDocuments({ status: 'Resolved' });

    // Alerts by metric type
    const metricBreakdown = await Alert.aggregate([
      { $group: { _id: '$metric', count: { $sum: 1 } } },
    ]);

    res.status(200).json({
      success: true,
      alerts: {
        total: totalAlerts,
        open: openAlerts,
        acknowledged: ackAlerts,
        resolved: resolvedAlerts,
        critical: criticalAlerts,
        warning: warningAlerts,
        byMetric: metricBreakdown,
      },
      incidents: {
        total: totalIncidents,
        active: activeIncidents,
        resolved: resolvedIncidents,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports._helpers = { parseTimeRange, roundMetric, TIME_RANGE_MS };
