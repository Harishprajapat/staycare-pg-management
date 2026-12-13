import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Download, Share2, Search, FileText, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import { managementNavItems } from './managementNav';
import { StatusBadge } from '../../components/StatusBadge';
import api from '../../api/axios';
import { formatDateTime } from '../../utils/constants';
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
        toast.success('Shared audit PDF via WhatsApp');
      } else if (res.mode === 'fallback') {
        toast.success(`Downloaded ${res.filename}. Attach it manually in the opened WhatsApp chat.`, {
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
    <DashboardLayout navItems={managementNavItems} title="Audit Reports">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Official Maintenance Audit Reports
            </h2>
            <p className="text-xs text-slate-500">
              Generate PDFKit audit reports from live MongoDB records and share via WhatsApp
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search complaint ID, student, room..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-4">Complaint ID</th>
                <th className="py-3.5 px-4">Title & Category</th>
                <th className="py-3.5 px-4">Resident & Room</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Submitted</th>
                <th className="py-3.5 px-4 text-right">Audit Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Loading audit reports...
                  </td>
                </tr>
              ) : complaints.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No complaints found.
                  </td>
                </tr>
              ) : (
                complaints.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-indigo-600">
                      {c.complaintId}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="font-medium text-slate-900 truncate">{c.title}</p>
                      <p className="text-xs text-slate-500">{c.category}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700">
                      <p className="font-semibold text-slate-900">{c.studentId?.name}</p>
                      <p className="text-slate-500">
                        {c.propertyId?.code} • Room {c.roomNumber}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={c.currentStatus} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">
                      {formatDateTime(c.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                      <Link
                        to={`/management/complaints/${c._id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> View
                      </Link>
                      <button
                        onClick={() => handleDownload(c)}
                        disabled={busyId === c._id}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5" /> PDF
                      </button>
                      <button
                        onClick={() => handleShare(c)}
                        disabled={busyId === c._id}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                      >
                        <Share2 className="w-3.5 h-3.5" /> WhatsApp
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
