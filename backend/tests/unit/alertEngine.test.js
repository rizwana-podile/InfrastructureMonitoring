const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const {
  buildMetricChecks,
  evaluateThresholdLevel,
  shouldAutoResolve,
  deriveServerStatusFromAlerts,
} = require('../../alerts/alertEngine');

describe('InfraWatch alertEngine pure evaluation helpers', () => {
  it('preserves explicit 0 thresholds and skips missing/non-finite metric readings', () => {
    const checks = buildMetricChecks(
      {
        cpu: { usagePercent: 5 },
        memory: { usagePercent: NaN },
        disk: {},
      },
      { cpuWarning: 0, cpuCritical: 10, memoryWarning: 75, memoryCritical: 90 }
    );

    assert.equal(checks.length, 1);
    assert.equal(checks[0].metric, 'cpu');
    assert.equal(checks[0].warning, 0);
    assert.equal(checks[0].critical, 10);
  });

  it('assigns CRITICAL, WARNING, or null severity at exact threshold boundaries', () => {
    assert.deepEqual(evaluateThresholdLevel(69.9, 70, 90), { targetSeverity: null, thresholdValue: 0 });
    assert.deepEqual(evaluateThresholdLevel(70, 70, 90), { targetSeverity: 'WARNING', thresholdValue: 70 });
    assert.deepEqual(evaluateThresholdLevel(90, 70, 90), { targetSeverity: 'CRITICAL', thresholdValue: 90 });
  });

  it('applies 2% hysteresis buffer before auto-resolving active alerts', () => {
    assert.equal(shouldAutoResolve(69, 70), false);
    assert.equal(shouldAutoResolve(68, 70), false);
    assert.equal(shouldAutoResolve(67.9, 70), true);
  });

  it('derives server status priority (critical > warning > online)', () => {
    assert.equal(deriveServerStatusFromAlerts([]), 'online');
    assert.equal(deriveServerStatusFromAlerts([{ severity: 'WARNING' }]), 'warning');
    assert.equal(deriveServerStatusFromAlerts([{ severity: 'WARNING' }, { severity: 'CRITICAL' }]), 'critical');
  });
});
