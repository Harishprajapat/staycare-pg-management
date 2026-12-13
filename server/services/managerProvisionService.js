const mongoose = require('mongoose');
const User = require('../models/User');
const Property = require('../models/Property');

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

/**
 * Non-destructively provisions the initial management account.
 * Refuses to run if any management/admin account already exists or if the email is already taken.
 */
const provisionInitialManager = async ({
  name,
  email,
  password,
  phone,
  propertyCode = '',
  propertyId = '',
}) => {
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.toLowerCase().trim() : '';
  const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  if (!cleanName) {
    throw new Error('Manager name is required.');
  }
  if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
    throw new Error('A valid email address is required.');
  }
  if (!rawPassword || rawPassword.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }
  if (!cleanPhone) {
    throw new Error('Phone number is required.');
  }

  // Never allow creating another initial manager if a management/admin account already exists
  const existingManager = await User.exists({ role: { $in: ['management', 'admin'] } });
  if (existingManager) {
    throw new Error(
      'A management or admin account already exists. Refusing to create another initial manager.'
    );
  }

  // Never overwrite an existing account (e.g. a student using the same email)
  const existingEmail = await User.exists({ email: cleanEmail });
  if (existingEmail) {
    throw new Error(
      'An account with this email already exists. Refusing to overwrite existing account.'
    );
  }

  let resolvedProperty = null;
  if (propertyId) {
    if (!mongoose.Types.ObjectId.isValid(propertyId)) {
      throw new Error('Invalid property ID format.');
    }
    resolvedProperty = await Property.findOne({ _id: propertyId, isActive: true });
    if (!resolvedProperty) {
      throw new Error('Specified property ID was not found or is inactive.');
    }
  } else if (propertyCode && propertyCode.trim()) {
    resolvedProperty = await Property.findOne({
      code: propertyCode.trim().toUpperCase(),
      isActive: true,
    });
    if (!resolvedProperty) {
      throw new Error(
        `Property with code "${propertyCode.trim().toUpperCase()}" was not found or is inactive.`
      );
    }
  }

  const manager = await User.create({
    name: cleanName,
    email: cleanEmail,
    password: rawPassword,
    phone: cleanPhone,
    role: 'management',
    propertyId: resolvedProperty ? resolvedProperty._id : null,
    managedProperties: resolvedProperty ? [resolvedProperty._id] : [],
    accountStatus: 'active',
  });

  return {
    _id: manager._id,
    name: manager.name,
    email: manager.email,
    phone: manager.phone,
    role: manager.role,
    propertyId: manager.propertyId,
    managedProperties: manager.managedProperties,
    accountStatus: manager.accountStatus,
    createdAt: manager.createdAt,
  };
};

module.exports = { provisionInitialManager };
