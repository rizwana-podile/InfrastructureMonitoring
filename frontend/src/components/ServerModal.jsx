import React, { useState, useEffect } from 'react';
import { X, Server, Save } from 'lucide-react';
import api from '../services/api';

const ServerModal = ({ isOpen, onClose, onSave, serverToEdit }) => {
  const [formData, setFormData] = useState({
    name: '',
    hostname: '',
    ipAddress: '',
    serverType: 'Application Server',
    environment: 'Production',
    os: 'Ubuntu 24.04 LTS',
    location: 'US-East (N. Virginia)',
    owner: '',
    monitoringInterval: 10,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (serverToEdit) {
      setFormData({
        name: serverToEdit.name || '',
        hostname: serverToEdit.hostname || '',
        ipAddress: serverToEdit.ipAddress || '',
        serverType: serverToEdit.serverType || 'Application Server',
        environment: serverToEdit.environment || 'Production',
        os: serverToEdit.os || 'Ubuntu 24.04 LTS',
        location: serverToEdit.location || 'US-East (N. Virginia)',
        owner: serverToEdit.owner || '',
        monitoringInterval: serverToEdit.monitoringInterval || 10,
      });
    } else {
      setFormData({
        name: '',
        hostname: '',
        ipAddress: '',
        serverType: 'Application Server',
        environment: 'Production',
        os: 'Ubuntu 24.04 LTS',
        location: 'US-East (N. Virginia)',
        owner: '',
        monitoringInterval: 10,
      });
    }
    setError('');
  }, [serverToEdit, isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const interval = Number(formData.monitoringInterval);
    if (!Number.isInteger(interval) || interval < 1 || interval > 3600) {
      setError('Monitoring interval must be an integer between 1 and 3600 seconds.');
      return;
    }

    const sanitizedPayload = {
      ...formData,
      name: formData.name.trim(),
      hostname: formData.hostname.trim(),
      ipAddress: formData.ipAddress.trim(),
      owner: formData.owner.trim(),
      monitoringInterval: interval,
    };

    if (!sanitizedPayload.name) {
      setError('Server name is required.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      if (serverToEdit) {
        const res = await api.put(`/servers/${serverToEdit._id}`, sanitizedPayload);
        onSave(res.data.data);
      } else {
        const res = await api.post('/servers', sanitizedPayload);
        onSave(res.data.data);
      }
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="server-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-6 relative"
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-500 border border-cyan-500/20">
              <Server className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 id="server-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
                {serverToEdit ? 'Edit Monitored Server' : 'Register New Server'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Configure infrastructure connection and telemetry parameters
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close server modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs font-semibold text-rose-500">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Server Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. WEB-SERVER-03"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Hostname *
              </label>
              <input
                type="text"
                required
                value={formData.hostname}
                onChange={(e) => setFormData({ ...formData, hostname: e.target.value })}
                placeholder="e.g. web-03.infrawatch.io"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                IP Address *
              </label>
              <input
                type="text"
                required
                value={formData.ipAddress}
                onChange={(e) => setFormData({ ...formData, ipAddress: e.target.value })}
                placeholder="e.g. 192.168.1.15"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Server Type
              </label>
              <select
                value={formData.serverType}
                onChange={(e) => setFormData({ ...formData, serverType: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="Web Server">Web Server</option>
                <option value="Database Server">Database Server</option>
                <option value="Application Server">Application Server</option>
                <option value="File Server">File Server</option>
                <option value="Cloud Server">Cloud Server</option>
                <option value="Container Host">Container Host</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Environment
              </label>
              <select
                value={formData.environment}
                onChange={(e) => setFormData({ ...formData, environment: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="Production">Production</option>
                <option value="Staging">Staging</option>
                <option value="Development">Development</option>
                <option value="Disaster Recovery">Disaster Recovery</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Operating System
              </label>
              <input
                type="text"
                value={formData.os}
                onChange={(e) => setFormData({ ...formData, os: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Location / Region
              </label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="e.g. US-East (N. Virginia)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Owner / Team
              </label>
              <input
                type="text"
                value={formData.owner}
                onChange={(e) => setFormData({ ...formData, owner: e.target.value })}
                placeholder="e.g. DevOps Core Team"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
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
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-xs font-bold text-white shadow-md hover:from-cyan-400 hover:to-blue-500 transition-all disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {loading ? 'Saving...' : serverToEdit ? 'Update Server' : 'Register Server'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ServerModal;
