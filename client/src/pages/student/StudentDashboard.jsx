import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Clock,
  Wrench,
  CheckCircle2,
  PlusCircle,
  ArrowRight,
  Building2,
} from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import { studentNavItems } from './studentNav';
import { StatusBadge, PriorityBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../api/axios';
import { formatDateTime } from '../../utils/constants';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { lastUpdateTick } = useSocket();
  const [stats, setStats] = useState({ total: 0, pending: 0, inProgress: 0, resolved: 0 });
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const { data } = await api.get('/complaints/my');
      setStats(data.stats);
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

  const cards = [
    {
      label: 'Total Submitted',
      value: stats.total,
      icon: ClipboardList,
      color: 'text-indigo-600 bg-indigo-50',
    },
    {
      label: 'Pending Review',
      value: stats.pending,
      icon: Clock,
      color: 'text-amber-600 bg-amber-50',
    },
    {
      label: 'In Progress',
      value: stats.inProgress,
      icon: Wrench,
      color: 'text-blue-600 bg-blue-50',
    },
    {
      label: 'Resolved',
      value: stats.resolved,
      icon: CheckCircle2,
      color: 'text-emerald-600 bg-emerald-50',
    },
  ];

  return (
    <DashboardLayout navItems={studentNavItems} title="Student Dashboard">
      {/* Welcome Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Welcome back, {user?.name}</h2>
          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-sm text-slate-600">
            <Building2 className="w-4 h-4 text-indigo-600" />
            <span>{user?.propertyId?.name || 'StayCare PG'}</span>
            <span className="text-slate-300">•</span>
            <span>{user?.building || 'Main'}</span>
            <span className="text-slate-300">•</span>
            <span className="font-medium text-slate-800">Room {user?.roomNumber || 'N/A'}</span>
          </div>
        </div>
        <Link
          to="/student/submit"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-colors shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Submit New Complaint</span>
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  {card.label}
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-1.5">
                  {loading ? '—' : card.value}
                </p>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${card.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Complaint Activity */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Recent Complaint Activity</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Live status updates on your maintenance requests
            </p>
          </div>
          <Link
            to="/student/complaints"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading your complaints...</div>
        ) : recentComplaints.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-600 mb-3">
              You haven&apos;t submitted any maintenance complaints yet.
            </p>
            <Link
              to="/student/submit"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
            >
              <PlusCircle className="w-4 h-4" /> Submit your first complaint
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentComplaints.map((c) => (
              <Link
                key={c._id}
                to={`/student/complaints/${c._id}`}
                className="block px-6 py-4 hover:bg-slate-50/80 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-indigo-600">
                        {c.complaintId}
                      </span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs font-medium text-slate-600">{c.category}</span>
                      <PriorityBadge priority={c.priority} />
                    </div>
                    <p className="text-sm font-semibold text-slate-900 mt-1 truncate">{c.title}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Submitted {formatDateTime(c.createdAt)}
                      {c.assignedPerson?.name ? ` • Assigned to ${c.assignedPerson.name}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusBadge status={c.currentStatus} />
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
