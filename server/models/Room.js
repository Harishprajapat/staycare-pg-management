const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema(
  {
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
    },
    roomNumber: {
      type: String,
      required: [true, 'Room number is required'],
      trim: true,
    },
    building: {
      type: String,
      required: [true, 'Building name is required'],
      trim: true,
    },
    floor: {
      type: Number,
      required: true,
      default: 1,
    },
    capacity: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
      default: 2,
    },
    occupancy: {
      type: Number,
      default: 0,
      min: 0,
    },
    roomType: {
      type: String,
      enum: ['Single', 'Double', 'Triple', 'Four Sharing'],
      default: 'Double',
    },
    status: {
      type: String,
      enum: ['available', 'full', 'maintenance'],
      default: 'available',
    },
  },
  {
    timestamps: true,
  }
);

roomSchema.index({ propertyId: 1, building: 1, roomNumber: 1 }, { unique: true });

module.exports = mongoose.model('Room', roomSchema);
