let ioInstance = null;

const initSocket = (io) => {
  ioInstance = io;

  io.on('connection', (socket) => {
    console.log(`[WebSocket] Client connected: ${socket.id}`);

    // Allow clients to subscribe to specific server rooms
    socket.on('subscribe:server', (serverId) => {
      socket.join(`server:${serverId}`);
      console.log(`[WebSocket] Socket ${socket.id} joined server:${serverId}`);
    });

    socket.on('unsubscribe:server', (serverId) => {
      socket.leave(`server:${serverId}`);
      console.log(`[WebSocket] Socket ${socket.id} left server:${serverId}`);
    });

    socket.on('disconnect', () => {
      console.log(`[WebSocket] Client disconnected: ${socket.id}`);
    });
  });

  return io;
};

const getIO = () => {
  return ioInstance;
};

// Broadcast new metric to global feed and specific server room
const broadcastMetric = (metric) => {
  if (!ioInstance) return;
  ioInstance.emit('metric:new', metric);
  if (metric.serverId) {
    ioInstance.to(`server:${metric.serverId}`).emit('metric:server', metric);
  }
};

// Broadcast alert changes (new, ack, resolved)
const broadcastAlert = (alert, action = 'created') => {
  if (!ioInstance) return;
  ioInstance.emit(`alert:${action}`, alert);
  ioInstance.emit('alert:event', { action, alert });
};

// Broadcast incident updates
const broadcastIncident = (incident, action = 'updated') => {
  if (!ioInstance) return;
  ioInstance.emit(`incident:${action}`, incident);
};

// Broadcast server status changes (online, warning, critical, offline)
const broadcastServerStatus = (serverId, status, lastHeartbeat) => {
  if (!ioInstance) return;
  ioInstance.emit('server:status', { serverId, status, lastHeartbeat });
};

// Broadcast new in-app notification
const broadcastNotification = (notification) => {
  if (!ioInstance) return;
  ioInstance.emit('notification:new', notification);
};

// Broadcast service status update
const broadcastServiceStatus = (service) => {
  if (!ioInstance) return;
  ioInstance.emit('service:status', service);
};

module.exports = {
  initSocket,
  getIO,
  broadcastMetric,
  broadcastAlert,
  broadcastIncident,
  broadcastServerStatus,
  broadcastNotification,
  broadcastServiceStatus,
};
