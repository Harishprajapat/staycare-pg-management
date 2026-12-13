import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import { managementNavItems } from './managementNav';
import { StatusBadge, PriorityBadge } from '../../components/StatusBadge';
import { useSocket } from '../../context/SocketContext';
import api from '../../api/axios';
import { formatDateOnly, formatDateTime } from '../../utils/constants';

export default function ManagementDashboard() {
  const { lastUpdateTick } = useSocket();
  const [properties, setProperties] = useState([]);
  const [selectedProperty, setSelectedProperty] = useState('All');
  const [dashboard, setDashboard] = useState(null);
  const [attentionComplaints, setAttentionComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/properties')
      .then((res) => setProperties(res.data.properties || []))
      .catch(() => {});
  }, []);

  const fetchOverview = useCallback(async () => {
    try {
      const [dashRes, complaintsRes] = await Promise.all([
        api.get('/management/dashboard', { params: { propertyId: selectedProperty } }),
        api.get('/management/complaints', {
          params: { propertyId: selectedProperty, limit: 25 },
        }),
      ]);
      setDashboard(dashRes.data);
      // Filter new and pending complaints requiring management action
      const pending = (complaintsRes.data.complaints || []).filter((c) =>
        ['Submitted', 'Acknowledged', 'Assigned', 'On Hold'].includes(c.currentStatus)
      );
      setAttentionComplaints(pending.slice(0, 8));
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, [selectedProperty]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview, lastUpdateTick]);

  const stats = dashboard?.stats || {};
  const summaryCards = [
    {
      label: 'New Complaints',
      value: stats.newComplaints ?? 0,
      hint: 'Unacknowledged submissions',
    },
    {
      label: 'In Progress',
      value: stats.inProgressComplaints ?? 0,
      hint: 'Currently being resolved',
    },
    {
      label: 'Resolved',
      value: stats.resolvedComplaints ?? 0,
      hint: stats.avgResolutionHours
        ? `Avg resolution: ${stats.avgResolutionHours} hrs`
        : 'Completed requests',
    },
  ];

  return (
    <DashboardLayout
      navItems={managementNavItems}
      title="Overview"
      headerActions={
        properties.length > 1 && (
          <select
            value={selectedProperty}
            onChange={(e) => setSelectedProperty(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
          >
            <option value="All">All Properties</option>
            {properties.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
        )
      }
    >
      {/* 3 Essential Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {summaryCards.map((card) => (
          <div key={card.label} className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs font-medium text-slate-500">{card.label}</p>
            <p className="text-2xl font-semibold text-slate-900 mt-1.5 tabular-nums">
              {loading ? '—' : card.value}
            </p>
            <p className="text-xs text-slate-400 mt-1">{card.hint}</p>
          </div>
        ))}
      </div>

      {/* Complaints Requiring Attention */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden mb-6">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Complaints Requiring Attention
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              New and pending complaints awaiting acknowledgement, assignment, or work start
            </p>
          </div>
          <Link
            to="/management/complaints"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 shrink-0"
          >
            All complaints <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-5">Complaint ID</th>
                <th className="py-2.5 px-4">Student Name</th>
                <th className="py-2.5 px-4">Room</th>
                <th className="py-2.5 px-4">Issue</th>
                <th className="py-2.5 px-4">Priority</th>
                <th className="py-2.5 px-4">Submitted</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-xs text-slate-500">
                    Loading complaints...
                  </td>
                </tr>
              ) : attentionComplaints.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-xs text-slate-500">
                    All caught up — no complaints currently require immediate action.
                  </td>
                </tr>
              ) : (
                attentionComplaints.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-5 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                      {c.complaintId}
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-900 whitespace-nowrap">
                      {c.studentId?.name || 'Resident'}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {c.roomNumber}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <p className="text-sm font-medium text-slate-900 truncate">{c.title}</p>
                      <p className="text-xs text-slate-500">{c.category}</p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <PriorityBadge priority={c.priority} />
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateOnly(c.createdAt)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusBadge status={c.currentStatus} />
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <Link
                        to={`/management/complaints/${c._id}`}
                        className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 transition-colors"
                      >
                        View Complaint
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Compact Recent Activity */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">Recent Activity</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {(dashboard?.recentActivities || []).length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">No recent activity.</div>
          ) : (
            dashboard.recentActivities.slice(0, 6).map((act) => (
              <div
                key={act._id}
                className="px-5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono font-medium text-slate-500 shrink-0">
                    {act.complaintCode}
                  </span>
                  <span className="font-medium text-slate-900 shrink-0">{act.action}</span>
                  <span className="text-slate-500 truncate">{act.remarks}</span>
                </div>
                <span className="text-slate-400 shrink-0">
                  {act.performedByName} · {formatDateTime(act.timestamp)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
