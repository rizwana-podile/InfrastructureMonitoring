const mongoose = require('mongoose');

const ServerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide server name'],
      trim: true,
      unique: true,
    },
    hostname: {
      type: String,
      required: [true, 'Please provide server hostname'],
      trim: true,
    },
    ipAddress: {
      type: String,
      required: [true, 'Please provide IP address'],
      trim: true,
    },
    os: {
      type: String,
      required: [true, 'Please specify Operating System'],
      default: 'Ubuntu 24.04 LTS',
    },
    osDetails: {
      platform: { type: String, default: 'linux' },
      arch: { type: String, default: 'x64' },
      release: { type: String, default: '6.8.0-generic' },
      cores: { type: Number, default: 8 },
      totalMemoryBytes: { type: Number, default: 34359738368 }, // 32 GB
      totalDiskBytes: { type: Number, default: 536870912000 },  // 500 GB
    },
    serverType: {
      type: String,
      required: [true, 'Please specify server type'],
      enum: [
        'Web Server',
        'Database Server',
        'Application Server',
        'File Server',
        'Cloud Server',
        'Container Host',
      ],
      default: 'Application Server',
    },
    environment: {
      type: String,
      enum: ['Production', 'Staging', 'Development', 'Disaster Recovery'],
      default: 'Production',
    },
    location: {
      type: String,
      default: 'US-East (N. Virginia)',
    },
    owner: {
      type: String,
      default: 'DevOps Core Team',
    },
    monitoringInterval: {
      type: Number,
      default: 10, // seconds
      min: 2,
      max: 300,
    },
    isMonitoringEnabled: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: ['online', 'warning', 'critical', 'offline'],
      default: 'online',
    },
    lastHeartbeat: {
      type: Date,
      default: Date.now,
    },
    uptimeSeconds: {
      type: Number,
      default: 86400,
    },
    availabilityPercent: {
      type: Number,
      default: 99.98,
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
  },
  {
    timestamps: true,
  }
);

ServerSchema.index({ status: 1 });
ServerSchema.index({ environment: 1 });
ServerSchema.index({ serverType: 1 });

module.exports = mongoose.model('Server', ServerSchema);
