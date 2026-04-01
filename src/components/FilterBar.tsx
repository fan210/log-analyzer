import { Search, X, Download, RotateCcw } from 'lucide-react';
import type { FilterState, LogLevel } from '../types/log';

interface FilterBarProps {
  filter: FilterState;
  onChange: (f: FilterState) => void;
  totalFiltered: number;
  totalAll: number;
  filename?: string;
  onReset: () => void;
  onExport: () => void;
}

const ALL_LEVELS: LogLevel[] = ['FATAL', 'ERROR', 'WARN', 'INFO', 'DEBUG', 'TRACE', 'UNKNOWN'];

const LEVEL_COLORS: Record<LogLevel, string> = {
  FATAL: 'bg-purple-500/20 text-purple-300 border-purple-500/40 data-[active=true]:bg-purple-500/40',
  ERROR: 'bg-red-500/20 text-red-300 border-red-500/40 data-[active=true]:bg-red-500/40',
  WARN: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40 data-[active=true]:bg-yellow-500/40',
  INFO: 'bg-blue-500/20 text-blue-300 border-blue-500/40 data-[active=true]:bg-blue-500/40',
  DEBUG: 'bg-slate-500/20 text-slate-400 border-slate-500/40 data-[active=true]:bg-slate-500/40',
  TRACE: 'bg-slate-600/20 text-slate-500 border-slate-600/40 data-[active=true]:bg-slate-600/40',
  UNKNOWN: 'bg-slate-600/20 text-slate-500 border-slate-600/40 data-[active=true]:bg-slate-600/40',
};

export function FilterBar({ filter, onChange, totalFiltered, totalAll, filename, onReset, onExport }: FilterBarProps) {
  const toggleLevel = (level: LogLevel) => {
    const next = new Set(filter.levels);
    if (next.has(level)) next.delete(level);
    else next.add(level);
    onChange({ ...filter, levels: next });
  };

  const setAllLevels = () => onChange({ ...filter, levels: new Set(ALL_LEVELS) });
  const clearAllLevels = () => onChange({ ...filter, levels: new Set() });

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-4">
      <div className="flex flex-wrap items-center gap-3">
        {/* Filename */}
        {filename && (
          <span className="flex items-center gap-1 text-xs text-slate-400 bg-slate-700 px-2 py-1 rounded-full max-w-[200px] truncate">
            📄 {filename}
          </span>
        )}

        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            value={filter.search}
            onChange={(e) => onChange({ ...filter, search: e.target.value })}
            placeholder="搜索日志内容..."
            className="w-full bg-slate-700 border border-slate-600 rounded-lg pl-8 pr-8 py-1.5 text-sm text-slate-200
              placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
          />
          {filter.search && (
            <button onClick={() => onChange({ ...filter, search: '' })}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Level filters */}
        <div className="flex flex-wrap gap-1.5 items-center">
          <span className="text-xs text-slate-500 mr-1">级别：</span>
          <button onClick={setAllLevels} className="text-xs px-2 py-0.5 rounded border border-slate-600 text-slate-400 hover:border-slate-400 hover:text-white transition-colors">全选</button>
          <button onClick={clearAllLevels} className="text-xs px-2 py-0.5 rounded border border-slate-600 text-slate-400 hover:border-slate-400 hover:text-white transition-colors">清空</button>
          {ALL_LEVELS.map((level) => (
            <button
              key={level}
              data-active={filter.levels.has(level)}
              onClick={() => toggleLevel(level)}
              className={`text-xs px-2 py-0.5 rounded border font-mono font-bold transition-colors
                ${LEVEL_COLORS[level]}
                ${filter.levels.has(level) ? 'opacity-100' : 'opacity-40'}`}
            >
              {level}
            </button>
          ))}
        </div>

        {/* Stack toggle */}
        <label className="flex items-center gap-1.5 cursor-pointer">
          <div
            className={`w-8 h-4 rounded-full transition-colors relative ${filter.showStackTrace ? 'bg-blue-500' : 'bg-slate-600'}`}
            onClick={() => onChange({ ...filter, showStackTrace: !filter.showStackTrace })}
          >
            <span className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${filter.showStackTrace ? 'left-4' : 'left-0.5'}`} />
          </div>
          <span className="text-xs text-slate-400">含堆栈</span>
        </label>

        {/* Stats */}
        <span className="text-xs text-slate-500 ml-auto">
          {totalFiltered === totalAll
            ? `共 ${totalAll} 条`
            : <><span className="text-white font-semibold">{totalFiltered}</span> / {totalAll} 条</>
          }
        </span>

        {/* Actions */}
        <button onClick={onExport}
          className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-blue-500/20 text-blue-300 hover:bg-blue-500/30 border border-blue-500/30 transition-colors">
          <Download className="w-3 h-3" />
          导出
        </button>
        <button onClick={onReset}
          className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-slate-700 text-slate-400 hover:bg-slate-600 hover:text-white border border-slate-600 transition-colors">
          <RotateCcw className="w-3 h-3" />
          重新分析
        </button>
      </div>
    </div>
  );
}
