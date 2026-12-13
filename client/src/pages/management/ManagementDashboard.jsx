import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Inbox,
  Clock,
  Wrench,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import DashboardLayout from '../../components/DashboardLayout';
import { managementNavItems } from './managementNav';
import { StatusBadge, PriorityBadge } from '../../components/StatusBadge';
import { useSocket } from '../../context/SocketContext';
import api from '../../api/axios';
import { formatDateTime } from '../../utils/constants';

export default function ManagementDashboard() {
  const { lastUpdateTick } = useSocket();
  const [properties, setProperties] = useState([]);
  const [selectedProperty, setSelectedProperty] = useState('All');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/properties')
      .then((res) => setProperties(res.data.properties || []))
      .catch(() => {});
  }, []);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await api.get('/management/dashboard', {
        params: { propertyId: selectedProperty },
      });
      setData(res.data);
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, [selectedProperty]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard, lastUpdateTick]);

  const stats = data?.stats || {};
  const resolutionRate =
    stats.totalComplaints > 0
      ? Math.round((stats.resolvedComplaints / stats.totalComplaints) * 100)
      : 0;

  const statCards = [
    { label: 'Total Complaints', value: stats.totalComplaints ?? 0, icon: ClipboardList, color: 'text-slate-700 bg-slate-100' },
    { label: 'New Complaints', value: stats.newComplaints ?? 0, icon: Inbox, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Pending', value: stats.pendingComplaints ?? 0, icon: Clock, color: 'text-amber-600 bg-amber-50' },
    { label: 'In Progress', value: stats.inProgressComplaints ?? 0, icon: Wrench, color: 'text-blue-600 bg-blue-50' },
    { label: 'Resolved', value: stats.resolvedComplaints ?? 0, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'High Priority', value: stats.highPriorityIssues ?? 0, icon: AlertTriangle, color: 'text-rose-600 bg-rose-50' },
  ];

  return (
    <DashboardLayout navItems={managementNavItems} title="Management Dashboard">
      {/* Top Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Operations & Maintenance Overview</h2>
          <p className="text-xs text-slate-500">
            Real-time complaint metrics across your authorized PG properties
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-600">Property:</label>
          <select
            value={selectedProperty}
            onChange={(e) => setSelectedProperty(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="All">All Authorized Properties</option>
            {properties.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 6 Analytics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs"
            >
              <div className="flex items-center justify-between mb-2">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${c.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-slate-900">{loading ? '—' : c.value}</p>
              <p className="text-xs font-medium text-slate-500 mt-0.5">{c.label}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Complaint Statistics Trend</h3>
              <p className="text-xs text-slate-500">Submitted vs Resolved (Last 6 months)</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-500">Resolution Rate</span>
              <p className="text-sm font-bold text-emerald-600">{resolutionRate}%</p>
            </div>
          </div>
          <div className="h-64">
            {data?.charts?.monthlyTrend?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.charts.monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="total" name="Total" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="resolved" name="Resolved" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No trend data available yet
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Category-Wise Complaints</h3>
              <p className="text-xs text-slate-500">Distribution across maintenance categories</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-500">Avg Resolution</span>
              <p className="text-sm font-bold text-indigo-600">
                {stats.avgResolutionHours ? `${stats.avgResolutionHours} hrs` : '—'}
              </p>
            </div>
          </div>
          <div className="h-64">
            {data?.charts?.categoryBreakdown?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.charts.categoryBreakdown}
                  layout="vertical"
                  margin={{ left: 25 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Complaints" fill="#2563eb" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No category data available yet
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Complaints + Latest Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Recent Complaints</h3>
            <Link
              to="/management/complaints"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              Manage all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {(data?.recentComplaints || []).length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">No complaints found.</div>
            ) : (
              data.recentComplaints.map((c) => (
                <Link
                  key={c._id}
                  to={`/management/complaints/${c._id}`}
                  className="block px-5 py-3.5 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-indigo-600">
                          {c.complaintId}
                        </span>
                        <span className="text-xs text-slate-500">
                          Room {c.roomNumber} • {c.studentId?.name}
                        </span>
                        <PriorityBadge priority={c.priority} />
                      </div>
                      <p className="text-sm font-medium text-slate-900 truncate mt-1">{c.title}</p>
                    </div>
                    <StatusBadge status={c.currentStatus} />
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-semibold text-slate-900">Latest Maintenance Activities</h3>
          </div>
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {(data?.recentActivities || []).length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">No activities yet.</div>
            ) : (
              data.recentActivities.map((act) => (
                <div key={act._id} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">{act.action}</span>
                    <span className="text-[11px] font-mono text-indigo-600">
                      {act.complaintCode}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{act.remarks}</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {act.performedByName} • {formatDateTime(act.timestamp)}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
