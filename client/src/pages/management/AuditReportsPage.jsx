import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Download, Share2, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import { managementNavItems } from './managementNav';
import { StatusBadge } from '../../components/StatusBadge';
import api from '../../api/axios';
import { formatDateOnly } from '../../utils/constants';
import {
  fetchAuditPdfBlob,
  triggerPdfDownload,
  shareAuditReportViaWhatsApp,
} from '../../utils/whatsappShare';

export default function AuditReportsPage() {
  const [complaints, setComplaints] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/management/complaints', {
        params: { search, limit: 50 },
      });
      setComplaints(data.complaints || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const handleDownload = async (c) => {
    setBusyId(c._id);
    try {
      const blob = await fetchAuditPdfBlob(c._id);
      triggerPdfDownload(blob, `StayCare-Audit-${c.complaintId}.pdf`);
      toast.success(`Downloaded ${c.complaintId} audit report`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleShare = async (c) => {
    setBusyId(c._id);
    try {
      const res = await shareAuditReportViaWhatsApp(c);
      if (res.mode === 'native-share') {
        toast.success('Audit PDF shared via WhatsApp');
      } else if (res.mode === 'fallback') {
        toast.success(`Downloaded ${res.filename}. Attach it manually in WhatsApp.`, {
          duration: 6000,
        });
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout navItems={managementNavItems} title="Reports">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Maintenance Audit Reports</h2>
          <p className="text-xs text-slate-500">
            Official PDF audit reports with complete chronological history and WhatsApp sharing
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search complaint ID, student, room..."
            className="w-full pl-8 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-5">Complaint ID</th>
                <th className="py-2.5 px-4">Student</th>
                <th className="py-2.5 px-4">Room</th>
                <th className="py-2.5 px-4">Category</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Submitted</th>
                <th className="py-2.5 px-4">Completed</th>
                <th className="py-2.5 px-5 text-right">Report Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-xs text-slate-500">
                    Loading reports...
                  </td>
                </tr>
              ) : complaints.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-xs text-slate-500">
                    No complaint records found.
                  </td>
                </tr>
              ) : (
                complaints.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-5 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                      {c.complaintId}
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-900 whitespace-nowrap">
                      {c.studentId?.name || 'Resident'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {c.roomNumber}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {c.category}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusBadge status={c.currentStatus} />
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateOnly(c.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateOnly(c.workCompletedAt)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap space-x-1.5">
                      <Link
                        to={`/management/complaints/${c._id}`}
                        className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200"
                      >
                        View Report
                      </Link>
                      <button
                        onClick={() => handleDownload(c)}
                        disabled={busyId === c._id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                      >
                        <Download className="w-3 h-3" /> PDF
                      </button>
                      <button
                        onClick={() => handleShare(c)}
                        disabled={busyId === c._id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 cursor-pointer disabled:opacity-50"
                      >
                        <Share2 className="w-3 h-3" /> WhatsApp
                      </button>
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
