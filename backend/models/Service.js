const mongoose = require('mongoose');

const ServiceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide service name'],
      trim: true,
    },
    serverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Server',
      required: true,
      index: true,
    },
    serverName: {
      type: String,
      required: true,
    },
    serviceType: {
      type: String,
      enum: ['Database', 'Web Server', 'Cache', 'API Service', 'Queue', 'Custom'],
      default: 'Web Server',
    },
    port: {
      type: Number,
      required: true,
      min: 1,
      max: 65535,
    },
    status: {
      type: String,
      enum: ['RUNNING', 'SLOW', 'DOWN'],
      default: 'RUNNING',
      index: true,
    },
    responseTimeMs: {
      type: Number,
      default: 12,
      min: 0,
    },
    uptimePercent: {
      type: Number,
      default: 99.95,
      min: 0,
      max: 100,
    },
    lastChecked: {
      type: Date,
      default: Date.now,
    },
    checkType: {
      type: String,
      enum: ['TCP_PORT', 'HTTP_GET', 'PROCESS'],
      default: 'TCP_PORT',
    },
    endpoint: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

ServiceSchema.index({ serverId: 1, name: 1 });

module.exports = mongoose.model('Service', ServiceSchema);
