const Threshold = require('../models/Threshold');
const Server = require('../models/Server');
const mongoose = require('mongoose');

const PERCENT_FIELDS = new Set([
  'cpuWarning',
  'cpuCritical',
  'memoryWarning',
  'memoryCritical',
  'diskWarning',
  'diskCritical',
]);

const THRESHOLD_PAIRS = [
  ['cpuWarning', 'cpuCritical'],
  ['memoryWarning', 'memoryCritical'],
  ['diskWarning', 'diskCritical'],
  ['networkWarningMbps', 'networkCriticalMbps'],
  ['responseTimeWarningMs', 'responseTimeCriticalMs'],
];

/**
 * Validates and applies threshold fields, ensuring finite non-negative bounds and warning < critical.
 */
const applyValidatedThresholds = (target, body, fields) => {
  if (!body || typeof body !== 'object') {
    return 'Request body must be an object';
  }
  const staged = {};
  for (const field of fields) {
    if (body[field] === undefined) continue;
    const num = Number(body[field]);
    if (!Number.isFinite(num) || num < 0) {
      return `${field} must be a finite non-negative number`;
    }
    if (PERCENT_FIELDS.has(field) && num > 100) {
      return `${field} cannot exceed 100%`;
    }
    staged[field] = num;
  }

  for (const [warnKey, critKey] of THRESHOLD_PAIRS) {
    if (!fields.includes(warnKey)) continue;
    const warnVal = staged[warnKey] !== undefined ? staged[warnKey] : target[warnKey];
    const critVal = staged[critKey] !== undefined ? staged[critKey] : target[critKey];
    if (Number.isFinite(warnVal) && Number.isFinite(critVal) && warnVal >= critVal) {
      return `${warnKey} must be strictly less than ${critKey}`;
    }
  }

  Object.assign(target, staged);
  return null;
};

// @desc    Get global threshold and all per-server overrides
// @route   GET /api/thresholds
// @access  Private
exports.getThresholds = async (req, res, next) => {
  try {
    let globalThreshold = await Threshold.findOne({ isGlobal: true });
    if (!globalThreshold) {
      globalThreshold = await Threshold.create({
        isGlobal: true,
        cpuWarning: 70,
        cpuCritical: 90,
        memoryWarning: 75,
        memoryCritical: 90,
        diskWarning: 80,
        diskCritical: 95,
        networkWarningMbps: 100,
        networkCriticalMbps: 250,
      });
    }

    const serverThresholds = await Threshold.find({ isGlobal: false }).populate('serverId', 'name hostname status');

    res.status(200).json({
      success: true,
      global: globalThreshold,
      servers: serverThresholds,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update global thresholds
// @route   PUT /api/thresholds/global
// @access  Private (Admin only)
exports.updateGlobalThresholds = async (req, res, next) => {
  try {
    let globalThreshold = await Threshold.findOne({ isGlobal: true });
    if (!globalThreshold) {
      globalThreshold = new Threshold({ isGlobal: true });
    }

    const fields = [
      'cpuWarning',
      'cpuCritical',
      'memoryWarning',
      'memoryCritical',
      'diskWarning',
      'diskCritical',
      'networkWarningMbps',
      'networkCriticalMbps',
      'responseTimeWarningMs',
      'responseTimeCriticalMs',
    ];

    const validationError = applyValidatedThresholds(globalThreshold, req.body, fields);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    await globalThreshold.save();

    res.status(200).json({
      success: true,
      message: 'Global thresholds updated successfully',
      data: globalThreshold,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Set or update threshold for specific server
// @route   PUT /api/thresholds/server/:serverId
// @access  Private (Admin only)
exports.updateServerThreshold = async (req, res, next) => {
  try {
    const { serverId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(serverId)) {
      return res.status(400).json({ success: false, message: 'Invalid server ID format' });
    }

    const server = await Server.findById(serverId);
    if (!server) {
      return res.status(404).json({ success: false, message: 'Server not found' });
    }

    let threshold = await Threshold.findOne({ serverId });
    if (!threshold) {
      threshold = new Threshold({ serverId, isGlobal: false });
    }

    const fields = [
      'cpuWarning',
      'cpuCritical',
      'memoryWarning',
      'memoryCritical',
      'diskWarning',
      'diskCritical',
      'networkWarningMbps',
      'networkCriticalMbps',
    ];

    const validationError = applyValidatedThresholds(threshold, req.body, fields);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    await threshold.save();

    res.status(200).json({
      success: true,
      message: `Custom thresholds updated for ${server.name}`,
      data: threshold,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reset server threshold to global default
// @route   DELETE /api/thresholds/server/:serverId
// @access  Private (Admin only)
exports.deleteServerThreshold = async (req, res, next) => {
  try {
    const { serverId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(serverId)) {
      return res.status(400).json({ success: false, message: 'Invalid server ID format' });
    }

    const deleted = await Threshold.findOneAndDelete({ serverId });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Custom threshold not found for server' });
    }

    res.status(200).json({
      success: true,
      message: 'Server threshold reset to global defaults',
    });
  } catch (error) {
    next(error);
  }
};
