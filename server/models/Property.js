const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Property name is required'],
      trim: true,
      maxlength: 120,
    },
    code: {
      type: String,
      required: [true, 'Property code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 20,
    },
    address: {
      street: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      state: { type: String, trim: true, default: '' },
      pincode: { type: String, trim: true, default: '' },
    },
    buildings: [
      {
        type: String,
        trim: true,
      },
    ],
    contactInfo: {
      phone: { type: String, trim: true, default: '' },
      email: { type: String, trim: true, default: '' },
      emergencyPhone: { type: String, trim: true, default: '' },
    },
    managementInfo: {
      companyName: { type: String, trim: true, default: 'StayCare Accommodations Pvt. Ltd.' },
      managerName: { type: String, trim: true, default: '' },
      managerPhone: { type: String, trim: true, default: '' },
      managerEmail: { type: String, trim: true, default: '' },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Property', propertySchema);
