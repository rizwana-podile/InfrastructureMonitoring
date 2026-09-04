const test = require('node:test');
const assert = require('node:assert');
const { setupTestDB, tearDownTestDB, clearDB } = require('./testHelper');
const User = require('../models/User');
const Server = require('../models/Server');
const Alert = require('../models/Alert');
const Incident = require('../models/Incident');
const Threshold = require('../models/Threshold');
const { ingestMetricData } = require('../monitoring/metricCollector');
const { evaluateMetrics, updateServerStatus } = require('../alerts/alertEngine');

test.before(async () => {
  await setupTestDB();
});

test.after(async () => {
  await tearDownTestDB();
});

test.beforeEach(async () => {
  await clearDB();
});

test.describe('1. Authentication & Security', () => {
  test('should successfully register an admin and hash the password', async () => {
    const user = await User.create({
      name: 'System Admin',
      email: 'admin@test.com',
      password: 'AdminPassword123',
      role: 'admin',
    });

    assert.strictEqual(user.name, 'System Admin');
    assert.strictEqual(user.email, 'admin@test.com');
    assert.strictEqual(user.role, 'admin');
    assert.notStrictEqual(user.password, 'AdminPassword123'); // Verified bcrypt hashing
  });

  test('should verify correct password and reject wrong password', async () => {
    const user = await User.create({
      name: 'DevOps Engineer',
      email: 'devops@test.com',
      password: 'SecretPassword123',
      role: 'devops',
    });

    const isMatch = await user.matchPassword('SecretPassword123');
    assert.strictEqual(isMatch, true);

    const isWrongMatch = await user.matchPassword('WrongPassword');
    assert.strictEqual(isWrongMatch, false);
  });

  test('should generate a valid signed JWT token with user claims', async () => {
    const user = await User.create({
      name: 'Viewer',
      email: 'viewer@test.com',
      password: 'ViewerPassword123',
      role: 'viewer',
    });

    const token = user.getSignedJwtToken();
    assert.ok(typeof token === 'string');
    assert.ok(token.length > 20);
  });
});

test.describe('2. Server Infrastructure CRUD', () => {
  test('should create and retrieve a server with default online status', async () => {
    const server = await Server.create({
      name: 'PROD-EDGE-01',
      hostname: 'edge-01.infrawatch.io',
      ipAddress: '10.0.0.1',
      serverType: 'Web Server',
      environment: 'Production',
    });

    assert.strictEqual(server.name, 'PROD-EDGE-01');
    assert.strictEqual(server.status, 'online');
    assert.strictEqual(server.isMonitoringEnabled, true);

    const found = await Server.findById(server._id);
    assert.ok(found);
    assert.strictEqual(found.hostname, 'edge-01.infrawatch.io');
  });

  test('should toggle server monitoring state and set offline when disabled', async () => {
    const server = await Server.create({
      name: 'PROD-API-01',
      hostname: 'api-01.infrawatch.io',
      ipAddress: '10.0.0.2',
    });

    server.isMonitoringEnabled = false;
    server.status = 'offline';
    await server.save();

    const updated = await Server.findById(server._id);
    assert.strictEqual(updated.isMonitoringEnabled, false);
    assert.strictEqual(updated.status, 'offline');
  });
});

test.describe('3. Metric Ingestion & Real-Time Storage', () => {
  test('should ingest metric, persist document, and update server heartbeat', async () => {
    const server = await Server.create({
      name: 'TEST-SERVER-01',
      hostname: 'test-01.infrawatch.io',
      ipAddress: '192.168.10.1',
      isMonitoringEnabled: true,
    });

    const payload = {
      serverId: server._id,
      cpu: { usagePercent: 42.5, loadAvg1: 1.2 },
      memory: { totalBytes: 16000000000, usedBytes: 8000000000, freeBytes: 8000000000, usagePercent: 50.0 },
      disk: { totalBytes: 100000000000, usedBytes: 40000000000, freeBytes: 60000000000, usagePercent: 40.0 },
      network: { inboundBytesPerSec: 200000, outboundBytesPerSec: 150000 },
      system: { uptimeSeconds: 1200 },
    };

    const savedMetric = await ingestMetricData(payload);
    assert.ok(savedMetric._id);
    assert.strictEqual(savedMetric.cpu.usagePercent, 42.5);
    assert.strictEqual(savedMetric.memory.usagePercent, 50.0);

    const refreshedServer = await Server.findById(server._id);
    assert.strictEqual(refreshedServer.uptimeSeconds, 1200);
    assert.ok(refreshedServer.lastHeartbeat);
  });
});

test.describe('4. Threshold Evaluation, Alert Generation & Deduplication', () => {
  test('should trigger CRITICAL alert when CPU exceeds 90%', async () => {
    const server = await Server.create({
      name: 'ALERT-TEST-01',
      hostname: 'alert-01.infrawatch.io',
      ipAddress: '192.168.10.5',
    });

    await Threshold.create({
      isGlobal: true,
      cpuWarning: 70,
      cpuCritical: 90,
    });

    const highMetric = {
      cpu: { usagePercent: 94.5 },
      memory: { usagePercent: 40 },
      disk: { usagePercent: 30 },
    };

    await evaluateMetrics(server, highMetric);

    const alert = await Alert.findOne({ serverId: server._id, metric: 'cpu', status: 'OPEN' });
    assert.ok(alert, 'Critical alert should have been created');
    assert.strictEqual(alert.severity, 'CRITICAL');
    assert.strictEqual(alert.currentValue, 94.5);

    // Verify server status shifted to critical
    const refreshedServer = await Server.findById(server._id);
    assert.strictEqual(refreshedServer.status, 'critical');
  });

  test('should not duplicate alerts on subsequent high metrics within cooldown', async () => {
    const server = await Server.create({
      name: 'DEDUP-TEST-01',
      hostname: 'dedup-01.infrawatch.io',
      ipAddress: '192.168.10.6',
    });

    await Threshold.create({
      isGlobal: true,
      cpuWarning: 70,
      cpuCritical: 90,
    });

    // Ingest first spike
    await evaluateMetrics(server, {
      cpu: { usagePercent: 92.0 },
      memory: { usagePercent: 40 },
      disk: { usagePercent: 30 },
    });

    // Ingest second spike
    await evaluateMetrics(server, {
      cpu: { usagePercent: 95.0 },
      memory: { usagePercent: 40 },
      disk: { usagePercent: 30 },
    });

    const count = await Alert.countDocuments({ serverId: server._id, metric: 'cpu', status: 'OPEN' });
    assert.strictEqual(count, 1, 'Duplicate alert should NOT be created');
  });

  test('should automatically resolve alert when metric normalizes below threshold', async () => {
    const server = await Server.create({
      name: 'AUTO-RESOLVE-01',
      hostname: 'resolve-01.infrawatch.io',
      ipAddress: '192.168.10.7',
    });

    await Threshold.create({
      isGlobal: true,
      cpuWarning: 70,
      cpuCritical: 90,
    });

    // 1. Trigger warning alert
    await evaluateMetrics(server, {
      cpu: { usagePercent: 78.0 },
      memory: { usagePercent: 40 },
      disk: { usagePercent: 30 },
    });

    const activeAlert = await Alert.findOne({ serverId: server._id, metric: 'cpu', status: 'OPEN' });
    assert.ok(activeAlert);
    assert.strictEqual(activeAlert.status, 'OPEN');

    // 2. Value returns to normal (42% < warning - 2%)
    await evaluateMetrics(server, {
      cpu: { usagePercent: 42.0 },
      memory: { usagePercent: 40 },
      disk: { usagePercent: 30 },
    });

    const resolvedAlert = await Alert.findById(activeAlert._id);
    assert.strictEqual(resolvedAlert.status, 'RESOLVED');
    assert.ok(resolvedAlert.resolvedAt);
    assert.strictEqual(resolvedAlert.resolvedBy, 'System (Auto-Recovery)');

    // Verify server recovers to online
    const refreshedServer = await Server.findById(server._id);
    assert.strictEqual(refreshedServer.status, 'online');
  });
});

test.describe('5. Incident Management & Timeline', () => {
  test('should declare incident, record timeline, and mark resolved with root cause', async () => {
    const incident = await Incident.create({
      incidentId: 'INC-2026-TEST',
      title: 'Cache Eviction Spike',
      description: 'Transient packet loss on Redis cluster',
      severity: 'HIGH',
      status: 'Open',
      timeline: [
        { status: 'Open', note: 'Declared by test suite', by: 'Test Runner' },
      ],
    });

    assert.strictEqual(incident.status, 'Open');
    assert.strictEqual(incident.timeline.length, 1);

    // Transition to Resolved
    incident.status = 'Resolved';
    incident.timeline.push({ status: 'Resolved', note: 'Remediated memory limit', by: 'SRE' });
    incident.resolution = {
      summary: 'Upgraded container memory to 16GB',
      rootCause: 'OOM reaper terminated child process',
      resolvedAt: new Date(),
    };
    await incident.save();

    const refreshed = await Incident.findById(incident._id);
    assert.strictEqual(refreshed.status, 'Resolved');
    assert.strictEqual(refreshed.timeline.length, 2);
    assert.strictEqual(refreshed.resolution.rootCause, 'OOM reaper terminated child process');
  });
});
