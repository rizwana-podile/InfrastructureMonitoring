const Metric = require('../models/Metric');
const Server = require('../models/Server');
const mongoose = require('mongoose');
const { ingestMetricData } = require('../monitoring/metricCollector');

const TIME_RANGE_MS = {
  '1h': 1 * 60 * 60 * 1000,
  '6h': 6 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
};
const MAX_METRIC_LIMIT = 1000;

// @desc    Ingest real-time metric from agent or collector
// @route   POST /api/metrics
// @access  Public (or API Key / Private)
exports.ingestMetric = async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ success: false, message: 'Metric payload must be an object' });
    }
    const metric = await ingestMetricData(req.body);
    res.status(201).json({
      success: true,
      message: 'Metric ingested and evaluated successfully',
      data: metric,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get historical metrics with time range and downsampling
// @route   GET /api/metrics
// @access  Private
exports.getMetrics = async (req, res, next) => {
  try {
    const { serverId, timeRange = '1h', limit = 100 } = req.query;

    const query = {};
    if (serverId) {
      if (typeof serverId !== 'string' || !mongoose.Types.ObjectId.isValid(serverId)) {
        return res.status(400).json({ success: false, message: 'Invalid server ID format' });
      }
      query.serverId = serverId;
    }

    if (!Object.prototype.hasOwnProperty.call(TIME_RANGE_MS, timeRange)) {
      return res.status(400).json({ success: false, message: 'Unsupported timeRange parameter' });
    }

    const parsedLimit = parseInt(limit, 10);
    const limitNum = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, MAX_METRIC_LIMIT) : 100;

    query.timestamp = { $gte: new Date(Date.now() - TIME_RANGE_MS[timeRange]) };

    const metrics = await Metric.find(query)
      .sort({ timestamp: 1 })
      .limit(limitNum);

    res.status(200).json({
      success: true,
      count: metrics.length,
      timeRange,
      data: metrics,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get latest metric for all or single server
// @route   GET /api/metrics/latest
// @access  Private
exports.getLatestMetrics = async (req, res, next) => {
  try {
    const { serverId } = req.query;

    if (serverId) {
      if (typeof serverId !== 'string' || !mongoose.Types.ObjectId.isValid(serverId)) {
        return res.status(400).json({ success: false, message: 'Invalid server ID format' });
      }
      const metric = await Metric.findOne({ serverId }).sort({ timestamp: -1 });
      return res.status(200).json({ success: true, data: metric });
    }

    const servers = await Server.find();
    const latestList = await Promise.all(
      servers.map(async (s) => {
        const metric = await Metric.findOne({ serverId: s._id }).sort({ timestamp: -1 });
        return {
          serverId: s._id,
          serverName: s.name,
          metric,
        };
      })
    );

    res.status(200).json({ success: true, data: latestList });
  } catch (error) {
    next(error);
  }
};
