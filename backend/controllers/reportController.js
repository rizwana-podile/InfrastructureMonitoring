const { generateFleetReport, generateServerReport } = require('../reports/reportGenerator');
const Server = require('../models/Server');
const Metric = require('../models/Metric');
const Alert = require('../models/Alert');
const { Parser } = require('json2csv');

const sanitizeCsvCell = (val) => {
  if (typeof val === 'string' && /^[=+\-@\t\r]/.test(val)) return `'${val}`;
  return val;
};

exports.getFleetReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query || {};
    const report = await generateFleetReport(startDate, endDate);
    res.status(200).json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
};

exports.getServerReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query || {};
    const report = await generateServerReport(req.params.id, startDate, endDate);
    res.status(200).json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
};

exports.exportCSV = async (req, res, next) => {
  try {
    const { type = 'servers', serverId } = req.query || {};
    if (!['servers', 'alerts', 'metrics'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Invalid export type. Allowed: servers, alerts, metrics.' });
    }

    let csvData = [];
    let fields = [];
    const filename = `infrawatch_${type}_report_${Date.now()}.csv`;

    if (type === 'servers') {
      const servers = await Server.find();
      fields = ['name', 'hostname', 'ipAddress', 'os', 'serverType', 'environment', 'location', 'status', 'availabilityPercent', 'uptimeSeconds'];
      csvData = servers.map((s) => ({
        name: sanitizeCsvCell(s.name),
        hostname: sanitizeCsvCell(s.hostname),
        ipAddress: sanitizeCsvCell(s.ipAddress),
        os: sanitizeCsvCell(s.os),
        serverType: sanitizeCsvCell(s.serverType),
        environment: sanitizeCsvCell(s.environment),
        location: sanitizeCsvCell(s.location),
        status: sanitizeCsvCell(s.status),
        availabilityPercent: `${s.availabilityPercent ?? 0}%`,
        uptimeSeconds: s.uptimeSeconds ?? 0,
      }));
    } else if (type === 'alerts') {
      const alerts = await Alert.find().sort({ createdAt: -1 }).limit(500);
      fields = ['alertId', 'serverName', 'metric', 'severity', 'status', 'currentValue', 'threshold', 'message', 'createdAt', 'resolvedAt'];
      csvData = alerts.map((a) => ({
        alertId: sanitizeCsvCell(a.alertId),
        serverName: sanitizeCsvCell(a.serverName),
        metric: sanitizeCsvCell(a.metric),
        severity: sanitizeCsvCell(a.severity),
        status: sanitizeCsvCell(a.status),
        currentValue: a.currentValue,
        threshold: a.threshold,
        message: sanitizeCsvCell(a.message),
        createdAt: a.createdAt,
        resolvedAt: a.resolvedAt || 'N/A',
      }));
    } else if (type === 'metrics') {
      const query = {};
      if (serverId) query.serverId = serverId;
      const metrics = await Metric.find(query).sort({ timestamp: -1 }).limit(1000);
      fields = ['timestamp', 'serverName', 'cpuPercent', 'memoryPercent', 'diskPercent', 'networkInbound', 'networkOutbound'];
      csvData = metrics.map((m) => {
        const ts = m?.timestamp ? new Date(m.timestamp) : null;
        return {
          timestamp: ts && !Number.isNaN(ts.getTime()) ? ts.toISOString() : '',
          serverName: sanitizeCsvCell(m.serverName),
          cpuPercent: m.cpu?.usagePercent ?? 0,
          memoryPercent: m.memory?.usagePercent ?? 0,
          diskPercent: m.disk?.usagePercent ?? 0,
          networkInbound: m.network?.inboundBytesPerSec ?? 0,
          networkOutbound: m.network?.outboundBytesPerSec ?? 0,
        };
      });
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
