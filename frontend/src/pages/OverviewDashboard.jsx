import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Server,
  Activity,
  AlertTriangle,
  ShieldCheck,
  Cpu,
  HardDrive,
  Wifi,
  RefreshCw,
  Clock,
  ArrowUpRight,
  TrendingUp,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';
import MetricCard from '../components/MetricCard';
import StatusBadge from '../components/StatusBadge';

const OverviewDashboard = () => {
  const navigate = useNavigate();
  const { latestMetric, latestAlert } = useSocket();

  const [timeRange, setTimeRange] = useState('24h');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchOverview = async (showRefreshing = false) => {
    if (showRefreshing) setRefreshing(true);
    try {
      const res = await api.get(`/dashboard/overview?timeRange=${timeRange}`);
      setData(res.data);
    } catch (err) {
      console.error('Failed to load executive overview', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, [timeRange]);

  // Update live when websocket events arrive
  useEffect(() => {
    if (latestMetric || latestAlert) {
      // Refresh telemetry numbers smoothly
      fetchOverview(false);
    }
  }, [latestMetric, latestAlert]);

  if (loading) {
    return (
      <div className="flex h-[75vh] items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin mx-auto" />
          <div className="text-xs font-semibold text-slate-400">Loading infrastructure telemetry...</div>
        </div>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const charts = data?.charts || {};
  const resourceTrends = charts.resourceTrends || [];
  const serverHealthGrid = charts.serverHealthGrid || [];

  return (
    <div className="space-y-6">
      {/* Top Banner & Time Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800/80">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            Executive Infrastructure Overview
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              Live Fleet
            </span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Centralized observability, system health telemetry, and incident readiness
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Time range selector */}
          <div className="flex items-center rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1">
            {['1h', '6h', '24h', '7d', '30d'].map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all ${
                  timeRange === range
                    ? 'bg-white dark:bg-slate-800 text-cyan-500 dark:text-cyan-400 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {range}
              </button>
            ))}
          </div>

          <button
            onClick={() => fetchOverview(true)}
            className={`p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-all ${
              refreshing ? 'animate-spin text-cyan-500' : ''
            }`}
            title="Refresh dashboard"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 8 Primary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Servers"
          value={kpis.totalServers ?? 0}
          unit="Nodes"
          icon={Server}
          color="cyan"
          subtitle={`${kpis.onlineServers || 0} Online • ${kpis.offlineServers || 0} Offline`}
        />
        <MetricCard
          title="Online Servers"
          value={kpis.onlineServers ?? 0}
          unit="Active"
          icon={ShieldCheck}
          color="emerald"
          subtitle={`${Math.round(((kpis.onlineServers || 0) / (kpis.totalServers || 1)) * 100)}% fleet online`}
        />
        <MetricCard
          title="Healthy Services"
          value={kpis.healthyServices ?? 0}
          unit={`/ ${kpis.totalServices || 0}`}
          icon={Activity}
          color="indigo"
          subtitle="Nginx, Mongo, Redis, APIs"
        />
        <MetricCard
          title="Infrastructure Health"
          value={`${kpis.healthScore ?? 100}%`}
          icon={TrendingUp}
          color={kpis.healthScore > 85 ? 'emerald' : kpis.healthScore > 70 ? 'amber' : 'rose'}
          progress={kpis.healthScore ?? 100}
          subtitle={
            kpis.criticalAlerts > 0
              ? `${kpis.criticalAlerts} Critical Alarms active`
              : 'All nodes within normal thresholds'
          }
        />
        <MetricCard
          title="Active Alerts"
          value={kpis.activeAlerts ?? 0}
          unit="Open"
          icon={AlertTriangle}
          color={kpis.activeAlerts > 0 ? 'amber' : 'slate'}
          subtitle={`${kpis.warningAlerts || 0} Warning • ${kpis.criticalAlerts || 0} Critical`}
        />
        <MetricCard
          title="Critical Alerts"
          value={kpis.criticalAlerts ?? 0}
          unit="Urgent"
          icon={AlertTriangle}
          color={kpis.criticalAlerts > 0 ? 'rose' : 'emerald'}
          subtitle={kpis.criticalAlerts > 0 ? 'Immediate action required' : 'No critical breaches'}
        />
        <MetricCard
          title="Average CPU Load"
          value={`${kpis.avgCpu ?? 0}%`}
          icon={Cpu}
          color="cyan"
          progress={kpis.avgCpu ?? 0}
          subtitle="Fleet-wide load average"
        />
        <MetricCard
          title="Fleet Offline"
          value={kpis.offlineServers ?? 0}
          unit="Servers"
          icon={HardDrive}
          color={kpis.offlineServers > 0 ? 'rose' : 'emerald'}
          subtitle={kpis.offlineServers > 0 ? 'Heartbeat missing' : 'Zero unmanaged outages'}
        />
      </div>

      {/* Chart Row 1: CPU & Memory Utilization Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CPU Utilization Chart */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-cyan-500" />
                Fleet CPU Utilization Trend (%)
              </h2>
              <p className="text-xs text-slate-400">Mean load across all monitored host machines</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={resourceTrends}>
                <defs>
                  <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis
                  dataKey="timestamp"
                  tickFormatter={(t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  stroke="#64748b"
                  fontSize={11}
                />
                <YAxis domain={[0, 100]} stroke="#64748b" fontSize={11} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    borderRadius: '0.75rem',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                  labelFormatter={(t) => new Date(t).toLocaleString()}
                />
                <Area type="monotone" dataKey="cpu" name="CPU Usage" stroke="#06b6d4" strokeWidth={2.5} fillOpacity={1} fill="url(#cpuGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Memory & Disk Trends */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-emerald-500" />
                Memory & Disk Utilization (%)
              </h2>
              <p className="text-xs text-slate-400">RAM footprint and persistent storage allocation</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={resourceTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis
                  dataKey="timestamp"
                  tickFormatter={(t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  stroke="#64748b"
                  fontSize={11}
                />
                <YAxis domain={[0, 100]} stroke="#64748b" fontSize={11} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    borderRadius: '0.75rem',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                  labelFormatter={(t) => new Date(t).toLocaleString()}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Line type="monotone" dataKey="memory" name="Memory Usage %" stroke="#10b981" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="disk" name="Disk Storage %" stroke="#f59e0b" strokeWidth={2} strokeDasharray="4 4" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Chart Row 2: Network Traffic & Availability Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Network Traffic */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Wifi className="w-4 h-4 text-sky-500" />
                Network Bandwidth (Mbps)
              </h2>
              <p className="text-xs text-slate-400">Total ingress and egress throughput</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={resourceTrends}>
                <defs>
                  <linearGradient id="netInGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="netOutGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#a855f7" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis
                  dataKey="timestamp"
                  tickFormatter={(t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  stroke="#64748b"
                  fontSize={11}
                />
                <YAxis stroke="#64748b" fontSize={11} unit=" Mb" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    borderRadius: '0.75rem',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                  labelFormatter={(t) => new Date(t).toLocaleString()}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Area type="monotone" dataKey="networkInMbps" name="Inbound (Mbps)" stroke="#38bdf8" strokeWidth={2} fillOpacity={1} fill="url(#netInGrad)" />
                <Area type="monotone" dataKey="networkOutMbps" name="Outbound (Mbps)" stroke="#a855f7" strokeWidth={2} fillOpacity={1} fill="url(#netOutGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Infrastructure Health Status Matrix */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Fleet Availability & Status
              </h2>
              <p className="text-xs text-slate-400">Live operational health classification</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-center">
              <div className="text-2xl font-black text-emerald-400">{kpis.onlineServers || 0}</div>
              <div className="text-xs font-semibold text-slate-300 mt-1">🟢 Healthy</div>
              <div className="text-[10px] text-slate-400 mt-0.5">Nominal state</div>
            </div>
            <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 text-center">
              <div className="text-2xl font-black text-amber-400">{kpis.warningServers || 0}</div>
              <div className="text-xs font-semibold text-slate-300 mt-1">🟡 Warning</div>
              <div className="text-[10px] text-slate-400 mt-0.5">Threshold near</div>
            </div>
            <div className="p-4 rounded-xl border border-rose-500/20 bg-rose-500/5 text-center">
              <div className="text-2xl font-black text-rose-400">{kpis.criticalServers || 0}</div>
              <div className="text-xs font-semibold text-slate-300 mt-1">🔴 Critical</div>
              <div className="text-[10px] text-slate-400 mt-0.5">SLA impacted</div>
            </div>
            <div className="p-4 rounded-xl border border-slate-500/20 bg-slate-500/5 text-center">
              <div className="text-2xl font-black text-slate-400">{kpis.offlineServers || 0}</div>
              <div className="text-xs font-semibold text-slate-300 mt-1">⚫ Offline</div>
              <div className="text-[10px] text-slate-400 mt-0.5">Unreachable</div>
            </div>
          </div>

          <div className="mt-4 p-3 rounded-xl bg-slate-100 dark:bg-slate-800/50 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Overall Availability Index:</span>
            <span className="font-mono font-bold text-emerald-400">99.98% High Availability SLA</span>
          </div>
        </div>
      </div>

      {/* Infrastructure Health Grid */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-cyan-500" />
              Monitored Servers Health Grid
            </h2>
            <p className="text-xs text-slate-400">Click any server to launch dedicated telemetry dashboard</p>
          </div>
          <button
            onClick={() => navigate('/infrastructure')}
            className="text-xs font-semibold text-cyan-500 hover:underline flex items-center gap-1"
          >
            Manage Inventory <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {serverHealthGrid.map((server) => (
            <div
              key={server.id}
              onClick={() => navigate(`/servers-dashboard?server=${server.id}`)}
              className="group p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 hover:border-cyan-500/50 hover:shadow-lg transition-all cursor-pointer"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-cyan-400 transition-colors">
                    {server.name}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">{server.ipAddress}</div>
                </div>
                <StatusBadge status={server.status} type="server" size="xs" />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-900">
                  <div className="text-[10px] text-slate-400 font-medium">CPU</div>
                  <div className={`text-xs font-bold font-mono ${server.cpuUsage > 85 ? 'text-rose-400' : 'text-slate-200'}`}>
                    {server.cpuUsage}%
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-900">
                  <div className="text-[10px] text-slate-400 font-medium">RAM</div>
                  <div className={`text-xs font-bold font-mono ${server.memoryUsage > 85 ? 'text-rose-400' : 'text-slate-200'}`}>
                    {server.memoryUsage}%
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-900">
                  <div className="text-[10px] text-slate-400 font-medium">DISK</div>
                  <div className="text-xs font-bold font-mono text-slate-200">
                    {server.diskUsage}%
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-900">
                <span>{server.type}</span>
                <span>{server.environment}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default OverviewDashboard;
