import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Server,
  Cpu,
  HardDrive,
  Wifi,
  Activity,
  AlertTriangle,
  Clock,
  Shield,
  MapPin,
  RefreshCw,
  Sliders,
  CheckCircle2,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';
import StatusBadge from '../components/StatusBadge';
import AlertActionModal from '../components/AlertActionModal';

const formatBytes = (bytes, decimals = 1) => {
  if (!bytes || bytes === 0) return '0 GB';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

const ServerDashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { latestMetric, socket } = useSocket();

  const [servers, setServers] = useState([]);
  const [selectedServerId, setSelectedServerId] = useState(searchParams.get('server') || '');
  const [timeRange, setTimeRange] = useState('1h');
  const [dashboardData, setDashboardData] = useState(null);
  const [timeSeries, setTimeSeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [activeAlertToAct, setActiveAlertToAct] = useState(null);
  const [actionType, setActionType] = useState('acknowledge');

  // Load server fleet list
  useEffect(() => {
    const fetchServers = async () => {
      try {
        const res = await api.get('/servers');
        const serverList = res.data.data || [];
        setServers(serverList);
        if (!selectedServerId && serverList.length > 0) {
          setSelectedServerId(serverList[0]._id);
        }
      } catch (err) {
        console.error('Failed to load servers', err);
      }
    };
    fetchServers();
  }, []);

  // Fetch telemetry for selected server
  const fetchServerDetails = async (showRefresh = false) => {
    if (!selectedServerId) return;
    if (showRefresh) setRefreshing(true);

    try {
      const res = await api.get(`/dashboard/server/${selectedServerId}?timeRange=${timeRange}`);
      setDashboardData(res.data);
      setTimeSeries(res.data.timeSeries || []);
    } catch (err) {
      console.error('Failed to load server telemetry', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (selectedServerId) {
      setSearchParams({ server: selectedServerId });
      fetchServerDetails();

      // Subscribe to specific server room via WebSockets
      if (socket) {
        socket.emit('subscribe:server', selectedServerId);
      }

      return () => {
        if (socket) {
          socket.emit('unsubscribe:server', selectedServerId);
        }
      };
    }
  }, [selectedServerId, timeRange, socket]);

  // Append incoming live metrics dynamically to graphs
  useEffect(() => {
    if (latestMetric && latestMetric.serverId === selectedServerId) {
      const newPoint = {
        timestamp: latestMetric.timestamp || new Date().toISOString(),
        cpu: latestMetric.cpu.usagePercent,
        memory: latestMetric.memory.usagePercent,
        disk: latestMetric.disk.usagePercent,
        networkIn: Math.round(((latestMetric.network?.inboundBytesPerSec || 0) * 8) / 1000000 * 10) / 10,
        networkOut: Math.round(((latestMetric.network?.outboundBytesPerSec || 0) * 8) / 1000000 * 10) / 10,
        loadAvg: latestMetric.cpu.loadAvg1,
      };

      setTimeSeries((prev) => [...prev.slice(-49), newPoint]);

      // Update current metric card snapshot
      setDashboardData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          currentMetrics: latestMetric,
          cpuStats: {
            ...prev.cpuStats,
            current: latestMetric.cpu.usagePercent,
            maximum: Math.max(prev.cpuStats?.maximum || 0, latestMetric.cpu.usagePercent),
          },
        };
      });
    }
  }, [latestMetric, selectedServerId]);

  if (loading && !dashboardData) {
    return (
      <div className="flex h-[75vh] items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin mx-auto" />
          <div className="text-xs font-semibold text-slate-400">Loading server telemetry stream...</div>
        </div>
      </div>
    );
  }

  const server = dashboardData?.server || {};
  const current = dashboardData?.currentMetrics || {};
  const cpuStats = dashboardData?.cpuStats || {};
  const services = dashboardData?.services || [];
  const activeAlerts = dashboardData?.activeAlerts || [];

  return (
    <div className="space-y-6">
      {/* Top Controls & Server Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800/80">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            Server Monitoring Dashboard
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              Live Inspector
            </span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time telemetry, hardware gauges, running services, and alarms
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Server Selector Dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-400">Target Node:</span>
            <select
              value={selectedServerId}
              onChange={(e) => setSelectedServerId(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 shadow-sm"
            >
              {servers.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} ({s.ipAddress}) – {s.status.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          {/* Time Range Filter */}
          <div className="flex items-center rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1">
            {['1h', '6h', '24h'].map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all ${
                  timeRange === r
                    ? 'bg-white dark:bg-slate-800 text-cyan-500 dark:text-cyan-400 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            onClick={() => fetchServerDetails(true)}
            className={`p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-all ${
              refreshing ? 'animate-spin text-cyan-500' : ''
            }`}
            title="Refresh telemetry"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Server Information Banner */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="p-3 rounded-2xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Server className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-black text-slate-900 dark:text-white">{server.name}</h2>
                <StatusBadge status={server.status} type="server" size="sm" />
              </div>
              <div className="text-xs text-slate-400 font-mono mt-0.5">
                {server.hostname} • IP: <span className="text-cyan-400">{server.ipAddress}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800/60">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Environment</div>
              <div className="font-bold text-slate-900 dark:text-white mt-0.5">{server.environment}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800/60">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Region / Location</div>
              <div className="font-bold text-slate-900 dark:text-white mt-0.5">{server.location}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800/60">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Server Type</div>
              <div className="font-bold text-slate-900 dark:text-white mt-0.5">{server.serverType}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800/60">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Operating System</div>
              <div className="font-bold text-slate-900 dark:text-white mt-0.5 truncate">{server.os}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Real-time Hardware Telemetry Gauges (4 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* CPU Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase">
            <span>CPU Utilization</span>
            <Cpu className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {cpuStats.current || 0}%
            </span>
            <span className="text-xs text-slate-400">Load: {current.cpu?.loadAvg1 || 0.8}</span>
          </div>

          <div className="mt-3 w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                cpuStats.current > 90 ? 'bg-rose-500' : cpuStats.current > 70 ? 'bg-amber-500' : 'bg-cyan-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, cpuStats.current || 0))}%` }}
            />
          </div>

          <div className="mt-4 grid grid-cols-3 gap-1 text-[11px] text-center pt-3 border-t border-slate-100 dark:border-slate-800/60">
            <div>
              <span className="text-slate-400 block">Avg</span>
              <span className="font-bold text-slate-200">{cpuStats.average || 0}%</span>
            </div>
            <div>
              <span className="text-slate-400 block">Max</span>
              <span className="font-bold text-rose-400">{cpuStats.maximum || 0}%</span>
            </div>
            <div>
              <span className="text-slate-400 block">Min</span>
              <span className="font-bold text-emerald-400">{cpuStats.minimum || 0}%</span>
            </div>
          </div>
        </div>

        {/* Memory Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase">
            <span>Memory (RAM)</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {current.memory?.usagePercent || 0}%
            </span>
            <span className="text-xs text-slate-400">
              {formatBytes(current.memory?.usedBytes)}
            </span>
          </div>

          <div className="mt-3 w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                (current.memory?.usagePercent || 0) > 90
                  ? 'bg-rose-500'
                  : (current.memory?.usagePercent || 0) > 75
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, current.memory?.usagePercent || 0))}%` }}
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-1 text-[11px] text-center pt-3 border-t border-slate-100 dark:border-slate-800/60">
            <div>
              <span className="text-slate-400 block">Available Free</span>
              <span className="font-bold text-slate-200">{formatBytes(current.memory?.freeBytes)}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Total Installed</span>
              <span className="font-bold text-slate-200">{formatBytes(current.memory?.totalBytes)}</span>
            </div>
          </div>
        </div>

        {/* Disk Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase">
            <span>Disk Storage</span>
            <HardDrive className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {current.disk?.usagePercent || 0}%
            </span>
            <span className="text-xs text-slate-400">
              {formatBytes(current.disk?.usedBytes)}
            </span>
          </div>

          <div className="mt-3 w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-500 transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, current.disk?.usagePercent || 0))}%` }}
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-1 text-[11px] text-center pt-3 border-t border-slate-100 dark:border-slate-800/60">
            <div>
              <span className="text-slate-400 block">Free Space</span>
              <span className="font-bold text-slate-200">{formatBytes(current.disk?.freeBytes)}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Total Volume</span>
              <span className="font-bold text-slate-200">{formatBytes(current.disk?.totalBytes)}</span>
            </div>
          </div>
        </div>

        {/* Network Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase">
            <span>Network Throughput</span>
            <Wifi className="w-4 h-4 text-sky-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {Math.round(((current.network?.inboundBytesPerSec || 0) * 8) / 100000) / 10}
            </span>
            <span className="text-xs text-slate-400">Mbps In</span>
          </div>

          <div className="mt-3 w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full rounded-full bg-sky-500 transition-all duration-300 w-3/5" />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-1 text-[11px] text-center pt-3 border-t border-slate-100 dark:border-slate-800/60">
            <div>
              <span className="text-slate-400 block">Outbound Bandwidth</span>
              <span className="font-bold text-slate-200">
                {Math.round(((current.network?.outboundBytesPerSec || 0) * 8) / 100000) / 10} Mbps
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Packets / Sec</span>
              <span className="font-bold text-slate-200">
                {current.network?.packetsInPerSec || 450} pps
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Live Auto-Updating Graphs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CPU Over Time */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-cyan-500" />
                Live CPU Utilization (%)
              </h3>
              <p className="text-xs text-slate-400">Streaming real-time processor load</p>
            </div>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeries}>
                <defs>
                  <linearGradient id="srvCpuGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis
                  dataKey="timestamp"
                  tickFormatter={(t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  stroke="#64748b"
                  fontSize={10}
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
                  labelFormatter={(t) => new Date(t).toLocaleTimeString()}
                />
                <Area type="monotone" dataKey="cpu" name="CPU Usage %" stroke="#06b6d4" strokeWidth={2.5} fillOpacity={1} fill="url(#srvCpuGrad)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Memory Over Time */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-500" />
                Live Memory Allocation (%)
              </h3>
              <p className="text-xs text-slate-400">RAM footprint over time</p>
            </div>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeries}>
                <defs>
                  <linearGradient id="srvMemGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis
                  dataKey="timestamp"
                  tickFormatter={(t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  stroke="#64748b"
                  fontSize={10}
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
                  labelFormatter={(t) => new Date(t).toLocaleTimeString()}
                />
                <Area type="monotone" dataKey="memory" name="RAM Usage %" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#srvMemGrad)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Disk Over Time */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-amber-500" />
                Persistent Storage Fill Ratio (%)
              </h3>
              <p className="text-xs text-slate-400">Filesystem volume capacity trend</p>
            </div>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis
                  dataKey="timestamp"
                  tickFormatter={(t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  stroke="#64748b"
                  fontSize={10}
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
                  labelFormatter={(t) => new Date(t).toLocaleTimeString()}
                />
                <Line type="monotone" dataKey="disk" name="Disk Volume %" stroke="#f59e0b" strokeWidth={2.5} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Network Traffic Over Time */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Wifi className="w-4 h-4 text-sky-500" />
                Network Traffic Rate (Mbps)
              </h3>
              <p className="text-xs text-slate-400">Inbound vs Outbound packet stream</p>
            </div>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis
                  dataKey="timestamp"
                  tickFormatter={(t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  stroke="#64748b"
                  fontSize={10}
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
                  labelFormatter={(t) => new Date(t).toLocaleTimeString()}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '4px' }} />
                <Line type="monotone" dataKey="networkIn" name="Inbound Mbps" stroke="#38bdf8" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="networkOut" name="Outbound Mbps" stroke="#c084fc" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Services and Active Alerts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Running Services on This Server */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-500" />
              Running Services ({services.length})
            </h3>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {services.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No individual services assigned to this host
              </div>
            ) : (
              services.map((svc) => (
                <div key={svc._id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-xs text-slate-900 dark:text-white">
                      {svc.name}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Port {svc.port} • Response: <span className="font-mono text-cyan-400">{svc.responseTimeMs}ms</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-semibold text-slate-400">
                      {svc.uptimePercent}% uptime
                    </span>
                    <StatusBadge status={svc.status} type="service" size="xs" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Active Alerts for this Server */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Active Alarms on this Server ({activeAlerts.length})
            </h3>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {activeAlerts.length === 0 ? (
              <div className="py-6 text-center text-xs text-emerald-400 flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Zero active alarms. All metrics within safety thresholds.</span>
              </div>
            ) : (
              activeAlerts.map((alert) => (
                <div key={alert._id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-cyan-400">{alert.alertId}</span>
                      <StatusBadge status={alert.severity} type="severity" size="xs" />
                    </div>
                    <p className="text-xs text-slate-300 mt-1">{alert.message}</p>
                    <span className="text-[10px] text-slate-500 mt-0.5 block">
                      Triggered {new Date(alert.createdAt).toLocaleTimeString()}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        setActiveAlertToAct(alert);
                        setActionType(alert.status === 'OPEN' ? 'acknowledge' : 'resolve');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 text-[11px] font-semibold transition-colors"
                    >
                      {alert.status === 'OPEN' ? 'Acknowledge' : 'Resolve'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Alert Action Modal */}
      <AlertActionModal
        isOpen={!!activeAlertToAct}
        alert={activeAlertToAct}
        actionType={actionType}
        onClose={() => setActiveAlertToAct(null)}
        onAlertUpdated={() => fetchServerDetails(false)}
      />
    </div>
  );
};

export default ServerDashboard;
