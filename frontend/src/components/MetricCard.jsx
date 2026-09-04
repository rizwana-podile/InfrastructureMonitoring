import React from 'react';

const MetricCard = ({
  title,
  value,
  unit = '',
  icon: Icon,
  trend,
  trendDirection = 'neutral',
  subtitle,
  color = 'cyan',
  progress,
}) => {
  const colorMap = {
    cyan: 'from-cyan-500/10 to-blue-500/10 border-cyan-500/20 text-cyan-400',
    emerald: 'from-emerald-500/10 to-teal-500/10 border-emerald-500/20 text-emerald-400',
    amber: 'from-amber-500/10 to-orange-500/10 border-amber-500/20 text-amber-400',
    rose: 'from-rose-500/10 to-red-500/10 border-rose-500/20 text-rose-400',
    indigo: 'from-indigo-500/10 to-purple-500/10 border-indigo-500/20 text-indigo-400',
    slate: 'from-slate-500/10 to-gray-500/10 border-slate-500/20 text-slate-400',
  };

  const selectedColor = colorMap[color] || colorMap.cyan;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-5 shadow-sm transition-all hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700/80">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase">
          {title}
        </span>
        {Icon && (
          <div className={`p-2 rounded-xl bg-gradient-to-br border ${selectedColor}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      <div className="mt-4 flex items-baseline gap-2">
        <span className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          {value}
        </span>
        {unit && <span className="text-sm font-semibold text-slate-400">{unit}</span>}
      </div>

      {progress !== undefined && (
        <div className="mt-3">
          <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                progress > 85 ? 'bg-rose-500' : progress > 70 ? 'bg-amber-500' : 'bg-cyan-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        </div>
      )}

      {(trend || subtitle) && (
        <div className="mt-3 flex items-center gap-2 text-xs">
          {trend && (
            <span
              className={`font-semibold flex items-center gap-0.5 ${
                trendDirection === 'up'
                  ? 'text-rose-500'
                  : trendDirection === 'down'
                  ? 'text-emerald-500'
                  : 'text-slate-400'
              }`}
            >
              {trend}
            </span>
          )}
          {subtitle && (
            <span className="text-slate-500 dark:text-slate-400 truncate">{subtitle}</span>
          )}
        </div>
      )}
    </div>
  );
};

export default MetricCard;
