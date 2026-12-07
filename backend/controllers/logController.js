const Log = require('../models/Log');

const ALLOWED_LEVELS = new Set(['INFO', 'WARNING', 'ERROR', 'CRITICAL']);
const MAX_LOG_LIMIT = 500;
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @desc    Get logs with full-text search, filters, and pagination
// @route   GET /api/logs
// @access  Private
exports.getLogs = async (req, res, next) => {
  try {
    const { serverId, serviceName, level, search, limit = 100, page = 1, startDate, endDate } = req.query;
    const query = {};

    if (typeof serverId === 'string' && serverId) query.serverId = serverId;
    if (typeof serviceName === 'string' && serviceName) query.serviceName = serviceName;
    if (typeof level === 'string' && level !== 'ALL' && ALLOWED_LEVELS.has(level.toUpperCase())) {
      query.level = level.toUpperCase();
    }

    if (startDate || endDate) {
      const parsedStart = startDate ? new Date(startDate) : null;
      const parsedEnd = endDate ? new Date(endDate) : null;
      if ((parsedStart && Number.isNaN(parsedStart.getTime())) || (parsedEnd && Number.isNaN(parsedEnd.getTime()))) {
        return res.status(400).json({ success: false, message: 'Invalid startDate or endDate format' });
      }
      if (parsedStart && parsedEnd && parsedStart > parsedEnd) {
        return res.status(400).json({ success: false, message: 'startDate must be on or before endDate' });
      }
      query.timestamp = {};
      if (parsedStart) query.timestamp.$gte = parsedStart;
      if (parsedEnd) query.timestamp.$lte = parsedEnd;
    }

    if (typeof search === 'string' && search.trim()) {
      const escaped = escapeRegex(search.trim().slice(0, 100));
      query.$or = [
        { message: { $regex: escaped, $options: 'i' } },
        { serverName: { $regex: escaped, $options: 'i' } },
        { serviceName: { $regex: escaped, $options: 'i' } },
      ];
    }

    const parsedPage = parseInt(page, 10);
    const parsedLimit = parseInt(limit, 10);
    const pageNum = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const limitNum = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, MAX_LOG_LIMIT) : 100;

    const total = await Log.countDocuments(query);
    const logs = await Log.find(query)
      .sort({ timestamp: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    // Calculate level distributions
    const infoCount = await Log.countDocuments({ level: 'INFO' });
    const warningCount = await Log.countDocuments({ level: 'WARNING' });
    const errorCount = await Log.countDocuments({ level: 'ERROR' });
    const criticalCount = await Log.countDocuments({ level: 'CRITICAL' });

    res.status(200).json({
      success: true,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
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

    if (typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Non-empty log message required' });
    }

    const normalizedLevel = typeof level === 'string' ? level.trim().toUpperCase() : '';
    if (!ALLOWED_LEVELS.has(normalizedLevel)) {
      return res.status(400).json({ success: false, message: 'Invalid log level' });
    }

    const log = await Log.create({
      serverId,
      serverName: typeof serverName === 'string' && serverName.trim() ? serverName.trim() : 'System',
      serviceName: typeof serviceName === 'string' && serviceName.trim() ? serviceName.trim() : 'app',
      level: normalizedLevel,
      message: message.trim(),
      source: typeof source === 'string' && source.trim() ? source.trim() : 'app',
      timestamp: new Date(),
    });

    res.status(201).json({ success: true, data: log });
  } catch (error) {
    next(error);
  }
};
