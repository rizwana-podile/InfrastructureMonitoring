const http = require('http');
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const { Server: SocketIOServer } = require('socket.io');

dotenv.config();

const { connectDB, disconnectDB } = require('./config/db');
const { initSocket } = require('./socket/socketHandler');
const errorHandler = require('./middleware/errorHandler');
const { securityHeaders, getAllowedOrigins, buildCorsOptions } = require('./middleware/securityHeaders');
const seedData = require('./utils/seedData');
const User = require('./models/User');
const { startSimulator } = require('./monitoring/simulatorEngine');

// Import routes
const authRoutes = require('./routes/auth');
const serverRoutes = require('./routes/servers');
const metricRoutes = require('./routes/metrics');
const alertRoutes = require('./routes/alerts');
const incidentRoutes = require('./routes/incidents');
const serviceRoutes = require('./routes/services');
const logRoutes = require('./routes/logs');
const thresholdRoutes = require('./routes/thresholds');
const notificationRoutes = require('./routes/notifications');
const reportRoutes = require('./routes/reports');
const dashboardRoutes = require('./routes/dashboard');
const userRoutes = require('./routes/users');
const simulatorRoutes = require('./routes/simulator');

const app = express();
const server = http.createServer(app);

// Initialize Socket.IO with CORS
const io = new SocketIOServer(server, {
  cors: {
    origin: getAllowedOrigins(),
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  },
});

initSocket(io);

// Middleware
app.use(securityHeaders);
app.use(express.json({ limit: '1mb' }));
app.use(cors(buildCorsOptions()));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Enforce JSON content type for API responses
app.use('/api', (req, res, next) => {
  res.setHeader('Content-Type', 'application/json');
  next();
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    system: 'InfraWatch Observability Platform',
    version: '1.0.0',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Demo users / evaluation credentials endpoint
app.get('/api/demo-users', (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ success: false, message: 'Demo users are disabled in production' });
  }
  res.status(200).json({
    success: true,
    platform: 'InfraWatch Observability Platform',
    credentials: [
      {
        role: 'Administrator',
        email: 'admin@infrawatch.io',
        password: 'Admin@123',
        description: 'Full administrative access across servers, thresholds, incidents, simulators, and users.'
      },
      {
        role: 'DevOps Engineer',
        email: 'devops@infrawatch.io',
        password: 'DevOps@123',
        description: 'Operations access for monitoring servers, alert lifecycle, and incident response.'
      },
      {
        role: 'Viewer',
        email: 'viewer@infrawatch.io',
        password: 'Viewer@123',
        description: 'Read-only access for dashboards, telemetry charts, and historical reports.'
      }
    ]
  });
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/servers', serverRoutes);
app.use('/api/metrics', metricRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/thresholds', thresholdRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/users', userRoutes);
app.use('/api/simulator', simulatorRoutes);

// Reseed route for development/testing
app.post('/api/reseed', async (req, res, next) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ success: false, message: 'Database reseed is disabled in production' });
  }
  try {
    await seedData(false);
    res.status(200).json({ success: true, message: 'Database successfully reseeded with fresh telemetry.' });
  } catch (error) {
    next(error);
  }
});

// Serve frontend production build if available
const frontendDistPath = path.join(__dirname, '../frontend/dist');
if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));
  app.get('*', (req, res, next) => {
    if (req.originalUrl.startsWith('/api') || req.originalUrl.startsWith('/socket.io')) {
      return next();
    }
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.status(200).json({
      status: 'online',
      system: 'InfraWatch Observability Platform',
      version: '1.0.0',
      apiDocs: '/api/health',
      demoUsers: '/api/demo-users',
      timestamp: new Date().toISOString(),
    });
  });
}

// 404 handler for undefined API routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `API Route ${req.originalUrl} not found on InfraWatch Server.`,
  });
});

// Central error handling middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    // Auto-seed if database is empty
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('[Server] No users detected. Automatically initializing database with realistic seed data...');
      await seedData(false);
    } else {
      console.log(`[Server] Database ready. Active user accounts: ${userCount}`);
    }

    // Start background simulator if enabled
    if (process.env.SIMULATOR_ENABLED !== 'false') {
      const intervalMs = parseInt(process.env.SIMULATOR_INTERVAL_MS || '5000', 10);
      startSimulator(intervalMs);
    }

    server.listen(PORT, () => {
      console.log(`
==================================================================
  InfraWatch Observability Platform – Backend Server
  Monitor. Detect. Analyze. Respond.
==================================================================
  🚀 Server running on:  http://localhost:${PORT}
  📡 WebSocket Stream:   ws://localhost:${PORT}
  🔍 Health Check:       http://localhost:${PORT}/api/health
  🌱 Auto-Seeding:       ACTIVE
  📊 Simulator Engine:   ${process.env.SIMULATOR_ENABLED !== 'false' ? 'RUNNING (Every ' + (process.env.SIMULATOR_INTERVAL_MS || '5000') + 'ms)' : 'DISABLED'}
==================================================================
      `);
    });
  } catch (error) {
    console.error('Fatal Server Initialization Error:', error);
    process.exit(1);
  }
};

// Graceful shutdown handling
const handleShutdown = async () => {
  console.log('\n[Server] Gracefully shutting down InfraWatch...');
  server.close(async () => {
    await disconnectDB();
    process.exit(0);
  });
};

process.on('SIGINT', handleShutdown);
process.on('SIGTERM', handleShutdown);

if (require.main === module) {
  startServer();
}

module.exports = { app, server, startServer };
