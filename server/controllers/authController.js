const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Property = require('../models/Property');
const Room = require('../models/Room');
const { AppError } = require('../middleware/errorHandler');

const signToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const sendAuthResponse = (res, statusCode, user, message = 'Success') => {
  const token = signToken(user._id);
  const isProd = process.env.NODE_ENV === 'production';

  res.cookie('staycare_token', token, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  const userObj = user.toObject ? user.toObject() : { ...user };
  delete userObj.password;
  delete userObj.resetPasswordToken;
  delete userObj.resetPasswordExpires;

  res.status(statusCode).json({
    success: true,
    message,
    token,
    user: userObj,
  });
};

// Public student registration
const register = async (req, res, next) => {
  try {
    const { name, email, password, phone, propertyId, building, roomNumber } = req.body;

    if (!name || !email || !password || !phone) {
      return next(new AppError('Name, email, password, and phone number are required.', 400));
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return next(new AppError('An account with this email already exists.', 409));
    }

    let resolvedPropertyId = propertyId || null;
    if (resolvedPropertyId) {
      const prop = await Property.findById(resolvedPropertyId);
      if (!prop || !prop.isActive) {
        return next(new AppError('Selected PG property is invalid or inactive.', 400));
      }
    } else {
      const defaultProp = await Property.findOne({ isActive: true });
      if (defaultProp) {
        resolvedPropertyId = defaultProp._id;
      }
    }

    // Never allow public registration to self-assign management/admin role
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      phone: phone.trim(),
      role: 'student',
      propertyId: resolvedPropertyId,
      building: building?.trim() || 'Block A',
      roomNumber: roomNumber?.trim() || '',
      accountStatus: 'active',
    });

    if (resolvedPropertyId && roomNumber) {
      await Room.findOneAndUpdate(
        {
          propertyId: resolvedPropertyId,
          roomNumber: roomNumber.trim(),
          ...(building ? { building: building.trim() } : {}),
        },
        { $inc: { occupancy: 1 } }
      );
    }

    const populatedUser = await User.findById(user._id).populate(
      'propertyId',
      'name code address buildings contactInfo managementInfo'
    );

    sendAuthResponse(res, 201, populatedUser, 'Registration successful');
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password, portal } = req.body;

    if (!email || !password) {
      return next(new AppError('Please provide both email and password.', 400));
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() })
      .select('+password')
      .populate('propertyId', 'name code address buildings contactInfo managementInfo');

    if (!user || !(await user.comparePassword(password))) {
      return next(new AppError('Invalid email or password.', 401));
    }

    if (user.accountStatus !== 'active') {
      return next(new AppError('Your account is deactivated. Please contact PG management.', 403));
    }

    if (portal === 'student' && user.role !== 'student') {
      return next(new AppError('Please use the Management Portal to sign in with an administrative account.', 403));
    }

    if (portal === 'management' && !['management', 'admin'].includes(user.role)) {
      return next(new AppError('Access denied. This portal is restricted to PG management personnel.', 403));
    }

    sendAuthResponse(res, 200, user, 'Login successful');
  } catch (error) {
    next(error);
  }
};

const logout = (req, res) => {
  res.clearCookie('staycare_token', {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
};

const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    if (!user) {
      return next(new AppError('User not found.', 404));
    }

    if (name) user.name = name.trim();
    if (phone) user.phone = phone.trim();

    if (newPassword) {
      if (!currentPassword) {
        return next(new AppError('Current password is required to set a new password.', 400));
      }
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return next(new AppError('Current password is incorrect.', 400));
      }
      if (newPassword.length < 6) {
        return next(new AppError('New password must be at least 6 characters.', 400));
      }
      user.password = newPassword;
    }

    await user.save();

    const updated = await User.findById(user._id).populate(
      'propertyId',
      'name code address buildings contactInfo managementInfo'
    );

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: updated,
    });
  } catch (error) {
    next(error);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return next(new AppError('Please provide your registered email address.', 400));
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      // Return generic success to prevent email enumeration
      return res.status(200).json({
        success: true,
        message: 'If an account exists with this email, a password reset token has been generated.',
      });
    }

    const rawToken = crypto.randomBytes(20).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 mins
    await user.save({ validateBeforeSave: false });

    const payload = {
      success: true,
      message: 'Password reset token generated. It expires in 15 minutes.',
    };

    // In development mode, return token so local testing works without an external email server
    if (process.env.NODE_ENV !== 'production') {
      payload.resetToken = rawToken;
    }

    res.status(200).json(payload);
  } catch (error) {
    next(error);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return next(new AppError('Reset token and new password are required.', 400));
    }
    if (newPassword.length < 6) {
      return next(new AppError('Password must be at least 6 characters.', 400));
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return next(new AppError('Invalid or expired password reset token.', 400));
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. You can now log in.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  forgotPassword,
  resetPassword,
};
