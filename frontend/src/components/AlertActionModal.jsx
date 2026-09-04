import React, { useState } from 'react';
import { X, CheckCircle, AlertCircle, MessageSquare, RotateCcw } from 'lucide-react';
import api from '../services/api';

const AlertActionModal = ({ isOpen, onClose, alert, actionType, onAlertUpdated }) => {
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !alert) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      let res;
      if (actionType === 'acknowledge') {
        res = await api.put(`/alerts/${alert._id}/acknowledge`, { note });
      } else if (actionType === 'resolve') {
        res = await api.put(`/alerts/${alert._id}/resolve`, { note });
      } else if (actionType === 'reopen') {
        res = await api.put(`/alerts/${alert._id}/reopen`, { note });
      } else if (actionType === 'note') {
        res = await api.post(`/alerts/${alert._id}/notes`, { note });
      }

      onAlertUpdated(res.data.data);
      setNote('');
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update alert');
    } finally {
      setLoading(false);
    }
  };

  const titles = {
    acknowledge: 'Acknowledge Alert',
    resolve: 'Resolve Alert',
    reopen: 'Reopen Alert',
    note: 'Add Investigation Note',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-6 relative">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-xl border ${
                actionType === 'resolve'
                  ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                  : actionType === 'acknowledge'
                  ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                  : 'bg-cyan-500/10 text-cyan-500 border-cyan-500/20'
              }`}
            >
              {actionType === 'resolve' ? (
                <CheckCircle className="w-5 h-5" />
              ) : actionType === 'acknowledge' ? (
                <AlertCircle className="w-5 h-5" />
              ) : actionType === 'reopen' ? (
                <RotateCcw className="w-5 h-5" />
              ) : (
                <MessageSquare className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {titles[actionType]}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {alert.alertId} • {alert.serverName}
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

        <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
          <div className="font-semibold text-slate-900 dark:text-white mb-1">Trigger Condition:</div>
          <div>{alert.message}</div>
          <div className="mt-2 text-[11px] text-slate-400">
            Metric: <span className="font-mono text-cyan-500">{alert.metric.toUpperCase()}</span> | Current: <span className="font-mono font-bold text-white">{alert.currentValue}{alert.unit}</span> (Threshold: {alert.threshold}{alert.unit})
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {actionType === 'note' ? 'Investigation Note *' : 'Action Note (Optional)'}
            </label>
            <textarea
              required={actionType === 'note'}
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                actionType === 'resolve'
                  ? 'e.g. Memory leak fixed by restarting background daemon'
                  : actionType === 'acknowledge'
                  ? 'e.g. Investigating high traffic from external crawler'
                  : 'Add notes for the on-call team...'
              }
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
              className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold text-white shadow-md transition-all disabled:opacity-50 ${
                actionType === 'resolve'
                  ? 'bg-emerald-600 hover:bg-emerald-500'
                  : actionType === 'acknowledge'
                  ? 'bg-amber-600 hover:bg-amber-500'
                  : 'bg-cyan-600 hover:bg-cyan-500'
              }`}
            >
              {loading ? 'Processing...' : 'Confirm Action'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AlertActionModal;
