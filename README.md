# InfraWatch – Infrastructure Monitoring & Observability Platform

> **"Monitor. Detect. Analyze. Respond."**

A production-grade, full-stack Infrastructure Monitoring and Observability Platform designed for IT, DevOps, and Site Reliability Engineering (SRE) teams. 

InfraWatch delivers centralized fleet telemetry, automated threshold alarms with deduplication and hysteresis auto-recovery, real-time WebSocket streaming, incident post-mortem auditing, and exportable SLA performance reports.

---

## Architecture & Data Flow

```text
┌────────────────────────────────────────────────────────────────────────┐
│             InfraWatch Frontend (React + Vite + Tailwind)             │
│   • Dashboard 1: Executive Overview (KPIs, Multi-metric charts, Fleet)  │
│   • Dashboard 2: Server Inspector (Live gauges, auto-streaming charts) │
│   • Dashboard 3: Incident Command (Alert triage, status transitions)   │
│   • Fleet Inventory │ Services │ Logs Explorer │ Thresholds │ Reports  │
└───────────────────────────────────▲────────────────────────────────────┘
                                    │ HTTP REST + Socket.IO WebSockets
┌───────────────────────────────────▼────────────────────────────────────┐
│                    InfraWatch Backend (Node.js/Express)                │
│   • REST Controllers │ JWT Auth & RBAC Middleware │ Central Errors     │
├────────────────────────────────────────────────────────────────────────┤
│   • Monitoring Engine    │ Ingestion, heartbeats & uptime records      │
│   • Alert Engine         │ Warning/Critical evaluation & auto-recovery │
│   • Notification Service │ In-app notifications & toast broadcasting   │
│   • Report Generator     │ Fleet SLA calculation & CSV exporter        │
├────────────────────────────────────────────────────────────────────────┤
│   • MongoDB / MongoMemoryServer Dual Strategy                          │
│     (External MongoDB URI or embedded zero-setup in-memory database)   │
└───────────────────────────────────▲────────────────────────────────────┘
                                    │ Telemetry Ingestion HTTP POST / Sockets
┌───────────────────────────────────┴────────────────────────────────────┐
│                  Monitoring Agents & Simulator Fleet                   │
│   • Real Host Collector: Node.js OS module (CPU, RAM, load, network)  │
│   • Multi-Server Simulator: Cyclical diurnal curves & stress spikes    │
└────────────────────────────────────────────────────────────────────────┘
```

---

## Key Features

### 1. Executive Infrastructure Overview (Dashboard 1)
- **8 High-Precision KPI Cards**: Total Servers, Online Nodes, Offline Nodes, Monitored Services, Active Alarms, Critical Alerts, Overall SLA Health Score %, and Fleet Average CPU.
- **Interactive Multi-Metric Recharts**:
  - Fleet-wide CPU utilization trend
  - Memory allocation and persistent disk volume curves
  - Network throughput (Inbound vs Outbound Mbps)
  - Fleet availability index and healthy/warning/critical/offline distribution
- **Live Health Grid**: Interactive node cards with live CPU/RAM/Disk gauges; click any node to drill down into its dedicated telemetry inspector.
- **Time Range Filters**: Toggle dynamically between `1h`, `6h`, `24h`, `7d`, and `30d`.

### 2. Server Monitoring Dashboard (Dashboard 2)
- **Server Selector**: Quick-switch across nodes with live status indicators.
- **Host Information Banner**: Hostname, IP address, OS, region, server type, and uptime.
- **Real-Time Hardware Gauges**:
  - **CPU**: Current %, Average %, Maximum %, Minimum %, Load average 1/5/15.
  - **Memory (RAM)**: Percentage, Used GB, Free Available GB, Total GB.
  - **Disk Storage**: Percentage, Used GB, Free Space GB, Volume Total GB.
  - **Network Throughput**: Inbound Mbps, Outbound Mbps, Packets/sec.
- **Live Auto-Updating Graphs**: Smooth WebSocket streaming appends incoming telemetry data points without requiring page refresh.
- **Host Inspection**: View running application services and active alarms specific to this host.

### 3. Alerts & Incident Command Center (Dashboard 3)
- **Real-Time Alarm Triage**: Filter by Status (`OPEN`, `ACKNOWLEDGED`, `RESOLVED`) and Severity (`CRITICAL`, `WARNING`, `INFO`).
- **Alarm Actions**: Acknowledge alerts, resolve alerts, reopen alarms, and append investigation notes with audit timestamps.
- **Automated Incident Lifecycle**: Declare operational incidents (`Open` → `Investigating` → `Identified` → `Monitoring` → `Resolved`), assign SRE on-call engineers, and record resolution post-mortems with root cause analysis.
- **Convert Alert to Incident**: One-click incident declaration directly from a critical telemetry breach.

### 4. Fleet Management & Connectivity Diagnostics
- **Server Inventory**: Add, edit, delete, and filter servers by environment, operating system, and node type.
- **Monitoring Toggle**: Disable or enable telemetry collection on demand.
- **Diagnostic Ping**: Send synthetic latency probes to check server responsiveness.

### 5. Service & Process Health Monitoring
- Continuous probes for **MongoDB**, **Redis**, **Nginx**, **Node.js**, **Docker**, **PostgreSQL**, and custom microservices.
- Tracks response time latency (ms), TCP port status, and uptime percentage.

### 6. Centralized Telemetry Logs
- Terminal-style streaming log console with live auto-refresh.
- Multi-faceted filters by Log Level (`INFO`, `WARNING`, `ERROR`, `CRITICAL`), Server Node, and keyword search.

### 7. Threshold & Alarm Policy Management
- Global baseline warning and critical sliders for CPU, Memory, Disk, and Network.
- Custom per-server threshold overrides for database primaries or intensive batch machines.

### 8. Performance Reports & CSV Exports
- **Fleet Overview Audit** and **Single Server Deep-Dive** reports.
- One-click **CSV Download** and browser-native **Print / PDF** document formatting.

### 9. Role-Based Access Control (RBAC)
- **Admin**: Complete system control (User management, server CRUD, threshold policies, reports).
- **DevOps Engineer**: Infrastructure management, monitoring, alert triage, incident response, and logs.
- **Viewer**: Read-only access to executive dashboards, node status, and audit reports.

---

## Default Demo Credentials

The platform includes pre-seeded demo accounts for every role:

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@infrawatch.io` | `Admin@123` | Full access (Users, Servers, Policies, Alarms, Incidents) |
| **DevOps** | `devops@infrawatch.io` | `DevOps@123` | Operations, alert triage, incidents, monitoring toggles |
| **Viewer** | `viewer@infrawatch.io` | `Viewer@123` | Read-only dashboards, telemetry inspection, and reports |

*Quick one-click login buttons are also built directly into the login screen.*

---

## Technology Stack

### Frontend
- **React.js 18** + **Vite** (Blazing-fast build & HMR)
- **Tailwind CSS** (Custom telemetry palette & dark/light theme)
- **Recharts** (Interactive time-series charts, area charts, line graphs)
- **Socket.IO Client** (Real-time telemetry streaming)
- **Axios** (API client with JWT authorization interceptors)
- **Lucide React** (Modern iconography)
- **React Router 6** (Protected and role-guarded routes)

### Backend
- **Node.js** + **Express.js** REST API
- **Socket.IO** (Real-time metric, alarm, and notification dispatch)
- **MongoDB** + **Mongoose** (Database ODM)
- **MongoDB Memory Server** (Embedded in-memory fallback for zero-dependency execution)
- **JSON2CSV** (Exportable telemetry reporting)
- **Bcrypt.js** & **JSON Web Tokens (JWT)** (Secure authentication)
- **Node.js Test Runner** (`node:test` + `node:assert`)

### Monitoring Agent
- **Host Collector**: Reads native operating system metrics via Node.js `os` module (CPU delta calculation, RAM, network interfaces, load average).
- **Virtual Fleet Simulator**: Multi-node simulator generating diurnal traffic curves, realistic noise, and stress spikes.

---

## Folder Structure

```text
infra-watch/
├── backend/
│   ├── config/
│   │   └── db.js                    # Dual MongoDB / MongoMemoryServer connector
│   ├── controllers/
│   │   ├── authController.js        # Register, login, profile, password
│   │   ├── serverController.js      # Server fleet CRUD and diagnostic ping
│   │   ├── metricController.js      # Telemetry ingestion and time-series query
│   │   ├── alertController.js       # Acknowledge, resolve, reopen, notes
│   │   ├── incidentController.js    # Outage response & timeline auditing
│   │   ├── serviceController.js     # Service health probes & port checks
│   │   ├── logController.js         # Centralized log stream & search
│   │   ├── thresholdController.js   # Global & per-server threshold policies
│   │   ├── notificationController.js# Notification center & unread counts
│   │   ├── reportController.js      # Aggregated SLA reports & CSV export
│   │   ├── dashboardController.js   # Telemetry for all 3 dashboards
│   │   └── userController.js        # Admin RBAC management
│   ├── middleware/
│   │   ├── auth.js                  # JWT token verification
│   │   ├── rbac.js                  # Role-based authorization
│   │   └── errorHandler.js          # Centralized error handling
│   ├── models/                      # 10 Mongoose schemas (Server, Metric, Alert, etc.)
│   ├── monitoring/
│   │   ├── metricCollector.js       # Telemetry ingestion & host auto-discovery
│   │   └── simulatorEngine.js       # Background metric simulator with spikes
│   ├── alerts/
│   │   └── alertEngine.js           # Deduplication, hysteresis & auto-resolution
│   ├── notifications/
│   │   └── notificationService.js   # WebSocket and DB notifications
│   ├── socket/
│   │   └── socketHandler.js         # Socket.IO event broadcaster
│   ├── utils/
│   │   └── seedData.js              # Comprehensive demo database seeder
│   ├── tests/
│   │   ├── testHelper.js            # In-memory test database manager
│   │   └── api.test.js              # Automated integration test suite
│   ├── server.js                    # Main server entry point
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/              # Navbar, Sidebar, MetricCard, Modals
│   │   ├── context/                 # AuthContext, ThemeContext, SocketContext
│   │   ├── pages/                   # 3 Dashboards, Inventory, Services, Logs, etc.
│   │   ├── services/                # Axios API instance
│   │   ├── App.jsx                  # Application routing & layout
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
│
├── monitoring-agent/
│   ├── collector/
│   │   └── hostCollector.js         # Real native OS hardware metrics
│   ├── simulator/
│   │   └── virtualAgent.js          # Simulated fleet metrics & stress spikes
│   ├── agent.js                     # Standalone CLI monitoring agent
│   └── package.json
│
├── README.md
└── package.json                     # Root scripts for concurrently running all services
```

---

## Installation & Getting Started

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher
- *(Optional)* A running MongoDB instance. If no `MONGODB_URI` is provided, InfraWatch automatically spins up its embedded in-memory MongoDB!

### 1. Clone and Install Dependencies

```bash
# In the project root directory
npm run install:all
```

Alternatively, install individually:

```bash
cd backend && npm install
cd ../frontend && npm install
cd ../monitoring-agent && npm install
```

### 2. Configure Environment Variables

The project comes pre-configured with functional defaults. You can customize settings by creating `.env` in `backend/`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=
JWT_SECRET=infrawatch_super_secure_jwt_secret_key_2026_devops_monitoring
JWT_EXPIRES_IN=7d
SIMULATOR_ENABLED=true
SIMULATOR_INTERVAL_MS=5000
CLIENT_URL=http://localhost:5173
```

> **Note**: Leaving `MONGODB_URI` blank allows the server to initialize the built-in `MongoMemoryServer` automatically.

---

## Running the Platform

### Option A: Run Full Stack Simultaneously (Recommended)

From the project root:

```bash
npm run dev
```

This starts:
1. **Backend API & WebSockets** on `http://localhost:5000`
2. **Frontend UI** on `http://localhost:5173`

### Option B: Run Services Individually

In Terminal 1 (Backend):
```bash
cd backend
npm run dev
```

In Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```

In Terminal 3 (Optional Standalone Monitoring Agent):
```bash
cd monitoring-agent
npm run simulate
# or to collect metrics from your actual host machine:
npm run host
```

---

## Seeding the Database

The backend automatically seeds the database upon first launch if no users are detected. To manually reseed the database with clean historical metrics, alerts, and incidents at any time:

```bash
cd backend
npm run seed
```

---

## Running Automated Tests

InfraWatch includes automated integration tests covering authentication, server inventory CRUD, metric ingestion, threshold evaluations, alert deduplication, hysteresis auto-recovery, and incident management.

```bash
cd backend
npm test
```

All tests execute against an isolated in-memory test database and pass with zero external dependencies.

---

## REST API Reference

### Authentication
- `POST /api/auth/register` – Register a new user
- `POST /api/auth/login` – Authenticate user and receive JWT token
- `GET  /api/auth/me` – Retrieve profile for authenticated user
- `PUT  /api/auth/profile` – Update user profile details
- `PUT  /api/auth/change-password` – Update user password

### Dashboards
- `GET  /api/dashboard/overview` – Telemetry for Executive Overview (Dashboard 1)
- `GET  /api/dashboard/server/:id` – Telemetry for Server Inspector (Dashboard 2)
- `GET  /api/dashboard/alerts-incidents` – Telemetry for Alerts Command (Dashboard 3)

### Servers & Infrastructure
- `GET    /api/servers` – List all servers (supports `status`, `environment`, `search`)
- `POST   /api/servers` – Register a new server (DevOps/Admin)
- `GET    /api/servers/:id` – Get single server details
- `PUT    /api/servers/:id` – Update server configuration
- `DELETE /api/servers/:id` – Delete server and telemetry (Admin only)
- `PATCH  /api/servers/:id/toggle-monitoring` – Enable or pause monitoring
- `POST   /api/servers/:id/ping` – Execute synthetic connectivity probe

### Metrics Ingestion & Telemetry
- `POST /api/metrics` – Ingest telemetry point from agent or collector
- `GET  /api/metrics` – Query historical metrics with time range (`1h`, `6h`, `24h`, `7d`, `30d`)
- `GET  /api/metrics/latest` – Retrieve most recent snapshot per node

### Alerts
- `GET  /api/alerts` – List alerts (filter by `status`, `severity`, `serverId`)
- `PUT  /api/alerts/:id/acknowledge` – Acknowledge open alarm
- `PUT  /api/alerts/:id/resolve` – Manually resolve alarm with note
- `PUT  /api/alerts/:id/reopen` – Reopen resolved alarm
- `POST /api/alerts/:id/notes` – Append investigation note

### Incidents
- `GET  /api/incidents` – List incidents
- `POST /api/incidents` – Declare new incident
- `GET  /api/incidents/:id` – Retrieve incident with timeline audit
- `PUT  /api/incidents/:id/status` – Transition status & append resolution

### Services & Logs
- `GET  /api/services` – List monitored services and port health
- `POST /api/services/:id/check` – Execute on-demand TCP/HTTP probe
- `GET  /api/logs` – Stream and search system log entries

### Thresholds & Policies
- `GET    /api/thresholds` – Get global baseline and server overrides
- `PUT    /api/thresholds/global` – Update global baseline limits (Admin)
- `PUT    /api/thresholds/server/:id` – Update per-server override (Admin)
- `DELETE /api/thresholds/server/:id` – Reset server to global baseline

### Reports
- `GET /api/reports/fleet` – Compile fleet SLA and performance report
- `GET /api/reports/server/:id` – Compile server performance deep-dive
- `GET /api/reports/export/csv` – Stream formatted CSV telemetry export

---

## License

This project is licensed under the MIT License.

---

## Unit Testing & Security Configuration

Copy `backend/.env.example` to `backend/.env` and configure `JWT_SECRET` and `CORS_ORIGINS` before production deployment.

```bash
node --test backend/tests/unit/*.test.js
node --test monitoring-agent/tests/*.test.js
```
