import React from 'react';

const StatusBadge = ({ status, type = 'server', size = 'sm' }) => {
  const normalized = (status || '').toUpperCase();

  const sizeClasses = size === 'xs' ? 'px-2 py-0.5 text-[10px]' : size === 'lg' ? 'px-3 py-1.5 text-sm' : 'px-2.5 py-1 text-xs';

  if (type === 'server') {
    switch (normalized) {
      case 'ONLINE':
        return (
          <span className={`inline-flex items-center gap-1.5 rounded-full font-medium bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 ${sizeClasses}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            Online
          </span>
        );
      case 'WARNING':
        return (
          <span className={`inline-flex items-center gap-1.5 rounded-full font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20 ${sizeClasses}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            Warning
          </span>
        );
      case 'CRITICAL':
        return (
          <span className={`inline-flex items-center gap-1.5 rounded-full font-medium bg-rose-500/10 text-rose-500 border border-rose-500/20 ${sizeClasses}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping"></span>
            Critical
          </span>
        );
      case 'OFFLINE':
      default:
        return (
          <span className={`inline-flex items-center gap-1.5 rounded-full font-medium bg-slate-500/10 text-slate-400 border border-slate-500/20 ${sizeClasses}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
            Offline
          </span>
        );
    }
  }

  if (type === 'severity') {
    switch (normalized) {
      case 'CRITICAL':
        return (
          <span className={`inline-flex items-center rounded-md font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 ${sizeClasses}`}>
            CRITICAL
          </span>
        );
      case 'WARNING':
        return (
          <span className={`inline-flex items-center rounded-md font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 ${sizeClasses}`}>
            WARNING
          </span>
        );
      case 'INFO':
      default:
        return (
          <span className={`inline-flex items-center rounded-md font-medium bg-sky-500/15 text-sky-400 border border-sky-500/30 ${sizeClasses}`}>
            INFO
          </span>
        );
    }
  }

  if (type === 'alertStatus') {
    switch (normalized) {
      case 'OPEN':
        return (
          <span className={`inline-flex items-center rounded-md font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 ${sizeClasses}`}>
            OPEN
          </span>
        );
      case 'ACKNOWLEDGED':
        return (
          <span className={`inline-flex items-center rounded-md font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20 ${sizeClasses}`}>
            ACKNOWLEDGED
          </span>
        );
      case 'RESOLVED':
        return (
          <span className={`inline-flex items-center rounded-md font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 ${sizeClasses}`}>
            RESOLVED
          </span>
        );
      default:
        return <span className={`rounded-md ${sizeClasses}`}>{status}</span>;
    }
  }

  if (type === 'service') {
    switch (normalized) {
      case 'RUNNING':
        return (
          <span className={`inline-flex items-center gap-1.5 rounded-full font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 ${sizeClasses}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            Running
          </span>
        );
      case 'SLOW':
        return (
          <span className={`inline-flex items-center gap-1.5 rounded-full font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20 ${sizeClasses}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
            Slow
          </span>
        );
      case 'DOWN':
      default:
        return (
          <span className={`inline-flex items-center gap-1.5 rounded-full font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20 ${sizeClasses}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
            Down
          </span>
        );
    }
  }

  return (
    <span className={`rounded-md bg-slate-500/10 text-slate-400 border border-slate-500/20 ${sizeClasses}`}>
      {status}
    </span>
  );
};

export default StatusBadge;
