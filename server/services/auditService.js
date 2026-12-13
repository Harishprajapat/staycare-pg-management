const ActivityLog = require('../models/ActivityLog');

/**
 * Creates an immutable audit log entry with a server-generated timestamp.
 */
const recordAuditEvent = async ({
  complaint,
  action,
  previousStatus = null,
  newStatus = null,
  remarks = '',
  assignedPersonName = '',
  user,
}) => {
  return ActivityLog.create({
    complaintId: complaint._id,
    complaintCode: complaint.complaintId,
    action,
    previousStatus,
    newStatus,
    remarks,
    assignedPersonName,
    performedBy: user._id,
    performedByName: user.name,
    performedByRole: user.role,
    timestamp: new Date(),
  });
};

module.exports = { recordAuditEvent };
