const Property = require('../models/Property');
const Room = require('../models/Room');
const User = require('../models/User');
const { AppError } = require('../middleware/errorHandler');
const { getAuthorizedPropertyIds, hasPropertyAccess } = require('../middleware/auth');

// Public list of active properties (for registration dropdown)
const getPublicProperties = async (req, res, next) => {
  try {
    const properties = await Property.find({ isActive: true }).select('name code address buildings');
    res.status(200).json({
      success: true,
      properties,
    });
  } catch (error) {
    next(error);
  }
};

const getProperties = async (req, res, next) => {
  try {
    const allowedIds = getAuthorizedPropertyIds(req.user);
    const filter = allowedIds === null ? {} : { _id: { $in: allowedIds } };
    const properties = await Property.find(filter).sort({ createdAt: -1 });

    // Attach room counts and student counts
    const enriched = await Promise.all(
      properties.map(async (prop) => {
        const [roomCount, studentCount, rooms] = await Promise.all([
          Room.countDocuments({ propertyId: prop._id }),
          User.countDocuments({ propertyId: prop._id, role: 'student', accountStatus: 'active' }),
          Room.find({ propertyId: prop._id }).select('capacity occupancy'),
        ]);
        const totalCapacity = rooms.reduce((sum, r) => sum + r.capacity, 0);
        const totalOccupancy = rooms.reduce((sum, r) => sum + r.occupancy, 0);
        return {
          ...prop.toObject(),
          stats: {
            roomCount,
            studentCount,
            totalCapacity,
            totalOccupancy,
          },
        };
      })
    );

    res.status(200).json({
      success: true,
      properties: enriched,
    });
  } catch (error) {
    next(error);
  }
};

const createProperty = async (req, res, next) => {
  try {
    const { name, code, address, buildings, contactInfo, managementInfo } = req.body;
    if (!name || !code) {
      return next(new AppError('Property name and code are required.', 400));
    }

    const property = await Property.create({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      address: address || {},
      buildings: Array.isArray(buildings) && buildings.length > 0 ? buildings : ['Block A'],
      contactInfo: contactInfo || {},
      managementInfo: managementInfo || {},
    });

    // If created by a management user, grant them access to this new property
    if (req.user.role === 'management') {
      await User.findByIdAndUpdate(req.user._id, {
        $addToSet: { managedProperties: property._id },
      });
    }

    res.status(201).json({
      success: true,
      message: 'PG property created successfully.',
      property,
    });
  } catch (error) {
    next(error);
  }
};

const updateProperty = async (req, res, next) => {
  try {
    if (!hasPropertyAccess(req.user, req.params.id)) {
      return next(new AppError('Not authorized to update this property.', 403));
    }

    const property = await Property.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!property) {
      return next(new AppError('Property not found.', 404));
    }

    res.status(200).json({
      success: true,
      message: 'Property updated successfully.',
      property,
    });
  } catch (error) {
    next(error);
  }
};

const getRooms = async (req, res, next) => {
  try {
    const allowedIds = getAuthorizedPropertyIds(req.user);
    const filter = {};

    if (req.query.propertyId && req.query.propertyId !== 'All') {
      if (allowedIds !== null && !allowedIds.includes(String(req.query.propertyId))) {
        return next(new AppError('Not authorized to view rooms for this property.', 403));
      }
      filter.propertyId = req.query.propertyId;
    } else if (allowedIds !== null) {
      filter.propertyId = { $in: allowedIds };
    }

    if (req.query.building && req.query.building !== 'All') {
      filter.building = req.query.building;
    }

    const rooms = await Room.find(filter)
      .populate('propertyId', 'name code')
      .sort({ building: 1, floor: 1, roomNumber: 1 });

    res.status(200).json({
      success: true,
      rooms,
    });
  } catch (error) {
    next(error);
  }
};

const createRoom = async (req, res, next) => {
  try {
    const { propertyId, roomNumber, building, floor, capacity, roomType } = req.body;
    if (!propertyId || !roomNumber || !building) {
      return next(new AppError('Property, building, and room number are required.', 400));
    }
    if (!hasPropertyAccess(req.user, propertyId)) {
      return next(new AppError('Not authorized to add rooms to this property.', 403));
    }

    const room = await Room.create({
      propertyId,
      roomNumber: roomNumber.trim(),
      building: building.trim(),
      floor: Number(floor) || 1,
      capacity: Number(capacity) || 2,
      roomType: roomType || 'Double',
      occupancy: 0,
      status: 'available',
    });

    // Ensure building is listed on the property
    await Property.findByIdAndUpdate(propertyId, {
      $addToSet: { buildings: building.trim() },
    });

    const populated = await Room.findById(room._id).populate('propertyId', 'name code');

    res.status(201).json({
      success: true,
      message: 'Room created successfully.',
      room: populated,
    });
  } catch (error) {
    next(error);
  }
};

const updateRoom = async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) {
      return next(new AppError('Room not found.', 404));
    }
    if (!hasPropertyAccess(req.user, room.propertyId)) {
      return next(new AppError('Not authorized to update this room.', 403));
    }

    const { roomNumber, building, floor, capacity, roomType, status } = req.body;
    if (roomNumber) room.roomNumber = roomNumber.trim();
    if (building) room.building = building.trim();
    if (floor !== undefined) room.floor = Number(floor);
    if (capacity !== undefined) room.capacity = Number(capacity);
    if (roomType) room.roomType = roomType;
    if (status) room.status = status;

    await room.save();
    const populated = await Room.findById(room._id).populate('propertyId', 'name code');

    res.status(200).json({
      success: true,
      message: 'Room updated successfully.',
      room: populated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublicProperties,
  getProperties,
  createProperty,
  updateProperty,
  getRooms,
  createRoom,
  updateRoom,
};
