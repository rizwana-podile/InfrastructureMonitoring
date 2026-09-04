const mongoose = require('mongoose');

const LogSchema = new mongoose.Schema(
  {
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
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
    serviceName: {
      type: String,
      default: 'systemd',
    },
    level: {
      type: String,
      enum: ['INFO', 'WARNING', 'ERROR', 'CRITICAL'],
      default: 'INFO',
      index: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    source: {
      type: String,
      default: 'syslog',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: false,
  }
);

// Indexes for fast searching and filtering
LogSchema.index({ timestamp: -1, level: 1 });
LogSchema.index({ serverId: 1, timestamp: -1 });

module.exports = mongoose.model('Log', LogSchema);
