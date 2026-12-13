require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Property = require('../models/Property');
const Room = require('../models/Room');
const User = require('../models/User');
const { Complaint } = require('../models/Complaint');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');

/**
 * DESTRUCTIVE DEVELOPMENT-ONLY SEED SCRIPT
 *
 * WARNING: This script deletes ALL existing records in Notification, ActivityLog,
 * Complaint, Room, User, and Property collections before inserting demo data.
 * Never run this against a database with data you want to keep.
 *
 * To safely create your initial management account on an existing database, use:
 *   npm run setup:manager
 */
const seedDatabase = async () => {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to run destructive seed script in production environment.');
    process.exit(1);
  }

  await connectDB();

  console.log('WARNING: Clearing ALL existing data in development database...');
  await Promise.all([
    Notification.deleteMany({}),
    ActivityLog.deleteMany({}),
    Complaint.deleteMany({}),
    Room.deleteMany({}),
    User.deleteMany({}),
    Property.deleteMany({}),
  ]);

  // 1. Properties
  const [prop1, prop2] = await Property.create([
    {
      name: 'StayCare Koramangala Residency',
      code: 'SC-KRM',
      address: {
        street: '42, 4th Block, Koramangala',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560034',
      },
      buildings: ['Block A', 'Block B'],
      contactInfo: {
        phone: '+91 80 4123 9000',
        email: 'koramangala@staycare.in',
        emergencyPhone: '+91 98450 11223',
      },
      managementInfo: {
        companyName: 'StayCare Accommodations Pvt. Ltd.',
        managerName: 'Vikram Mehta',
        managerPhone: '+91 98450 11223',
        managerEmail: 'manager@staycare.in',
      },
    },
    {
      name: 'StayCare HSR Executive PG',
      code: 'SC-HSR',
      address: {
        street: '18, Sector 2, HSR Layout',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560102',
      },
      buildings: ['Tower 1'],
      contactInfo: {
        phone: '+91 80 4123 9050',
        email: 'hsr@staycare.in',
        emergencyPhone: '+91 98450 44556',
      },
      managementInfo: {
        companyName: 'StayCare Accommodations Pvt. Ltd.',
        managerName: 'Vikram Mehta',
        managerPhone: '+91 98450 11223',
        managerEmail: 'manager@staycare.in',
      },
    },
  ]);

  // 2. Rooms
  const rooms = await Room.create([
    { propertyId: prop1._id, roomNumber: '101', building: 'Block A', floor: 1, capacity: 2, occupancy: 2, roomType: 'Double', status: 'full' },
    { propertyId: prop1._id, roomNumber: '102', building: 'Block A', floor: 1, capacity: 2, occupancy: 1, roomType: 'Double', status: 'available' },
    { propertyId: prop1._id, roomNumber: '201', building: 'Block A', floor: 2, capacity: 3, occupancy: 1, roomType: 'Triple', status: 'available' },
    { propertyId: prop1._id, roomNumber: '305', building: 'Block B', floor: 3, capacity: 1, occupancy: 1, roomType: 'Single', status: 'full' },
    { propertyId: prop2._id, roomNumber: '401', building: 'Tower 1', floor: 4, capacity: 2, occupancy: 1, roomType: 'Double', status: 'available' },
  ]);

  // 3. Users (password hashed automatically by User pre-save hook)
  const devPassword = 'Password@123';

  const manager = await User.create({
    name: 'Vikram Mehta',
    email: 'manager@staycare.in',
    password: devPassword,
    phone: '+91 98450 11223',
    role: 'management',
    propertyId: prop1._id,
    managedProperties: [prop1._id, prop2._id],
    accountStatus: 'active',
  });

  const admin = await User.create({
    name: 'Ananya Sharma',
    email: 'admin@staycare.in',
    password: devPassword,
    phone: '+91 98450 00001',
    role: 'admin',
    propertyId: prop1._id,
    accountStatus: 'active',
  });

  const [student1, student2, student3, student4] = await User.create([
    {
      name: 'Aarav Patel',
      email: 'aarav@student.in',
      password: devPassword,
      phone: '+91 98765 43210',
      role: 'student',
      propertyId: prop1._id,
      building: 'Block A',
      roomNumber: '101',
      roomId: rooms[0]._id,
      accountStatus: 'active',
    },
    {
      name: 'Priya Nair',
      email: 'priya@student.in',
      password: devPassword,
      phone: '+91 98765 43211',
      role: 'student',
      propertyId: prop1._id,
      building: 'Block A',
      roomNumber: '201',
      roomId: rooms[2]._id,
      accountStatus: 'active',
    },
    {
      name: 'Rohan Verma',
      email: 'rohan@student.in',
      password: devPassword,
      phone: '+91 98765 43212',
      role: 'student',
      propertyId: prop1._id,
      building: 'Block B',
      roomNumber: '305',
      roomId: rooms[3]._id,
      accountStatus: 'active',
    },
    {
      name: 'Neha Kulkarni',
      email: 'neha@student.in',
      password: devPassword,
      phone: '+91 98765 43213',
      role: 'student',
      propertyId: prop2._id,
      building: 'Tower 1',
      roomNumber: '401',
      roomId: rooms[4]._id,
      accountStatus: 'active',
    },
  ]);

  const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000);

  // 4. Sample Complaints + Chronological Audit Logs
  const c1 = await Complaint.create({
    complaintId: 'SC-2026-0001',
    studentId: student1._id,
    propertyId: prop1._id,
    building: 'Block A',
    roomNumber: '101',
    category: 'Fan / AC Issues',
    title: 'Split AC not cooling and leaking water',
    description: 'The split AC in Room 101 has been blowing warm air since last night and water is dripping onto the study desk.',
    priority: 'High',
    currentStatus: 'Resolved',
    assignedPerson: { name: 'Ramesh Kumar', phone: '+91 99001 22334', role: 'HVAC Technician' },
    acknowledgedAt: hoursAgo(46),
    assignedAt: hoursAgo(44),
    workStartedAt: hoursAgo(40),
    workCompletedAt: hoursAgo(36),
    resolutionRemarks: 'Cleaned clogged drain pipe and refilled refrigerant gas. Cooling tested at 18°C.',
    latestManagementRemark: 'Cleaned clogged drain pipe and refilled refrigerant gas. Cooling tested at 18°C.',
    createdAt: hoursAgo(48),
    updatedAt: hoursAgo(36),
  });

  await ActivityLog.insertMany([
    {
      complaintId: c1._id,
      complaintCode: c1.complaintId,
      action: 'Complaint Submitted',
      previousStatus: null,
      newStatus: 'Submitted',
      remarks: 'Submitted by Aarav Patel (Room 101) - Priority: High',
      performedBy: student1._id,
      performedByName: student1.name,
      performedByRole: 'student',
      timestamp: hoursAgo(48),
    },
    {
      complaintId: c1._id,
      complaintCode: c1.complaintId,
      action: 'Complaint Acknowledged',
      previousStatus: 'Submitted',
      newStatus: 'Acknowledged',
      remarks: 'Acknowledged by PG management. Scheduling HVAC technician.',
      performedBy: manager._id,
      performedByName: manager.name,
      performedByRole: manager.role,
      timestamp: hoursAgo(46),
    },
    {
      complaintId: c1._id,
      complaintCode: c1.complaintId,
      action: 'Maintenance Personnel Assigned',
      previousStatus: 'Acknowledged',
      newStatus: 'Assigned',
      assignedPersonName: 'Ramesh Kumar',
      remarks: 'Assigned to Ramesh Kumar (+91 99001 22334)',
      performedBy: manager._id,
      performedByName: manager.name,
      performedByRole: manager.role,
      timestamp: hoursAgo(44),
    },
    {
      complaintId: c1._id,
      complaintCode: c1.complaintId,
      action: 'Work Started',
      previousStatus: 'Assigned',
      newStatus: 'In Progress',
      remarks: 'Technician reached Room 101 and started AC inspection.',
      performedBy: manager._id,
      performedByName: manager.name,
      performedByRole: manager.role,
      timestamp: hoursAgo(40),
    },
    {
      complaintId: c1._id,
      complaintCode: c1.complaintId,
      action: 'Complaint Resolved',
      previousStatus: 'In Progress',
      newStatus: 'Resolved',
      remarks: 'Cleaned clogged drain pipe and refilled refrigerant gas. Cooling tested at 18°C.',
      performedBy: manager._id,
      performedByName: manager.name,
      performedByRole: manager.role,
      timestamp: hoursAgo(36),
    },
  ]);

  const c2 = await Complaint.create({
    complaintId: 'SC-2026-0002',
    studentId: student2._id,
    propertyId: prop1._id,
    building: 'Block A',
    roomNumber: '201',
    category: 'Plumbing Issues',
    title: 'Bathroom washbasin tap continuously leaking',
    description: 'The hot water tap in the attached bathroom is dripping continuously even when fully closed.',
    priority: 'Medium',
    currentStatus: 'In Progress',
    assignedPerson: { name: 'Suresh Yadav', phone: '+91 99001 55667', role: 'Plumber' },
    acknowledgedAt: hoursAgo(18),
    assignedAt: hoursAgo(16),
    workStartedAt: hoursAgo(4),
    latestManagementRemark: 'Plumber is replacing the ceramic cartridge.',
    createdAt: hoursAgo(20),
    updatedAt: hoursAgo(4),
  });

  await ActivityLog.insertMany([
    {
      complaintId: c2._id,
      complaintCode: c2.complaintId,
      action: 'Complaint Submitted',
      previousStatus: null,
      newStatus: 'Submitted',
      remarks: 'Submitted by Priya Nair (Room 201) - Priority: Medium',
      performedBy: student2._id,
      performedByName: student2.name,
      performedByRole: 'student',
      timestamp: hoursAgo(20),
    },
    {
      complaintId: c2._id,
      complaintCode: c2.complaintId,
      action: 'Maintenance Personnel Assigned',
      previousStatus: 'Submitted',
      newStatus: 'Assigned',
      assignedPersonName: 'Suresh Yadav',
      remarks: 'Assigned to Suresh Yadav (Plumber)',
      performedBy: manager._id,
      performedByName: manager.name,
      performedByRole: manager.role,
      timestamp: hoursAgo(16),
    },
    {
      complaintId: c2._id,
      complaintCode: c2.complaintId,
      action: 'Work Started',
      previousStatus: 'Assigned',
      newStatus: 'In Progress',
      remarks: 'Plumber is replacing the ceramic cartridge.',
      performedBy: manager._id,
      performedByName: manager.name,
      performedByRole: manager.role,
      timestamp: hoursAgo(4),
    },
  ]);

  const c3 = await Complaint.create({
    complaintId: 'SC-2026-0003',
    studentId: student3._id,
    propertyId: prop1._id,
    building: 'Block B',
    roomNumber: '305',
    category: 'Wi-Fi / Internet',
    title: 'No internet connectivity on 3rd floor Block B',
    description: 'Wi-Fi signal is visible but shows "No Internet" since 9 AM today. Affecting online classes.',
    priority: 'Urgent',
    currentStatus: 'Submitted',
    createdAt: hoursAgo(2),
    updatedAt: hoursAgo(2),
  });

  await ActivityLog.create({
    complaintId: c3._id,
    complaintCode: c3.complaintId,
    action: 'Complaint Submitted',
    previousStatus: null,
    newStatus: 'Submitted',
    remarks: 'Submitted by Rohan Verma (Room 305) - Priority: Urgent',
    performedBy: student3._id,
    performedByName: student3.name,
    performedByRole: 'student',
    timestamp: hoursAgo(2),
  });

  const c4 = await Complaint.create({
    complaintId: 'SC-2026-0004',
    studentId: student4._id,
    propertyId: prop2._id,
    building: 'Tower 1',
    roomNumber: '401',
    category: 'Electrical Issues',
    title: 'Power socket near study table sparking',
    description: 'The 3-pin socket near the window sparks when plugging in a laptop charger.',
    priority: 'Urgent',
    currentStatus: 'Assigned',
    assignedPerson: { name: 'Mahesh Electrician', phone: '+91 99001 88990', role: 'Electrician' },
    acknowledgedAt: hoursAgo(5),
    assignedAt: hoursAgo(4),
    latestManagementRemark: 'Electrician scheduled for 4 PM visit.',
    createdAt: hoursAgo(6),
    updatedAt: hoursAgo(4),
  });

  await ActivityLog.insertMany([
    {
      complaintId: c4._id,
      complaintCode: c4.complaintId,
      action: 'Complaint Submitted',
      previousStatus: null,
      newStatus: 'Submitted',
      remarks: 'Submitted by Neha Kulkarni (Room 401) - Priority: Urgent',
      performedBy: student4._id,
      performedByName: student4.name,
      performedByRole: 'student',
      timestamp: hoursAgo(6),
    },
    {
      complaintId: c4._id,
      complaintCode: c4.complaintId,
      action: 'Maintenance Personnel Assigned',
      previousStatus: 'Submitted',
      newStatus: 'Assigned',
      assignedPersonName: 'Mahesh Electrician',
      remarks: 'Electrician scheduled for 4 PM visit.',
      performedBy: manager._id,
      performedByName: manager.name,
      performedByRole: manager.role,
      timestamp: hoursAgo(4),
    },
  ]);

  // 5. Notifications
  await Notification.insertMany([
    {
      userId: manager._id,
      complaintId: c3._id,
      complaintCode: c3.complaintId,
      title: 'New Urgent Priority Complaint',
      message: `${c3.complaintId}: ${c3.title} (Room 305, Wi-Fi / Internet)`,
      type: 'complaint_created',
      isRead: false,
    },
    {
      userId: student1._id,
      complaintId: c1._id,
      complaintCode: c1.complaintId,
      title: 'Complaint Resolved',
      message: `Your complaint ${c1.complaintId} is now "Resolved". Note: Cleaned clogged drain pipe and refilled refrigerant gas.`,
      type: 'completed',
      isRead: false,
    },
    {
      userId: student2._id,
      complaintId: c2._id,
      complaintCode: c2.complaintId,
      title: 'Status Updated: In Progress',
      message: `Your complaint ${c2.complaintId} is now "In Progress". Note: Plumber is replacing the ceramic cartridge.`,
      type: 'status_updated',
      isRead: false,
    },
  ]);

  console.log('Seed completed successfully!');
  console.log('Development accounts (Password: Password@123):');
  console.log('  Management: manager@staycare.in');
  console.log('  Admin:      admin@staycare.in');
  console.log('  Student 1:  aarav@student.in');
  console.log('  Student 2:  priya@student.in');
  await mongoose.connection.close();
  process.exit(0);
};

seedDatabase().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
