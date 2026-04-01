import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import type { LogStats } from '../types/log';
import type { TooltipProps } from 'recharts';

interface ChartsProps {
  stats: LogStats;
}

const COLORS: Record<string, string> = {
  FATAL: '#a855f7',
  ERROR: '#ef4444',
  WARN: '#f59e0b',
  INFO: '#3b82f6',
  DEBUG: '#64748b',
  TRACE: '#475569',
  UNKNOWN: '#334155',
};

export function Charts({ stats }: ChartsProps) {
  const pieData = Object.entries(stats.byLevel)
    .filter(([, count]) => count > 0)
    .map(([level, count]) => ({ name: level, value: count, color: COLORS[level] ?? '#475569' }));

  const errorBarData = stats.topErrors.slice(0, 8).map((e) => ({
    name: e.message.length > 30 ? e.message.slice(0, 30) + '…' : e.message,
    full: e.message,
    count: e.count,
  }));

  const exceptionBarData = stats.topExceptions.slice(0, 8).map((e) => ({
    name: e.type.includes('.') ? e.type.split('.').pop()! : e.type,
    full: e.type,
    count: e.count,
  }));

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
      {/* Pie Chart */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-slate-300 mb-3">日志级别分布</h3>
        <ResponsiveContainer width="100%" height={160}>
          <PieChart>
            <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={65}
              dataKey="value" paddingAngle={2}>
              {pieData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
              labelStyle={{ color: '#94a3b8' }}
              itemStyle={{ color: '#e2e8f0' }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="flex flex-wrap gap-2 mt-2">
          {pieData.map((d) => (
            <div key={d.name} className="flex items-center gap-1 text-xs text-slate-400">
              <span className="w-2 h-2 rounded-full" style={{ background: d.color }} />
              {d.name} ({d.value})
            </div>
          ))}
        </div>
      </div>

      {/* Top Errors */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-slate-300 mb-3">高频错误 Top 8</h3>
        {errorBarData.length === 0 ? (
          <p className="text-slate-600 text-sm text-center mt-8">无错误日志</p>
        ) : (
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={errorBarData} layout="vertical" margin={{ left: 0, right: 10 }}>
              <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} />
              <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                labelStyle={{ color: '#94a3b8' }}
                itemStyle={{ color: '#e2e8f0' }}
                formatter={(val) => [String(val), '出现次数']}
                labelFormatter={(_, payload) => (payload as TooltipProps<string, string>['payload'])?.[0]?.payload?.full ?? ''}
              />
              <Bar dataKey="count" fill="#ef4444" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Top Exceptions */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-slate-300 mb-3">异常类型 Top 8</h3>
        {exceptionBarData.length === 0 ? (
          <p className="text-slate-600 text-sm text-center mt-8">未检测到异常类型</p>
        ) : (
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={exceptionBarData} layout="vertical" margin={{ left: 0, right: 10 }}>
              <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} />
              <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                labelStyle={{ color: '#94a3b8' }}
                itemStyle={{ color: '#e2e8f0' }}
                formatter={(val) => [String(val), '出现次数']}
                labelFormatter={(_, payload) => (payload as TooltipProps<string, string>['payload'])?.[0]?.payload?.full ?? ''}
              />
              <Bar dataKey="count" fill="#a855f7" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
