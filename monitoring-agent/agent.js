const http = require('http');
const https = require('https');
const { collectHostMetrics } = require('./collector/hostCollector');
const { generateVirtualServerMetric } = require('./simulator/virtualAgent');

const args = process.argv.slice(2);
let targetUrl = 'http://localhost:5000/api/metrics';
let intervalMs = 5000;
let mode = 'host'; // 'host' or 'simulate'

// Parse CLI flags
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--target' && args[i + 1]) {
    targetUrl = args[i + 1];
    i++;
  } else if (args[i] === '--interval' && args[i + 1]) {
    intervalMs = parseInt(args[i + 1], 10);
    i++;
  } else if (args[i] === '--simulate') {
    mode = 'simulate';
  } else if (args[i] === '--host') {
    mode = 'host';
  }
}

const sendMetric = (metric) => {
  const data = JSON.stringify(metric);
  const urlObj = new URL(targetUrl);
  const isHttps = urlObj.protocol === 'https:';
  const client = isHttps ? https : http;

  const options = {
    hostname: urlObj.hostname,
    port: urlObj.port || (isHttps ? 443 : 80),
    path: urlObj.pathname,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(data),
    },
    timeout: 3000,
  };

  const req = client.request(options, (res) => {
    let body = '';
    res.on('data', (chunk) => (body += chunk));
    res.on('end', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        console.log(`[Agent] Metric pushed for ${metric.serverName} | CPU: ${metric.cpu.usagePercent}% | RAM: ${metric.memory.usagePercent}% (HTTP ${res.statusCode})`);
      } else {
        console.warn(`[Agent] Server returned HTTP ${res.statusCode}: ${body.slice(0, 100)}`);
      }
    });
  });

  req.on('error', (err) => {
    console.error(`[Agent] Ingestion error connecting to ${targetUrl}:`, err.message);
  });

  req.write(data);
  req.end();
};

console.log(`
==========================================================
  InfraWatch – Standalone Monitoring Agent
==========================================================
  Target Endpoint:  ${targetUrl}
  Collection Mode:  ${mode.toUpperCase()}
  Interval:         ${intervalMs}ms
==========================================================
`);

const virtualFleet = ['WEB-SERVER-01', 'WEB-SERVER-02', 'APP-SERVER-01', 'DB-SERVER-01', 'REDIS-SERVER-01', 'API-SERVER-01'];

const tick = () => {
  if (mode === 'host') {
    const metric = collectHostMetrics('LOCAL-HOST-NODE');
    sendMetric(metric);
  } else {
    // Pick 1-2 random virtual servers or all
    virtualFleet.forEach((name) => {
      const metric = generateVirtualServerMetric(name);
      sendMetric(metric);
    });
  }
};

// Initial execution then interval
tick();
setInterval(tick, intervalMs);
