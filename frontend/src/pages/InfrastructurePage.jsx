import React, { useState, useEffect } from 'react';
import {
  Server,
  Plus,
  Search,
  Power,
  Activity,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import ServerModal from '../components/ServerModal';

const InfrastructurePage = () => {
  const { isAdmin, isDevOps } = useAuth();

  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [serverTypeFilter, setServerTypeFilter] = useState('ALL');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [serverToEdit, setServerToEdit] = useState(null);
  const [pingStatus, setPingStatus] = useState({});

  const fetchServers = async () => {
    try {
      let url = '/servers?';
      if (statusFilter !== 'ALL') url += `status=${statusFilter}&`;
      if (serverTypeFilter !== 'ALL') url += `serverType=${serverTypeFilter}&`;
      if (search) url += `search=${encodeURIComponent(search)}`;

      const res = await api.get(url);
      setServers(res.data.data || []);
    } catch (err) {
      console.error('Failed to load infrastructure fleet', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServers();
  }, [statusFilter, serverTypeFilter, search]);

  const handleToggleMonitoring = async (id) => {
    try {
      const res = await api.patch(`/servers/${id}/toggle-monitoring`);
      setServers((prev) =>
        prev.map((s) =>
          s._id === id
            ? { ...s, isMonitoringEnabled: res.data.isMonitoringEnabled, status: res.data.status }
            : s
        )
      );
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to toggle monitoring');
    }
  };

  const handleDeleteServer = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete server ${name}? This will remove all metric history.`)) {
      return;
    }

    try {
      await api.delete(`/servers/${id}`);
      setServers((prev) => prev.filter((s) => s._id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete server');
    }
  };

  const handlePing = async (id) => {
    setPingStatus((prev) => ({ ...prev, [id]: { loading: true } }));
    try {
      const res = await api.post(`/servers/${id}/ping`);
      setPingStatus((prev) => ({
        ...prev,
        [id]: { loading: false, latency: res.data.latencyMs, success: true },
      }));
    } catch (err) {
      setPingStatus((prev) => ({
        ...prev,
        [id]: { loading: false, success: false, error: 'Unreachable' },
      }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800/80">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            Infrastructure Fleet Inventory
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage physical servers, virtual machines, cloud instances, and edge nodes
          </p>
        </div>

        {isDevOps && (
          <button
            onClick={() => {
              setServerToEdit(null);
              setIsModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold shadow-md transition-all"
          >
            <Plus className="w-4 h-4" />
            Register Server
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl">
        <div className="flex items-center gap-2 w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, hostname, or IP..."
            className="w-full bg-transparent text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <span>Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="online">Online</option>
              <option value="warning">Warning</option>
              <option value="critical">Critical</option>
              <option value="offline">Offline</option>
            </select>
          </div>

          <div className="flex items-center gap-1 text-xs text-slate-400">
            <span>Type:</span>
            <select
              value={serverTypeFilter}
              onChange={(e) => setServerTypeFilter(e.target.value)}
              className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none"
            >
              <option value="ALL">All Types</option>
              <option value="Web Server">Web Server</option>
              <option value="Database Server">Database Server</option>
              <option value="Application Server">Application Server</option>
              <option value="File Server">File Server</option>
              <option value="Cloud Server">Cloud Server</option>
              <option value="Container Host">Container Host</option>
            </select>
          </div>

          <button
            onClick={fetchServers}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-white"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Servers Fleet Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="py-3.5 px-4">Server Node</th>
                <th className="py-3.5 px-4">Type & OS</th>
                <th className="py-3.5 px-4">Environment</th>
                <th className="py-3.5 px-4">Location</th>
                <th className="py-3.5 px-4">Health Status</th>
                <th className="py-3.5 px-4">Live CPU / RAM</th>
                <th className="py-3.5 px-4">Monitoring</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-400">
                    Loading infrastructure nodes...
                  </td>
                </tr>
              ) : servers.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    No servers found. Use "Register Server" above to add your first machine.
                  </td>
                </tr>
              ) : (
                servers.map((server) => {
                  const ping = pingStatus[server._id];
                  const cpu = server.latestMetric ? Math.round(server.latestMetric.cpu.usagePercent) : 0;
                  const mem = server.latestMetric ? Math.round(server.latestMetric.memory.usagePercent) : 0;

                  return (
                    <tr key={server._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">{server.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {server.ipAddress} • {server.hostname}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{server.serverType}</div>
                        <div className="text-[11px] text-slate-400 truncate max-w-xs">{server.os}</div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-medium text-slate-300">
                          {server.environment}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-400">{server.location}</td>

                      <td className="py-3 px-4">
                        <StatusBadge status={server.status} type="server" size="xs" />
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2 font-mono text-[11px]">
                          <span className={cpu > 80 ? 'text-rose-400 font-bold' : 'text-slate-300'}>
                            CPU: {cpu}%
                          </span>
                          <span className="text-slate-600">|</span>
                          <span className={mem > 80 ? 'text-rose-400 font-bold' : 'text-slate-300'}>
                            RAM: {mem}%
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        {isDevOps ? (
                          <button
                            onClick={() => handleToggleMonitoring(server._id)}
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                              server.isMonitoringEnabled
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                                : 'bg-slate-800 text-slate-500 border-slate-700 hover:text-slate-300'
                            }`}
                          >
                            <Power className="w-3 h-3" />
                            {server.isMonitoringEnabled ? 'Enabled' : 'Disabled'}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {server.isMonitoringEnabled ? 'Enabled' : 'Disabled'}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Diagnostic Ping Button */}
                          <button
                            onClick={() => handlePing(server._id)}
                            disabled={ping?.loading}
                            className="px-2 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/20 font-mono text-[10px] transition-colors"
                            title="Test connectivity latency"
                          >
                            {ping?.loading
                              ? 'Ping...'
                              : ping?.latency
                              ? `${ping.latency}ms`
                              : 'Ping'}
                          </button>

                          {isDevOps && (
                            <button
                              onClick={() => {
                                setServerToEdit(server);
                                setIsModalOpen(true);
                              }}
                              className="p-1 rounded-lg text-slate-400 hover:text-cyan-400"
                              title="Edit server"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {isAdmin && (
                            <button
                              onClick={() => handleDeleteServer(server._id, server.name)}
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-400"
                              title="Delete server"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Server Modal */}
      <ServerModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        serverToEdit={serverToEdit}
        onSave={() => fetchServers()}
      />
    </div>
  );
};

export default InfrastructurePage;
