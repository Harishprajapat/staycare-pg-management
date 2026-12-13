import { Clock, UserCheck, ArrowRight } from 'lucide-react';
import { formatDateTime } from '../utils/constants';
import { StatusBadge } from './StatusBadge';

export default function ActivityTimeline({ logs = [] }) {
  if (!logs || logs.length === 0) {
    return (
      <div className="text-sm text-slate-500 py-6 text-center">
        No activity history recorded yet.
      </div>
    );
  }

  return (
    <div className="relative pl-6 space-y-6 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
      {logs.map((log, index) => (
        <div key={log._id || index} className="relative">
          <span
            className={`absolute -left-[22px] top-1 w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm ${
              log.newStatus === 'Resolved' || log.newStatus === 'Closed'
                ? 'bg-emerald-500'
                : log.newStatus === 'In Progress'
                ? 'bg-amber-500'
                : 'bg-indigo-600'
            }`}
          />

          <div className="bg-slate-50/80 border border-slate-200/80 rounded-lg p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900">{log.action}</span>
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Clock className="w-3.5 h-3.5" />
                {formatDateTime(log.timestamp)}
              </span>
            </div>

            {(log.previousStatus || log.newStatus) && (
              <div className="flex flex-wrap items-center gap-2 mt-2">
                {log.previousStatus && <StatusBadge status={log.previousStatus} />}
                {log.previousStatus && log.newStatus && (
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                )}
                {log.newStatus && <StatusBadge status={log.newStatus} />}
              </div>
            )}

            {log.remarks && (
              <p className="text-sm text-slate-700 mt-2 leading-relaxed">{log.remarks}</p>
            )}

            <div className="flex items-center gap-1.5 mt-2.5 text-xs text-slate-500">
              <UserCheck className="w-3.5 h-3.5 text-slate-400" />
              <span>
                {log.performedByName}{' '}
                <span className="capitalize text-slate-400">({log.performedByRole})</span>
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
