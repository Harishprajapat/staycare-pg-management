import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Share2,
  CheckCircle2,
  UserPlus,
  MessageSquarePlus,
  PlayCircle,
  Lock,
  Image as ImageIcon,
  Info,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import { managementNavItems } from './managementNav';
import { StatusBadge, PriorityBadge } from '../../components/StatusBadge';
import ActivityTimeline from '../../components/ActivityTimeline';
import api, { UPLOADS_BASE_URL } from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import { COMPLAINT_STATUSES, formatDateTime } from '../../utils/constants';
import {
  fetchAuditPdfBlob,
  triggerPdfDownload,
  shareAuditReportViaWhatsApp,
} from '../../utils/whatsappShare';

export default function ManageComplaintDetailPage() {
  const { id } = useParams();
  const { lastUpdateTick } = useSocket();

  const [complaint, setComplaint] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [whatsappFallbackInfo, setWhatsappFallbackInfo] = useState(null);

  // Action Forms
  const [assignee, setAssignee] = useState({ name: '', phone: '', role: 'Maintenance Technician', remarks: '' });
  const [newStatus, setNewStatus] = useState('In Progress');
  const [statusRemarks, setStatusRemarks] = useState('');
  const [resolutionRemarks, setResolutionRemarks] = useState('');
  const [remarkOnly, setRemarkOnly] = useState('');

  const loadDetails = useCallback(async () => {
    try {
      const { data } = await api.get(`/management/complaints/${id}/audit`);
      setComplaint(data.complaint);
      setLogs(data.activityLogs || []);
      setNewStatus(data.complaint.currentStatus);
      if (data.complaint.assignedPerson?.name) {
        setAssignee((prev) => ({
          ...prev,
          name: data.complaint.assignedPerson.name,
          phone: data.complaint.assignedPerson.phone || '',
          role: data.complaint.assignedPerson.role || 'Maintenance Technician',
        }));
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails, lastUpdateTick]);

  const handleAcknowledge = async () => {
    setBusy(true);
    try {
      await api.patch(`/management/complaints/${id}/acknowledge`, {});
      toast.success('Complaint acknowledged');
      await loadDetails();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!assignee.name.trim()) {
      toast.error('Technician name is required');
      return;
    }
    setBusy(true);
    try {
      await api.patch(`/management/complaints/${id}/assign`, assignee);
      toast.success(`Assigned to ${assignee.name}`);
      setAssignee((p) => ({ ...p, remarks: '' }));
      await loadDetails();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.patch(`/management/complaints/${id}/status`, {
        status: newStatus,
        remarks: statusRemarks,
        resolutionRemarks,
      });
      toast.success(`Status updated to ${newStatus}`);
      setStatusRemarks('');
      await loadDetails();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleQuickStartWork = async () => {
    setBusy(true);
    try {
      await api.patch(`/management/complaints/${id}/status`, {
        status: 'In Progress',
        remarks: 'Maintenance work started by assigned personnel.',
      });
      toast.success('Work started — timestamp recorded');
      await loadDetails();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAddRemark = async (e) => {
    e.preventDefault();
    if (!remarkOnly.trim()) return;
    setBusy(true);
    try {
      await api.post(`/management/complaints/${id}/remarks`, { remarks: remarkOnly });
      toast.success('Remark added to immutable audit log');
      setRemarkOnly('');
      await loadDetails();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadPdf = async () => {
    setBusy(true);
    try {
      const blob = await fetchAuditPdfBlob(complaint._id);
      triggerPdfDownload(blob, `StayCare-Audit-${complaint.complaintId}.pdf`);
      toast.success('Audit PDF downloaded');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleWhatsAppShare = async () => {
    setBusy(true);
    try {
      const result = await shareAuditReportViaWhatsApp(complaint);
      if (result.mode === 'native-share') {
        toast.success('Audit PDF shared via WhatsApp!');
      } else if (result.mode === 'fallback') {
        setWhatsappFallbackInfo(result.filename);
        toast.success('PDF downloaded & WhatsApp opened with summary!');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout navItems={managementNavItems} title="Complaint Action & Audit Console">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/management/complaints"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to All Complaints
        </Link>

        {complaint && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleDownloadPdf}
              disabled={busy}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              Download PDF
            </button>
            <button
              onClick={handleWhatsAppShare}
              disabled={busy}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <Share2 className="w-4 h-4" />
              Share Audit Report via WhatsApp
            </button>
          </div>
        )}
      </div>

      {whatsappFallbackInfo && (
        <div className="mb-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start justify-between gap-3 text-sm text-emerald-900">
          <div className="flex items-start gap-2.5">
            <Info className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Manual PDF Attachment Required on Desktop</p>
              <p className="text-xs text-emerald-800 mt-0.5">
                WhatsApp Web links cannot attach local files automatically. We downloaded{' '}
                <span className="font-mono font-semibold">{whatsappFallbackInfo}</span> to your
                device and opened WhatsApp with the pre-filled summary — please attach the
                downloaded PDF file in the WhatsApp chat.
              </p>
            </div>
          </div>
          <button
            onClick={() => setWhatsappFallbackInfo(null)}
            className="text-xs font-semibold text-emerald-800 hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading || !complaint ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Loading complaint audit details...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Details + Audit Timeline */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2">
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

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
                <div>
                  <span className="text-slate-500">Resident</span>
                  <p className="font-semibold text-slate-900 mt-0.5">{complaint.studentId?.name}</p>
                  <p className="text-slate-500">{complaint.studentId?.phone}</p>
                </div>
                <div>
                  <span className="text-slate-500">Submitted At</span>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {formatDateTime(complaint.createdAt)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Work Started / Completed</span>
                  <p className="font-medium text-slate-900 mt-0.5">
                    Start: {formatDateTime(complaint.workStartedAt)}
                  </p>
                  <p className="font-medium text-slate-900">
                    End: {formatDateTime(complaint.workCompletedAt)}
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Description
                </h3>
                <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                  {complaint.description}
                </p>
              </div>

              {complaint.images?.length > 0 && (
                <div className="mt-5 pt-4 border-t border-slate-100">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5" /> Uploaded Evidence
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {complaint.images.map((img, i) => (
                      <a
                        key={i}
                        href={`${UPLOADS_BASE_URL}${img.url}`}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-lg overflow-hidden border border-slate-200 aspect-video bg-slate-100"
                      >
                        <img
                          src={`${UPLOADS_BASE_URL}${img.url}`}
                          alt="Complaint evidence"
                          className="w-full h-full object-cover"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Immutable Audit History */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Chronological Audit History
                  </h3>
                  <p className="text-xs text-slate-500">
                    Server-timestamped immutable trail of all actions
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                  <Lock className="w-3 h-3" /> Immutable Log
                </span>
              </div>
              <ActivityTimeline logs={logs} />
            </div>
          </div>

          {/* Right Col: Management Actions */}
          <div className="space-y-5">
            {/* Quick Actions */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Quick Workflow Actions</h3>
              <div className="grid grid-cols-1 gap-2.5">
                {complaint.currentStatus === 'Submitted' && (
                  <button
                    onClick={handleAcknowledge}
                    disabled={busy}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Acknowledge Complaint
                  </button>
                )}

                {['Submitted', 'Acknowledged', 'Assigned', 'On Hold'].includes(
                  complaint.currentStatus
                ) && (
                  <button
                    onClick={handleQuickStartWork}
                    disabled={busy}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <PlayCircle className="w-4 h-4" />
                    Start Maintenance Work Now
                  </button>
                )}
              </div>
            </div>

            {/* Assign Maintenance Person */}
            <form
              onSubmit={handleAssign}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3"
            >
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-semibold text-slate-900">Assign Maintenance Person</h3>
              </div>

              <input
                type="text"
                required
                placeholder="Technician Name (e.g. Ramesh Kumar)"
                value={assignee.name}
                onChange={(e) => setAssignee({ ...assignee, name: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Phone"
                  value={assignee.phone}
                  onChange={(e) => setAssignee({ ...assignee, phone: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  placeholder="Role (e.g. Plumber)"
                  value={assignee.role}
                  onChange={(e) => setAssignee({ ...assignee, role: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <input
                type="text"
                placeholder="Assignment note (optional)"
                value={assignee.remarks}
                onChange={(e) => setAssignee({ ...assignee, remarks: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                Assign Personnel
              </button>
            </form>

            {/* Update Status & Completion Notes */}
            <form
              onSubmit={handleStatusUpdate}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3"
            >
              <h3 className="text-sm font-semibold text-slate-900">Update Status & Resolution</h3>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {COMPLAINT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <textarea
                rows={2}
                placeholder="Status update remarks..."
                value={statusRemarks}
                onChange={(e) => setStatusRemarks(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />

              {['Resolved', 'Closed'].includes(newStatus) && (
                <textarea
                  rows={2}
                  placeholder="Completion / resolution notes..."
                  value={resolutionRemarks}
                  onChange={(e) => setResolutionRemarks(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-emerald-300 bg-emerald-50/40 rounded-lg"
                />
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                Update Status
              </button>
            </form>

            {/* Add Remark */}
            <form
              onSubmit={handleAddRemark}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3"
            >
              <div className="flex items-center gap-2">
                <MessageSquarePlus className="w-4 h-4 text-slate-600" />
                <h3 className="text-sm font-semibold text-slate-900">Add Management Remark</h3>
              </div>
              <textarea
                rows={2}
                required
                placeholder="Write a remark to log in audit history..."
                value={remarkOnly}
                onChange={(e) => setRemarkOnly(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
              >
                Post Remark
              </button>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
