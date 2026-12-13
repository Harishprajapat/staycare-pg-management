import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, PlusCircle, ArrowRight, UserCheck, MessageSquare } from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import { studentNavItems } from './studentNav';
import { StatusBadge, PriorityBadge } from '../../components/StatusBadge';
import { useSocket } from '../../context/SocketContext';
import api from '../../api/axios';
import { COMPLAINT_STATUSES, COMPLAINT_CATEGORIES, formatDateTime } from '../../utils/constants';

export default function MyComplaintsPage() {
  const { lastUpdateTick } = useSocket();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [category, setCategory] = useState('All');

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/complaints/my', {
        params: { search, status, category },
      });
      setComplaints(data.complaints || []);
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, [search, status, category]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints, lastUpdateTick]);

  return (
    <DashboardLayout navItems={studentNavItems} title="My Complaints">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID or title..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="All">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="All">All Categories</option>
            {COMPLAINT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <Link
          to="/student/submit"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>New Complaint</span>
        </Link>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
          Loading complaints...
        </div>
      ) : complaints.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <p className="text-sm text-slate-600">No complaints match your current filters.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {complaints.map((c) => (
            <Link
              key={c._id}
              to={`/student/complaints/${c._id}`}
              className="block bg-white border border-slate-200 rounded-xl p-5 hover:border-indigo-300 hover:shadow-sm transition-all"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                      {c.complaintId}
                    </span>
                    <span className="text-xs font-medium text-slate-500">{c.category}</span>
                    <PriorityBadge priority={c.priority} />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{c.title}</h3>
                  <p className="text-xs text-slate-500">
                    Submitted: {formatDateTime(c.createdAt)}
                    {c.workStartedAt && ` • Started: ${formatDateTime(c.workStartedAt)}`}
                    {c.workCompletedAt && ` • Completed: ${formatDateTime(c.workCompletedAt)}`}
                  </p>

                  {c.assignedPerson?.name && (
                    <div className="inline-flex items-center gap-1.5 text-xs text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md mr-2">
                      <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Assigned: {c.assignedPerson.name}</span>
                    </div>
                  )}

                  {c.latestManagementRemark && (
                    <div className="flex items-start gap-1.5 text-xs text-slate-600 mt-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                      <MessageSquare className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{c.latestManagementRemark}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0 self-start lg:self-center">
                  <StatusBadge status={c.currentStatus} />
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
                    Track <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
