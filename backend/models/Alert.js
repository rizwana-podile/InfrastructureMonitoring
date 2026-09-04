const mongoose = require('mongoose');

const AlertSchema = new mongoose.Schema(
  {
    alertId: {
      type: String,
      unique: true,
      required: true,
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
    metric: {
      type: String,
      required: true,
      enum: ['cpu', 'memory', 'disk', 'network', 'heartbeat', 'service'],
    },
    currentValue: {
      type: Number,
      required: true,
    },
    threshold: {
      type: Number,
      required: true,
    },
    unit: {
      type: String,
      default: '%',
    },
    severity: {
      type: String,
      enum: ['INFO', 'WARNING', 'CRITICAL'],
      default: 'WARNING',
      index: true,
    },
    status: {
      type: String,
      enum: ['OPEN', 'ACKNOWLEDGED', 'RESOLVED'],
      default: 'OPEN',
      index: true,
    },
    message: {
      type: String,
      required: true,
    },
    acknowledgedBy: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      userName: { type: String },
      timestamp: { type: Date },
    },
    resolvedAt: {
      type: Date,
    },
    resolvedBy: {
      type: String, // 'System (Auto-Recovery)' or User Name
    },
    notes: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        userName: { type: String, required: true },
        note: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
  }
);

AlertSchema.index({ status: 1, severity: 1 });
AlertSchema.index({ serverId: 1, metric: 1, status: 1 });
AlertSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Alert', AlertSchema);
