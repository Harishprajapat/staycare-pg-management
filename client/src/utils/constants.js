export const COMPLAINT_CATEGORIES = [
  'Electrical Issues',
  'Plumbing Issues',
  'Fan / AC Issues',
  'Furniture Issues',
  'Water Issues',
  'Cleaning / Housekeeping',
  'Wi-Fi / Internet',
  'Other',
];

export const COMPLAINT_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export const COMPLAINT_STATUSES = [
  'Submitted',
  'Acknowledged',
  'Assigned',
  'In Progress',
  'On Hold',
  'Resolved',
  'Closed',
];

export const STATUS_STYLES = {
  Submitted: 'bg-slate-100 text-slate-700 border-slate-200',
  Acknowledged: 'bg-blue-50 text-blue-700 border-blue-200',
  Assigned: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'In Progress': 'bg-amber-50 text-amber-700 border-amber-200',
  'On Hold': 'bg-orange-50 text-orange-700 border-orange-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Closed: 'bg-teal-50 text-teal-800 border-teal-200',
};

export const PRIORITY_STYLES = {
  Low: 'bg-slate-100 text-slate-600 border-slate-200',
  Medium: 'bg-sky-50 text-sky-700 border-sky-200',
  High: 'bg-orange-50 text-orange-700 border-orange-200',
  Urgent: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const formatDateTime = (dateString) => {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatDateOnly = (dateString) => {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};
