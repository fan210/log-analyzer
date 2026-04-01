import { useState } from 'react';
import { ChevronDown, ChevronRight, Copy, Check } from 'lucide-react';
import type { LogEntry, LogLevel } from '../types/log';

interface LogTableProps {
  entries: LogEntry[];
  highlightSearch: string;
}

const LEVEL_STYLE: Record<LogLevel, string> = {
  FATAL: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
  ERROR: 'bg-red-500/20 text-red-300 border-red-500/40',
  WARN: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40',
  INFO: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
  DEBUG: 'bg-slate-500/20 text-slate-400 border-slate-500/40',
  TRACE: 'bg-slate-600/20 text-slate-500 border-slate-600/40',
  UNKNOWN: 'bg-slate-600/20 text-slate-500 border-slate-600/40',
};

const ROW_HIGHLIGHT: Record<LogLevel, string> = {
  FATAL: 'highlight-fatal',
  ERROR: 'highlight-error',
  WARN: 'highlight-warn',
  INFO: 'highlight-info',
  DEBUG: 'highlight-debug',
  TRACE: 'highlight-debug',
  UNKNOWN: '',
};

function highlightText(text: string, search: string) {
  if (!search) return text;
  const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === search.toLowerCase()
          ? <mark key={i} className="bg-yellow-400/40 text-yellow-200 rounded px-0.5">{part}</mark>
          : part
      )}
    </>
  );
}

function LogRow({ entry, search }: { entry: LogEntry; search: string }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const hasStack = entry.stackTrace && entry.stackTrace.length > 0;

  const handleCopy = async () => {
    const full = [entry.raw, ...(entry.stackTrace ?? [])].join('\n');
    await navigator.clipboard.writeText(full);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className={`log-line border-b border-slate-700/50 group ${ROW_HIGHLIGHT[entry.level]}`}>
      <div
        className="flex items-start gap-2 px-3 py-2 hover:bg-slate-700/30 transition-colors cursor-pointer"
        onClick={() => hasStack && setExpanded(!expanded)}
      >
        {/* Line number */}
        <span className="text-slate-600 text-xs w-10 flex-shrink-0 text-right pt-0.5 select-none">
          {entry.lineNumber}
        </span>

        {/* Expand toggle */}
        <span className="w-4 flex-shrink-0 pt-0.5">
          {hasStack && (
            expanded
              ? <ChevronDown className="w-3 h-3 text-slate-400" />
              : <ChevronRight className="w-3 h-3 text-slate-400" />
          )}
        </span>

        {/* Level badge */}
        <span className={`flex-shrink-0 text-xs px-1.5 py-0.5 rounded border font-mono font-bold ${LEVEL_STYLE[entry.level]}`}>
          {entry.level}
        </span>

        {/* Timestamp */}
        {entry.timestamp && (
          <span className="text-slate-500 text-xs flex-shrink-0 pt-0.5 hidden sm:block">
            {entry.timestamp.replace('T', ' ').slice(0, 23)}
          </span>
        )}

        {/* Logger */}
        {entry.logger && (
          <span className="text-slate-500 text-xs flex-shrink-0 pt-0.5 max-w-[140px] truncate hidden md:block" title={entry.logger}>
            {entry.logger.includes('.') ? entry.logger.split('.').pop() : entry.logger}
          </span>
        )}

        {/* Message */}
        <span className="flex-1 text-slate-200 text-xs min-w-0 break-all">
          {highlightText(entry.message, search)}
          {entry.exceptionType && (
            <span className="ml-2 text-xs px-1 rounded bg-orange-500/20 text-orange-300 font-mono">{entry.exceptionType}</span>
          )}
        </span>

        {/* Copy button */}
        <button
          onClick={(e) => { e.stopPropagation(); handleCopy(); }}
          className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
          title="复制日志行"
        >
          {copied
            ? <Check className="w-3 h-3 text-green-400" />
            : <Copy className="w-3 h-3 text-slate-400 hover:text-white" />
          }
        </button>
      </div>

      {/* Stack Trace */}
      {expanded && hasStack && (
        <div className="mx-3 mb-2 ml-16 bg-slate-900/60 border border-slate-700 rounded-lg p-3 overflow-x-auto">
          {entry.stackTrace!.map((line, i) => (
            <div key={i} className={`text-xs font-mono ${
              line.includes('Caused by:') ? 'text-orange-300 font-semibold'
              : line.trim().startsWith('at ') ? 'text-slate-400'
              : line.includes('Exception') || line.includes('Error') ? 'text-red-300 font-semibold'
              : 'text-slate-500'
            }`}>
              {line}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function LogTable({ entries, highlightSearch }: LogTableProps) {
  const PAGE_SIZE = 100;
  const [page, setPage] = useState(0);
  const totalPages = Math.ceil(entries.length / PAGE_SIZE);
  const pageEntries = entries.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  if (entries.length === 0) {
    return (
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-12 text-center">
        <p className="text-slate-500">没有匹配的日志条目</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 bg-slate-900/50 border-b border-slate-700 text-xs text-slate-500 font-medium">
        <span className="w-10 text-right">#</span>
        <span className="w-4" />
        <span className="w-14">级别</span>
        <span className="hidden sm:block w-40">时间戳</span>
        <span className="hidden md:block w-32">模块</span>
        <span className="flex-1">消息</span>
      </div>

      {/* Rows */}
      <div>
        {pageEntries.map((entry) => (
          <LogRow key={entry.id} entry={entry} search={highlightSearch} />
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-700 bg-slate-900/30">
          <span className="text-xs text-slate-500">
            显示 {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, entries.length)} / {entries.length} 条
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(Math.max(0, page - 1))}
              disabled={page === 0}
              className="px-3 py-1 text-xs rounded bg-slate-700 text-slate-300 hover:bg-slate-600 disabled:opacity-40"
            >
              上一页
            </button>
            <span className="px-2 py-1 text-xs text-slate-400">
              {page + 1} / {totalPages}
            </span>
            <button
              onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
              disabled={page >= totalPages - 1}
              className="px-3 py-1 text-xs rounded bg-slate-700 text-slate-300 hover:bg-slate-600 disabled:opacity-40"
            >
              下一页
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
