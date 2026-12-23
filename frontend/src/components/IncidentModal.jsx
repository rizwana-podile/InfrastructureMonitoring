import React, { useState, useEffect } from 'react';
import { X, ShieldAlert, Save } from 'lucide-react';
import api from '../services/api';

const IncidentModal = ({ isOpen, onClose, onIncidentCreated, initialAlert }) => {
  const [servers, setServers] = useState([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    severity: 'HIGH',
    affectedServers: [],
    affectedServices: '',
    relatedAlerts: [],
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    const fetchServers = async () => {
      try {
        const res = await api.get('/servers');
        setServers(res.data.data || []);
      } catch (err) {
        console.error('Failed to load servers for incident creation');
      }
    };
    if (isOpen) {
      fetchServers();
    }
  }, [isOpen]);

  useEffect(() => {
    if (initialAlert) {
      setFormData({
        title: `Incident: High ${initialAlert.metric.toUpperCase()} on ${initialAlert.serverName}`,
        description: `Triggered from alert ${initialAlert.alertId}: ${initialAlert.message}`,
        severity: initialAlert.severity === 'CRITICAL' ? 'CRITICAL' : 'HIGH',
        affectedServers: [initialAlert.serverId],
        affectedServices: initialAlert.metric === 'service' ? initialAlert.serverName : '',
        relatedAlerts: [initialAlert.alertId],
      });
    } else {
      setFormData({
        title: '',
        description: '',
        severity: 'HIGH',
        affectedServers: [],
        affectedServices: '',
        relatedAlerts: [],
      });
    }
    setError('');
  }, [initialAlert, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const selectedServersObjs = servers
        .filter((s) => formData.affectedServers.includes(s._id))
        .map((s) => ({ serverId: s._id, name: s.name }));

      const payload = {
        title: formData.title,
        description: formData.description,
        severity: formData.severity,
        affectedServers: selectedServersObjs,
        affectedServices: formData.affectedServices
          ? formData.affectedServices.split(',').map((s) => s.trim())
          : [],
        relatedAlerts: formData.relatedAlerts,
      };

      const res = await api.post('/incidents', payload);
      onIncidentCreated(res.data.data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create incident');
    } finally {
      setLoading(false);
    }
  };

  const toggleServer = (serverId) => {
    setFormData((prev) => {
      const exists = prev.affectedServers.includes(serverId);
      return {
        ...prev,
        affectedServers: exists
          ? prev.affectedServers.filter((id) => id !== serverId)
          : [...prev.affectedServers, serverId],
      };
    });
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Declare incident" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-6 relative">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/20">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Declare Operational Incident
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Track incident response, timeline events, and post-mortem resolution
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs font-semibold text-rose-500">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Incident Title *
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g. Memory Pressure on Database Shard"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Severity Level
              </label>
              <select
                value={formData.severity}
                onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="CRITICAL">CRITICAL – Major Service Outage</option>
                <option value="HIGH">HIGH – Severe Performance Degradation</option>
                <option value="MEDIUM">MEDIUM – Non-critical Component Impact</option>
                <option value="LOW">LOW – Minor Anomaly</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Affected Services (Comma separated)
              </label>
              <input
                type="text"
                value={formData.affectedServices}
                onChange={(e) => setFormData({ ...formData, affectedServices: e.target.value })}
                placeholder="e.g. MongoDB, Redis, API Gateway"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Select Affected Servers
            </label>
            <div className="max-h-32 overflow-y-auto p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 grid grid-cols-2 gap-1.5">
              {servers.map((server) => {
                const isSelected = formData.affectedServers.includes(server._id);
                return (
                  <button
                    type="button"
                    key={server._id}
                    onClick={() => toggleServer(server._id)}
                    className={`flex items-center justify-between p-2 rounded-lg text-left text-xs transition-colors border ${
                      isSelected
                        ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400 font-semibold'
                        : 'border-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'
                    }`}
                  >
                    <span className="truncate">{server.name}</span>
                    <span className="text-[10px] font-mono">{isSelected ? '✓' : '+'}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Incident Description *
            </label>
            <textarea
              required
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe symptoms, impact on users, and ongoing mitigation actions..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 resize-none"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-rose-600 text-xs font-bold text-white shadow-md hover:bg-rose-500 transition-all disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {loading ? 'Declaring Incident...' : 'Declare Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default IncidentModal;
