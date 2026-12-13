import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Image as ImageIcon } from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import { studentNavItems } from './studentNav';
import { StatusBadge, PriorityBadge } from '../../components/StatusBadge';
import ActivityTimeline from '../../components/ActivityTimeline';
import api, { UPLOADS_BASE_URL } from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import { formatDateTime } from '../../utils/constants';

export default function StudentComplaintDetailPage() {
  const { id } = useParams();
  const { lastUpdateTick } = useSocket();
  const [complaint, setComplaint] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDetails = useCallback(async () => {
    try {
      const { data } = await api.get(`/complaints/${id}`);
      setComplaint(data.complaint);
      setLogs(data.activityLogs || []);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails, lastUpdateTick]);

  return (
    <DashboardLayout navItems={studentNavItems} title="Complaint Details">
      <div className="mb-4">
        <Link
          to="/student/complaints"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to My Complaints
        </Link>
      </div>

      {loading ? (
        <div className="bg-white rounded-lg border border-slate-200 p-10 text-center text-xs text-slate-500">
          Loading complaint details...
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 rounded-lg p-5 text-sm text-rose-700">
          {error}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                    {complaint.complaintId}
                  </span>
                  <PriorityBadge priority={complaint.priority} />
                </div>
                <StatusBadge status={complaint.currentStatus} />
              </div>

              <h2 className="text-lg font-semibold text-slate-900">{complaint.title}</h2>
              <p className="text-xs text-slate-500 mt-1">
                {complaint.category} · {complaint.propertyId?.name} ({complaint.building}, Room{' '}
                {complaint.roomNumber})
              </p>

              <div className="mt-5 pt-4 border-t border-slate-100">
                <h3 className="text-xs font-medium text-slate-500 mb-1.5">Description</h3>
                <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                  {complaint.description}
                </p>
              </div>

              {complaint.images?.length > 0 && (
                <div className="mt-5 pt-4 border-t border-slate-100">
                  <h3 className="text-xs font-medium text-slate-500 mb-2.5 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5" /> Attached Photos
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {complaint.images.map((img, i) => (
                      <a
                        key={i}
                        href={`${UPLOADS_BASE_URL}${img.url}`}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-md overflow-hidden border border-slate-200 aspect-video bg-slate-100"
                      >
                        <img
                          src={`${UPLOADS_BASE_URL}${img.url}`}
                          alt={img.originalName || 'Attachment'}
                          className="w-full h-full object-cover"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {complaint.resolutionRemarks && (
                <div className="mt-5 p-4 rounded-md bg-emerald-50/70 border border-emerald-200">
                  <h3 className="text-xs font-semibold text-emerald-900 mb-1">
                    Resolution Details
                  </h3>
                  <p className="text-sm text-emerald-800">{complaint.resolutionRemarks}</p>
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-4">Status Timeline</h3>
              <ActivityTimeline logs={logs} />
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Work Progress
              </h3>

              <dl className="space-y-3 text-xs">
                <div>
                  <dt className="text-slate-500">Submitted</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">
                    {formatDateTime(complaint.createdAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Work Started</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">
                    {formatDateTime(complaint.workStartedAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Work Completed</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">
                    {formatDateTime(complaint.workCompletedAt)}
                  </dd>
                </div>
              </dl>

              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs text-slate-500 mb-1.5">Assigned Staff</p>
                {complaint.assignedPerson?.name ? (
                  <div className="text-xs">
                    <p className="font-medium text-slate-900">{complaint.assignedPerson.name}</p>
                    <p className="text-slate-500 mt-0.5">
                      {complaint.assignedPerson.role || 'Technician'}
                      {complaint.assignedPerson.phone
                        ? ` · ${complaint.assignedPerson.phone}`
                        : ''}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">Pending assignment</p>
                )}
              </div>

              {complaint.latestManagementRemark && (
                <div className="pt-3 border-t border-slate-100">
                  <p className="text-xs text-slate-500 mb-1">Latest Management Remark</p>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {complaint.latestManagementRemark}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
