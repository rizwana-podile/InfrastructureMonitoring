const mongoose = require('mongoose');
const User = require('../models/User');
const Server = require('../models/Server');
const Metric = require('../models/Metric');
const Alert = require('../models/Alert');
const Incident = require('../models/Incident');
const Service = require('../models/Service');
const Log = require('../models/Log');
const Threshold = require('../models/Threshold');
const Notification = require('../models/Notification');
const UptimeRecord = require('../models/UptimeRecord');
const { connectDB, disconnectDB } = require('../config/db');

const seedData = async (shouldDisconnect = false) => {
  try {
    console.log('[Seed] Starting database seed process...');

    // Clear existing collections
    await User.deleteMany({});
    await Server.deleteMany({});
    await Metric.deleteMany({});
    await Alert.deleteMany({});
    await Incident.deleteMany({});
    await Service.deleteMany({});
    await Log.deleteMany({});
    await Threshold.deleteMany({});
    await Notification.deleteMany({});
    await UptimeRecord.deleteMany({});

    console.log('[Seed] Cleared existing data.');

    // 1. Create Default Users (Pre-hashed passwords handled by User model pre-save hook)
    const adminUser = await User.create({
      name: 'Sarah Chen (Admin)',
      email: 'admin@infrawatch.io',
      password: 'Admin@123',
      role: 'admin',
      title: 'Principal Infrastructure Architect',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    });

    const devopsUser = await User.create({
      name: 'Alex Rivera (DevOps)',
      email: 'devops@infrawatch.io',
      password: 'DevOps@123',
      role: 'devops',
      title: 'Senior Site Reliability Engineer',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    });

    const viewerUser = await User.create({
      name: 'Marcus Vance (Viewer)',
      email: 'viewer@infrawatch.io',
      password: 'Viewer@123',
      role: 'viewer',
      title: 'Engineering Operations Specialist',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
    });

    console.log('[Seed] Users seeded: Admin, DevOps, Viewer.');

    // 2. Create Global Thresholds
    await Threshold.create({
      isGlobal: true,
      cpuWarning: 70,
      cpuCritical: 90,
      memoryWarning: 75,
      memoryCritical: 90,
      diskWarning: 80,
      diskCritical: 95,
      networkWarningMbps: 100,
      networkCriticalMbps: 250,
      responseTimeWarningMs: 300,
      responseTimeCriticalMs: 1000,
    });

    // 3. Create Infrastructure Servers
    const serversData = [
      {
        name: 'WEB-SERVER-01',
        hostname: 'web-prod-01.internal.infrawatch.io',
        ipAddress: '192.168.1.10',
        os: 'Ubuntu 24.04 LTS',
        serverType: 'Web Server',
        environment: 'Production',
        location: 'US-East (N. Virginia)',
        owner: 'Alex Rivera (DevOps)',
        status: 'online',
        monitoringInterval: 10,
        availabilityPercent: 99.99,
        uptimeSeconds: 1845200,
        osDetails: { platform: 'linux', arch: 'x64', cores: 8, totalMemoryBytes: 34359738368, totalDiskBytes: 536870912000 },
        tags: ['web', 'frontend', 'nginx', 'edge'],
      },
      {
        name: 'WEB-SERVER-02',
        hostname: 'web-prod-02.internal.infrawatch.io',
        ipAddress: '192.168.1.11',
        os: 'Ubuntu 24.04 LTS',
        serverType: 'Web Server',
        environment: 'Production',
        location: 'US-West (Oregon)',
        owner: 'Alex Rivera (DevOps)',
        status: 'warning',
        monitoringInterval: 10,
        availabilityPercent: 99.95,
        uptimeSeconds: 1243100,
        osDetails: { platform: 'linux', arch: 'x64', cores: 8, totalMemoryBytes: 34359738368, totalDiskBytes: 536870912000 },
        tags: ['web', 'frontend', 'load-balancer'],
      },
      {
        name: 'APP-SERVER-01',
        hostname: 'app-prod-01.internal.infrawatch.io',
        ipAddress: '192.168.2.20',
        os: 'Debian 12 Bookworm',
        serverType: 'Application Server',
        environment: 'Production',
        location: 'US-East (N. Virginia)',
        owner: 'Alex Rivera (DevOps)',
        status: 'online',
        monitoringInterval: 10,
        availabilityPercent: 99.98,
        uptimeSeconds: 2450000,
        osDetails: { platform: 'linux', arch: 'x64', cores: 16, totalMemoryBytes: 68719476736, totalDiskBytes: 1073741824000 },
        tags: ['backend', 'nodejs', 'api-cluster'],
      },
      {
        name: 'DB-SERVER-01',
        hostname: 'db-primary-01.internal.infrawatch.io',
        ipAddress: '192.168.3.50',
        os: 'RHEL 9.4 Enterprise',
        serverType: 'Database Server',
        environment: 'Production',
        location: 'US-East (N. Virginia)',
        owner: 'Sarah Chen (Admin)',
        status: 'critical',
        monitoringInterval: 10,
        availabilityPercent: 99.88,
        uptimeSeconds: 3120000,
        osDetails: { platform: 'linux', arch: 'x64', cores: 32, totalMemoryBytes: 137438953472, totalDiskBytes: 2147483648000 },
        tags: ['database', 'mongodb', 'primary', 'storage'],
      },
      {
        name: 'REDIS-SERVER-01',
        hostname: 'cache-prod-01.internal.infrawatch.io',
        ipAddress: '192.168.3.60',
        os: 'Alpine Linux 3.20',
        serverType: 'Cloud Server',
        environment: 'Production',
        location: 'US-East (N. Virginia)',
        owner: 'Alex Rivera (DevOps)',
        status: 'online',
        monitoringInterval: 10,
        availabilityPercent: 99.99,
        uptimeSeconds: 4500000,
        osDetails: { platform: 'linux', arch: 'x64', cores: 8, totalMemoryBytes: 34359738368, totalDiskBytes: 268435456000 },
        tags: ['cache', 'redis', 'in-memory'],
      },
      {
        name: 'API-SERVER-01',
        hostname: 'api-stage-01.internal.infrawatch.io',
        ipAddress: '10.0.1.15',
        os: 'Ubuntu 24.04 LTS',
        serverType: 'Container Host',
        environment: 'Staging',
        location: 'EU-Central (Frankfurt)',
        owner: 'Sarah Chen (Admin)',
        status: 'online',
        monitoringInterval: 10,
        availabilityPercent: 99.92,
        uptimeSeconds: 840000,
        osDetails: { platform: 'linux', arch: 'x64', cores: 8, totalMemoryBytes: 34359738368, totalDiskBytes: 536870912000 },
        tags: ['docker', 'kubernetes', 'gateway', 'staging'],
      },
    ];

    const createdServers = await Server.insertMany(serversData);
    console.log(`[Seed] Seeded ${createdServers.length} infrastructure servers.`);

    // Map servers for quick reference
    const serverMap = {};
    createdServers.forEach((s) => {
      serverMap[s.name] = s;
    });

    // 4. Generate 24 Hours of Realistic Historical Metrics
    console.log('[Seed] Generating 24-hour historical metrics telemetry...');
    const metricsToInsert = [];
    const now = Date.now();
    const oneDayAgo = now - 24 * 60 * 60 * 1000;
    const intervalMs = 20 * 60 * 1000; // sample every 20 minutes

    for (let t = oneDayAgo; t <= now; t += intervalMs) {
      const timestamp = new Date(t);
      const hourOfDay = timestamp.getHours();
      // Diurnal curve: Higher traffic during business hours (9am - 6pm)
      const businessMultiplier = hourOfDay >= 9 && hourOfDay <= 18 ? 1.4 : 0.7;

      for (const server of createdServers) {
        let baseCpu = 25;
        let baseMem = 45;
        let baseDisk = 55;

        if (server.name === 'WEB-SERVER-01') {
          baseCpu = 35 * businessMultiplier;
          baseMem = 48;
          baseDisk = 42;
        } else if (server.name === 'WEB-SERVER-02') {
          baseCpu = (t > now - 2 * 3600 * 1000 ? 76.5 : 42) * businessMultiplier; // recent spike
          baseMem = 58;
          baseDisk = 44;
        } else if (server.name === 'APP-SERVER-01') {
          baseCpu = 45 * businessMultiplier;
          baseMem = 62;
          baseDisk = 65;
        } else if (server.name === 'DB-SERVER-01') {
          baseCpu = 58 * businessMultiplier;
          baseMem = t > now - 4 * 3600 * 1000 ? 93.4 : 78; // memory elevated
          baseDisk = 84;
        } else if (server.name === 'REDIS-SERVER-01') {
          baseCpu = 18 * businessMultiplier;
          baseMem = 42;
          baseDisk = 25;
        } else if (server.name === 'API-SERVER-01') {
          baseCpu = 32 * businessMultiplier;
          baseMem = 40;
          baseDisk = 38;
        }

        const cpuUsage = Math.min(98.5, Math.max(8.0, baseCpu + (Math.random() * 8 - 4)));
        const memUsage = Math.min(98.0, Math.max(15.0, baseMem + (Math.random() * 4 - 2)));
        const diskUsage = Math.min(99.0, Math.max(20.0, baseDisk + (Math.random() * 0.2 - 0.1)));

        const totalMem = server.osDetails.totalMemoryBytes;
        const usedMem = Math.floor((totalMem * memUsage) / 100);
        const freeMem = totalMem - usedMem;

        const totalDisk = server.osDetails.totalDiskBytes;
        const usedDisk = Math.floor((totalDisk * diskUsage) / 100);
        const freeDisk = totalDisk - usedDisk;

        const inBps = Math.floor((300000 + Math.random() * 3000000) * businessMultiplier);
        const outBps = Math.floor((200000 + Math.random() * 2000000) * businessMultiplier);

        metricsToInsert.push({
          serverId: server._id,
          serverName: server.name,
          timestamp,
          cpu: {
            usagePercent: Math.round(cpuUsage * 10) / 10,
            loadAvg1: Math.round((cpuUsage / 100) * server.osDetails.cores * 10) / 10,
            loadAvg5: Math.round((cpuUsage / 100) * server.osDetails.cores * 0.9 * 10) / 10,
            loadAvg15: Math.round((cpuUsage / 100) * server.osDetails.cores * 0.8 * 10) / 10,
            cores: server.osDetails.cores,
          },
          memory: {
            totalBytes: totalMem,
            usedBytes: usedMem,
            freeBytes: freeMem,
            usagePercent: Math.round(memUsage * 10) / 10,
          },
          disk: {
            totalBytes: totalDisk,
            usedBytes: usedDisk,
            freeBytes: freeDisk,
            usagePercent: Math.round(diskUsage * 10) / 10,
          },
          network: {
            inboundBytesPerSec: inBps,
            outboundBytesPerSec: outBps,
            packetsInPerSec: Math.floor(inBps / 700),
            packetsOutPerSec: Math.floor(outBps / 700),
            totalInboundMB: Math.floor(150 + Math.random() * 500),
            totalOutboundMB: Math.floor(100 + Math.random() * 350),
          },
          system: {
            uptimeSeconds: server.uptimeSeconds,
            processCount: 135 + Math.floor(Math.random() * 15),
            threadCount: 480 + Math.floor(Math.random() * 40),
          },
        });
      }
    }

    await Metric.insertMany(metricsToInsert);
    console.log(`[Seed] Seeded ${metricsToInsert.length} historical metric records.`);

    // 5. Create Services
    const servicesData = [
      {
        name: 'Nginx Edge Gateway',
        serverId: serverMap['WEB-SERVER-01']._id,
        serverName: 'WEB-SERVER-01',
        serviceType: 'Web Server',
        port: 443,
        status: 'RUNNING',
        responseTimeMs: 14,
        uptimePercent: 99.99,
        checkType: 'TCP_PORT',
      },
      {
        name: 'Nginx Secondary Gateway',
        serverId: serverMap['WEB-SERVER-02']._id,
        serverName: 'WEB-SERVER-02',
        serviceType: 'Web Server',
        port: 443,
        status: 'SLOW',
        responseTimeMs: 312,
        uptimePercent: 99.92,
        checkType: 'TCP_PORT',
      },
      {
        name: 'Node.js Core Microservices',
        serverId: serverMap['APP-SERVER-01']._id,
        serverName: 'APP-SERVER-01',
        serviceType: 'API Service',
        port: 5000,
        status: 'RUNNING',
        responseTimeMs: 38,
        uptimePercent: 99.98,
        checkType: 'HTTP_GET',
        endpoint: '/api/health',
      },
      {
        name: 'MongoDB Replica Primary',
        serverId: serverMap['DB-SERVER-01']._id,
        serverName: 'DB-SERVER-01',
        serviceType: 'Database',
        port: 27017,
        status: 'RUNNING',
        responseTimeMs: 82,
        uptimePercent: 99.95,
        checkType: 'TCP_PORT',
      },
      {
        name: 'Redis In-Memory Cluster',
        serverId: serverMap['REDIS-SERVER-01']._id,
        serverName: 'REDIS-SERVER-01',
        serviceType: 'Cache',
        port: 6379,
        status: 'RUNNING',
        responseTimeMs: 4,
        uptimePercent: 100.0,
        checkType: 'TCP_PORT',
      },
      {
        name: 'Docker Engine Host',
        serverId: serverMap['API-SERVER-01']._id,
        serverName: 'API-SERVER-01',
        serviceType: 'Custom',
        port: 2375,
        status: 'RUNNING',
        responseTimeMs: 19,
        uptimePercent: 99.91,
        checkType: 'PROCESS',
      },
    ];

    await Service.insertMany(servicesData);
    console.log(`[Seed] Seeded ${servicesData.length} monitored services.`);

    // 6. Create Alerts (Active and Resolved)
    const alertsData = [
      {
        alertId: 'ALT-8921-101',
        serverId: serverMap['DB-SERVER-01']._id,
        serverName: 'DB-SERVER-01',
        metric: 'memory',
        currentValue: 93.4,
        threshold: 90.0,
        unit: '%',
        severity: 'CRITICAL',
        status: 'OPEN',
        message: '[CRITICAL] DB-SERVER-01 Memory Utilization reached 93.4% (exceeds critical threshold of 90%)',
        createdAt: new Date(now - 45 * 60 * 1000),
      },
      {
        alertId: 'ALT-8921-102',
        serverId: serverMap['WEB-SERVER-02']._id,
        serverName: 'WEB-SERVER-02',
        metric: 'cpu',
        currentValue: 76.8,
        threshold: 70.0,
        unit: '%',
        severity: 'WARNING',
        status: 'OPEN',
        message: '[WARNING] WEB-SERVER-02 CPU Utilization reached 76.8% (exceeds warning threshold of 70%)',
        createdAt: new Date(now - 80 * 60 * 1000),
      },
      {
        alertId: 'ALT-8921-098',
        serverId: serverMap['APP-SERVER-01']._id,
        serverName: 'APP-SERVER-01',
        metric: 'cpu',
        currentValue: 88.2,
        threshold: 70.0,
        unit: '%',
        severity: 'WARNING',
        status: 'ACKNOWLEDGED',
        acknowledgedBy: {
          userId: devopsUser._id,
          userName: devopsUser.name,
          timestamp: new Date(now - 120 * 60 * 1000),
        },
        message: '[WARNING] APP-SERVER-01 CPU Utilization reached 88.2% under batch processing load',
        notes: [
          {
            userId: devopsUser._id,
            userName: devopsUser.name,
            note: 'Scheduled reporting job currently running. Monitoring completion.',
            timestamp: new Date(now - 110 * 60 * 1000),
          },
        ],
        createdAt: new Date(now - 150 * 60 * 1000),
      },
      {
        alertId: 'ALT-8921-075',
        serverId: serverMap['REDIS-SERVER-01']._id,
        serverName: 'REDIS-SERVER-01',
        metric: 'memory',
        currentValue: 71.0,
        threshold: 75.0,
        unit: '%',
        severity: 'WARNING',
        status: 'RESOLVED',
        message: '[WARNING] REDIS-SERVER-01 Memory Utilization reached 77.2%',
        resolvedAt: new Date(now - 5 * 3600 * 1000),
        resolvedBy: 'System (Auto-Recovery)',
        notes: [
          {
            userName: 'System (Auto-Recovery)',
            note: 'Metric stabilized below threshold. Auto-resolved by AlertEngine.',
            timestamp: new Date(now - 5 * 3600 * 1000),
          },
        ],
        createdAt: new Date(now - 8 * 3600 * 1000),
      },
      {
        alertId: 'ALT-8921-062',
        serverId: serverMap['WEB-SERVER-01']._id,
        serverName: 'WEB-SERVER-01',
        metric: 'cpu',
        currentValue: 64.2,
        threshold: 90.0,
        unit: '%',
        severity: 'CRITICAL',
        status: 'RESOLVED',
        message: '[CRITICAL] WEB-SERVER-01 CPU Utilization surged to 92.5%',
        resolvedAt: new Date(now - 14 * 3600 * 1000),
        resolvedBy: 'Sarah Chen (Admin)',
        notes: [
          {
            userName: 'Sarah Chen (Admin)',
            note: 'Restarted orphaned worker process. CPU load normalized.',
            timestamp: new Date(now - 14 * 3600 * 1000),
          },
        ],
        createdAt: new Date(now - 16 * 3600 * 1000),
      },
    ];

    await Alert.insertMany(alertsData);
    console.log(`[Seed] Seeded ${alertsData.length} alerts.`);

    // 7. Create Incidents
    const incidentsData = [
      {
        incidentId: 'INC-2026-101',
        title: 'Database Memory Pressure on Primary Shard',
        description: 'DB-SERVER-01 resident memory surged over 93%, generating query cache exhaustion and increasing read latency.',
        severity: 'HIGH',
        status: 'Investigating',
        affectedServers: [
          { serverId: serverMap['DB-SERVER-01']._id, name: 'DB-SERVER-01' },
          { serverId: serverMap['APP-SERVER-01']._id, name: 'APP-SERVER-01' },
        ],
        affectedServices: ['MongoDB Replica Primary'],
        relatedAlerts: ['ALT-8921-101'],
        assignedTo: {
          userId: devopsUser._id,
          name: devopsUser.name,
          email: devopsUser.email,
        },
        timeline: [
          {
            status: 'Open',
            note: 'Incident declared following sustained critical memory alert.',
            by: 'System',
            timestamp: new Date(now - 40 * 60 * 1000),
          },
          {
            status: 'Investigating',
            note: 'Investigating WiredTiger cache footprint and unindexed aggregations.',
            by: devopsUser.name,
            timestamp: new Date(now - 25 * 60 * 1000),
          },
        ],
      },
      {
        incidentId: 'INC-2026-088',
        title: 'Transient Upstream Gateway Latency Surge',
        description: 'WEB-SERVER-02 experienced elevated response latencies during DNS provider sync.',
        severity: 'MEDIUM',
        status: 'Resolved',
        affectedServers: [{ serverId: serverMap['WEB-SERVER-02']._id, name: 'WEB-SERVER-02' }],
        affectedServices: ['Nginx Secondary Gateway'],
        relatedAlerts: ['ALT-8921-102'],
        assignedTo: {
          userId: adminUser._id,
          name: adminUser.name,
          email: adminUser.email,
        },
        timeline: [
          {
            status: 'Open',
            note: 'Incident opened automatically upon response time degradation.',
            by: 'System',
            timestamp: new Date(now - 10 * 3600 * 1000),
          },
          {
            status: 'Resolved',
            note: 'Upstream edge routes re-converged. Verified synthetic ping response under 20ms.',
            by: adminUser.name,
            timestamp: new Date(now - 9 * 3600 * 1000),
          },
        ],
        resolution: {
          summary: 'DNS routes refreshed and upstream keep-alive connection pool recycled.',
          rootCause: 'External CDN edge point reconfiguration caused temporary query queueing.',
          resolvedAt: new Date(now - 9 * 3600 * 1000),
          resolvedBy: adminUser.name,
        },
      },
    ];

    await Incident.insertMany(incidentsData);
    console.log(`[Seed] Seeded ${incidentsData.length} incidents.`);

    // 8. Create System and Application Logs
    const sampleLogs = [
      {
        serverId: serverMap['DB-SERVER-01']._id,
        serverName: 'DB-SERVER-01',
        serviceName: 'mongod',
        level: 'CRITICAL',
        message: 'WiredTiger cache pressure high: dirty data ratio exceeded 22%. Eviction threads saturated.',
        source: 'database',
        timestamp: new Date(now - 44 * 60 * 1000),
      },
      {
        serverId: serverMap['WEB-SERVER-02']._id,
        serverName: 'WEB-SERVER-02',
        serviceName: 'nginx',
        level: 'WARNING',
        message: 'Worker connections reaching limit (768/1024). Consider tuning worker_connections parameter.',
        source: 'app',
        timestamp: new Date(now - 78 * 60 * 1000),
      },
      {
        serverId: serverMap['APP-SERVER-01']._id,
        serverName: 'APP-SERVER-01',
        serviceName: 'node',
        level: 'INFO',
        message: 'Batch report queue processed 4,820 records in 1,230ms without errors.',
        source: 'app',
        timestamp: new Date(now - 112 * 60 * 1000),
      },
      {
        serverId: serverMap['REDIS-SERVER-01']._id,
        serverName: 'REDIS-SERVER-01',
        serviceName: 'redis-server',
        level: 'INFO',
        message: 'Background RDB snapshot completed successfully on disk in 240ms.',
        source: 'cache',
        timestamp: new Date(now - 180 * 60 * 1000),
      },
      {
        serverId: serverMap['API-SERVER-01']._id,
        serverName: 'API-SERVER-01',
        serviceName: 'dockerd',
        level: 'INFO',
        message: 'Container health probe passed for container runtime gateway. HTTP 200.',
        source: 'system',
        timestamp: new Date(now - 240 * 60 * 1000),
      },
      {
        serverId: serverMap['WEB-SERVER-01']._id,
        serverName: 'WEB-SERVER-01',
        serviceName: 'kernel',
        level: 'INFO',
        message: 'TCP window scaling and cubic congestion control established on eth0.',
        source: 'kernel',
        timestamp: new Date(now - 300 * 60 * 1000),
      },
      {
        serverId: serverMap['DB-SERVER-01']._id,
        serverName: 'DB-SERVER-01',
        serviceName: 'systemd',
        level: 'WARNING',
        message: 'Memory cgroup usage reached 91% of hard limit (128GB). Invoking background reclaim.',
        source: 'syslog',
        timestamp: new Date(now - 50 * 60 * 1000),
      },
    ];

    await Log.insertMany(sampleLogs);
    console.log(`[Seed] Seeded ${sampleLogs.length} log records.`);

    // 9. Create Notifications
    const notificationsData = [
      {
        title: '🔴 Critical Memory Threshold Exceeded',
        message: 'DB-SERVER-01 memory utilization reached 93.4% (Threshold: 90%).',
        type: 'alert',
        severity: 'critical',
        relatedId: 'ALT-8921-101',
        link: '/alerts',
        isRead: false,
        createdAt: new Date(now - 45 * 60 * 1000),
      },
      {
        title: '🟡 Elevated CPU Warning',
        message: 'WEB-SERVER-02 CPU reached 76.8% under peak traffic.',
        type: 'alert',
        severity: 'warning',
        relatedId: 'ALT-8921-102',
        link: '/alerts',
        isRead: false,
        createdAt: new Date(now - 80 * 60 * 1000),
      },
      {
        title: '🚨 Operational Incident Declared',
        message: 'INC-2026-101: Database Memory Pressure on Primary Shard assigned to Alex Rivera.',
        type: 'incident',
        severity: 'critical',
        relatedId: 'INC-2026-101',
        link: '/alerts',
        isRead: true,
        createdAt: new Date(now - 40 * 60 * 1000),
      },
      {
        title: '🟢 Auto-Recovery Completed',
        message: 'REDIS-SERVER-01 memory returned to nominal levels (71.0%).',
        type: 'recovery',
        severity: 'success',
        relatedId: 'ALT-8921-075',
        link: '/alerts',
        isRead: true,
        createdAt: new Date(now - 5 * 3600 * 1000),
      },
    ];

    await Notification.insertMany(notificationsData);
    console.log(`[Seed] Seeded ${notificationsData.length} notifications.`);

    console.log('[Seed] Database initialization complete!');

    if (shouldDisconnect) {
      await disconnectDB();
    }
  } catch (error) {
    console.error('[Seed] Error during seeding:', error);
    if (shouldDisconnect) {
      await disconnectDB();
    }
    throw error;
  }
};

// If run directly via CLI: node utils/seedData.js
if (require.main === module) {
  require('dotenv').config();
  connectDB()
    .then(() => seedData(true))
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = seedData;
