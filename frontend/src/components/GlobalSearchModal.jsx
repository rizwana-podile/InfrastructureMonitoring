import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, Server, AlertTriangle, Activity, FileText, ArrowRight } from 'lucide-react';
import api from '../services/api';
import StatusBadge from './StatusBadge';

const GlobalSearchModal = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState({
    servers: [],
    alerts: [],
    services: [],
    logs: [],
  });

  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setResults({ servers: [], alerts: [], services: [], logs: [] });
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults({ servers: [], alerts: [], services: [], logs: [] });
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const [serversRes, alertsRes, servicesRes, logsRes] = await Promise.all([
          api.get(`/servers?search=${encodeURIComponent(query)}`),
          api.get(`/alerts?search=${encodeURIComponent(query)}&limit=5`),
          api.get(`/services?search=${encodeURIComponent(query)}`),
          api.get(`/logs?search=${encodeURIComponent(query)}&limit=5`),
        ]);

        setResults({
          servers: serversRes.data.data || [],
          alerts: alertsRes.data.data || [],
          services: servicesRes.data.data || [],
          logs: logsRes.data.data || [],
        });
      } catch (err) {
        console.error('Search error', err);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  // Global keydown listener for Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalResults =
    results.servers.length + results.alerts.length + results.services.length + results.logs.length;

  const handleSelect = (path) => {
    navigate(path);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm p-4 pt-16 sm:pt-24 animate-fade-in">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
          <Search className="w-5 h-5 text-cyan-500" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type server name, IP, alert ID, service, or log message..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs"
            >
              Clear
            </button>
          )}
          <kbd className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-[10px] font-mono text-slate-500">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5 divide-y divide-slate-100 dark:divide-slate-800/60">
          {loading && (
            <div className="py-8 text-center text-xs text-slate-400">
              <span className="inline-block animate-spin mr-2">⟳</span>
              Scanning infrastructure telemetry...
            </div>
          )}

          {!loading && !query && (
            <div className="py-12 text-center text-xs text-slate-400">
              Quickly find servers, active alerts, monitored services, and runtime logs.
            </div>
          )}

          {!loading && query && totalResults === 0 && (
            <div className="py-12 text-center text-xs text-slate-400">
              No results found for "<span className="text-white">{query}</span>"
            </div>
          )}

          {/* Servers Section */}
          {!loading && results.servers.length > 0 && (
            <div className="space-y-2 pt-2 first:pt-0">
              <div className="text-[11px] font-bold tracking-wider text-slate-400 uppercase flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5 text-cyan-500" />
                Servers ({results.servers.length})
              </div>
              <div className="space-y-1">
                {results.servers.map((s) => (
                  <div
                    key={s._id}
                    onClick={() => handleSelect(`/servers-dashboard?server=${s._id}`)}
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/60 cursor-pointer transition-colors group"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        {s.name}
                        <span className="text-[11px] font-normal text-slate-400 font-mono">
                          {s.ipAddress}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {s.serverType} • {s.environment} • {s.location}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={s.status} type="server" size="xs" />
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Alerts Section */}
          {!loading && results.alerts.length > 0 && (
            <div className="space-y-2 pt-4">
              <div className="text-[11px] font-bold tracking-wider text-slate-400 uppercase flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                Alerts ({results.alerts.length})
              </div>
              <div className="space-y-1">
                {results.alerts.map((a) => (
                  <div
                    key={a._id}
                    onClick={() => handleSelect('/alerts')}
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/60 cursor-pointer transition-colors group"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <span className="font-mono text-cyan-400">{a.alertId}</span>
                        <span>{a.serverName}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 line-clamp-1">{a.message}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={a.severity} type="severity" size="xs" />
                      <StatusBadge status={a.status} type="alertStatus" size="xs" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Services Section */}
          {!loading && results.services.length > 0 && (
            <div className="space-y-2 pt-4">
              <div className="text-[11px] font-bold tracking-wider text-slate-400 uppercase flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-emerald-500" />
                Services ({results.services.length})
              </div>
              <div className="space-y-1">
                {results.services.map((svc) => (
                  <div
                    key={svc._id}
                    onClick={() => handleSelect('/services')}
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/60 cursor-pointer transition-colors"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {svc.name}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {svc.serverName} • Port {svc.port} • {svc.responseTimeMs}ms latency
                      </div>
                    </div>
                    <StatusBadge status={svc.status} type="service" size="xs" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Logs Section */}
          {!loading && results.logs.length > 0 && (
            <div className="space-y-2 pt-4">
              <div className="text-[11px] font-bold tracking-wider text-slate-400 uppercase flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-indigo-400" />
                Logs ({results.logs.length})
              </div>
              <div className="space-y-1">
                {results.logs.map((l) => (
                  <div
                    key={l._id}
                    onClick={() => handleSelect('/logs')}
                    className="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/60 cursor-pointer transition-colors font-mono text-[11px]"
                  >
                    <div className="flex items-center gap-2 text-slate-400">
                      <span className="text-slate-500">{new Date(l.timestamp).toLocaleTimeString()}</span>
                      <span className="text-cyan-400">{l.serverName}</span>
                      <span className={`px-1 rounded text-[9px] font-bold ${l.level === 'CRITICAL' ? 'bg-rose-500/20 text-rose-400' : 'bg-slate-800 text-slate-300'}`}>
                        {l.level}
                      </span>
                    </div>
                    <div className="text-slate-200 mt-1 line-clamp-1">{l.message}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GlobalSearchModal;
