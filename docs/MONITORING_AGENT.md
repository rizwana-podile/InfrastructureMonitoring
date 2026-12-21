# InfraWatch Standalone Monitoring Agent

The monitoring agent under `monitoring-agent/` collects real host OS metrics or emits simulated fleet telemetry to the InfraWatch API (`POST /api/metrics`).

## CLI Usage

```bash
# Collect real host metrics every 5 seconds
node monitoring-agent/agent.js --host --target http://localhost:5000/api/metrics --interval 5000

# Simulate a 6-node virtual fleet
node monitoring-agent/agent.js --simulate --target http://localhost:5000/api/metrics --interval 5000
```

## Options

| Flag | Description | Default |
|---|---|---|
| `--host` | Collect metrics from the local OS | enabled |
| `--simulate` | Generate telemetry for 6 virtual nodes | disabled |
| `--target <url>` | HTTP/HTTPS ingestion endpoint | `http://localhost:5000/api/metrics` |
| `--interval <ms>` | Push interval in milliseconds (`500`–`3600000`) | `5000` |
