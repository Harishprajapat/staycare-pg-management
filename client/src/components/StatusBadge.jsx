import { STATUS_STYLES, PRIORITY_STYLES } from '../utils/constants';

const STATUS_DOTS = {
  Submitted: 'bg-slate-400',
  Acknowledged: 'bg-sky-500',
  Assigned: 'bg-blue-600',
  'In Progress': 'bg-amber-500',
  'On Hold': 'bg-orange-500',
  Resolved: 'bg-emerald-600',
  Closed: 'bg-teal-600',
};

export const StatusBadge = ({ status }) => {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  const dot = STATUS_DOTS[status] || 'bg-slate-400';
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium border ${style}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {status}
    </span>
  );
};

export const PriorityBadge = ({ priority }) => {
  const style = PRIORITY_STYLES[priority] || 'bg-slate-100 text-slate-600 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${style}`}
    >
      {priority}
    </span>
  );
};
