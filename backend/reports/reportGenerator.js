const Server = require('../models/Server');
const Metric = require('../models/Metric');
const Alert = require('../models/Alert');
const Incident = require('../models/Incident');

const DEFAULT_REPORT_WINDOW_MS = 24 * 60 * 60 * 1000;

const createHttpError = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

// Parse and validate optional report start/end date range
const parseDateRange = (startDate, endDate, defaultWindowMs = DEFAULT_REPORT_WINDOW_MS) => {
  const end = endDate ? new Date(endDate) : new Date();
  if (Number.isNaN(end.getTime())) {
    throw createHttpError('Invalid endDate format', 400);
  }

  const start = startDate ? new Date(startDate) : new Date(end.getTime() - defaultWindowMs);
  if (Number.isNaN(start.getTime())) {
    throw createHttpError('Invalid startDate format', 400);
  }

  if (start > end) {
    throw createHttpError('startDate must be before or equal to endDate', 400);
  }

  return { start, end };
};

const roundMetric = (value, decimals = 1) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};

const normalizeFleetMetricStats = (metricStats = []) => {
  const row = metricStats[0] || {};
  return {
    avgCpu: roundMetric(row.avgCpu ?? 0, 1),
    maxCpu: roundMetric(row.maxCpu ?? 0, 1),
    avgMemory: roundMetric(row.avgMemory ?? 0, 1),
    maxMemory: roundMetric(row.maxMemory ?? 0, 1),
    avgDisk: roundMetric(row.avgDisk ?? 0, 1),
  };
};

const normalizeServerMetricStats = (metricStats = []) => {
  const row = metricStats[0] || {};
  return {
    avgCpu: roundMetric(row.avgCpu ?? 0, 1),
    minCpu: roundMetric(row.minCpu ?? 0, 1),
    maxCpu: roundMetric(row.maxCpu ?? 0, 1),
    avgMemory: roundMetric(row.avgMemory ?? 0, 1),
    maxMemory: roundMetric(row.maxMemory ?? 0, 1),
    avgDisk: roundMetric(row.avgDisk ?? 0, 1),
    totalMetricSamples: row.samplesCount ?? 0,
  };
};

const calculateAverageAvailability = (servers = []) => {
  if (!Array.isArray(servers) || servers.length === 0) return 0;
  const total = servers.reduce((acc, s) => acc + (s.availabilityPercent ?? 99.9), 0);
  return roundMetric(total / servers.length, 2);
};

// Generate aggregated Infrastructure Fleet Report
const generateFleetReport = async (startDate, endDate) => {
  const { start, end } = parseDateRange(startDate, endDate);

  const servers = await Server.find();
  const totalServers = servers.length;
  const onlineServers = servers.filter((s) => s.status === 'online').length;
  const warningServers = servers.filter((s) => s.status === 'warning').length;
  const criticalServers = servers.filter((s) => s.status === 'critical').length;
  const offlineServers = servers.filter((s) => s.status === 'offline').length;

  // Aggregate metrics over time range
  const metricStats = await Metric.aggregate([
    { $match: { timestamp: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: null,
        avgCpu: { $avg: '$cpu.usagePercent' },
        maxCpu: { $max: '$cpu.usagePercent' },
        avgMemory: { $avg: '$memory.usagePercent' },
        maxMemory: { $max: '$memory.usagePercent' },
        avgDisk: { $avg: '$disk.usagePercent' },
      },
    },
  ]);

  const normalizedStats = normalizeFleetMetricStats(metricStats);

  // Alerts in period
  const totalAlerts = await Alert.countDocuments({ createdAt: { $gte: start, $lte: end } });
  const criticalAlerts = await Alert.countDocuments({
    createdAt: { $gte: start, $lte: end },
    severity: 'CRITICAL',
  });
  const warningAlerts = await Alert.countDocuments({
    createdAt: { $gte: start, $lte: end },
    severity: 'WARNING',
  });
  const resolvedAlerts = await Alert.countDocuments({
    createdAt: { $gte: start, $lte: end },
    status: 'RESOLVED',
  });

  // Incidents in period
  const totalIncidents = await Incident.countDocuments({ createdAt: { $gte: start, $lte: end } });
  const openIncidents = await Incident.countDocuments({
    createdAt: { $gte: start, $lte: end },
    status: { $ne: 'Resolved' },
  });

  const averageAvailability = calculateAverageAvailability(servers);

  return {
    reportType: 'Fleet Overview',
    timeRange: { start, end },
    summary: {
      totalServers,
      onlineServers,
      warningServers,
      criticalServers,
      offlineServers,
      averageAvailability,
      ...normalizedStats,
      totalAlerts,
      criticalAlerts,
      warningAlerts,
      resolvedAlerts,
      totalIncidents,
      openIncidents,
    },
    servers: servers.map((s) => ({
      id: s._id,
      name: s.name,
      hostname: s.hostname,
      ip: s.ipAddress,
      type: s.serverType,
      environment: s.environment,
      status: s.status,
      uptimeSeconds: s.uptimeSeconds,
      availability: s.availabilityPercent,
    })),
  };
};

// Generate detailed report for a specific server
const generateServerReport = async (serverId, startDate, endDate) => {
  const { start, end } = parseDateRange(startDate, endDate);

  const server = await Server.findById(serverId);
  if (!server) throw createHttpError('Server not found', 404);

  const metricStats = await Metric.aggregate([
    { $match: { serverId: server._id, timestamp: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: null,
        avgCpu: { $avg: '$cpu.usagePercent' },
        minCpu: { $min: '$cpu.usagePercent' },
        maxCpu: { $max: '$cpu.usagePercent' },
        avgMemory: { $avg: '$memory.usagePercent' },
        maxMemory: { $max: '$memory.usagePercent' },
        avgDisk: { $avg: '$disk.usagePercent' },
        samplesCount: { $sum: 1 },
      },
    },
  ]);

  const metrics = normalizeServerMetricStats(metricStats);

  const alerts = await Alert.find({
    serverId: server._id,
    createdAt: { $gte: start, $lte: end },
  }).sort({ createdAt: -1 });

  const incidents = await Incident.find({
    'affectedServers.serverId': server._id,
    createdAt: { $gte: start, $lte: end },
  }).sort({ createdAt: -1 });

  return {
    reportType: 'Server Deep Dive',
    server: {
      id: server._id,
      name: server.name,
      hostname: server.hostname,
      ipAddress: server.ipAddress,
      os: server.os,
      type: server.serverType,
      environment: server.environment,
      location: server.location,
      status: server.status,
      uptimeSeconds: server.uptimeSeconds,
      availabilityPercent: server.availabilityPercent,
      lastHeartbeat: server.lastHeartbeat,
    },
    timeRange: { start, end },
    metrics,
    alerts: {
      total: alerts.length,
      critical: alerts.filter((a) => a.severity === 'CRITICAL').length,
      warning: alerts.filter((a) => a.severity === 'WARNING').length,
      resolved: alerts.filter((a) => a.status === 'RESOLVED').length,
      list: alerts.slice(0, 15),
    },
    incidents: {
      total: incidents.length,
      list: incidents,
    },
  };
};

module.exports = {
  generateFleetReport,
  generateServerReport,
  parseDateRange,
  roundMetric,
  normalizeFleetMetricStats,
  normalizeServerMetricStats,
  calculateAverageAvailability,
};
