import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, RotateCcw } from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import { managementNavItems } from './managementNav';
import { StatusBadge, PriorityBadge } from '../../components/StatusBadge';
import { useSocket } from '../../context/SocketContext';
import api from '../../api/axios';
import {
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  formatDateOnly,
} from '../../utils/constants';

export default function ManageComplaintsPage() {
  const { lastUpdateTick } = useSocket();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [priority, setPriority] = useState('All');

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/management/complaints', {
        params: { search, status, priority },
      });
      setComplaints(data.complaints || []);
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, [search, status, priority]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints, lastUpdateTick]);

  const hasFilters = search || status !== 'All' || priority !== 'All';

  return (
    <DashboardLayout navItems={managementNavItems} title="Complaints">
      {/* Clean Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, student name, or room..."
              className="w-full pl-8 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
            />
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
          >
            <option value="All">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
          >
            <option value="All">All Priorities</option>
            {COMPLAINT_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        {hasFilters && (
          <button
            onClick={() => {
              setSearch('');
              setStatus('All');
              setPriority('All');
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        )}
      </div>

      {/* Complaints Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-5">Complaint ID</th>
                <th className="py-2.5 px-4">Student & Room</th>
                <th className="py-2.5 px-4">Issue</th>
                <th className="py-2.5 px-4">Priority</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Submitted</th>
                <th className="py-2.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-slate-500">
                    Loading complaints...
                  </td>
                </tr>
              ) : complaints.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-slate-500">
                    No complaints match your filters.
                  </td>
                </tr>
              ) : (
                complaints.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-5 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                      {c.complaintId}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="text-sm font-medium text-slate-900">
                        {c.studentId?.name || 'Resident'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {c.propertyId?.code} · Room {c.roomNumber}
                      </p>
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <p className="text-sm font-medium text-slate-900 truncate">{c.title}</p>
                      <p className="text-xs text-slate-500">{c.category}</p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <PriorityBadge priority={c.priority} />
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusBadge status={c.currentStatus} />
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateOnly(c.createdAt)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <Link
                        to={`/management/complaints/${c._id}`}
                        className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
                      >
                        Open
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
