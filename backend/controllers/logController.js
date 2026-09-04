const Log = require('../models/Log');

// @desc    Get logs with full-text search, filters, and pagination
// @route   GET /api/logs
// @access  Private
exports.getLogs = async (req, res, next) => {
  try {
    const { serverId, serviceName, level, search, limit = 100, page = 1, startDate, endDate } = req.query;
    const query = {};

    if (serverId) query.serverId = serverId;
    if (serviceName) query.serviceName = serviceName;
    if (level && level !== 'ALL') query.level = level;

    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    if (search) {
      query.$or = [
        { message: { $regex: search, $options: 'i' } },
        { serverName: { $regex: search, $options: 'i' } },
        { serviceName: { $regex: search, $options: 'i' } },
      ];
    }

    const total = await Log.countDocuments(query);
    const logs = await Log.find(query)
      .sort({ timestamp: -1 })
      .skip((parseInt(page, 10) - 1) * parseInt(limit, 10))
      .limit(parseInt(limit, 10));

    // Calculate level distributions
    const infoCount = await Log.countDocuments({ level: 'INFO' });
    const warningCount = await Log.countDocuments({ level: 'WARNING' });
    const errorCount = await Log.countDocuments({ level: 'ERROR' });
    const criticalCount = await Log.countDocuments({ level: 'CRITICAL' });

    res.status(200).json({
      success: true,
      total,
      page: parseInt(page, 10),
      totalPages: Math.ceil(total / parseInt(limit, 10)),
      counts: {
        info: infoCount,
        warning: warningCount,
        error: errorCount,
        critical: criticalCount,
      },
      data: logs,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Ingest new log entry
// @route   POST /api/logs
// @access  Private
exports.createLog = async (req, res, next) => {
  try {
    const { serverId, serverName, serviceName, level = 'INFO', message, source } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, message: 'Log message required' });
    }

    const log = await Log.create({
      serverId,
      serverName: serverName || 'System',
      serviceName: serviceName || 'app',
      level,
      message,
      source: source || 'app',
      timestamp: new Date(),
    });

    res.status(201).json({ success: true, data: log });
  } catch (error) {
    next(error);
  }
};
