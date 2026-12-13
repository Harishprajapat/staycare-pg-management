import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Share2,
  CheckCircle2,
  UserPlus,
  Play,
  Check,
  PauseCircle,
  Lock,
  Image as ImageIcon,
  Info,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import { managementNavItems } from './managementNav';
import { StatusBadge, PriorityBadge } from '../../components/StatusBadge';
import ActivityTimeline from '../../components/ActivityTimeline';
import ConfirmModal from '../../components/ConfirmModal';
import api, { UPLOADS_BASE_URL } from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import { formatDateTime } from '../../utils/constants';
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

  // Context-sensitive forms
  const [showAssignForm, setShowAssignForm] = useState(false);
  const [assignee, setAssignee] = useState({
    name: '',
    phone: '',
    role: 'Maintenance Technician',
    remarks: '',
  });

  const [showResolveForm, setShowResolveForm] = useState(false);
  const [resolutionRemarks, setResolutionRemarks] = useState('');

  const [remarkText, setRemarkText] = useState('');
  const [confirmClose, setConfirmClose] = useState(false);

  const loadDetails = useCallback(async () => {
    try {
      const { data } = await api.get(`/management/complaints/${id}/audit`);
      setComplaint(data.complaint);
      setLogs(data.activityLogs || []);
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

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignee.name.trim()) {
      toast.error('Staff name is required');
      return;
    }
    setBusy(true);
    try {
      await api.patch(`/management/complaints/${id}/assign`, assignee);
      toast.success(`Assigned to ${assignee.name}`);
      setShowAssignForm(false);
      setAssignee((p) => ({ ...p, remarks: '' }));
      await loadDetails();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleStartWork = async () => {
    setBusy(true);
    try {
      await api.patch(`/management/complaints/${id}/status`, {
        status: 'In Progress',
        remarks: 'Maintenance work started.',
      });
      toast.success('Work started');
      await loadDetails();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePutOnHold = async () => {
    setBusy(true);
    try {
      await api.patch(`/management/complaints/${id}/status`, {
        status: 'On Hold',
        remarks: 'Complaint placed on hold pending parts or resident availability.',
      });
      toast.success('Complaint placed on hold');
      await loadDetails();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    if (!resolutionRemarks.trim()) {
      toast.error('Please enter completion notes before resolving.');
      return;
    }
    setBusy(true);
    try {
      await api.patch(`/management/complaints/${id}/status`, {
        status: 'Resolved',
        resolutionRemarks: resolutionRemarks.trim(),
      });
      toast.success('Complaint marked as resolved');
      setShowResolveForm(false);
      setResolutionRemarks('');
      await loadDetails();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCloseComplaint = async () => {
    setBusy(true);
    try {
      await api.patch(`/management/complaints/${id}/status`, {
        status: 'Closed',
        remarks: 'Complaint verified and closed by management.',
      });
      toast.success('Complaint closed');
      setConfirmClose(false);
      await loadDetails();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAddRemark = async (e) => {
    e.preventDefault();
    if (!remarkText.trim()) return;
    setBusy(true);
    try {
      await api.post(`/management/complaints/${id}/remarks`, { remarks: remarkText.trim() });
      toast.success('Remark added to audit log');
      setRemarkText('');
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
        toast.success('Audit PDF shared via WhatsApp');
      } else if (result.mode === 'fallback') {
        setWhatsappFallbackInfo(result.filename);
        toast.success('PDF downloaded & WhatsApp opened');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const status = complaint?.currentStatus;

  return (
    <DashboardLayout
      navItems={managementNavItems}
      title={complaint ? `Complaint ${complaint.complaintId}` : 'Complaint Details'}
      headerActions={
        complaint && (
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPdf}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Download PDF</span>
            </button>
            <button
              onClick={handleWhatsAppShare}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer disabled:opacity-60"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Share via WhatsApp</span>
            </button>
          </div>
        )
      }
    >
      <div className="mb-4 flex items-center justify-between">
        <Link
          to="/management/complaints"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Complaints
        </Link>
      </div>

      {whatsappFallbackInfo && (
        <div className="mb-5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start justify-between gap-3 text-xs text-emerald-900">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Attach the downloaded PDF in WhatsApp</p>
              <p className="text-emerald-800 mt-0.5">
                <span className="font-mono font-medium">{whatsappFallbackInfo}</span> has been
                downloaded. Please attach it manually in the opened WhatsApp chat.
              </p>
            </div>
          </div>
          <button
            onClick={() => setWhatsappFallbackInfo(null)}
            className="font-medium text-emerald-800 hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading || !complaint ? (
        <div className="bg-white rounded-lg border border-slate-200 p-10 text-center text-xs text-slate-500">
          Loading complaint details...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Context-Sensitive Next Action Bar */}
          {status !== 'Closed' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={status} />
                  <PriorityBadge priority={complaint.priority} />
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {status === 'Submitted' && 'Next step: Acknowledge this complaint or assign maintenance staff.'}
                  {status === 'Acknowledged' && 'Next step: Assign maintenance staff to handle this issue.'}
                  {status === 'Assigned' && 'Next step: Start maintenance work when the technician begins.'}
                  {status === 'On Hold' && 'Next step: Resume work once the blocker is cleared.'}
                  {status === 'In Progress' && 'Next step: Mark as resolved with completion notes once fixed.'}
                  {status === 'Resolved' && 'Issue is resolved. You can close this complaint after verification.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {status === 'Submitted' && (
                  <button
                    onClick={handleAcknowledge}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Acknowledge Complaint
                  </button>
                )}

                {['Submitted', 'Acknowledged', 'Assigned', 'On Hold'].includes(status) && (
                  <button
                    onClick={() => setShowAssignForm((v) => !v)}
                    disabled={busy}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium cursor-pointer disabled:opacity-60 ${
                      status === 'Acknowledged'
                        ? 'bg-slate-900 hover:bg-slate-800 text-white'
                        : 'border border-slate-300 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    {complaint.assignedPerson?.name ? 'Reassign Staff' : 'Assign Maintenance Staff'}
                  </button>
                )}

                {['Assigned', 'On Hold', 'Acknowledged'].includes(status) && (
                  <button
                    onClick={handleStartWork}
                    disabled={busy}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium cursor-pointer disabled:opacity-60 ${
                      status === 'Assigned' || status === 'On Hold'
                        ? 'bg-slate-900 hover:bg-slate-800 text-white'
                        : 'border border-slate-300 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5" />
                    Start Work
                  </button>
                )}

                {status === 'In Progress' && (
                  <>
                    <button
                      onClick={() => setShowResolveForm((v) => !v)}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer disabled:opacity-60"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Mark as Resolved
                    </button>
                    <button
                      onClick={handlePutOnHold}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer disabled:opacity-60"
                    >
                      <PauseCircle className="w-3.5 h-3.5" />
                      Put On Hold
                    </button>
                  </>
                )}

                {status === 'Resolved' && (
                  <button
                    onClick={() => setConfirmClose(true)}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Close Complaint
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Inline Assign Maintenance Staff Form */}
          {showAssignForm && (
            <form
              onSubmit={handleAssignSubmit}
              className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
            >
              <h3 className="text-sm font-semibold text-slate-900">Assign Maintenance Staff</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Staff Name (e.g. Ramesh Kumar)"
                  value={assignee.name}
                  onChange={(e) => setAssignee({ ...assignee, name: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
                <input
                  type="text"
                  placeholder="Phone Number"
                  value={assignee.phone}
                  onChange={(e) => setAssignee({ ...assignee, phone: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
                <input
                  type="text"
                  placeholder="Role (e.g. Electrician)"
                  value={assignee.role}
                  onChange={(e) => setAssignee({ ...assignee, role: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <input
                type="text"
                placeholder="Assignment note (optional)"
                value={assignee.remarks}
                onChange={(e) => setAssignee({ ...assignee, remarks: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAssignForm(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-300 rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
                >
                  Save Assignment
                </button>
              </div>
            </form>
          )}

          {/* Inline Resolve Form */}
          {showResolveForm && (
            <form
              onSubmit={handleResolveSubmit}
              className="bg-white border border-emerald-200 rounded-lg p-5 space-y-3"
            >
              <h3 className="text-sm font-semibold text-slate-900">
                Complete & Resolve Complaint
              </h3>
              <textarea
                rows={3}
                required
                placeholder="Describe the repair or resolution performed..."
                value={resolutionRemarks}
                onChange={(e) => setResolutionRemarks(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowResolveForm(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-300 rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-md cursor-pointer"
                >
                  Confirm Resolution
                </button>
              </div>
            </form>
          )}

          {/* Structured 5-Section Layout: A, B, C, D, E */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Section B: Complaint Details */}
              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Complaint Details
                  </span>
                  <span className="text-xs font-mono text-slate-500">{complaint.complaintId}</span>
                </div>
                <h2 className="text-lg font-semibold text-slate-900">{complaint.title}</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Category: {complaint.category} · Priority: {complaint.priority}
                </p>

                <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed mt-4 pt-4 border-t border-slate-100">
                  {complaint.description}
                </p>

                {complaint.images?.length > 0 && (
                  <div className="mt-5 pt-4 border-t border-slate-100">
                    <h4 className="text-xs font-medium text-slate-500 mb-2.5 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5" /> Attached Photos
                    </h4>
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
                            alt="Complaint evidence"
                            className="w-full h-full object-cover"
                          />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {complaint.resolutionRemarks && (
                  <div className="mt-5 p-4 rounded-md bg-emerald-50/70 border border-emerald-200">
                    <p className="text-xs font-semibold text-emerald-900 mb-1">
                      Resolution Notes
                    </p>
                    <p className="text-sm text-emerald-800">{complaint.resolutionRemarks}</p>
                  </div>
                )}
              </div>

              {/* Section E: Activity Timeline */}
              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-slate-900">Activity Timeline</h3>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                    <Lock className="w-3 h-3" /> Immutable Audit Log
                  </span>
                </div>
                <ActivityTimeline logs={logs} />

                <form onSubmit={handleAddRemark} className="mt-5 pt-4 border-t border-slate-100 flex gap-2">
                  <input
                    type="text"
                    placeholder="Add an internal or resident-facing remark..."
                    value={remarkText}
                    onChange={(e) => setRemarkText(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={busy || !remarkText.trim()}
                    className="px-3.5 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer disabled:opacity-50"
                  >
                    Add Remark
                  </button>
                </form>
              </div>
            </div>

            {/* Right Column: Sections A, C, D */}
            <div className="space-y-4">
              {/* Section A: Student Information */}
              <div className="bg-white border border-slate-200 rounded-lg p-5">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-3">
                  A. Student Information
                </h3>
                <dl className="space-y-2.5 text-xs">
                  <div>
                    <dt className="text-slate-500">Resident Name</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">
                      {complaint.studentId?.name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Contact</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">
                      {complaint.studentId?.phone} · {complaint.studentId?.email}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Property & Room</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">
                      {complaint.propertyId?.name} · {complaint.building} · Room{' '}
                      {complaint.roomNumber}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Section C: Assignment Details */}
              <div className="bg-white border border-slate-200 rounded-lg p-5">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-3">
                  C. Assignment Details
                </h3>
                {complaint.assignedPerson?.name ? (
                  <dl className="space-y-2.5 text-xs">
                    <div>
                      <dt className="text-slate-500">Assigned Staff</dt>
                      <dd className="font-medium text-slate-900 mt-0.5">
                        {complaint.assignedPerson.name}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Role & Phone</dt>
                      <dd className="font-medium text-slate-900 mt-0.5">
                        {complaint.assignedPerson.role || 'Technician'}
                        {complaint.assignedPerson.phone
                          ? ` · ${complaint.assignedPerson.phone}`
                          : ''}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Assigned At</dt>
                      <dd className="font-medium text-slate-900 mt-0.5">
                        {formatDateTime(complaint.assignedAt)}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="text-xs text-slate-500">No maintenance staff assigned yet.</p>
                )}
              </div>

              {/* Section D: Work Progress */}
              <div className="bg-white border border-slate-200 rounded-lg p-5">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-3">
                  D. Work Progress
                </h3>
                <dl className="space-y-2.5 text-xs">
                  <div>
                    <dt className="text-slate-500">Submitted</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">
                      {formatDateTime(complaint.createdAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Acknowledged</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">
                      {formatDateTime(complaint.acknowledgedAt)}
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
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmClose}
        title="Close this complaint?"
        message="Closing confirms that the maintenance work has been verified and completed."
        confirmLabel="Close Complaint"
        loading={busy}
        onConfirm={handleCloseComplaint}
        onCancel={() => setConfirmClose(false)}
      />
    </DashboardLayout>
  );
}
