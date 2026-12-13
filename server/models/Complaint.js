const mongoose = require('mongoose');

const COMPLAINT_CATEGORIES = [
  'Electrical Issues',
  'Plumbing Issues',
  'Fan / AC Issues',
  'Furniture Issues',
  'Water Issues',
  'Cleaning / Housekeeping',
  'Wi-Fi / Internet',
  'Other',
];

const COMPLAINT_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

const COMPLAINT_STATUSES = [
  'Submitted',
  'Acknowledged',
  'Assigned',
  'In Progress',
  'On Hold',
  'Resolved',
  'Closed',
];

const complaintSchema = new mongoose.Schema(
  {
    complaintId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
      index: true,
    },
    building: {
      type: String,
      trim: true,
      default: '',
    },
    roomNumber: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: COMPLAINT_CATEGORIES,
      required: [true, 'Complaint category is required'],
    },
    title: {
      type: String,
      required: [true, 'Complaint title is required'],
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      required: [true, 'Complaint description is required'],
      trim: true,
      maxlength: 2000,
    },
    images: [
      {
        filename: String,
        originalName: String,
        url: String,
        mimetype: String,
        size: Number,
      },
    ],
    priority: {
      type: String,
      enum: COMPLAINT_PRIORITIES,
      default: 'Medium',
    },
    currentStatus: {
      type: String,
      enum: COMPLAINT_STATUSES,
      default: 'Submitted',
      index: true,
    },
    assignedPerson: {
      name: { type: String, trim: true, default: '' },
      phone: { type: String, trim: true, default: '' },
      role: { type: String, trim: true, default: '' },
    },
    acknowledgedAt: {
      type: Date,
      default: null,
    },
    assignedAt: {
      type: Date,
      default: null,
    },
    workStartedAt: {
      type: Date,
      default: null,
    },
    workCompletedAt: {
      type: Date,
      default: null,
    },
    resolutionRemarks: {
      type: String,
      trim: true,
      default: '',
    },
    latestManagementRemark: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

complaintSchema.index({ propertyId: 1, currentStatus: 1, createdAt: -1 });
complaintSchema.index({ propertyId: 1, category: 1 });
complaintSchema.index({ propertyId: 1, priority: 1 });
complaintSchema.index({ studentId: 1, createdAt: -1 });

module.exports = {
  Complaint: mongoose.model('Complaint', complaintSchema),
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
};
