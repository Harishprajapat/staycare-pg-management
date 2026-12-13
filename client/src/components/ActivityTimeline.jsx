import { Clock, UserCheck } from 'lucide-react';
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
    <div className="relative pl-5 space-y-4 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
      {logs.map((log, index) => (
        <div key={log._id || index} className="relative">
          <span
            className={`absolute -left-[18px] top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-white ${
              log.newStatus === 'Resolved' || log.newStatus === 'Closed'
                ? 'bg-emerald-600'
                : log.newStatus === 'In Progress'
                ? 'bg-amber-500'
                : 'bg-slate-400'
            }`}
          />

          <div className="bg-white border border-slate-200/90 rounded-lg p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-900">{log.action}</span>
                {log.newStatus && <StatusBadge status={log.newStatus} />}
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                <Clock className="w-3 h-3" />
                {formatDateTime(log.timestamp)}
              </span>
            </div>

            {log.remarks && (
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{log.remarks}</p>
            )}

            <div className="flex items-center gap-1.5 mt-2 text-[11px] text-slate-400">
              <UserCheck className="w-3 h-3" />
              <span>
                {log.performedByName} ({log.performedByRole})
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
