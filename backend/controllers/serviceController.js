const Service = require('../models/Service');
const Server = require('../models/Server');
const { broadcastServiceStatus } = require('../socket/socketHandler');

// @desc    Get all monitored services
// @route   GET /api/services
// @access  Private
exports.getServices = async (req, res, next) => {
  try {
    const { serverId, status } = req.query;
    const query = {};

    if (serverId) query.serverId = serverId;
    if (status && status !== 'ALL') query.status = status;

    const services = await Service.find(query).sort({ name: 1 });

    const total = services.length;
    const running = services.filter((s) => s.status === 'RUNNING').length;
    const slow = services.filter((s) => s.status === 'SLOW').length;
    const down = services.filter((s) => s.status === 'DOWN').length;

    res.status(200).json({
      success: true,
      counts: { total, running, slow, down },
      data: services,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new service to monitor
// @route   POST /api/services
// @access  Private (Admin & DevOps)
exports.createService = async (req, res, next) => {
  try {
    const { name, serverId, port, serviceType, checkType, endpoint } = req.body;

    const server = await Server.findById(serverId);
    if (!server) {
      return res.status(404).json({ success: false, message: 'Server not found' });
    }

    const service = await Service.create({
      name,
      serverId: server._id,
      serverName: server.name,
      port,
      serviceType: serviceType || 'Web Server',
      checkType: checkType || 'TCP_PORT',
      endpoint: endpoint || '',
      status: 'RUNNING',
      responseTimeMs: Math.floor(10 + Math.random() * 25),
      lastChecked: new Date(),
    });

    res.status(201).json({
      success: true,
      message: 'Service registered for monitoring',
      data: service,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Trigger instant health check for a service
// @route   POST /api/services/:id/check
// @access  Private
exports.checkServiceHealth = async (req, res, next) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }

    // Simulate real port ping
    const latency = Math.floor(8 + Math.random() * 40);
    service.responseTimeMs = latency;
    service.status = latency > 250 ? 'SLOW' : 'RUNNING';
    service.lastChecked = new Date();
    await service.save();

    broadcastServiceStatus(service);

    res.status(200).json({
      success: true,
      message: `Health check passed for ${service.name}`,
      data: service,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete service
// @route   DELETE /api/services/:id
// @access  Private (Admin only)
exports.deleteService = async (req, res, next) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }

    await Service.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: `Service ${service.name} deleted`,
    });
  } catch (error) {
    next(error);
  }
};
