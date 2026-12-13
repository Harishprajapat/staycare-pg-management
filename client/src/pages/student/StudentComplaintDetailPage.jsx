import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, UserCheck, Clock, CheckCircle2, Image as ImageIcon } from 'lucide-react';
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
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to My Complaints
        </Link>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Loading complaint details...
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-sm text-rose-700">
          {error}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Details */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-mono font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md">
                    {complaint.complaintId}
                  </span>
                  <PriorityBadge priority={complaint.priority} />
                </div>
                <StatusBadge status={complaint.currentStatus} />
              </div>

              <h2 className="text-xl font-bold text-slate-900">{complaint.title}</h2>
              <p className="text-xs text-slate-500 mt-1">
                {complaint.category} • {complaint.propertyId?.name} ({complaint.building}, Room{' '}
                {complaint.roomNumber})
              </p>

              <div className="mt-5 pt-5 border-t border-slate-100">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Problem Description
                </h3>
                <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                  {complaint.description}
                </p>
              </div>

              {complaint.images?.length > 0 && (
                <div className="mt-5 pt-5 border-t border-slate-100">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5" /> Supporting Attachments
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {complaint.images.map((img, i) => (
                      <a
                        key={i}
                        href={`${UPLOADS_BASE_URL}${img.url}`}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-lg overflow-hidden border border-slate-200 aspect-video bg-slate-100 hover:opacity-90"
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
                <div className="mt-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-800 mb-1 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Resolution Remarks
                  </h3>
                  <p className="text-sm text-emerald-900">{complaint.resolutionRemarks}</p>
                </div>
              )}
            </div>

            {/* Activity Timeline */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
              <h3 className="text-base font-semibold text-slate-900 mb-5">
                Complaint Activity Timeline
              </h3>
              <ActivityTimeline logs={logs} />
            </div>
          </div>

          {/* Right Column: Metadata */}
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">Tracking Summary</h3>

              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-slate-400 mt-0.5" />
                  <div>
                    <p className="text-xs text-slate-500">Submitted On</p>
                    <p className="font-medium text-slate-900">
                      {formatDateTime(complaint.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-amber-500 mt-0.5" />
                  <div>
                    <p className="text-xs text-slate-500">Work Started</p>
                    <p className="font-medium text-slate-900">
                      {formatDateTime(complaint.workStartedAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5" />
                  <div>
                    <p className="text-xs text-slate-500">Work Completed</p>
                    <p className="font-medium text-slate-900">
                      {formatDateTime(complaint.workCompletedAt)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs text-slate-500 mb-2">Assigned Maintenance Person</p>
                {complaint.assignedPerson?.name ? (
                  <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                    <UserCheck className="w-5 h-5 text-indigo-600 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {complaint.assignedPerson.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {complaint.assignedPerson.role || 'Technician'}
                        {complaint.assignedPerson.phone
                          ? ` • ${complaint.assignedPerson.phone}`
                          : ''}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 italic">Not assigned yet</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
