import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  ShieldAlert,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  RotateCcw,
  MessageSquare,
  Plus,
  RefreshCw,
  ExternalLink,
  ChevronRight,
} from 'lucide-react';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import AlertActionModal from '../components/AlertActionModal';
import IncidentModal from '../components/IncidentModal';

const AlertsIncidentsDashboard = () => {
  const { latestAlert } = useSocket();
  const { isDevOps } = useAuth();

  const [activeTab, setActiveTab] = useState('alerts'); // 'alerts' | 'incidents'

  // Alerts State
  const [alerts, setAlerts] = useState([]);
  const [alertCounts, setAlertCounts] = useState({});
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingAlerts, setLoadingAlerts] = useState(true);

  // Incidents State
  const [incidents, setIncidents] = useState([]);
  const [incidentCounts, setIncidentCounts] = useState({});
  const [loadingIncidents, setLoadingIncidents] = useState(true);

  // Modals State
  const [selectedAlertForAction, setSelectedAlertForAction] = useState(null);
  const [actionType, setActionType] = useState('acknowledge');
  const [isIncidentModalOpen, setIsIncidentModalOpen] = useState(false);
  const [incidentFromAlert, setIncidentFromAlert] = useState(null);

  // Fetch Alerts
  const fetchAlerts = async () => {
    try {
      let url = `/alerts?status=${statusFilter}&severity=${severityFilter}`;
      if (searchQuery) url += `&search=${encodeURIComponent(searchQuery)}`;
      const res = await api.get(url);
      setAlerts(res.data.data || []);
      setAlertCounts(res.data.counts || {});
    } catch (err) {
      console.error('Failed to load alerts', err);
    } finally {
      setLoadingAlerts(false);
    }
  };

  // Fetch Incidents
  const fetchIncidents = async () => {
    try {
      const res = await api.get('/incidents');
      setIncidents(res.data.data || []);
      setIncidentCounts(res.data.counts || {});
    } catch (err) {
      console.error('Failed to load incidents', err);
    } finally {
      setLoadingIncidents(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [statusFilter, severityFilter, searchQuery]);

  useEffect(() => {
    fetchIncidents();
  }, []);

  // Real-time update on new alert event
  useEffect(() => {
    if (latestAlert) {
      fetchAlerts();
    }
  }, [latestAlert]);

  const handleUpdateIncidentStatus = async (incidentId, newStatus) => {
    try {
      await api.put(`/incidents/${incidentId}/status`, {
        status: newStatus,
        note: `Status updated to ${newStatus}`,
      });
      fetchIncidents();
    } catch (err) {
      console.error('Failed to transition incident status', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800/80">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            Alerts & Incident Command Center
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">
              Dashboard 3
            </span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time threshold evaluation, alarm triage, and incident lifecycle management
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Dual Tab Switcher */}
          <div className="flex items-center rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1">
            <button
              onClick={() => setActiveTab('alerts')}
              className={`flex items-center gap-2 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                activeTab === 'alerts'
                  ? 'bg-white dark:bg-slate-800 text-cyan-500 dark:text-cyan-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Telemetry Alerts
              {alertCounts.open > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-rose-500/20 text-rose-400 text-[10px]">
                  {alertCounts.open}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('incidents')}
              className={`flex items-center gap-2 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                activeTab === 'incidents'
                  ? 'bg-white dark:bg-slate-800 text-cyan-500 dark:text-cyan-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Incidents
              {incidentCounts.open > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-400 text-[10px]">
                  {incidentCounts.open}
                </span>
              )}
            </button>
          </div>

          {activeTab === 'incidents' && isDevOps && (
            <button
              onClick={() => {
                setIncidentFromAlert(null);
                setIsIncidentModalOpen(true);
              }}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              Declare Incident
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: ALERTS VIEW */}
      {activeTab === 'alerts' && (
        <div className="space-y-4">
          {/* Quick Filter KPI Stats Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`p-3 rounded-xl border text-left transition-all ${
                statusFilter === 'ALL'
                  ? 'border-cyan-500/50 bg-cyan-500/10'
                  : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60'
              }`}
            >
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Total Recorded</div>
              <div className="text-xl font-black text-slate-900 dark:text-white mt-1">
                {alertCounts.total || 0}
              </div>
            </button>
            <button
              onClick={() => setStatusFilter('OPEN')}
              className={`p-3 rounded-xl border text-left transition-all ${
                statusFilter === 'OPEN'
                  ? 'border-rose-500/50 bg-rose-500/10'
                  : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60'
              }`}
            >
              <div className="text-[10px] text-rose-400 uppercase font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping"></span>
                Open Alarms
              </div>
              <div className="text-xl font-black text-rose-500 mt-1">{alertCounts.open || 0}</div>
            </button>
            <button
              onClick={() => setSeverityFilter('CRITICAL')}
              className={`p-3 rounded-xl border text-left transition-all ${
                severityFilter === 'CRITICAL'
                  ? 'border-rose-500/50 bg-rose-500/10'
                  : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60'
              }`}
            >
              <div className="text-[10px] text-rose-400 uppercase font-semibold">Critical</div>
              <div className="text-xl font-black text-rose-400 mt-1">{alertCounts.critical || 0}</div>
            </button>
            <button
              onClick={() => setSeverityFilter('WARNING')}
              className={`p-3 rounded-xl border text-left transition-all ${
                severityFilter === 'WARNING'
                  ? 'border-amber-500/50 bg-amber-500/10'
                  : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60'
              }`}
            >
              <div className="text-[10px] text-amber-400 uppercase font-semibold">Warning</div>
              <div className="text-xl font-black text-amber-400 mt-1">{alertCounts.warning || 0}</div>
            </button>
            <button
              onClick={() => setStatusFilter('ACKNOWLEDGED')}
              className={`p-3 rounded-xl border text-left transition-all ${
                statusFilter === 'ACKNOWLEDGED'
                  ? 'border-amber-500/50 bg-amber-500/10'
                  : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60'
              }`}
            >
              <div className="text-[10px] text-amber-400 uppercase font-semibold">Acknowledged</div>
              <div className="text-xl font-black text-amber-400 mt-1">
                {alertCounts.acknowledged || 0}
              </div>
            </button>
            <button
              onClick={() => setStatusFilter('RESOLVED')}
              className={`p-3 rounded-xl border text-left transition-all ${
                statusFilter === 'RESOLVED'
                  ? 'border-emerald-500/50 bg-emerald-500/10'
                  : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60'
              }`}
            >
              <div className="text-[10px] text-emerald-400 uppercase font-semibold">Resolved</div>
              <div className="text-xl font-black text-emerald-400 mt-1">
                {alertCounts.resolved || 0}
              </div>
            </button>
          </div>

          {/* Search and Filters Toolbar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl">
            <div className="flex items-center gap-2 w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by server, metric, alert ID..."
                className="w-full bg-transparent text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Filter className="w-3.5 h-3.5" />
                <span>Severity:</span>
              </div>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none"
              >
                <option value="ALL">All Severities</option>
                <option value="CRITICAL">Critical</option>
                <option value="WARNING">Warning</option>
                <option value="INFO">Info</option>
              </select>

              <button
                onClick={fetchAlerts}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-white"
                title="Refresh"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Alerts Table */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="py-3 px-4">Alert ID</th>
                    <th className="py-3 px-4">Server</th>
                    <th className="py-3 px-4">Metric</th>
                    <th className="py-3 px-4">Value vs Threshold</th>
                    <th className="py-3 px-4">Severity</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Created</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {loadingAlerts ? (
                    <tr>
                      <td colSpan="8" className="py-8 text-center text-slate-400">
                        Loading alerts...
                      </td>
                    </tr>
                  ) : alerts.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="py-12 text-center text-slate-400">
                        No alerts match the selected criteria.
                      </td>
                    </tr>
                  ) : (
                    alerts.map((alert) => (
                      <tr key={alert._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-cyan-400">
                          {alert.alertId}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                          {alert.serverName}
                        </td>
                        <td className="py-3 px-4 uppercase font-mono text-slate-400">
                          {alert.metric}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {alert.currentValue}{alert.unit}
                          </span>{' '}
                          <span className="text-slate-400">/ {alert.threshold}{alert.unit}</span>
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={alert.severity} type="severity" size="xs" />
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={alert.status} type="alertStatus" size="xs" />
                        </td>
                        <td className="py-3 px-4 text-slate-400">
                          {new Date(alert.createdAt).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {alert.status === 'OPEN' && isDevOps && (
                              <button
                                onClick={() => {
                                  setSelectedAlertForAction(alert);
                                  setActionType('acknowledge');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 font-semibold text-[11px] transition-colors"
                              >
                                Ack
                              </button>
                            )}
                            {alert.status !== 'RESOLVED' && isDevOps && (
                              <button
                                onClick={() => {
                                  setSelectedAlertForAction(alert);
                                  setActionType('resolve');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-semibold text-[11px] transition-colors"
                              >
                                Resolve
                              </button>
                            )}
                            {alert.status === 'RESOLVED' && isDevOps && (
                              <button
                                onClick={() => {
                                  setSelectedAlertForAction(alert);
                                  setActionType('reopen');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-slate-500/10 hover:bg-slate-500/20 text-slate-300 border border-slate-500/30 font-semibold text-[11px] transition-colors"
                              >
                                Reopen
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setSelectedAlertForAction(alert);
                                setActionType('note');
                              }}
                              className="p-1 rounded-lg text-slate-400 hover:text-white"
                              title="Add note"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </button>
                            {isDevOps && (
                              <button
                                onClick={() => {
                                  setIncidentFromAlert(alert);
                                  setIsIncidentModalOpen(true);
                                }}
                                className="p-1 rounded-lg text-rose-400 hover:text-rose-300"
                                title="Create Incident from this alert"
                              >
                                <ShieldAlert className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INCIDENTS VIEW */}
      {activeTab === 'incidents' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {incidents.map((incident) => (
              <div
                key={incident._id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-5 shadow-sm space-y-4"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-rose-400">
                        {incident.incidentId}
                      </span>
                      <StatusBadge status={incident.severity} type="severity" size="xs" />
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white mt-1">
                      {incident.title}
                    </h3>
                  </div>

                  {/* Status Dropdown */}
                  {isDevOps ? (
                    <select
                      value={incident.status}
                      onChange={(e) => handleUpdateIncidentStatus(incident._id, e.target.value)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border focus:outline-none ${
                        incident.status === 'Resolved'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                      }`}
                    >
                      <option value="Open">Open</option>
                      <option value="Investigating">Investigating</option>
                      <option value="Identified">Identified</option>
                      <option value="Monitoring">Monitoring</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  ) : (
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold border bg-slate-800 text-slate-300">
                      {incident.status}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-400 line-clamp-2">{incident.description}</p>

                {/* Affected components */}
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="text-slate-500 font-medium">Affected:</span>
                  {incident.affectedServers?.map((s) => (
                    <span
                      key={s.serverId || s.name}
                      className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-300 font-mono"
                    >
                      {s.name}
                    </span>
                  ))}
                  {incident.affectedServices?.map((svc) => (
                    <span
                      key={svc}
                      className="px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-400 font-medium"
                    >
                      {svc}
                    </span>
                  ))}
                </div>

                {/* Timeline History */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/60">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Timeline Audit
                  </div>
                  <div className="space-y-1.5 max-h-24 overflow-y-auto">
                    {incident.timeline?.map((event, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-[11px]">
                        <span className="text-cyan-500 font-mono text-[10px]">
                          {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <span className="text-slate-300">{event.note}</span>
                        <span className="text-slate-500">({event.by})</span>
                      </div>
                    ))}
                  </div>
                </div>

                {incident.resolution?.summary && (
                  <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-xs">
                    <div className="font-bold text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Resolution Post-Mortem:
                    </div>
                    <p className="text-slate-300 mt-1 text-[11px]">{incident.resolution.summary}</p>
                    {incident.resolution.rootCause && (
                      <p className="text-slate-400 mt-0.5 text-[10px]">
                        Root Cause: {incident.resolution.rootCause}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Alert Action Modal */}
      <AlertActionModal
        isOpen={!!selectedAlertForAction}
        alert={selectedAlertForAction}
        actionType={actionType}
        onClose={() => setSelectedAlertForAction(null)}
        onAlertUpdated={fetchAlerts}
      />

      {/* Incident Declaration Modal */}
      <IncidentModal
        isOpen={isIncidentModalOpen}
        onClose={() => {
          setIsIncidentModalOpen(false);
          setIncidentFromAlert(null);
        }}
        initialAlert={incidentFromAlert}
        onIncidentCreated={fetchIncidents}
      />
    </div>
  );
};

export default AlertsIncidentsDashboard;
