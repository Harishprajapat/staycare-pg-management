const mongoose = require('mongoose');
const { Complaint, COMPLAINT_STATUSES } = require('../models/Complaint');
const ActivityLog = require('../models/ActivityLog');
const User = require('../models/User');
const Room = require('../models/Room');
const Property = require('../models/Property');
const { AppError } = require('../middleware/errorHandler');
const { getAuthorizedPropertyIds, hasPropertyAccess } = require('../middleware/auth');
const { recordAuditEvent } = require('../services/auditService');
const { notifyUsers, notifyPropertyManagement } = require('../services/notificationService');
const { generateComplaintAuditPDF } = require('../services/pdfService');
const { buildShareSummaryMessage, isCloudApiConfigured } = require('../services/whatsappService');

const buildPropertyScopeFilter = (user, requestedPropertyId = null) => {
  const allowedIds = getAuthorizedPropertyIds(user);

  if (requestedPropertyId && requestedPropertyId !== 'All') {
    if (allowedIds !== null && !allowedIds.includes(String(requestedPropertyId))) {
      throw new AppError('You do not have access to the selected property.', 403);
    }
    return { propertyId: new mongoose.Types.ObjectId(requestedPropertyId) };
  }

  if (allowedIds === null) {
    return {}; // Admin sees all
  }

  return {
    propertyId: { $in: allowedIds.map((id) => new mongoose.Types.ObjectId(id)) },
  };
};

const getDashboardStats = async (req, res, next) => {
  try {
    const scopeFilter = buildPropertyScopeFilter(req.user, req.query.propertyId);

    const [
      totalComplaints,
      newComplaints,
      pendingComplaints,
      inProgressComplaints,
      resolvedComplaints,
      highPriorityIssues,
      categoryStats,
      statusStats,
      recentComplaints,
      recentActivities,
    ] = await Promise.all([
      Complaint.countDocuments(scopeFilter),
      Complaint.countDocuments({ ...scopeFilter, currentStatus: 'Submitted' }),
      Complaint.countDocuments({
        ...scopeFilter,
        currentStatus: { $in: ['Submitted', 'Acknowledged', 'Assigned', 'On Hold'] },
      }),
      Complaint.countDocuments({ ...scopeFilter, currentStatus: 'In Progress' }),
      Complaint.countDocuments({
        ...scopeFilter,
        currentStatus: { $in: ['Resolved', 'Closed'] },
      }),
      Complaint.countDocuments({
        ...scopeFilter,
        priority: { $in: ['High', 'Urgent'] },
        currentStatus: { $nin: ['Resolved', 'Closed'] },
      }),
      Complaint.aggregate([
        { $match: scopeFilter },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Complaint.aggregate([
        { $match: scopeFilter },
        { $group: { _id: '$currentStatus', count: { $sum: 1 } } },
      ]),
      Complaint.find(scopeFilter)
        .populate('studentId', 'name email phone roomNumber building')
        .populate('propertyId', 'name code')
        .sort({ createdAt: -1 })
        .limit(6),
      ActivityLog.find(
        scopeFilter.propertyId
          ? {
              complaintId: {
                $in: await Complaint.find(scopeFilter).distinct('_id'),
              },
            }
          : {}
      )
        .sort({ timestamp: -1 })
        .limit(8),
    ]);

    // Monthly trend for the last 6 months
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const monthlyTrendRaw = await Complaint.aggregate([
      {
        $match: {
          ...scopeFilter,
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          total: { $sum: 1 },
          resolved: {
            $sum: {
              $cond: [{ $in: ['$currentStatus', ['Resolved', 'Closed']] }, 1, 0],
            },
          },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyTrend = monthlyTrendRaw.map((item) => ({
      month: `${monthNames[item._id.month - 1]} ${item._id.year}`,
      total: item.total,
      resolved: item.resolved,
    }));

    // Average resolution time in hours for resolved complaints
    const resolvedDocs = await Complaint.find({
      ...scopeFilter,
      workCompletedAt: { $ne: null },
    }).select('createdAt workCompletedAt');

    let avgResolutionHours = 0;
    if (resolvedDocs.length > 0) {
      const totalMs = resolvedDocs.reduce(
        (acc, doc) => acc + Math.max(0, new Date(doc.workCompletedAt) - new Date(doc.createdAt)),
        0
      );
      avgResolutionHours = Number((totalMs / resolvedDocs.length / (1000 * 60 * 60)).toFixed(1));
    }

    res.status(200).json({
      success: true,
      stats: {
        totalComplaints,
        newComplaints,
        pendingComplaints,
        inProgressComplaints,
        resolvedComplaints,
        highPriorityIssues,
        avgResolutionHours,
      },
      charts: {
        categoryBreakdown: categoryStats.map((c) => ({ name: c._id, count: c.count })),
        statusBreakdown: statusStats.map((s) => ({ name: s._id, count: s.count })),
        monthlyTrend,
      },
      recentComplaints,
      recentActivities,
    });
  } catch (error) {
    next(error);
  }
};

const getAllComplaints = async (req, res, next) => {
  try {
    const {
      search,
      category,
      status,
      priority,
      startDate,
      endDate,
      propertyId,
      page = 1,
      limit = 20,
    } = req.query;

    const filter = buildPropertyScopeFilter(req.user, propertyId);

    if (category && category !== 'All') filter.category = category;
    if (status && status !== 'All') filter.currentStatus = status;
    if (priority && priority !== 'All') filter.priority = priority;

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      const matchingStudents = await User.find({ name: regex, role: 'student' }).distinct('_id');
      filter.$or = [
        { complaintId: regex },
        { roomNumber: regex },
        { title: regex },
        { studentId: { $in: matchingStudents } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [complaints, total] = await Promise.all([
      Complaint.find(filter)
        .populate('studentId', 'name email phone building roomNumber')
        .populate('propertyId', 'name code')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Complaint.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      complaints,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

const loadAuthorizedComplaint = async (req, complaintIdParam) => {
  const complaint = await Complaint.findById(complaintIdParam)
    .populate('studentId', 'name email phone building roomNumber')
    .populate('propertyId', 'name code address buildings contactInfo managementInfo');

  if (!complaint) {
    throw new AppError('Complaint not found.', 404);
  }
  if (!hasPropertyAccess(req.user, complaint.propertyId._id)) {
    throw new AppError('You are not authorized to manage complaints for this property.', 403);
  }
  return complaint;
};

const acknowledgeComplaint = async (req, res, next) => {
  try {
    const complaint = await loadAuthorizedComplaint(req, req.params.id);
    const { remarks } = req.body;

    const previousStatus = complaint.currentStatus;
    if (previousStatus === 'Submitted') {
      complaint.currentStatus = 'Acknowledged';
    }
    if (!complaint.acknowledgedAt) {
      complaint.acknowledgedAt = new Date();
    }
    if (remarks && remarks.trim()) {
      complaint.latestManagementRemark = remarks.trim();
    }

    await complaint.save();

    await recordAuditEvent({
      complaint,
      action: 'Complaint Acknowledged',
      previousStatus,
      newStatus: complaint.currentStatus,
      remarks: remarks?.trim() || 'Complaint acknowledged by PG management.',
      user: req.user,
    });

    await notifyUsers({
      userIds: [complaint.studentId._id],
      complaint,
      title: 'Complaint Acknowledged',
      message: `Your complaint ${complaint.complaintId} has been acknowledged by ${req.user.name}.`,
      type: 'status_updated',
    });

    res.status(200).json({
      success: true,
      message: 'Complaint acknowledged successfully.',
      complaint,
    });
  } catch (error) {
    next(error);
  }
};

const assignComplaint = async (req, res, next) => {
  try {
    const complaint = await loadAuthorizedComplaint(req, req.params.id);
    const { name, phone, role, remarks } = req.body;

    if (!name || !name.trim()) {
      return next(new AppError('Maintenance person name is required.', 400));
    }

    const previousStatus = complaint.currentStatus;
    complaint.assignedPerson = {
      name: name.trim(),
      phone: phone?.trim() || '',
      role: role?.trim() || 'Maintenance Technician',
    };
    complaint.assignedAt = new Date();

    if (['Submitted', 'Acknowledged'].includes(previousStatus)) {
      complaint.currentStatus = 'Assigned';
    }
    if (!complaint.acknowledgedAt) {
      complaint.acknowledgedAt = new Date();
    }
    if (remarks && remarks.trim()) {
      complaint.latestManagementRemark = remarks.trim();
    }

    await complaint.save();

    await recordAuditEvent({
      complaint,
      action: 'Maintenance Personnel Assigned',
      previousStatus,
      newStatus: complaint.currentStatus,
      assignedPersonName: complaint.assignedPerson.name,
      remarks:
        remarks?.trim() ||
        `Assigned to ${complaint.assignedPerson.name}${complaint.assignedPerson.phone ? ` (${complaint.assignedPerson.phone})` : ''}`,
      user: req.user,
    });

    await notifyUsers({
      userIds: [complaint.studentId._id],
      complaint,
      title: 'Technician Assigned',
      message: `${complaint.assignedPerson.name} has been assigned to your complaint ${complaint.complaintId}.`,
      type: 'assigned',
    });

    await notifyPropertyManagement({
      propertyId: complaint.propertyId._id,
      complaint,
      title: 'Complaint Assigned',
      message: `${complaint.complaintId} assigned to ${complaint.assignedPerson.name} by ${req.user.name}.`,
      type: 'assigned',
    });

    res.status(200).json({
      success: true,
      message: 'Maintenance personnel assigned successfully.',
      complaint,
    });
  } catch (error) {
    next(error);
  }
};

const updateComplaintStatus = async (req, res, next) => {
  try {
    const complaint = await loadAuthorizedComplaint(req, req.params.id);
    const { status, remarks, resolutionRemarks } = req.body;

    if (!status || !COMPLAINT_STATUSES.includes(status)) {
      return next(new AppError('Invalid complaint status.', 400));
    }

    const previousStatus = complaint.currentStatus;
    const now = new Date();

    complaint.currentStatus = status;

    if (status === 'Acknowledged' && !complaint.acknowledgedAt) {
      complaint.acknowledgedAt = now;
    }
    if (status === 'In Progress' && !complaint.workStartedAt) {
      complaint.workStartedAt = now;
    }
    if (['Resolved', 'Closed'].includes(status)) {
      if (!complaint.workStartedAt) {
        complaint.workStartedAt = now;
      }
      if (!complaint.workCompletedAt) {
        complaint.workCompletedAt = now;
      }
      if (resolutionRemarks && resolutionRemarks.trim()) {
        complaint.resolutionRemarks = resolutionRemarks.trim();
      } else if (remarks && remarks.trim() && !complaint.resolutionRemarks) {
        complaint.resolutionRemarks = remarks.trim();
      }
    }

    const finalRemark = (resolutionRemarks || remarks || '').trim();
    if (finalRemark) {
      complaint.latestManagementRemark = finalRemark;
    }

    await complaint.save();

    const actionLabel =
      status === 'In Progress'
        ? 'Work Started'
        : status === 'Resolved'
        ? 'Complaint Resolved'
        : status === 'Closed'
        ? 'Complaint Closed'
        : `Status Changed to ${status}`;

    await recordAuditEvent({
      complaint,
      action: actionLabel,
      previousStatus,
      newStatus: status,
      remarks: finalRemark || `Status updated from ${previousStatus} to ${status}.`,
      user: req.user,
    });

    const isCompleted = ['Resolved', 'Closed'].includes(status);
    await notifyUsers({
      userIds: [complaint.studentId._id],
      complaint,
      title: isCompleted ? `Complaint ${status}` : `Status Updated: ${status}`,
      message: `Your complaint ${complaint.complaintId} is now "${status}".${finalRemark ? ` Note: ${finalRemark}` : ''}`,
      type: isCompleted ? 'completed' : 'status_updated',
    });

    res.status(200).json({
      success: true,
      message: `Complaint status updated to ${status}.`,
      complaint,
    });
  } catch (error) {
    next(error);
  }
};

const addRemark = async (req, res, next) => {
  try {
    const complaint = await loadAuthorizedComplaint(req, req.params.id);
    const { remarks } = req.body;

    if (!remarks || !remarks.trim()) {
      return next(new AppError('Remark text is required.', 400));
    }

    complaint.latestManagementRemark = remarks.trim();
    await complaint.save();

    await recordAuditEvent({
      complaint,
      action: 'Management Remark Added',
      previousStatus: complaint.currentStatus,
      newStatus: complaint.currentStatus,
      remarks: remarks.trim(),
      user: req.user,
    });

    await notifyUsers({
      userIds: [complaint.studentId._id],
      complaint,
      title: 'New Management Remark',
      message: `Update on ${complaint.complaintId}: ${remarks.trim()}`,
      type: 'remark_added',
    });

    res.status(200).json({
      success: true,
      message: 'Remark added to audit log.',
      complaint,
    });
  } catch (error) {
    next(error);
  }
};

const getComplaintAuditHistory = async (req, res, next) => {
  try {
    const complaint = await loadAuthorizedComplaint(req, req.params.id);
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

const downloadAuditPDF = async (req, res, next) => {
  try {
    const complaint = await loadAuthorizedComplaint(req, req.params.id);
    const activityLogs = await ActivityLog.find({ complaintId: complaint._id }).sort({ timestamp: 1 });

    const pdfBuffer = await generateComplaintAuditPDF({ complaint, activityLogs });
    const filename = `StayCare-Audit-${complaint.complaintId}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};

const getWhatsAppShareData = async (req, res, next) => {
  try {
    const complaint = await loadAuthorizedComplaint(req, req.params.id);
    const message = buildShareSummaryMessage(complaint);
    const filename = `StayCare-Audit-${complaint.complaintId}.pdf`;

    res.status(200).json({
      success: true,
      filename,
      message,
      cloudApiConfigured: isCloudApiConfigured(),
    });
  } catch (error) {
    next(error);
  }
};

// Student Management CRUD (Management / Admin only)
const getStudents = async (req, res, next) => {
  try {
    const { search, propertyId, accountStatus } = req.query;
    const filter = {
      role: 'student',
      ...buildPropertyScopeFilter(req.user, propertyId),
    };

    if (accountStatus && accountStatus !== 'All') {
      filter.accountStatus = accountStatus;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }, { roomNumber: regex }];
    }

    const students = await User.find(filter)
      .populate('propertyId', 'name code')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      students,
    });
  } catch (error) {
    next(error);
  }
};

const createStudent = async (req, res, next) => {
  try {
    const { name, email, password, phone, propertyId, building, roomNumber } = req.body;

    if (!name || !email || !password || !phone || !propertyId || !roomNumber) {
      return next(new AppError('Name, email, password, phone, property, and room number are required.', 400));
    }

    if (!hasPropertyAccess(req.user, propertyId)) {
      return next(new AppError('You are not authorized to add students to this property.', 403));
    }

    const prop = await Property.findById(propertyId);
    if (!prop) {
      return next(new AppError('Property not found.', 404));
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return next(new AppError('A user with this email already exists.', 409));
    }

    const room = await Room.findOne({
      propertyId,
      roomNumber: roomNumber.trim(),
      ...(building ? { building: building.trim() } : {}),
    });

    const student = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      phone: phone.trim(),
      role: 'student',
      propertyId,
      building: building?.trim() || room?.building || 'Block A',
      roomNumber: roomNumber.trim(),
      roomId: room?._id || null,
      accountStatus: 'active',
    });

    if (room) {
      room.occupancy = Math.min(room.capacity, room.occupancy + 1);
      if (room.occupancy >= room.capacity) room.status = 'full';
      await room.save();
    }

    const populated = await User.findById(student._id).populate('propertyId', 'name code');

    res.status(201).json({
      success: true,
      message: 'Student created and assigned to room successfully.',
      student: populated,
    });
  } catch (error) {
    next(error);
  }
};

const updateStudent = async (req, res, next) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: 'student' });
    if (!student) {
      return next(new AppError('Student not found.', 404));
    }

    if (student.propertyId && !hasPropertyAccess(req.user, student.propertyId)) {
      return next(new AppError('You are not authorized to edit this student.', 403));
    }

    const { name, phone, propertyId, building, roomNumber, accountStatus } = req.body;

    const oldPropertyId = student.propertyId;
    const oldRoomNumber = student.roomNumber;
    const oldBuilding = student.building;

    if (propertyId && !hasPropertyAccess(req.user, propertyId)) {
      return next(new AppError('You are not authorized to assign students to the target property.', 403));
    }

    if (name) student.name = name.trim();
    if (phone) student.phone = phone.trim();
    if (propertyId) student.propertyId = propertyId;
    if (building !== undefined) student.building = building.trim();
    if (roomNumber !== undefined) student.roomNumber = roomNumber.trim();
    if (accountStatus && ['active', 'inactive'].includes(accountStatus)) {
      student.accountStatus = accountStatus;
    }

    await student.save();

    // Sync room occupancy if room changed
    if (
      String(oldPropertyId) !== String(student.propertyId) ||
      oldRoomNumber !== student.roomNumber ||
      oldBuilding !== student.building
    ) {
      if (oldPropertyId && oldRoomNumber) {
        const oldRoom = await Room.findOne({
          propertyId: oldPropertyId,
          roomNumber: oldRoomNumber,
          building: oldBuilding,
        });
        if (oldRoom) {
          oldRoom.occupancy = Math.max(0, oldRoom.occupancy - 1);
          if (oldRoom.occupancy < oldRoom.capacity && oldRoom.status === 'full') {
            oldRoom.status = 'available';
          }
          await oldRoom.save();
        }
      }
      if (student.propertyId && student.roomNumber) {
        const newRoom = await Room.findOne({
          propertyId: student.propertyId,
          roomNumber: student.roomNumber,
          building: student.building,
        });
        if (newRoom) {
          newRoom.occupancy = Math.min(newRoom.capacity, newRoom.occupancy + 1);
          if (newRoom.occupancy >= newRoom.capacity) newRoom.status = 'full';
          await newRoom.save();
        }
      }
    }

    const updated = await User.findById(student._id).populate('propertyId', 'name code');

    res.status(200).json({
      success: true,
      message: 'Student details updated successfully.',
      student: updated,
    });
  } catch (error) {
    next(error);
  }
};

const toggleStudentStatus = async (req, res, next) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: 'student' });
    if (!student) {
      return next(new AppError('Student not found.', 404));
    }

    if (student.propertyId && !hasPropertyAccess(req.user, student.propertyId)) {
      return next(new AppError('You are not authorized to modify this student.', 403));
    }

    student.accountStatus = student.accountStatus === 'active' ? 'inactive' : 'active';
    await student.save();

    const updated = await User.findById(student._id).populate('propertyId', 'name code');

    res.status(200).json({
      success: true,
      message: `Student account ${updated.accountStatus === 'active' ? 'activated' : 'deactivated'}.`,
      student: updated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getAllComplaints,
  acknowledgeComplaint,
  assignComplaint,
  updateComplaintStatus,
  addRemark,
  getComplaintAuditHistory,
  downloadAuditPDF,
  getWhatsAppShareData,
  getStudents,
  createStudent,
  updateStudent,
  toggleStudentStatus,
};
