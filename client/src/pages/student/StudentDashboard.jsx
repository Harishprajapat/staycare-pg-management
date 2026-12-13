import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ArrowRight } from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import { studentNavItems } from './studentNav';
import { StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../api/axios';
import { formatDateOnly } from '../../utils/constants';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { lastUpdateTick } = useSocket();
  const [stats, setStats] = useState({ pending: 0, inProgress: 0, resolved: 0 });
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const { data } = await api.get('/complaints/my');
      setStats(data.stats || { pending: 0, inProgress: 0, resolved: 0 });
      setRecentComplaints((data.complaints || []).slice(0, 5));
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, lastUpdateTick]);

  const statItems = [
    { label: 'Pending', value: stats.pending, hint: 'Awaiting review or assignment' },
    { label: 'In Progress', value: stats.inProgress, hint: 'Work currently underway' },
    { label: 'Resolved', value: stats.resolved, hint: 'Completed requests' },
  ];

  return (
    <DashboardLayout
      navItems={studentNavItems}
      title="Home"
      headerActions={
        <Link
          to="/student/submit"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Submit Complaint</span>
        </Link>
      }
    >
      {/* Welcome & Residence Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Welcome back, {user?.name}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            {user?.propertyId?.name || 'StayCare PG'} · {user?.building || 'Main'} · Room{' '}
            <span className="font-medium text-slate-700">{user?.roomNumber || 'N/A'}</span>
          </p>
        </div>

        <Link
          to="/student/submit"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition-colors shrink-0 sm:hidden"
        >
          <Plus className="w-4 h-4" />
          <span>Submit Complaint</span>
        </Link>
      </div>

      {/* 3 Essential Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {statItems.map((item) => (
          <div
            key={item.label}
            className="bg-white border border-slate-200 rounded-lg p-5"
          >
            <p className="text-xs font-medium text-slate-500">{item.label}</p>
            <p className="text-2xl font-semibold text-slate-900 mt-1.5 tabular-nums">
              {loading ? '—' : item.value}
            </p>
            <p className="text-xs text-slate-400 mt-1">{item.hint}</p>
          </div>
        ))}
      </div>

      {/* Recent Complaints */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">Recent Complaints</h3>
          <Link
            to="/student/complaints"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading your complaints...</div>
        ) : recentComplaints.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-600 mb-3">
              You haven&apos;t submitted any maintenance requests yet.
            </p>
            <Link
              to="/student/submit"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
            >
              <Plus className="w-3.5 h-3.5" /> Submit your first complaint
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  <th className="py-2.5 px-5">Complaint ID</th>
                  <th className="py-2.5 px-4">Issue</th>
                  <th className="py-2.5 px-4">Submitted</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentComplaints.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-5 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                      {c.complaintId}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <p className="text-sm font-medium text-slate-900 truncate">{c.title}</p>
                      <p className="text-xs text-slate-500">{c.category}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateOnly(c.createdAt)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusBadge status={c.currentStatus} />
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <Link
                        to={`/student/complaints/${c._id}`}
                        className="text-xs font-medium text-slate-700 hover:text-slate-900"
                      >
                        View details →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
