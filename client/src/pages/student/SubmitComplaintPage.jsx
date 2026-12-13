import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { UploadCloud, X, ArrowLeft, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import { studentNavItems } from './studentNav';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import { COMPLAINT_CATEGORIES, COMPLAINT_PRIORITIES } from '../../utils/constants';

export default function SubmitComplaintPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [category, setCategory] = useState(COMPLAINT_CATEGORIES[0]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    if (files.length + selected.length > 5) {
      toast.error('You can upload a maximum of 5 images.');
      return;
    }

    const validFiles = [];
    const newPreviews = [];

    for (const file of selected) {
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} is not an image file.`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} exceeds the 5MB limit.`);
        continue;
      }
      validFiles.push(file);
      newPreviews.push(URL.createObjectURL(file));
    }

    setFiles((prev) => [...prev, ...validFiles]);
    setPreviews((prev) => [...prev, ...newPreviews]);
  };

  const removeFile = (index) => {
    URL.revokeObjectURL(previews[index]);
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim()) {
      toast.error('Please enter a problem title.');
      return;
    }
    if (description.trim().length < 10) {
      toast.error('Please describe the issue in at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('category', category);
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('priority', priority);
      files.forEach((f) => formData.append('images', f));

      const { data } = await api.post('/complaints', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success(`Complaint ${data.complaint.complaintId} submitted`);
      navigate(`/student/complaints/${data.complaint._id}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout navItems={studentNavItems} title="Submit Complaint">
      <div className="max-w-2xl mx-auto">
        <div className="mb-4">
          <Link
            to="/student"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Home
          </Link>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="mb-5 pb-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">Report a Maintenance Issue</h2>
            <p className="text-xs text-slate-500 mt-1">
              {user?.propertyId?.name || 'StayCare PG'} · {user?.building || 'Main'} · Room{' '}
              <span className="font-medium text-slate-700">{user?.roomNumber || 'N/A'}</span>
            </p>
          </div>

          {!user?.roomNumber && (
            <div className="mb-5 p-3.5 rounded-md bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-800">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
              <span>
                Your account does not have an assigned room number yet. Please contact PG
                management before submitting a complaint.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Complaint Category <span className="text-rose-500">*</span>
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-slate-900"
                >
                  {COMPLAINT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Urgency (Optional)
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-slate-900"
                >
                  {COMPLAINT_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Problem Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={150}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Ceiling fan making noise or tap leaking"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Problem Description <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                rows={4}
                maxLength={2000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what happened and where in your room the issue is located..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
              />
              <p className="text-[11px] text-slate-400 mt-1 text-right">
                {description.length}/2000
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Upload Photo (Optional)
              </label>
              <label className="flex flex-col items-center justify-center border border-dashed border-slate-300 rounded-md p-5 cursor-pointer hover:border-slate-400 hover:bg-slate-50/70 transition-colors">
                <UploadCloud className="w-6 h-6 text-slate-400 mb-1.5" />
                <span className="text-xs font-medium text-slate-700">
                  Click to upload supporting photos
                </span>
                <span className="text-[11px] text-slate-400 mt-0.5">
                  Up to 5 images (JPG, PNG, WebP · max 5MB each)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {previews.length > 0 && (
                <div className="mt-3 grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                  {previews.map((src, idx) => (
                    <div
                      key={idx}
                      className="relative rounded-md overflow-hidden border border-slate-200 aspect-square bg-slate-100"
                    >
                      <img src={src} alt="Preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="absolute top-1 right-1 p-0.5 rounded-full bg-slate-900/75 text-white hover:bg-rose-600 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/student')}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !user?.roomNumber}
                className="px-4 py-2 rounded-md text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 cursor-pointer transition-colors"
              >
                {submitting ? 'Submitting...' : 'Submit Complaint'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
