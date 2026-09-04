const Threshold = require('../models/Threshold');
const Server = require('../models/Server');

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

    fields.forEach((f) => {
      if (req.body[f] !== undefined) {
        globalThreshold[f] = Number(req.body[f]);
      }
    });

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

    fields.forEach((f) => {
      if (req.body[f] !== undefined) {
        threshold[f] = Number(req.body[f]);
      }
    });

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
    await Threshold.findOneAndDelete({ serverId });

    res.status(200).json({
      success: true,
      message: 'Server threshold reset to global defaults',
    });
  } catch (error) {
    next(error);
  }
};
