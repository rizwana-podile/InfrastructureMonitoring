const mongoose = require('mongoose');

const IncidentSchema = new mongoose.Schema(
  {
    incidentId: {
      type: String,
      unique: true,
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Please provide incident title'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Please provide incident description'],
    },
    severity: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'HIGH',
      index: true,
    },
    status: {
      type: String,
      enum: ['Open', 'Investigating', 'Identified', 'Monitoring', 'Resolved'],
      default: 'Open',
      index: true,
    },
    affectedServers: [
      {
        serverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Server' },
        name: { type: String },
      },
    ],
    affectedServices: [
      {
        type: String,
        trim: true,
      },
    ],
    relatedAlerts: [
      {
        type: String, // Alert ID like ALT-2026-001
      },
    ],
    assignedTo: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      name: { type: String, default: 'Unassigned' },
      email: { type: String },
    },
    timeline: [
      {
        status: { type: String },
        note: { type: String, required: true },
        by: { type: String, default: 'System' },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    resolution: {
      summary: { type: String, default: '' },
      rootCause: { type: String, default: '' },
      resolvedAt: { type: Date },
      resolvedBy: { type: String },
    },
  },
  {
    timestamps: true,
  }
);

IncidentSchema.index({ status: 1, severity: 1 });
IncidentSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Incident', IncidentSchema);
