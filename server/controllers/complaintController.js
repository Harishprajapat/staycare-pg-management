const { Complaint, COMPLAINT_CATEGORIES, COMPLAINT_PRIORITIES } = require('../models/Complaint');
const ActivityLog = require('../models/ActivityLog');
const { AppError } = require('../middleware/errorHandler');
const { hasPropertyAccess } = require('../middleware/auth');
const { recordAuditEvent } = require('../services/auditService');
const { notifyPropertyManagement } = require('../services/notificationService');

const generateComplaintCode = async () => {
  const year = new Date().getFullYear();
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  const count = await Complaint.countDocuments();
  const seq = String(count + 1).padStart(4, '0');
  const code = `SC-${year}-${seq}-${randomPart}`;
  const exists = await Complaint.exists({ complaintId: code });
  if (exists) {
    return `SC-${year}-${Date.now().toString().slice(-6)}`;
  }
  return code;
};

const createComplaint = async (req, res, next) => {
  try {
    const { category, title, description, priority } = req.body;

    if (!req.user.propertyId) {
      return next(new AppError('Your account is not assigned to a PG property yet. Contact management.', 400));
    }

    if (!req.user.roomNumber) {
      return next(new AppError('Your account does not have an assigned room number. Contact management.', 400));
    }

    if (!category || !COMPLAINT_CATEGORIES.includes(category)) {
      return next(new AppError('Please select a valid complaint category.', 400));
    }

    if (!title || !title.trim()) {
      return next(new AppError('Complaint title is required.', 400));
    }

    if (!description || description.trim().length < 10) {
      return next(new AppError('Please provide a detailed description (at least 10 characters).', 400));
    }

    const resolvedPriority = COMPLAINT_PRIORITIES.includes(priority) ? priority : 'Medium';
    const complaintId = await generateComplaintCode();

    const images = (req.files || []).map((file) => ({
      filename: file.filename,
      originalName: file.originalname,
      url: `/uploads/complaints/${file.filename}`,
      mimetype: file.mimetype,
      size: file.size,
    }));

    const propertyId = req.user.propertyId._id || req.user.propertyId;

    const complaint = await Complaint.create({
      complaintId,
      studentId: req.user._id,
      propertyId,
      building: req.user.building || 'Main',
      roomNumber: req.user.roomNumber,
      category,
      title: title.trim(),
      description: description.trim(),
      images,
      priority: resolvedPriority,
      currentStatus: 'Submitted',
    });

    await recordAuditEvent({
      complaint,
      action: 'Complaint Submitted',
      previousStatus: null,
      newStatus: 'Submitted',
      remarks: `Submitted by ${req.user.name} (Room ${req.user.roomNumber}) - Priority: ${resolvedPriority}`,
      user: req.user,
    });

    await notifyPropertyManagement({
      propertyId,
      complaint,
      title: `New ${resolvedPriority} Priority Complaint`,
      message: `${complaint.complaintId}: ${complaint.title} (Room ${complaint.roomNumber}, ${complaint.category})`,
      type: 'complaint_created',
    });

    const populated = await Complaint.findById(complaint._id)
      .populate('studentId', 'name email phone building roomNumber')
      .populate('propertyId', 'name code address');

    res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully.',
      complaint: populated,
    });
  } catch (error) {
    next(error);
  }
};

const getMyComplaints = async (req, res, next) => {
  try {
    const { status, category, search } = req.query;
    const query = { studentId: req.user._id };

    if (status && status !== 'All') {
      query.currentStatus = status;
    }
    if (category && category !== 'All') {
      query.category = category;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ complaintId: regex }, { title: regex }, { category: regex }];
    }

    const complaints = await Complaint.find(query)
      .populate('propertyId', 'name code')
      .sort({ createdAt: -1 });

    // Compute student summary stats from all their complaints
    const allStudentComplaints = await Complaint.find({ studentId: req.user._id }).select('currentStatus');
    const stats = {
      total: allStudentComplaints.length,
      pending: allStudentComplaints.filter((c) => ['Submitted', 'Acknowledged', 'Assigned', 'On Hold'].includes(c.currentStatus)).length,
      inProgress: allStudentComplaints.filter((c) => c.currentStatus === 'In Progress').length,
      resolved: allStudentComplaints.filter((c) => ['Resolved', 'Closed'].includes(c.currentStatus)).length,
    };

    res.status(200).json({
      success: true,
      stats,
      complaints,
    });
  } catch (error) {
    next(error);
  }
};

const getComplaintDetails = async (req, res, next) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate('studentId', 'name email phone building roomNumber')
      .populate('propertyId', 'name code address buildings contactInfo managementInfo');

    if (!complaint) {
      return next(new AppError('Complaint not found.', 404));
    }

    // Strict authorization check
    if (req.user.role === 'student') {
      if (String(complaint.studentId._id) !== String(req.user._id)) {
        return next(new AppError('You are not authorized to view this complaint.', 403));
      }
    } else if (!hasPropertyAccess(req.user, complaint.propertyId._id)) {
      return next(new AppError('You are not authorized to access complaints for this property.', 403));
    }

    const activityLogs = await ActivityLog.find({ complaintId: complaint._id }).sort({ timestamp: 1 });

    res.status(200).json({
      success: true,
      complaint,
      activityLogs,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createComplaint,
  getMyComplaints,
  getComplaintDetails,
};
