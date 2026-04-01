import type { LogStats } from '../types/log';
import { AlertTriangle, XCircle, Info, Bug, Zap, BarChart3 } from 'lucide-react';

interface StatsBarProps {
  stats: LogStats;
}

const LEVEL_CONFIG = {
  FATAL: { color: 'text-purple-400', bg: 'bg-purple-500/20', border: 'border-purple-500/40', icon: Zap, label: 'FATAL' },
  ERROR: { color: 'text-red-400', bg: 'bg-red-500/20', border: 'border-red-500/40', icon: XCircle, label: 'ERROR' },
  WARN: { color: 'text-yellow-400', bg: 'bg-yellow-500/20', border: 'border-yellow-500/40', icon: AlertTriangle, label: 'WARN' },
  INFO: { color: 'text-blue-400', bg: 'bg-blue-500/20', border: 'border-blue-500/40', icon: Info, label: 'INFO' },
  DEBUG: { color: 'text-slate-400', bg: 'bg-slate-500/20', border: 'border-slate-500/40', icon: Bug, label: 'DEBUG' },
  TRACE: { color: 'text-slate-500', bg: 'bg-slate-600/20', border: 'border-slate-600/40', icon: BarChart3, label: 'TRACE' },
  UNKNOWN: { color: 'text-slate-400', bg: 'bg-slate-600/20', border: 'border-slate-600/40', icon: BarChart3, label: '未知' },
} as const;

export function StatsBar({ stats }: StatsBarProps) {
  const errorRate = stats.total > 0
    ? (((stats.byLevel.ERROR || 0) + (stats.byLevel.FATAL || 0)) / stats.total * 100).toFixed(1)
    : '0';

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-4">
      {/* Total */}
      <div className="col-span-2 md:col-span-1 bg-slate-800 border border-slate-700 rounded-xl p-4">
        <p className="text-slate-400 text-xs mb-1">总日志行</p>
        <p className="text-2xl font-bold text-white">{stats.total.toLocaleString()}</p>
        <p className="text-xs text-slate-500 mt-1">错误率 <span className={parseFloat(errorRate) > 5 ? 'text-red-400' : 'text-green-400'}>{errorRate}%</span></p>
      </div>

      {/* By level */}
      {(['FATAL', 'ERROR', 'WARN', 'INFO', 'DEBUG', 'UNKNOWN'] as const).map((level) => {
        const cfg = LEVEL_CONFIG[level];
        const count = stats.byLevel[level] || 0;
        const Icon = cfg.icon;
        return (
          <div key={level} className={`${cfg.bg} border ${cfg.border} rounded-xl p-4`}>
            <div className="flex items-center gap-1 mb-1">
              <Icon className={`w-3 h-3 ${cfg.color}`} />
              <p className={`text-xs ${cfg.color} font-medium`}>{cfg.label}</p>
            </div>
            <p className={`text-2xl font-bold ${count > 0 ? cfg.color : 'text-slate-600'}`}>
              {count.toLocaleString()}
            </p>
          </div>
        );
      })}
    </div>
  );
}
