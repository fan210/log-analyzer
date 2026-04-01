import type { LogEntry, LogLevel, LogStats } from '../types/log';

// 多种日志格式正则
const PATTERNS = {
  // Java/Log4j: 2024-01-15 10:23:45,123 ERROR com.example.App [main] - message
  log4j: /^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}[,.]?\d*)\s+(FATAL|ERROR|WARN|WARNING|INFO|DEBUG|TRACE)\s+(\S+)\s+\[([^\]]+)\]\s*[-:]?\s*(.+)/i,
  // Logback/Spring Boot: 2024-01-15 10:23:45.123  ERROR 12345 --- [main] com.example.App : message
  logback: /^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}\.\d*)\s+(FATAL|ERROR|WARN|INFO|DEBUG|TRACE)\s+\d+\s+---\s+\[([^\]]+)\]\s+(\S+)\s+:\s*(.+)/i,
  // Python: 2024-01-15 10:23:45,123 - module - ERROR - message
  python: /^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}[,.]?\d*)\s+-\s+(\S+)\s+-\s+(FATAL|ERROR|WARN|WARNING|INFO|DEBUG)\s+-\s*(.+)/i,
  // Simple: [2024-01-15 10:23:45] [ERROR] message
  bracketed: /^\[(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}[,.]?\d*)\]\s*\[(FATAL|ERROR|WARN|WARNING|INFO|DEBUG|TRACE)\]\s*(.+)/i,
  // ISO: 2024-01-15T10:23:45.123Z ERROR message
  iso: /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)\s+(FATAL|ERROR|WARN|WARNING|INFO|DEBUG|TRACE)\s+(.*)/i,
  // Nginx/Apache: 127.0.0.1 - - [15/Jan/2024:10:23:45 +0000] "GET /path HTTP/1.1" 500 ...
  nginx: /^(\S+)\s+\S+\s+\S+\s+\[([^\]]+)\]\s+"([^"]+)"\s+(\d+)\s+.*/,
  // Level only: ERROR message / [ERROR] message
  levelOnly: /^(?:\[)?(FATAL|ERROR|WARN|WARNING|INFO|DEBUG|TRACE)(?:\])?\s*:?\s+(.+)/i,
  // Exception lines
  exception: /^([\w$.]+(?:Exception|Error|Throwable|Fault)[:：]\s*.*)$/,
  // Stack trace lines
  stackLine: /^\s+at\s+[\w$.]+\(.*\)/,
  javaException: /^(Caused by:\s+)?([\w$.]+(?:Exception|Error|Throwable|Fault))/,
};

function detectLevel(text: string): LogLevel {
  const upper = text.toUpperCase();
  if (upper.includes('FATAL')) return 'FATAL';
  if (upper.includes(' ERROR') || upper.includes('[ERROR') || upper.startsWith('ERROR')) return 'ERROR';
  if (upper.includes(' WARN') || upper.includes('[WARN') || upper.startsWith('WARN')) return 'WARN';
  if (upper.includes(' INFO') || upper.includes('[INFO') || upper.startsWith('INFO')) return 'INFO';
  if (upper.includes(' DEBUG') || upper.includes('[DEBUG') || upper.startsWith('DEBUG')) return 'DEBUG';
  if (upper.includes(' TRACE') || upper.includes('[TRACE') || upper.startsWith('TRACE')) return 'TRACE';
  // HTTP error status
  const httpMatch = text.match(/"\s+(5\d{2})\s+/);
  if (httpMatch) return 'ERROR';
  const httpWarn = text.match(/"\s+(4\d{2})\s+/);
  if (httpWarn) return 'WARN';
  return 'UNKNOWN';
}

function normalizeLevel(raw: string): LogLevel {
  const up = raw.toUpperCase();
  if (up === 'WARNING') return 'WARN';
  if (['FATAL', 'ERROR', 'WARN', 'INFO', 'DEBUG', 'TRACE'].includes(up)) return up as LogLevel;
  return 'UNKNOWN';
}

function extractExceptionType(line: string): string | undefined {
  const m = line.match(/([\w$.]+(?:Exception|Error|Throwable|Fault))(?::\s*(.*))?$/);
  return m ? m[1] : undefined;
}

export function parseLogText(text: string): LogEntry[] {
  const lines = text.split('\n');
  const entries: LogEntry[] = [];
  let currentEntry: LogEntry | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Stack trace continuation
    if (currentEntry && (PATTERNS.stackLine.test(line) || /^\s+(at |Caused by:|\.{3}\s*\d+ more)/.test(line))) {
      if (!currentEntry.stackTrace) currentEntry.stackTrace = [];
      currentEntry.stackTrace.push(line);
      if (!currentEntry.exceptionType) {
        currentEntry.exceptionType = extractExceptionType(line) || undefined;
      }
      continue;
    }

    // Exception header continuation
    if (currentEntry && PATTERNS.javaException.test(trimmed)) {
      if (!currentEntry.stackTrace) currentEntry.stackTrace = [];
      currentEntry.stackTrace.push(line);
      if (!currentEntry.exceptionType) {
        currentEntry.exceptionType = extractExceptionType(trimmed);
      }
      continue;
    }

    // Try to parse as new entry
    let matched = false;

    // Try log4j
    let m = line.match(PATTERNS.log4j);
    if (m) {
      if (currentEntry) entries.push(currentEntry);
      currentEntry = {
        id: `line-${i}`,
        lineNumber: i + 1,
        raw: line,
        level: normalizeLevel(m[2]),
        timestamp: m[1],
        logger: m[3],
        thread: m[4],
        message: m[5],
        exceptionType: extractExceptionType(m[5]),
      };
      matched = true;
    }

    // Try logback
    if (!matched) {
      m = line.match(PATTERNS.logback);
      if (m) {
        if (currentEntry) entries.push(currentEntry);
        currentEntry = {
          id: `line-${i}`,
          lineNumber: i + 1,
          raw: line,
          level: normalizeLevel(m[2]),
          timestamp: m[1],
          thread: m[3],
          logger: m[4],
          message: m[5],
        };
        matched = true;
      }
    }

    // Try python
    if (!matched) {
      m = line.match(PATTERNS.python);
      if (m) {
        if (currentEntry) entries.push(currentEntry);
        currentEntry = {
          id: `line-${i}`,
          lineNumber: i + 1,
          raw: line,
          level: normalizeLevel(m[3]),
          timestamp: m[1],
          logger: m[2],
          message: m[4],
        };
        matched = true;
      }
    }

    // Try bracketed
    if (!matched) {
      m = line.match(PATTERNS.bracketed);
      if (m) {
        if (currentEntry) entries.push(currentEntry);
        currentEntry = {
          id: `line-${i}`,
          lineNumber: i + 1,
          raw: line,
          level: normalizeLevel(m[2]),
          timestamp: m[1],
          message: m[3],
        };
        matched = true;
      }
    }

    // Try ISO
    if (!matched) {
      m = line.match(PATTERNS.iso);
      if (m) {
        if (currentEntry) entries.push(currentEntry);
        currentEntry = {
          id: `line-${i}`,
          lineNumber: i + 1,
          raw: line,
          level: normalizeLevel(m[2]),
          timestamp: m[1],
          message: m[3],
        };
        matched = true;
      }
    }

    // Try level only
    if (!matched) {
      m = line.match(PATTERNS.levelOnly);
      if (m) {
        if (currentEntry) entries.push(currentEntry);
        currentEntry = {
          id: `line-${i}`,
          lineNumber: i + 1,
          raw: line,
          level: normalizeLevel(m[1]),
          message: m[2],
        };
        matched = true;
      }
    }

    // Fallback: detect level by keywords
    if (!matched) {
      const level = detectLevel(line);
      if (currentEntry && level === 'UNKNOWN') {
        // Append to current entry as multi-line message
        currentEntry.message += '\n' + trimmed;
      } else {
        if (currentEntry) entries.push(currentEntry);
        currentEntry = {
          id: `line-${i}`,
          lineNumber: i + 1,
          raw: line,
          level,
          message: trimmed,
        };
      }
    }
  }

  if (currentEntry) entries.push(currentEntry);

  return entries;
}

export function computeStats(entries: LogEntry[]): LogStats {
  const byLevel: Record<LogLevel, number> = {
    FATAL: 0, ERROR: 0, WARN: 0, INFO: 0, DEBUG: 0, TRACE: 0, UNKNOWN: 0,
  };

  const errorMessages: Map<string, number> = new Map();
  const exceptionTypes: Map<string, number> = new Map();
  const timestamps: string[] = [];

  for (const e of entries) {
    byLevel[e.level] = (byLevel[e.level] || 0) + 1;

    if (e.level === 'ERROR' || e.level === 'FATAL') {
      const key = e.message.slice(0, 80);
      errorMessages.set(key, (errorMessages.get(key) || 0) + 1);
    }

    if (e.exceptionType) {
      exceptionTypes.set(e.exceptionType, (exceptionTypes.get(e.exceptionType) || 0) + 1);
    }

    if (e.timestamp) timestamps.push(e.timestamp);
  }

  const topErrors = Array.from(errorMessages.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([message, count]) => ({ message, count }));

  const topExceptions = Array.from(exceptionTypes.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([type, count]) => ({ type, count }));

  const timeRange = timestamps.length > 0
    ? { start: timestamps[0], end: timestamps[timestamps.length - 1] }
    : undefined;

  return {
    total: entries.length,
    byLevel,
    topErrors,
    topExceptions,
    timeRange,
  };
}
