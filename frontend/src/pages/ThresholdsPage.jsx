import React, { useState, useEffect } from 'react';
import { Sliders, Save, Server, ShieldCheck, RefreshCw, Plus, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const ThresholdsPage = () => {
  const { isAdmin } = useAuth();

  const [globalThresholds, setGlobalThresholds] = useState({
    cpuWarning: 70,
    cpuCritical: 90,
    memoryWarning: 75,
    memoryCritical: 90,
    diskWarning: 80,
    diskCritical: 95,
    networkWarningMbps: 100,
    networkCriticalMbps: 250,
  });

  const [serverThresholds, setServerThresholds] = useState([]);
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingGlobal, setSavingGlobal] = useState(false);
  const [feedback, setFeedback] = useState('');

  // Custom server override state
  const [isAddOverrideOpen, setIsAddOpen] = useState(false);
  const [overrideData, setOverrideData] = useState({
    serverId: '',
    cpuWarning: 75,
    cpuCritical: 92,
    memoryWarning: 80,
    memoryCritical: 92,
    diskWarning: 85,
    diskCritical: 95,
  });

  const fetchThresholds = async () => {
    try {
      const [thRes, srvRes] = await Promise.all([
        api.get('/thresholds'),
        api.get('/servers'),
      ]);

      if (thRes.data.global) {
        setGlobalThresholds(thRes.data.global);
      }
      setServerThresholds(thRes.data.servers || []);
      setServers(srvRes.data.data || []);
      if (srvRes.data.data?.length > 0) {
        setOverrideData((prev) => ({ ...prev, serverId: srvRes.data.data[0]._id }));
      }
    } catch (err) {
      console.error('Failed to load thresholds', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchThresholds();
  }, []);

  const handleSaveGlobal = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSavingGlobal(true);
    try {
      await api.put('/thresholds/global', globalThresholds);
      setFeedback('Global thresholds updated successfully!');
      setTimeout(() => setFeedback(''), 4000);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update global thresholds');
    } finally {
      setSavingGlobal(false);
    }
  };

  const handleSaveServerOverride = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    try {
      await api.put(`/thresholds/server/${overrideData.serverId}`, overrideData);
      setIsAddOpen(false);
      fetchThresholds();
      setFeedback('Server custom override saved!');
      setTimeout(() => setFeedback(''), 4000);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save override');
    }
  };

  const handleDeleteOverride = async (serverId) => {
    if (!isAdmin) return;
    if (!window.confirm('Reset this server to global threshold defaults?')) return;
    try {
      await api.delete(`/thresholds/server/${serverId}`);
      fetchThresholds();
    } catch (err) {
      alert('Failed to reset threshold');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800/80">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            Threshold & Alarm Policies
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Configure automated warning and critical limits for alert trigger and deduplication
          </p>
        </div>

        <div className="flex items-center gap-3">
          {feedback && (
            <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-lg">
              {feedback}
            </span>
          )}
          <button
            onClick={fetchThresholds}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-white"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Global Default Thresholds */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-6 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-cyan-500" />
              Global Baseline Thresholds
            </h2>
            <p className="text-xs text-slate-400">
              Applied automatically to all servers unless explicitly overridden
            </p>
          </div>
          {isAdmin && (
            <button
              onClick={handleSaveGlobal}
              disabled={savingGlobal}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-md transition-all disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {savingGlobal ? 'Saving...' : 'Save Baseline'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* CPU Thresholds */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="font-bold text-sm text-slate-900 dark:text-white">CPU Utilization (%)</div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-amber-400 font-semibold">Warning Level</span>
                <span className="font-mono font-bold text-slate-200">{globalThresholds.cpuWarning}%</span>
              </div>
              <input
                type="range"
                min="40"
                max="95"
                disabled={!isAdmin}
                value={globalThresholds.cpuWarning}
                onChange={(e) => setGlobalThresholds({ ...globalThresholds, cpuWarning: Number(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-rose-400 font-semibold">Critical Level</span>
                <span className="font-mono font-bold text-slate-200">{globalThresholds.cpuCritical}%</span>
              </div>
              <input
                type="range"
                min="50"
                max="99"
                disabled={!isAdmin}
                value={globalThresholds.cpuCritical}
                onChange={(e) => setGlobalThresholds({ ...globalThresholds, cpuCritical: Number(e.target.value) })}
                className="w-full accent-rose-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Memory Thresholds */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="font-bold text-sm text-slate-900 dark:text-white">Memory (RAM) (%)</div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-amber-400 font-semibold">Warning Level</span>
                <span className="font-mono font-bold text-slate-200">{globalThresholds.memoryWarning}%</span>
              </div>
              <input
                type="range"
                min="40"
                max="95"
                disabled={!isAdmin}
                value={globalThresholds.memoryWarning}
                onChange={(e) => setGlobalThresholds({ ...globalThresholds, memoryWarning: Number(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-rose-400 font-semibold">Critical Level</span>
                <span className="font-mono font-bold text-slate-200">{globalThresholds.memoryCritical}%</span>
              </div>
              <input
                type="range"
                min="50"
                max="99"
                disabled={!isAdmin}
                value={globalThresholds.memoryCritical}
                onChange={(e) => setGlobalThresholds({ ...globalThresholds, memoryCritical: Number(e.target.value) })}
                className="w-full accent-rose-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Disk Thresholds */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="font-bold text-sm text-slate-900 dark:text-white">Disk Volume (%)</div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-amber-400 font-semibold">Warning Level</span>
                <span className="font-mono font-bold text-slate-200">{globalThresholds.diskWarning}%</span>
              </div>
              <input
                type="range"
                min="50"
                max="95"
                disabled={!isAdmin}
                value={globalThresholds.diskWarning}
                onChange={(e) => setGlobalThresholds({ ...globalThresholds, diskWarning: Number(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-rose-400 font-semibold">Critical Level</span>
                <span className="font-mono font-bold text-slate-200">{globalThresholds.diskCritical}%</span>
              </div>
              <input
                type="range"
                min="60"
                max="99"
                disabled={!isAdmin}
                value={globalThresholds.diskCritical}
                onChange={(e) => setGlobalThresholds({ ...globalThresholds, diskCritical: Number(e.target.value) })}
                className="w-full accent-rose-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Per-Server Custom Threshold Overrides */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Server className="w-5 h-5 text-indigo-400" />
              Per-Server Custom Overrides
            </h2>
            <p className="text-xs text-slate-400">
              Customize alerting sensitivity for heavy batch nodes or database primaries
            </p>
          </div>
          {isAdmin && (
            <button
              onClick={() => setIsAddOpen(true)}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-all border border-slate-700"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Server Override
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
              <tr>
                <th className="py-2.5 px-3">Server</th>
                <th className="py-2.5 px-3">CPU (Warn / Crit)</th>
                <th className="py-2.5 px-3">RAM (Warn / Crit)</th>
                <th className="py-2.5 px-3">Disk (Warn / Crit)</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {serverThresholds.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-6 text-center text-slate-500 font-sans text-xs">
                    No custom overrides configured. All nodes follow the baseline policy.
                  </td>
                </tr>
              ) : (
                serverThresholds.map((t) => (
                  <tr key={t._id}>
                    <td className="py-3 px-3 font-sans font-bold text-white">
                      {t.serverId?.name || 'Server Node'}
                    </td>
                    <td className="py-3 px-3 text-cyan-400">
                      {t.cpuWarning}% / {t.cpuCritical}%
                    </td>
                    <td className="py-3 px-3 text-emerald-400">
                      {t.memoryWarning}% / {t.memoryCritical}%
                    </td>
                    <td className="py-3 px-3 text-amber-400">
                      {t.diskWarning}% / {t.diskCritical}%
                    </td>
                    <td className="py-3 px-3 text-right">
                      {isAdmin && (
                        <button
                          onClick={() => handleDeleteOverride(t.serverId?._id || t.serverId)}
                          className="p-1 text-slate-500 hover:text-rose-400"
                          title="Reset to global baseline"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Override Modal */}
      {isAddOverrideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-4">
            <h3 className="font-bold text-base text-white">Configure Server Override</h3>
            <form onSubmit={handleSaveServerOverride} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 font-semibold mb-1">Target Server</label>
                <select
                  value={overrideData.serverId}
                  onChange={(e) => setOverrideData({ ...overrideData, serverId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-950 text-white"
                >
                  {servers.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">CPU Warning (%)</label>
                  <input
                    type="number"
                    value={overrideData.cpuWarning}
                    onChange={(e) => setOverrideData({ ...overrideData, cpuWarning: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-950 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">CPU Critical (%)</label>
                  <input
                    type="number"
                    value={overrideData.cpuCritical}
                    onChange={(e) => setOverrideData({ ...overrideData, cpuCritical: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-950 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">RAM Warning (%)</label>
                  <input
                    type="number"
                    value={overrideData.memoryWarning}
                    onChange={(e) => setOverrideData({ ...overrideData, memoryWarning: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-950 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">RAM Critical (%)</label>
                  <input
                    type="number"
                    value={overrideData.memoryCritical}
                    onChange={(e) => setOverrideData({ ...overrideData, memoryCritical: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-950 text-white"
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
                  Save Override
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ThresholdsPage;
