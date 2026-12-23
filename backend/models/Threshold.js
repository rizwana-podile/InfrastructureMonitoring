const mongoose = require('mongoose');

const ThresholdSchema = new mongoose.Schema(
  {
    serverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Server',
      default: null, // null means global default
      index: true,
      unique: true,
      sparse: true,
    },
    isGlobal: {
      type: Boolean,
      default: false,
    },
    cpuWarning: {
      type: Number,
      default: 70,
      min: 1,
      max: 100,
    },
    cpuCritical: {
      type: Number,
      default: 90,
      min: 1,
      max: 100,
    },
    memoryWarning: {
      type: Number,
      default: 75,
      min: 1,
      max: 100,
    },
    memoryCritical: {
      type: Number,
      default: 90,
      min: 1,
      max: 100,
    },
    diskWarning: {
      type: Number,
      default: 80,
      min: 1,
      max: 100,
    },
    diskCritical: {
      type: Number,
      default: 95,
      min: 1,
      max: 100,
    },
    networkWarningMbps: {
      type: Number,
      default: 100,
      min: 0,
    },
    networkCriticalMbps: {
      type: Number,
      default: 250,
      min: 0,
    },
    responseTimeWarningMs: {
      type: Number,
      default: 300,
      min: 0,
    },
    responseTimeCriticalMs: {
      type: Number,
      default: 1000,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Threshold', ThresholdSchema);
