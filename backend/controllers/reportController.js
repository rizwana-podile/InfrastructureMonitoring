const { generateFleetReport, generateServerReport } = require('../reports/reportGenerator');
const Server = require('../models/Server');
const Metric = require('../models/Metric');
const Alert = require('../models/Alert');
const { Parser } = require('json2csv');

// @desc    Get Infrastructure Fleet Report
// @route   GET /api/reports/fleet
// @access  Private
exports.getFleetReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const report = await generateFleetReport(startDate, endDate);
    res.status(200).json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Single Server Deep Dive Report
// @route   GET /api/reports/server/:id
// @access  Private
exports.getServerReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const report = await generateServerReport(req.params.id, startDate, endDate);
    res.status(200).json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
};

// @desc    Export data to CSV
// @route   GET /api/reports/export/csv
// @access  Private
exports.exportCSV = async (req, res, next) => {
  try {
    const { type = 'servers', serverId, startDate, endDate } = req.query;

    let csvData = [];
    let fields = [];
    let filename = `infrawatch_${type}_report_${Date.now()}.csv`;

    if (type === 'servers') {
      const servers = await Server.find();
      fields = ['name', 'hostname', 'ipAddress', 'os', 'serverType', 'environment', 'location', 'status', 'availabilityPercent', 'uptimeSeconds'];
      csvData = servers.map((s) => ({
        name: s.name,
        hostname: s.hostname,
        ipAddress: s.ipAddress,
        os: s.os,
        serverType: s.serverType,
        environment: s.environment,
        location: s.location,
        status: s.status,
        availabilityPercent: `${s.availabilityPercent}%`,
        uptimeSeconds: s.uptimeSeconds,
      }));
    } else if (type === 'alerts') {
      const alerts = await Alert.find().sort({ createdAt: -1 }).limit(500);
      fields = ['alertId', 'serverName', 'metric', 'severity', 'status', 'currentValue', 'threshold', 'message', 'createdAt', 'resolvedAt'];
      csvData = alerts.map((a) => ({
        alertId: a.alertId,
        serverName: a.serverName,
        metric: a.metric,
        severity: a.severity,
        status: a.status,
        currentValue: a.currentValue,
        threshold: a.threshold,
        message: a.message,
        createdAt: a.createdAt,
        resolvedAt: a.resolvedAt || 'N/A',
      }));
    } else if (type === 'metrics') {
      const query = {};
      if (serverId) query.serverId = serverId;
      const metrics = await Metric.find(query).sort({ timestamp: -1 }).limit(1000);
      fields = ['timestamp', 'serverName', 'cpuPercent', 'memoryPercent', 'diskPercent', 'networkInbound', 'networkOutbound'];
      csvData = metrics.map((m) => ({
        timestamp: m.timestamp.toISOString(),
        serverName: m.serverName,
        cpuPercent: m.cpu.usagePercent,
        memoryPercent: m.memory.usagePercent,
        diskPercent: m.disk.usagePercent,
        networkInbound: m.network.inboundBytesPerSec,
        networkOutbound: m.network.outboundBytesPerSec,
      }));
    }

    const parser = new Parser({ fields });
    const csv = parser.parse(csvData);

    res.header('Content-Type', 'text/csv');
    res.attachment(filename);
    return res.send(csv);
  } catch (error) {
    next(error);
  }
};
