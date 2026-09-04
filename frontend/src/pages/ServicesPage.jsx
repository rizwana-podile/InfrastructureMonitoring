import React, { useState, useEffect } from 'react';
import { Activity, Plus, RefreshCw, CheckCircle2, AlertCircle, XCircle } from 'lucide-react';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

const ServicesPage = () => {
  const { isDevOps } = useAuth();
  const { socket } = useSocket();

  const [services, setServices] = useState([]);
  const [counts, setCounts] = useState({ total: 0, running: 0, slow: 0, down: 0 });
  const [loading, setLoading] = useState(true);
  const [checkingServiceId, setCheckingServiceId] = useState(null);

  // New Service Form State
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [servers, setServers] = useState([]);
  const [newService, setNewService] = useState({
    name: '',
    serverId: '',
    port: 80,
    serviceType: 'Web Server',
  });

  const fetchServices = async () => {
    try {
      const res = await api.get('/services');
      setServices(res.data.data || []);
      setCounts(res.data.counts || {});
    } catch (err) {
      console.error('Failed to load services', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
    api.get('/servers').then((res) => {
      setServers(res.data.data || []);
      if (res.data.data?.length > 0) {
        setNewService((prev) => ({ ...prev, serverId: res.data.data[0]._id }));
      }
    });
  }, []);

  // Listen for real-time service checks
  useEffect(() => {
    if (!socket) return;
    const handleServiceUpdate = (updatedSvc) => {
      setServices((prev) =>
        prev.map((s) => (s._id === updatedSvc._id ? updatedSvc : s))
      );
    };
    socket.on('service:status', handleServiceUpdate);
    return () => socket.off('service:status', handleServiceUpdate);
  }, [socket]);

  const handleTriggerCheck = async (serviceId) => {
    setCheckingServiceId(serviceId);
    try {
      const res = await api.post(`/services/${serviceId}/check`);
      setServices((prev) =>
        prev.map((s) => (s._id === serviceId ? res.data.data : s))
      );
    } catch (err) {
      alert('Health check failed');
    } finally {
      setCheckingServiceId(null);
    }
  };

  const handleCreateService = async (e) => {
    e.preventDefault();
    try {
      await api.post('/services', newService);
      setIsAddOpen(false);
      setNewService({ name: '', serverId: servers[0]?._id || '', port: 80, serviceType: 'Web Server' });
      fetchServices();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to register service');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800/80">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            Service Health & Process Monitoring
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Continuous health probes for databases, web engines, caches, and application daemons
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchServices}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-400 hover:text-white"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          {isDevOps && (
            <button
              onClick={() => setIsAddOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-bold shadow-md hover:from-cyan-400 hover:to-blue-500 transition-all"
            >
              <Plus className="w-4 h-4" />
              Monitor Service
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 p-4">
          <div className="text-xs font-semibold text-slate-400 uppercase">Monitored Services</div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            {counts.total || 0}
          </div>
        </div>
        <div className="p-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4">
          <div className="text-xs font-semibold text-emerald-400 uppercase flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" /> Running
          </div>
          <div className="text-2xl font-black text-emerald-400 mt-1">{counts.running || 0}</div>
        </div>
        <div className="p-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4">
          <div className="text-xs font-semibold text-amber-400 uppercase flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5" /> High Latency
          </div>
          <div className="text-2xl font-black text-amber-400 mt-1">{counts.slow || 0}</div>
        </div>
        <div className="p-4 rounded-2xl border border-rose-500/20 bg-rose-500/5 p-4">
          <div className="text-xs font-semibold text-rose-400 uppercase flex items-center gap-1.5">
            <XCircle className="w-3.5 h-3.5" /> Offline
          </div>
          <div className="text-2xl font-black text-rose-400 mt-1">{counts.down || 0}</div>
        </div>
      </div>

      {/* Services Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full py-12 text-center text-xs text-slate-400">
            Scanning service ports...
          </div>
        ) : services.length === 0 ? (
          <div className="col-span-full py-12 text-center text-xs text-slate-400">
            No services registered.
          </div>
        ) : (
          services.map((svc) => (
            <div
              key={svc._id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-5 shadow-sm space-y-4 hover:border-cyan-500/40 transition-all"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">{svc.name}</h3>
                  <div className="text-xs text-slate-400 font-mono mt-0.5">
                    {svc.serverName} • Port <span className="text-cyan-400 font-bold">{svc.port}</span>
                  </div>
                </div>
                <StatusBadge status={svc.status} type="service" size="xs" />
              </div>

              <div className="grid grid-cols-2 gap-2 text-center text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/60">
                  <div className="text-[10px] text-slate-400">Response Latency</div>
                  <div
                    className={`font-mono font-bold text-sm mt-0.5 ${
                      svc.responseTimeMs > 250
                        ? 'text-amber-400'
                        : svc.responseTimeMs > 500
                        ? 'text-rose-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {svc.responseTimeMs}ms
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/60">
                  <div className="text-[10px] text-slate-400">SLA Uptime</div>
                  <div className="font-mono font-bold text-sm text-slate-200 mt-0.5">
                    {svc.uptimePercent}%
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/60 text-[11px]">
                <span className="text-slate-400">
                  Checked: {new Date(svc.lastChecked).toLocaleTimeString()}
                </span>
                <button
                  onClick={() => handleTriggerCheck(svc._id)}
                  disabled={checkingServiceId === svc._id}
                  className="px-2.5 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 font-semibold transition-colors disabled:opacity-50"
                >
                  {checkingServiceId === svc._id ? 'Probing...' : 'Check Port'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Service Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4">
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              Monitor New Service
            </h3>
            <form onSubmit={handleCreateService} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 font-semibold mb-1">Service Name *</label>
                <input
                  type="text"
                  required
                  value={newService.name}
                  onChange={(e) => setNewService({ ...newService, name: e.target.value })}
                  placeholder="e.g. Redis Cache"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Assigned Server *</label>
                  <select
                    value={newService.serverId}
                    onChange={(e) => setNewService({ ...newService, serverId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-white"
                  >
                    {servers.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">TCP Port *</label>
                  <input
                    type="number"
                    required
                    value={newService.port}
                    onChange={(e) => setNewService({ ...newService, port: parseInt(e.target.value, 10) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-white"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-700 text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-cyan-500 text-white font-bold"
                >
                  Register
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ServicesPage;
