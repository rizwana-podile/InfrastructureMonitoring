const mongoose = require('mongoose');

const UptimeRecordSchema = new mongoose.Schema(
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
    status: {
      type: String,
      enum: ['UP', 'DEGRADED', 'DOWN'],
      default: 'UP',
    },
    latencyMs: {
      type: Number,
      default: 5,
    },
  },
  {
    timestamps: false,
  }
);

UptimeRecordSchema.index({ serverId: 1, timestamp: -1 });

module.exports = mongoose.model('UptimeRecord', UptimeRecordSchema);
