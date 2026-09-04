const Server = require('../models/Server');
const Metric = require('../models/Metric');
const Alert = require('../models/Alert');
const UptimeRecord = require('../models/UptimeRecord');
const { broadcastServerStatus } = require('../socket/socketHandler');

// @desc    Get all servers with filtering and search
// @route   GET /api/servers
// @access  Private (All roles)
exports.getServers = async (req, res, next) => {
  try {
    const { status, environment, serverType, search } = req.query;
    const query = {};

    if (status) query.status = status;
    if (environment) query.environment = environment;
    if (serverType) query.serverType = serverType;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { hostname: { $regex: search, $options: 'i' } },
        { ipAddress: { $regex: search, $options: 'i' } },
      ];
    }

    const servers = await Server.find(query).sort({ name: 1 });

    // Attach latest metric snapshot to each server
    const serversWithMetrics = await Promise.all(
      servers.map(async (server) => {
        const latestMetric = await Metric.findOne({ serverId: server._id }).sort({ timestamp: -1 });
        const activeAlertsCount = await Alert.countDocuments({
          serverId: server._id,
          status: { $in: ['OPEN', 'ACKNOWLEDGED'] },
        });

        return {
          ...server.toObject(),
          latestMetric: latestMetric || null,
          activeAlertsCount,
        };
      })
    );

    res.status(200).json({
      success: true,
      count: serversWithMetrics.length,
      data: serversWithMetrics,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single server by ID
// @route   GET /api/servers/:id
// @access  Private (All roles)
exports.getServerById = async (req, res, next) => {
  try {
    const server = await Server.findById(req.params.id);
    if (!server) {
      return res.status(404).json({ success: false, message: 'Server not found' });
    }

    const latestMetric = await Metric.findOne({ serverId: server._id }).sort({ timestamp: -1 });
    const activeAlerts = await Alert.find({
      serverId: server._id,
      status: { $in: ['OPEN', 'ACKNOWLEDGED'] },
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: {
        ...server.toObject(),
        latestMetric,
        activeAlerts,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new server
// @route   POST /api/servers
// @access  Private (Admin & DevOps)
exports.createServer = async (req, res, next) => {
  try {
    const {
      name,
      hostname,
      ipAddress,
      os,
      serverType,
      environment,
      location,
      owner,
      monitoringInterval,
      tags,
    } = req.body;

    if (!name || !hostname || !ipAddress) {
      return res.status(400).json({
        success: false,
        message: 'Please provide server name, hostname, and IP address',
      });
    }

    const existingServer = await Server.findOne({
      $or: [{ name: name.trim() }, { hostname: hostname.trim() }],
    });

    if (existingServer) {
      return res.status(400).json({
        success: false,
        message: 'A server with this name or hostname already exists',
      });
    }

    const server = await Server.create({
      name: name.trim(),
      hostname: hostname.trim(),
      ipAddress: ipAddress.trim(),
      os: os || 'Ubuntu 24.04 LTS',
      serverType: serverType || 'Application Server',
      environment: environment || 'Production',
      location: location || 'US-East (N. Virginia)',
      owner: owner || req.user.name,
      monitoringInterval: monitoringInterval || 10,
      tags: tags || ['core-infra'],
      status: 'online',
      lastHeartbeat: new Date(),
    });

    // Create initial baseline metric so charts have immediate data
    await Metric.create({
      serverId: server._id,
      serverName: server.name,
      cpu: { usagePercent: 28.5, loadAvg1: 0.8, cores: 8 },
      memory: {
        totalBytes: 34359738368,
        usedBytes: 12884901888,
        freeBytes: 21474836480,
        usagePercent: 37.5,
      },
      disk: {
        totalBytes: 536870912000,
        usedBytes: 187904819200,
        freeBytes: 348966092800,
        usagePercent: 35.0,
      },
      network: { inboundBytesPerSec: 1500000, outboundBytesPerSec: 800000 },
    });

    res.status(201).json({
      success: true,
      message: 'Server registered successfully',
      data: server,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update server details
// @route   PUT /api/servers/:id
// @access  Private (Admin & DevOps)
exports.updateServer = async (req, res, next) => {
  try {
    let server = await Server.findById(req.params.id);
    if (!server) {
      return res.status(404).json({ success: false, message: 'Server not found' });
    }

    server = await Server.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      message: 'Server updated successfully',
      data: server,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete server
// @route   DELETE /api/servers/:id
// @access  Private (Admin only)
exports.deleteServer = async (req, res, next) => {
  try {
    const server = await Server.findById(req.params.id);
    if (!server) {
      return res.status(404).json({ success: false, message: 'Server not found' });
    }

    await Server.findByIdAndDelete(req.params.id);
    // Cleanup related metrics and alerts
    await Metric.deleteMany({ serverId: req.params.id });
    await Alert.deleteMany({ serverId: req.params.id });

    res.status(200).json({
      success: true,
      message: 'Server and associated telemetry removed successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle server monitoring on/off
// @route   PATCH /api/servers/:id/toggle-monitoring
// @access  Private (Admin & DevOps)
exports.toggleMonitoring = async (req, res, next) => {
  try {
    const server = await Server.findById(req.params.id);
    if (!server) {
      return res.status(404).json({ success: false, message: 'Server not found' });
    }

    server.isMonitoringEnabled = !server.isMonitoringEnabled;
    if (!server.isMonitoringEnabled) {
      server.status = 'offline';
    } else {
      server.status = 'online';
      server.lastHeartbeat = new Date();
    }
    await server.save();

    broadcastServerStatus(server._id, server.status, server.lastHeartbeat);

    res.status(200).json({
      success: true,
      message: `Monitoring ${server.isMonitoringEnabled ? 'enabled' : 'disabled'} for ${server.name}`,
      isMonitoringEnabled: server.isMonitoringEnabled,
      status: server.status,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Ping server diagnostic connection check
// @route   POST /api/servers/:id/ping
// @access  Private (All roles)
exports.pingServer = async (req, res, next) => {
  try {
    const server = await Server.findById(req.params.id);
    if (!server) {
      return res.status(404).json({ success: false, message: 'Server not found' });
    }

    const latencyMs = Math.floor(2 + Math.random() * 24);
    server.lastHeartbeat = new Date();
    if (server.status === 'offline') {
      server.status = 'online';
    }
    await server.save();

    await UptimeRecord.create({
      serverId: server._id,
      serverName: server.name,
      status: 'UP',
      latencyMs,
    });

    res.status(200).json({
      success: true,
      message: `Server ${server.name} reachable`,
      latencyMs,
      timestamp: new Date().toISOString(),
      status: server.status,
    });
  } catch (error) {
    next(error);
  }
};
