import { useState, useMemo, useCallback } from 'react';
import { LogInput } from './components/LogInput';
import { StatsBar } from './components/StatsBar';
import { Charts } from './components/Charts';
import { FilterBar } from './components/FilterBar';
import { LogTable } from './components/LogTable';
import { parseLogText, computeStats } from './utils/logParser';
import type { LogEntry, FilterState, LogLevel } from './types/log';

const ALL_LEVELS = new Set<LogLevel>(['FATAL', 'ERROR', 'WARN', 'INFO', 'DEBUG', 'TRACE', 'UNKNOWN']);

function App() {
  const [entries, setEntries] = useState<LogEntry[] | null>(null);
  const [filename, setFilename] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);
  const [filter, setFilter] = useState<FilterState>({
    levels: new Set(ALL_LEVELS),
    search: '',
    showStackTrace: true,
  });

  const handleSubmit = useCallback((text: string, fname?: string) => {
    setIsLoading(true);
    // Use setTimeout to let loading state render
    setTimeout(() => {
      const parsed = parseLogText(text);
      setEntries(parsed);
      setFilename(fname);
      setIsLoading(false);
      // Default: show ERROR and above highlighted
      setFilter({
        levels: new Set(ALL_LEVELS),
        search: '',
        showStackTrace: true,
      });
    }, 50);
  }, []);

  const handleReset = useCallback(() => {
    setEntries(null);
    setFilename(undefined);
  }, []);

  const stats = useMemo(() => {
    if (!entries) return null;
    return computeStats(entries);
  }, [entries]);

  const filteredEntries = useMemo(() => {
    if (!entries) return [];
    return entries.filter((e) => {
      if (!filter.levels.has(e.level)) return false;
      if (!filter.showStackTrace && e.stackTrace?.length) return false;
      if (filter.search) {
        const q = filter.search.toLowerCase();
        const inMessage = e.message.toLowerCase().includes(q);
        const inStack = e.stackTrace?.some((s) => s.toLowerCase().includes(q));
        const inLogger = e.logger?.toLowerCase().includes(q);
        if (!inMessage && !inStack && !inLogger) return false;
      }
      return true;
    });
  }, [entries, filter]);

  const handleExport = useCallback(() => {
    if (!filteredEntries.length) return;
    const lines = filteredEntries.flatMap((e) => [e.raw, ...(e.stackTrace ?? [])]);
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `filtered-log-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }, [filteredEntries]);

  if (!entries) {
    return <LogInput onSubmit={handleSubmit} isLoading={isLoading} />;
  }

  return (
    <div className="min-h-screen bg-slate-900 p-4">
      {/* Top bar */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-7 h-7 rounded-lg bg-red-500/20 border border-red-500/30 flex items-center justify-center text-sm">
          🔍
        </div>
        <h1 className="text-lg font-bold text-white">日志错误分析工具</h1>
        {stats?.timeRange && (
          <span className="text-xs text-slate-500 ml-2 hidden sm:block">
            时间范围：{stats.timeRange.start.slice(0, 19)} ~ {stats.timeRange.end.slice(0, 19)}
          </span>
        )}
      </div>

      {/* Stats */}
      {stats && <StatsBar stats={stats} />}

      {/* Charts */}
      {stats && <Charts stats={stats} />}

      {/* Filter */}
      <FilterBar
        filter={filter}
        onChange={setFilter}
        totalFiltered={filteredEntries.length}
        totalAll={entries.length}
        filename={filename}
        onReset={handleReset}
        onExport={handleExport}
      />

      {/* Log Table */}
      <LogTable entries={filteredEntries} highlightSearch={filter.search} />
    </div>
  );
}

export default App;
