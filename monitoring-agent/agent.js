const http = require('http');
const https = require('https');
const { collectHostMetrics } = require('./collector/hostCollector');
const { generateVirtualServerMetric } = require('./simulator/virtualAgent');

const parseArgs = (argv = []) => {
  let targetUrl = 'http://localhost:5000/api/metrics';
  let intervalMs = 5000;
  let mode = 'host';
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--target' && argv[i + 1]) { targetUrl = argv[++i]; }
    else if (argv[i] === '--interval' && argv[i + 1]) {
      const parsed = Number(argv[++i]);
      if (!Number.isInteger(parsed) || parsed < 500 || parsed > 3600000) {
        throw new Error('--interval must be an integer between 500 and 3600000 ms');
      }
      intervalMs = parsed;
    } else if (argv[i] === '--simulate') { mode = 'simulate'; }
    else if (argv[i] === '--host') { mode = 'host'; }
  }
  const urlObj = new URL(targetUrl);
  if (!['http:', 'https:'].includes(urlObj.protocol)) {
    throw new Error('--target must use http:// or https://');
  }
  return { targetUrl, urlObj, intervalMs, mode };
};

const sendMetric = (targetUrl, metric) => {
  const data = JSON.stringify(metric);
  const urlObj = new URL(targetUrl);
  const isHttps = urlObj.protocol === 'https:';
  const client = isHttps ? https : http;
  const req = client.request({
    hostname: urlObj.hostname,
    port: urlObj.port || (isHttps ? 443 : 80),
    path: urlObj.pathname + urlObj.search,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) },
    timeout: 3000,
  }, (res) => {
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
  req.on('timeout', () => { console.error(`[Agent] Request timed out connecting to ${targetUrl}`); req.destroy(); });
  req.on('error', (err) => { console.error(`[Agent] Ingestion error connecting to ${targetUrl}:`, err.message); });
  req.write(data);
  req.end();
};

if (require.main === module) {
  const config = parseArgs(process.argv.slice(2));
  const virtualFleet = ['WEB-SERVER-01', 'WEB-SERVER-02', 'APP-SERVER-01', 'DB-SERVER-01', 'REDIS-SERVER-01', 'API-SERVER-01'];
  const tick = () => {
    if (config.mode === 'host') sendMetric(config.targetUrl, collectHostMetrics('LOCAL-HOST-NODE'));
    else virtualFleet.forEach((name) => sendMetric(config.targetUrl, generateVirtualServerMetric(name)));
  };
  tick();
  const timer = setInterval(tick, config.intervalMs);
  const shutdown = () => { clearInterval(timer); process.exit(0); };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

module.exports = { parseArgs, sendMetric };
