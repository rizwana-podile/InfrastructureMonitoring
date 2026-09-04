const Metric = require('../models/Metric');
const Server = require('../models/Server');
const { ingestMetricData } = require('../monitoring/metricCollector');

// @desc    Ingest real-time metric from agent or collector
// @route   POST /api/metrics
// @access  Public (or API Key / Private)
exports.ingestMetric = async (req, res, next) => {
  try {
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
      query.serverId = serverId;
    }

    const now = Date.now();
    let durationMs = 60 * 60 * 1000; // 1 hour default

    if (timeRange === '1h') durationMs = 1 * 60 * 60 * 1000;
    else if (timeRange === '6h') durationMs = 6 * 60 * 60 * 1000;
    else if (timeRange === '24h') durationMs = 24 * 60 * 60 * 1000;
    else if (timeRange === '7d') durationMs = 7 * 24 * 60 * 60 * 1000;
    else if (timeRange === '30d') durationMs = 30 * 24 * 60 * 60 * 1000;

    query.timestamp = { $gte: new Date(now - durationMs) };

    const metrics = await Metric.find(query)
      .sort({ timestamp: 1 })
      .limit(parseInt(limit, 10));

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
