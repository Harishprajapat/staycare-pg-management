const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const User = require('../models/User');
const Property = require('../models/Property');
const { Complaint } = require('../models/Complaint');
const { provisionInitialManager } = require('../services/managerProvisionService');

// Isolated test database — never connects to the user's configured database in .env
const TEST_MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/staycare_pg_provision_test';

describe('provisionInitialManager', () => {
  let existingProperty;
  let existingStudent;
  let existingComplaint;

  before(async () => {
    await mongoose.connect(TEST_MONGO_URI);
  });

  after(async () => {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase();
      await mongoose.connection.close();
    }
  });

  beforeEach(async () => {
    await Promise.all([
      Complaint.deleteMany({}),
      User.deleteMany({}),
      Property.deleteMany({}),
    ]);

    existingProperty = await Property.create({
      name: 'Existing Residency',
      code: 'EX-RES',
      buildings: ['Block A'],
      isActive: true,
    });

    existingStudent = await User.create({
      name: 'Existing Student',
      email: 'student@example.com',
      password: 'StudentPass@123',
      phone: '+91 90000 11111',
      role: 'student',
      propertyId: existingProperty._id,
      building: 'Block A',
      roomNumber: '101',
      accountStatus: 'active',
    });

    existingComplaint = await Complaint.create({
      complaintId: 'SC-TEST-0001',
      studentId: existingStudent._id,
      propertyId: existingProperty._id,
      building: 'Block A',
      roomNumber: '101',
      category: 'Electrical Issues',
      title: 'Existing Light Issue',
      description: 'Light flickers in room 101.',
      priority: 'Medium',
      currentStatus: 'Submitted',
    });
  });

  it('provisions an initial management user with hashed password and preserves unrelated records', async () => {
    const rawPassword = 'OperatorSecret@2026';

    const created = await provisionInitialManager({
      name: 'Primary Manager',
      email: 'Manager@Example.com',
      password: rawPassword,
      phone: '+91 98000 22222',
      propertyCode: 'ex-res',
    });

    assert.equal(created.name, 'Primary Manager');
    assert.equal(created.email, 'manager@example.com');
    assert.equal(created.role, 'management');
    assert.equal(created.accountStatus, 'active');
    assert.equal(String(created.propertyId), String(existingProperty._id));
    assert.equal(created.managedProperties.length, 1);
    assert.equal('password' in created, false);

    // Verify password hashing in DB
    const dbManager = await User.findById(created._id).select('+password');
    assert.ok(dbManager);
    assert.notEqual(dbManager.password, rawPassword);
    assert.match(dbManager.password, /^\$2[aby]\$12\$/);
    assert.equal(await dbManager.comparePassword(rawPassword), true);
    assert.equal(await dbManager.comparePassword('WrongPassword'), false);

    // Verify unrelated records are completely preserved
    const studentCount = await User.countDocuments({ role: 'student' });
    const propertyCount = await Property.countDocuments({});
    const complaintCount = await Complaint.countDocuments({});
    const preservedStudent = await User.findById(existingStudent._id);
    const preservedComplaint = await Complaint.findById(existingComplaint._id);

    assert.equal(studentCount, 1);
    assert.equal(propertyCount, 1);
    assert.equal(complaintCount, 1);
    assert.equal(preservedStudent.email, 'student@example.com');
    assert.equal(preservedComplaint.title, 'Existing Light Issue');
  });

  it('refuses to create a second management account when a management or admin account already exists', async () => {
    await provisionInitialManager({
      name: 'First Manager',
      email: 'first@example.com',
      password: 'StrongPassword1',
      phone: '+91 98000 33333',
    });

    await assert.rejects(
      () =>
        provisionInitialManager({
          name: 'Second Manager',
          email: 'second@example.com',
          password: 'StrongPassword2',
          phone: '+91 98000 44444',
        }),
      /already exists/i
    );

    const managerCount = await User.countDocuments({ role: { $in: ['management', 'admin'] } });
    assert.equal(managerCount, 1);
  });

  it('refuses to overwrite an existing non-management account with the same email', async () => {
    await assert.rejects(
      () =>
        provisionInitialManager({
          name: 'Overwrite Attempt',
          email: 'student@example.com',
          password: 'StrongPassword1',
          phone: '+91 98000 55555',
        }),
      /already exists/i
    );

    const unchangedStudent = await User.findById(existingStudent._id);
    assert.equal(unchangedStudent.role, 'student');
    assert.equal(unchangedStudent.name, 'Existing Student');
  });

  it('validates required fields and rejects unknown property codes', async () => {
    await assert.rejects(
      () =>
        provisionInitialManager({
          name: '',
          email: 'mgr@example.com',
          password: 'StrongPassword1',
          phone: '+91 98000 66666',
        }),
      /name is required/i
    );

    await assert.rejects(
      () =>
        provisionInitialManager({
          name: 'Mgr',
          email: 'mgr@example.com',
          password: '123',
          phone: '+91 98000 66666',
        }),
      /at least 6 characters/i
    );

    await assert.rejects(
      () =>
        provisionInitialManager({
          name: 'Mgr',
          email: 'mgr@example.com',
          password: 'StrongPassword1',
          phone: '+91 98000 66666',
          propertyCode: 'NON-EXISTENT',
        }),
      /not found/i
    );
  });
});
