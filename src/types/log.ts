export type LogLevel = 'FATAL' | 'ERROR' | 'WARN' | 'INFO' | 'DEBUG' | 'TRACE' | 'UNKNOWN';

export interface LogEntry {
  id: string;
  lineNumber: number;
  raw: string;
  level: LogLevel;
  timestamp?: string;
  logger?: string;
  thread?: string;
  message: string;
  stackTrace?: string[];
  exceptionType?: string;
  source?: string; // file:line
}

export interface LogStats {
  total: number;
  byLevel: Record<LogLevel, number>;
  topErrors: Array<{ message: string; count: number }>;
  topExceptions: Array<{ type: string; count: number }>;
  timeRange?: { start: string; end: string };
}

export interface FilterState {
  levels: Set<LogLevel>;
  search: string;
  showStackTrace: boolean;
  timeFrom?: string;
  timeTo?: string;
}
