const crypto = require('crypto');
const userRepository = require('../repositories/userRepository');
const { generateToken } = require('../utils/helpers');

class AuthService {
  async register({ fullName, email, phone, password, role }) {
    if (!fullName || !email || !phone || !password) {
      const err = new Error('fullName, email, phone and password are required');
      err.statusCode = 400;
      throw err;
    }

    const exists = await userRepository.findByEmail(email);
    if (exists) {
      const err = new Error('Email already registered');
      err.statusCode = 400;
      throw err;
    }

    const safeRole = ['user', 'owner'].includes(role) ? role : 'user';

    const user = await userRepository.create({
      fullName,
      email,
      phone,
      password,
      role: safeRole,
    });

    return {
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      profileImage: user.profileImage,
      token: generateToken(user._id, user.role),
    };
  }

  async login({ email, password }) {
    if (!email || !password) {
      const err = new Error('Email and password are required');
      err.statusCode = 400;
      throw err;
    }

    const user = await userRepository.findWithPasswordByEmail(email);
    if (!user || !(await user.matchPassword(password))) {
      const err = new Error('Invalid email or password');
      err.statusCode = 401;
      throw err;
    }
    if (!user.isActive) {
      const err = new Error('Account is deactivated');
      err.statusCode = 403;
      throw err;
    }

    return {
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      profileImage: user.profileImage,
      token: generateToken(user._id, user.role),
    };
  }

  async updateProfile(userId, { fullName, phone, profileImage, password }) {
    const user = await userRepository.findByIdWithPassword(userId);
    if (!user) {
      const err = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    if (fullName !== undefined) user.fullName = fullName;
    if (phone !== undefined) user.phone = phone;
    if (profileImage !== undefined) user.profileImage = profileImage;
    if (password) user.password = password;

    const updated = await user.save();

    return {
      _id: updated._id,
      fullName: updated.fullName,
      email: updated.email,
      phone: updated.phone,
      role: updated.role,
      profileImage: updated.profileImage,
    };
  }

  async forgotPassword(email) {
    const user = await userRepository.findByEmail(email || '');
    if (!user) {
      return {
        message: 'If that email exists, a reset link has been sent.',
      };
    }

    const rawToken = crypto.randomBytes(20).toString('hex');
    user.resetToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    user.resetTokenExpiry = Date.now() + 60 * 60 * 1000;
    await user.save();

    return {
      message: 'Password reset token generated (demo).',
      resetToken: rawToken,
      note: 'Send this token to POST /api/auth/reset-password with the new password.',
    };
  }

  async resetPassword({ resetToken, password }) {
    if (!resetToken || !password) {
      const err = new Error('resetToken and password are required');
      err.statusCode = 400;
      throw err;
    }

    const hashed = crypto.createHash('sha256').update(resetToken).digest('hex');
    const user = await userRepository.findByResetToken(hashed);

    if (!user) {
      const err = new Error('Invalid or expired reset token');
      err.statusCode = 400;
      throw err;
    }

    user.password = password;
    user.resetToken = undefined;
    user.resetTokenExpiry = undefined;
    await user.save();

    return { message: 'Password reset successful' };
  }
}

module.exports = new AuthService();
