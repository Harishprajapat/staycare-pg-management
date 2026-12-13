const Notification = require('../models/Notification');
const User = require('../models/User');

let ioInstance = null;

const setSocketIO = (io) => {
  ioInstance = io;
};

const getSocketIO = () => ioInstance;

/**
 * Persists notifications in MongoDB and emits real-time Socket.IO events.
 */
const notifyUsers = async ({ userIds, complaint = null, title, message, type = 'system' }) => {
  if (!userIds || userIds.length === 0) return [];

  const uniqueIds = [...new Set(userIds.map((id) => String(id)))];

  const docs = await Notification.insertMany(
    uniqueIds.map((userId) => ({
      userId,
      complaintId: complaint?._id || null,
      complaintCode: complaint?.complaintId || '',
      title,
      message,
      type,
      isRead: false,
    }))
  );

  if (ioInstance) {
    docs.forEach((doc) => {
      ioInstance.to(`user:${doc.userId}`).emit('notification:new', doc);
    });
  }

  return docs;
};

/**
 * Finds all active management/admin users authorized for a property and notifies them.
 */
const notifyPropertyManagement = async ({ propertyId, complaint, title, message, type }) => {
  const managers = await User.find({
    accountStatus: 'active',
    $or: [
      { role: 'admin' },
      {
        role: 'management',
        $or: [{ propertyId }, { managedProperties: propertyId }],
      },
    ],
  }).select('_id');

  const managerIds = managers.map((m) => m._id);
  const docs = await notifyUsers({
    userIds: managerIds,
    complaint,
    title,
    message,
    type,
  });

  if (ioInstance && complaint) {
    ioInstance.to(`property:${propertyId}:management`).emit('complaint:updated', {
      complaintId: complaint._id,
      complaintCode: complaint.complaintId,
      currentStatus: complaint.currentStatus,
    });
  }

  return docs;
};

module.exports = {
  setSocketIO,
  getSocketIO,
  notifyUsers,
  notifyPropertyManagement,
};
