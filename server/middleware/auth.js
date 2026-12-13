const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authenticate = async (req, res, next) => {
  try {
    let token = req.cookies?.staycare_token;

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).populate('propertyId', 'name code address buildings contactInfo managementInfo');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account no longer exists.',
      });
    }

    if (user.accountStatus !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact PG management.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session expired. Please log in again.',
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Invalid authentication token.',
    });
  }
};

const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to perform this action.',
      });
    }
    next();
  };
};

/**
 * Returns the list of property ObjectId strings a management/admin user can access.
 * Admins have unrestricted access (returns null to indicate all properties).
 */
const getAuthorizedPropertyIds = (user) => {
  if (user.role === 'admin') return null;
  const ids = new Set();
  if (user.propertyId) {
    ids.add(String(user.propertyId._id || user.propertyId));
  }
  if (Array.isArray(user.managedProperties)) {
    user.managedProperties.forEach((p) => {
      if (p) ids.add(String(p._id || p));
    });
  }
  return Array.from(ids);
};

const hasPropertyAccess = (user, propertyId) => {
  if (user.role === 'admin') return true;
  const allowed = getAuthorizedPropertyIds(user);
  return allowed.includes(String(propertyId?._id || propertyId));
};

module.exports = {
  authenticate,
  authorizeRoles,
  getAuthorizedPropertyIds,
  hasPropertyAccess,
};
