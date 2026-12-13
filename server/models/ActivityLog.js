const mongoose = require('mongoose');

/**
 * Immutable audit trail for every complaint action.
 * Never expose update or delete endpoints for ActivityLog in normal application flow.
 */
const activityLogSchema = new mongoose.Schema(
  {
    complaintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
      index: true,
    },
    complaintCode: {
      type: String,
      required: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
    },
    previousStatus: {
      type: String,
      default: null,
    },
    newStatus: {
      type: String,
      default: null,
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
    },
    assignedPersonName: {
      type: String,
      trim: true,
      default: '',
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    performedByName: {
      type: String,
      required: true,
    },
    performedByRole: {
      type: String,
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  {
    timestamps: false,
  }
);

activityLogSchema.index({ complaintId: 1, timestamp: 1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
