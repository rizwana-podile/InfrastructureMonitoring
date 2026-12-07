const crypto = require('crypto');
const Alert = require('../models/Alert');
const Server = require('../models/Server');
const Threshold = require('../models/Threshold');
const { createNotification } = require('../notifications/notificationService');
const { broadcastAlert, broadcastServerStatus } = require('../socket/socketHandler');

// Default fallback thresholds
const DEFAULT_THRESHOLDS = {
  cpuWarning: 70,
  cpuCritical: 90,
  memoryWarning: 75,
  memoryCritical: 90,
  diskWarning: 80,
  diskCritical: 95,
  networkWarningMbps: 100,
  networkCriticalMbps: 250,
};

// Generate unique readable alert ID
const generateAlertId = () => {
  const timestamp = Date.now().toString().slice(-5);
  const random = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `ALT-${timestamp}-${random}`;
};

// Build metric threshold checks, preserving 0 thresholds and ignoring non-finite readings
const buildMetricChecks = (metricData, thresholds = DEFAULT_THRESHOLDS) => {
  if (!metricData || typeof metricData !== 'object') return [];
  const t = thresholds || DEFAULT_THRESHOLDS;

  const candidates = [
    {
      metric: 'cpu',
      name: 'CPU Utilization',
      value: metricData.cpu?.usagePercent,
      warning: t.cpuWarning ?? DEFAULT_THRESHOLDS.cpuWarning,
      critical: t.cpuCritical ?? DEFAULT_THRESHOLDS.cpuCritical,
      unit: '%',
    },
    {
      metric: 'memory',
      name: 'Memory Utilization',
      value: metricData.memory?.usagePercent,
      warning: t.memoryWarning ?? DEFAULT_THRESHOLDS.memoryWarning,
      critical: t.memoryCritical ?? DEFAULT_THRESHOLDS.memoryCritical,
      unit: '%',
    },
    {
      metric: 'disk',
      name: 'Disk Utilization',
      value: metricData.disk?.usagePercent,
      warning: t.diskWarning ?? DEFAULT_THRESHOLDS.diskWarning,
      critical: t.diskCritical ?? DEFAULT_THRESHOLDS.diskCritical,
      unit: '%',
    },
  ];

  return candidates.filter((c) => typeof c.value === 'number' && Number.isFinite(c.value));
};

const evaluateThresholdLevel = (value, warning, critical) => {
  if (value >= critical) {
    return { targetSeverity: 'CRITICAL', thresholdValue: critical };
  }
  if (value >= warning) {
    return { targetSeverity: 'WARNING', thresholdValue: warning };
  }
  return { targetSeverity: null, thresholdValue: 0 };
};

const shouldAutoResolve = (value, warning, hysteresis = 2) => {
  return typeof value === 'number' && Number.isFinite(value) && value < warning - hysteresis;
};

const deriveServerStatusFromAlerts = (activeAlerts = []) => {
  if (activeAlerts.some((a) => a.severity === 'CRITICAL')) return 'critical';
  if (activeAlerts.some((a) => a.severity === 'WARNING')) return 'warning';
  return 'online';
};

// Get active threshold for a server (custom or global)
const getServerThresholds = async (serverId) => {
  let threshold = await Threshold.findOne({ serverId });
  if (!threshold) {
    threshold = await Threshold.findOne({ isGlobal: true });
  }
  return threshold || DEFAULT_THRESHOLDS;
};

// Evaluate incoming metric against thresholds
const evaluateMetrics = async (server, metricData) => {
  try {
    const thresholds = await getServerThresholds(server._id);
    const checks = buildMetricChecks(metricData, thresholds);

    for (const check of checks) {
      const { targetSeverity, thresholdValue } = evaluateThresholdLevel(
        check.value,
        check.warning,
        check.critical
      );

      // Find any existing active alert for this server and metric
      const existingAlert = await Alert.findOne({
        serverId: server._id,
        metric: check.metric,
        status: { $in: ['OPEN', 'ACKNOWLEDGED'] },
      });

      if (targetSeverity) {
        // Condition breached
        if (existingAlert) {
          // Escalation check: If existing was WARNING and now CRITICAL
          if (existingAlert.severity === 'WARNING' && targetSeverity === 'CRITICAL') {
            existingAlert.severity = 'CRITICAL';
            existingAlert.currentValue = check.value;
            existingAlert.threshold = thresholdValue;
            existingAlert.message = `[CRITICAL ESCALATION] ${server.name} ${check.name} reached ${check.value.toFixed(1)}${check.unit} (threshold: ${thresholdValue}${check.unit})`;
            await existingAlert.save();

            broadcastAlert(existingAlert, 'escalated');
            await createNotification({
              title: `🔴 Critical Alert: ${server.name}`,
              message: `${check.name} surged to ${check.value.toFixed(1)}${check.unit} (Critical Threshold: ${thresholdValue}${check.unit})`,
              type: 'alert',
              severity: 'critical',
              relatedId: existingAlert.alertId,
              link: '/alerts',
            });
          } else {
            // Deduplication: Update current value without spamming new alerts
            existingAlert.currentValue = check.value;
            await existingAlert.save();
          }
        } else {
          // Create new alert
          const alertId = generateAlertId();
          const message = `[${targetSeverity}] ${server.name} ${check.name} is ${check.value.toFixed(1)}${check.unit} (exceeds ${targetSeverity.toLowerCase()} threshold of ${thresholdValue}${check.unit})`;

          const newAlert = await Alert.create({
            alertId,
            serverId: server._id,
            serverName: server.name,
            metric: check.metric,
            currentValue: check.value,
            threshold: thresholdValue,
            unit: check.unit,
            severity: targetSeverity,
            status: 'OPEN',
            message,
          });

          broadcastAlert(newAlert, 'created');

          await createNotification({
            title: `${targetSeverity === 'CRITICAL' ? '🔴' : '🟡'} ${targetSeverity} Alert: ${server.name}`,
            message: `${check.name} reached ${check.value.toFixed(1)}${check.unit} (Threshold: ${thresholdValue}${check.unit})`,
            type: 'alert',
            severity: targetSeverity.toLowerCase(),
            relatedId: alertId,
            link: '/alerts',
          });
        }
      } else {
        // Metric is below warning threshold: Auto-resolve if active alert exists
        if (existingAlert && shouldAutoResolve(check.value, check.warning)) { // 2% hysteresis buffer
          existingAlert.status = 'RESOLVED';
          existingAlert.resolvedAt = new Date();
          existingAlert.resolvedBy = 'System (Auto-Recovery)';
          existingAlert.currentValue = check.value;
          await existingAlert.save();

          broadcastAlert(existingAlert, 'resolved');

          await createNotification({
            title: `🟢 Alert Resolved: ${server.name}`,
            message: `${check.name} returned to normal (${check.value.toFixed(1)}${check.unit}). Alert auto-resolved.`,
            type: 'recovery',
            severity: 'success',
            relatedId: existingAlert.alertId,
            link: '/alerts',
          });
        }
      }
    }

    // Determine overall server health status based on active alerts
    await updateServerStatus(server._id);
  } catch (error) {
    console.error('[AlertEngine] Error evaluating metrics:', error);
  }
};

// Recalculate server status based on active alerts
const updateServerStatus = async (serverId) => {
  try {
    const activeAlerts = await Alert.find({
      serverId,
      status: { $in: ['OPEN', 'ACKNOWLEDGED'] },
    });

    const newStatus = deriveServerStatusFromAlerts(activeAlerts);

    const server = await Server.findById(serverId);
    if (server && server.status !== newStatus) {
      server.status = newStatus;
      await server.save();
      broadcastServerStatus(server._id, newStatus, server.lastHeartbeat);
    }
  } catch (error) {
    console.error('[AlertEngine] Error updating server status:', error);
  }
};

module.exports = {
  evaluateMetrics,
  updateServerStatus,
  getServerThresholds,
  buildMetricChecks,
  evaluateThresholdLevel,
  shouldAutoResolve,
  deriveServerStatusFromAlerts,
};
