const Incident = require('../models/Incident');
const Alert = require('../models/Alert');
const { broadcastIncident } = require('../socket/socketHandler');
const { createNotification } = require('../notifications/notificationService');

const generateIncidentId = () => {
  const year = new Date().getFullYear();
  const rand = Math.floor(100 + Math.random() * 900);
  return `INC-${year}-${rand}`;
};

// @desc    Get all incidents
// @route   GET /api/incidents
// @access  Private
exports.getIncidents = async (req, res, next) => {
  try {
    const { status, severity, search } = req.query;
    const query = {};

    if (status && status !== 'ALL') {
      query.status = status;
    }
    if (severity && severity !== 'ALL') {
      query.severity = severity;
    }
    if (search) {
      query.$or = [
        { incidentId: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const incidents = await Incident.find(query).sort({ createdAt: -1 });

    const openCount = await Incident.countDocuments({ status: { $ne: 'Resolved' } });
    const resolvedCount = await Incident.countDocuments({ status: 'Resolved' });

    res.status(200).json({
      success: true,
      counts: {
        total: incidents.length,
        open: openCount,
        resolved: resolvedCount,
      },
      data: incidents,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single incident
// @route   GET /api/incidents/:id
// @access  Private
exports.getIncidentById = async (req, res, next) => {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({ success: false, message: 'Incident not found' });
    }
    res.status(200).json({ success: true, data: incident });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new incident (can also link to alert)
// @route   POST /api/incidents
// @access  Private (Admin & DevOps)
exports.createIncident = async (req, res, next) => {
  try {
    const {
      title,
      description,
      severity = 'HIGH',
      affectedServers = [],
      affectedServices = [],
      relatedAlerts = [],
      assignedTo,
    } = req.body;

    if (!title || !description) {
      return res.status(400).json({
        success: false,
        message: 'Please provide incident title and description',
      });
    }

    const incidentId = generateIncidentId();

    const incident = await Incident.create({
      incidentId,
      title,
      description,
      severity,
      status: 'Open',
      affectedServers,
      affectedServices,
      relatedAlerts,
      assignedTo: assignedTo || { name: req.user.name, userId: req.user._id },
      timeline: [
        {
          status: 'Open',
          note: `Incident ${incidentId} declared by ${req.user.name}`,
          by: req.user.name,
          timestamp: new Date(),
        },
      ],
    });

    broadcastIncident(incident, 'created');

    await createNotification({
      title: `🚨 New Incident Declared: ${incidentId}`,
      message: `${title} (${severity} severity)`,
      type: 'incident',
      severity: severity.toLowerCase() === 'critical' ? 'critical' : 'warning',
      relatedId: incidentId,
      link: '/alerts',
    });

    res.status(201).json({
      success: true,
      message: 'Incident created successfully',
      data: incident,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update incident status and add timeline event
// @route   PUT /api/incidents/:id/status
// @access  Private (Admin & DevOps)
exports.updateIncidentStatus = async (req, res, next) => {
  try {
    const { status, note, resolutionSummary, rootCause } = req.body;

    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({ success: false, message: 'Incident not found' });
    }

    if (status) {
      incident.status = status;
    }

    incident.timeline.push({
      status: status || incident.status,
      note: note || `Status transitioned to ${status}`,
      by: req.user.name,
      timestamp: new Date(),
    });

    if (status === 'Resolved') {
      incident.resolution = {
        summary: resolutionSummary || 'Resolved by engineering on-call',
        rootCause: rootCause || 'Investigated and remediated',
        resolvedAt: new Date(),
        resolvedBy: req.user.name,
      };

      await createNotification({
        title: `🟢 Incident Resolved: ${incident.incidentId}`,
        message: `${incident.title} was marked resolved by ${req.user.name}`,
        type: 'recovery',
        severity: 'success',
        relatedId: incident.incidentId,
        link: '/alerts',
      });
    }

    await incident.save();
    broadcastIncident(incident, 'updated');

    res.status(200).json({
      success: true,
      message: `Incident ${incident.incidentId} status updated to ${incident.status}`,
      data: incident,
    });
  } catch (error) {
    next(error);
  }
};
