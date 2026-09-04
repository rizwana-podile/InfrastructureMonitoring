import React, { useState, useEffect } from 'react';
import { FileText, Search, Filter, RefreshCw, Radio, Download } from 'lucide-react';
import api from '../services/api';

const LogsPage = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [serverFilter, setServerFilter] = useState('ALL');
  const [servers, setServers] = useState([]);
  const [liveStream, setLiveStream] = useState(true);
  const [counts, setCounts] = useState({});

  const fetchLogs = async () => {
    try {
      let url = `/logs?level=${levelFilter}&limit=100`;
      if (serverFilter !== 'ALL') url += `&serverId=${serverFilter}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;

      const res = await api.get(url);
      setLogs(res.data.data || []);
      setCounts(res.data.counts || {});
    } catch (err) {
      console.error('Failed to fetch logs', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    api.get('/servers').then((res) => setServers(res.data.data || []));
  }, [levelFilter, serverFilter, search]);

  useEffect(() => {
    if (!liveStream) return;
    const interval = setInterval(fetchLogs, 5000);
    return () => clearInterval(interval);
  }, [liveStream, levelFilter, serverFilter, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800/80">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            System & Application Telemetry Logs
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Streaming centralized logs from kernels, systemd, web daemons, and microservices
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setLiveStream((v) => !v)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              liveStream
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
          >
            <Radio className={`w-3.5 h-3.5 ${liveStream ? 'animate-pulse text-emerald-400' : ''}`} />
            {liveStream ? 'Live Stream Active' : 'Stream Paused'}
          </button>
          <button
            onClick={fetchLogs}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-white"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Level Counts Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          onClick={() => setLevelFilter('ALL')}
          className={`p-3 rounded-xl border text-left transition-all ${
            levelFilter === 'ALL'
              ? 'border-cyan-500/50 bg-cyan-500/10'
              : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60'
          }`}
        >
          <div className="text-[10px] text-slate-400 uppercase font-semibold">Total Logs</div>
          <div className="text-lg font-bold text-slate-200 mt-1">{logs.length}</div>
        </button>
        <button
          onClick={() => setLevelFilter('INFO')}
          className={`p-3 rounded-xl border text-left transition-all ${
            levelFilter === 'INFO'
              ? 'border-sky-500/50 bg-sky-500/10'
              : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60'
          }`}
        >
          <div className="text-[10px] text-sky-400 uppercase font-semibold">Info</div>
          <div className="text-lg font-bold text-sky-400 mt-1">{counts.info || 0}</div>
        </button>
        <button
          onClick={() => setLevelFilter('WARNING')}
          className={`p-3 rounded-xl border text-left transition-all ${
            levelFilter === 'WARNING'
              ? 'border-amber-500/50 bg-amber-500/10'
              : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60'
          }`}
        >
          <div className="text-[10px] text-amber-400 uppercase font-semibold">Warnings</div>
          <div className="text-lg font-bold text-amber-400 mt-1">{counts.warning || 0}</div>
        </button>
        <button
          onClick={() => setLevelFilter('CRITICAL')}
          className={`p-3 rounded-xl border text-left transition-all ${
            levelFilter === 'CRITICAL'
              ? 'border-rose-500/50 bg-rose-500/10'
              : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60'
          }`}
        >
          <div className="text-[10px] text-rose-400 uppercase font-semibold">Critical</div>
          <div className="text-lg font-bold text-rose-400 mt-1">{counts.critical || 0}</div>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl">
        <div className="flex items-center gap-2 w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search log messages..."
            className="w-full bg-transparent text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <span>Server:</span>
            <select
              value={serverFilter}
              onChange={(e) => setServerFilter(e.target.value)}
              className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none"
            >
              <option value="ALL">All Servers</option>
              {servers.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Terminal-Style Log Stream */}
      <div className="rounded-2xl border border-slate-800 bg-[#0B0F19] p-4 font-mono text-xs shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-[11px] text-slate-500">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span className="ml-2 text-slate-400 font-semibold">infrawatch-daemon.log</span>
          </div>
          <span>Displaying {logs.length} entries</span>
        </div>

        <div className="divide-y divide-slate-900 max-h-[500px] overflow-y-auto pt-2 space-y-1">
          {loading ? (
            <div className="py-8 text-center text-slate-500">Connecting to telemetry buffer...</div>
          ) : logs.length === 0 ? (
            <div className="py-8 text-center text-slate-500">No log entries matching query.</div>
          ) : (
            logs.map((log) => (
              <div
                key={log._id}
                className="py-1.5 px-2 hover:bg-slate-900/60 rounded flex flex-col sm:flex-row sm:items-baseline gap-2 transition-colors"
              >
                <span className="text-slate-500 shrink-0 text-[11px]">
                  {new Date(log.timestamp).toISOString().replace('T', ' ').slice(0, 19)}
                </span>
                <span className="text-cyan-400 font-bold shrink-0">[{log.serverName}]</span>
                <span className="text-slate-400 shrink-0">&lt;{log.serviceName}&gt;</span>
                <span
                  className={`px-1.5 py-0.2 rounded text-[10px] font-bold shrink-0 ${
                    log.level === 'CRITICAL'
                      ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      : log.level === 'WARNING'
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {log.level}
                </span>
                <span className="text-slate-200 flex-1 break-words">{log.message}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default LogsPage;
