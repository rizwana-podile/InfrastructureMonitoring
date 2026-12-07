const Alert = require('../models/Alert');
const mongoose = require('mongoose');
const { updateServerStatus } = require('../alerts/alertEngine');
const { broadcastAlert } = require('../socket/socketHandler');

const MAX_ALERT_LIMIT = 500;
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @desc    Get all alerts with filtering and sorting
// @route   GET /api/alerts
// @access  Private
exports.getAlerts = async (req, res, next) => {
  try {
    const { status, severity, serverId, search, limit = 100 } = req.query;
    const query = {};

    if (typeof status === 'string' && status && status !== 'ALL') {
      query.status = status;
    }
    if (typeof severity === 'string' && severity && severity !== 'ALL') {
      query.severity = severity;
    }
    if (serverId) {
      if (typeof serverId !== 'string' || !mongoose.Types.ObjectId.isValid(serverId)) {
        return res.status(400).json({ success: false, message: 'Invalid server ID format' });
      }
      query.serverId = serverId;
    }
    if (typeof search === 'string' && search.trim()) {
      const escaped = escapeRegex(search.trim().slice(0, 100));
      query.$or = [
        { alertId: { $regex: escaped, $options: 'i' } },
        { serverName: { $regex: escaped, $options: 'i' } },
        { message: { $regex: escaped, $options: 'i' } },
        { metric: { $regex: escaped, $options: 'i' } },
      ];
    }

    const parsedLimit = parseInt(limit, 10);
    const limitNum = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, MAX_ALERT_LIMIT) : 100;

    const alerts = await Alert.find(query)
      .sort({ createdAt: -1 })
      .limit(limitNum);

    // Calculate quick counts
    const totalCount = await Alert.countDocuments();
    const openCount = await Alert.countDocuments({ status: 'OPEN' });
    const acknowledgedCount = await Alert.countDocuments({ status: 'ACKNOWLEDGED' });
    const resolvedCount = await Alert.countDocuments({ status: 'RESOLVED' });
    const criticalCount = await Alert.countDocuments({
      status: { $in: ['OPEN', 'ACKNOWLEDGED'] },
      severity: 'CRITICAL',
    });
    const warningCount = await Alert.countDocuments({
      status: { $in: ['OPEN', 'ACKNOWLEDGED'] },
      severity: 'WARNING',
    });

    res.status(200).json({
      success: true,
      counts: {
        total: totalCount,
        open: openCount,
        acknowledged: acknowledgedCount,
        resolved: resolvedCount,
        critical: criticalCount,
        warning: warningCount,
      },
      data: alerts,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single alert by ID
// @route   GET /api/alerts/:id
// @access  Private
exports.getAlertById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid alert ID format' });
    }
    const alert = await Alert.findById(req.params.id);
    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }
    res.status(200).json({ success: true, data: alert });
  } catch (error) {
    next(error);
  }
};

// @desc    Acknowledge alert
// @route   PUT /api/alerts/:id/acknowledge
// @access  Private (Admin & DevOps)
exports.acknowledgeAlert = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid alert ID format' });
    }
    const alert = await Alert.findById(req.params.id);
    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    if (alert.status === 'RESOLVED') {
      return res.status(400).json({
        success: false,
        message: 'Cannot acknowledge an already resolved alert',
      });
    }

    alert.status = 'ACKNOWLEDGED';
    alert.acknowledgedBy = {
      userId: req.user._id,
      userName: req.user.name,
      timestamp: new Date(),
    };

    if (typeof req.body.note === 'string' && req.body.note.trim()) {
      alert.notes.push({
        userId: req.user._id,
        userName: req.user.name,
        note: req.body.note.trim().slice(0, 500),
        timestamp: new Date(),
      });
    }

    await alert.save();
    broadcastAlert(alert, 'acknowledged');

    res.status(200).json({
      success: true,
      message: `Alert ${alert.alertId} acknowledged`,
      data: alert,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Resolve alert
// @route   PUT /api/alerts/:id/resolve
// @access  Private (Admin & DevOps)
exports.resolveAlert = async (req, res, next) => {
  try {
    const alert = await Alert.findById(req.params.id);
    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    alert.status = 'RESOLVED';
    alert.resolvedAt = new Date();
    alert.resolvedBy = req.user.name;

    if (req.body.note) {
      alert.notes.push({
        userId: req.user._id,
        userName: req.user.name,
        note: `Resolved: ${req.body.note}`,
        timestamp: new Date(),
      });
    }

    await alert.save();
    await updateServerStatus(alert.serverId);
    broadcastAlert(alert, 'resolved');

    res.status(200).json({
      success: true,
      message: `Alert ${alert.alertId} marked as resolved`,
      data: alert,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reopen an alert
// @route   PUT /api/alerts/:id/reopen
// @access  Private (Admin & DevOps)
exports.reopenAlert = async (req, res, next) => {
  try {
    const alert = await Alert.findById(req.params.id);
    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    alert.status = 'OPEN';
    alert.resolvedAt = null;
    alert.resolvedBy = null;

    if (req.body.note) {
      alert.notes.push({
        userId: req.user._id,
        userName: req.user.name,
        note: `Reopened: ${req.body.note}`,
        timestamp: new Date(),
      });
    }

    await alert.save();
    await updateServerStatus(alert.serverId);
    broadcastAlert(alert, 'reopened');

    res.status(200).json({
      success: true,
      message: `Alert ${alert.alertId} reopened`,
      data: alert,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add note to alert
// @route   POST /api/alerts/:id/notes
// @access  Private
exports.addAlertNote = async (req, res, next) => {
  try {
    const { note } = req.body;
    if (!note || note.trim() === '') {
      return res.status(400).json({ success: false, message: 'Please provide note text' });
    }

    const alert = await Alert.findById(req.params.id);
    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    alert.notes.push({
      userId: req.user._id,
      userName: req.user.name,
      note: note.trim(),
      timestamp: new Date(),
    });

    await alert.save();
    broadcastAlert(alert, 'updated');

    res.status(200).json({
      success: true,
      message: 'Note added to alert',
      data: alert,
    });
  } catch (error) {
    next(error);
  }
};
