const mongoose = require('mongoose');

const MetricSchema = new mongoose.Schema(
  {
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
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    cpu: {
      usagePercent: { type: Number, required: true, min: 0, max: 100 },
      loadAvg1: { type: Number, default: 1.0 },
      loadAvg5: { type: Number, default: 0.8 },
      loadAvg15: { type: Number, default: 0.6 },
      cores: { type: Number, default: 8 },
    },
    memory: {
      totalBytes: { type: Number, required: true },
      usedBytes: { type: Number, required: true },
      freeBytes: { type: Number, required: true },
      usagePercent: { type: Number, required: true, min: 0, max: 100 },
    },
    disk: {
      totalBytes: { type: Number, required: true },
      usedBytes: { type: Number, required: true },
      freeBytes: { type: Number, required: true },
      usagePercent: { type: Number, required: true, min: 0, max: 100 },
    },
    network: {
      inboundBytesPerSec: { type: Number, default: 0 },
      outboundBytesPerSec: { type: Number, default: 0 },
      packetsInPerSec: { type: Number, default: 0 },
      packetsOutPerSec: { type: Number, default: 0 },
      totalInboundMB: { type: Number, default: 0 },
      totalOutboundMB: { type: Number, default: 0 },
    },
    system: {
      uptimeSeconds: { type: Number, default: 0 },
      processCount: { type: Number, default: 120 },
      threadCount: { type: Number, default: 450 },
    },
  },
  {
    timestamps: false,
  }
);

// Compound index for fast time-series queries per server
MetricSchema.index({ serverId: 1, timestamp: -1 });
MetricSchema.index({ timestamp: -1 });

module.exports = mongoose.model('Metric', MetricSchema);
