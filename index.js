/**
 * InfraWatch - Main Application Entrypoint
 * Orchestrates Backend Server & API Services
 */
const path = require('path');

console.log('====================================================');
console.log('   INFRAWATCH OBSERVABILITY PLATFORM LAUNCHER');
console.log('   Environment: Production / Evaluation');
console.log('====================================================');

// Bootstrap and start backend server
const { startServer } = require(path.join(__dirname, 'backend', 'server.js'));
if (typeof startServer === 'function') {
  startServer();
}
