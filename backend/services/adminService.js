const userRepository = require('../repositories/userRepository');
const landRepository = require('../repositories/landRepository');
const leaseRepository = require('../repositories/leaseRepository');
const paymentRepository = require('../repositories/paymentRepository');
const User = require('../models/User');
const Land = require('../models/Land');
const ActiveLease = require('../models/ActiveLease');
const Transaction = require('../models/Transaction');
const { getPagination, paginatedResponse } = require('../utils/helpers');

class AdminService {
  async getStats() {
    const [
      totalUsers,
      totalOwners,
      totalSeekers,
      totalLands,
      availableLands,
      leasedLands,
      activeLeases,
      revenueAgg,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'owner' }),
      User.countDocuments({ role: 'user' }),
      Land.countDocuments(),
      Land.countDocuments({ status: 'available' }),
      Land.countDocuments({ status: 'leased' }),
      ActiveLease.countDocuments({ status: 'active' }),
      Transaction.aggregate([
        { $match: { status: 'success' } },
        { $group: { _id: null, total: { $sum: { $ifNull: ['$commissionAmount', 0] } } } },
      ]),
    ]);

    return {
      users: { total: totalUsers, owners: totalOwners, seekers: totalSeekers },
      lands: { total: totalLands, available: availableLands, leased: leasedLands },
      activeLeases,
      revenue: revenueAgg[0] ? revenueAgg[0].total : 0,
    };
  }

  async getDashboard() {
    const [
      totalUsers,
      totalLands,
      activeLeases,
      revenueAgg,
      recentUsers,
      recentLands,
      recentTransactions,
    ] = await Promise.all([
      User.countDocuments(),
      Land.countDocuments(),
      ActiveLease.countDocuments({ status: 'active' }),
      Transaction.aggregate([
        { $match: { status: 'success' } },
        { $group: { _id: null, total: { $sum: { $ifNull: ['$commissionAmount', 0] } } } },
      ]),
      User.find().sort('-createdAt').limit(5).select('fullName email role createdAt'),
      Land.find().sort('-createdAt').limit(5).populate('ownerId', 'fullName'),
      Transaction.find()
        .sort('-createdAt')
        .limit(5)
        .populate('payerId', 'fullName')
        .populate('receiverId', 'fullName'),
    ]);

    return {
      stats: {
        totalUsers,
        totalLands,
        activeLeases,
        revenue: revenueAgg[0] ? revenueAgg[0].total : 0,
      },
      recent: {
        users: recentUsers,
        lands: recentLands,
        transactions: recentTransactions,
      },
    };
  }

  async getUsers(queryParams) {
    const { role, status, search, sort = '-createdAt' } = queryParams;
    const { page, limit, skip } = getPagination(queryParams);

    const filter = {};
    if (role) filter.role = role;
    if (status === 'active') filter.isActive = true;
    if (status === 'blocked') filter.isActive = false;
    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }

    const [users, total] = await Promise.all([
      userRepository.findPaginated(filter, skip, limit),
      userRepository.count(filter),
    ]);

    return paginatedResponse(users, total, page, limit);
  }

  async getUserById(userId) {
    const user = await userRepository.findById(userId);
    if (!user) {
      const err = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    const landsCount =
      user.role === 'owner'
        ? await landRepository.countByOwnerId(user._id)
        : 0;

    return { user, stats: { landsCount } };
  }

  async createUser({ fullName, email, phone, password, role }) {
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

    const safeRole = ['user', 'owner', 'admin'].includes(role) ? role : 'user';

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
      isActive: user.isActive,
    };
  }

  async updateUser(userId, { fullName, phone, email, profileImage, password }) {
    const user = await userRepository.findByIdWithPassword(userId);
    if (!user) {
      const err = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    if (fullName !== undefined) user.fullName = fullName;
    if (phone !== undefined) user.phone = phone;
    if (profileImage !== undefined) user.profileImage = profileImage;
    if (email !== undefined && email.toLowerCase() !== user.email) {
      const taken = await userRepository.findByEmail(email);
      if (taken) {
        const err = new Error('Email already in use');
        err.statusCode = 400;
        throw err;
      }
      user.email = email.toLowerCase();
    }
    if (password) user.password = password;

    const updated = await user.save();
    return {
      _id: updated._id,
      fullName: updated.fullName,
      email: updated.email,
      phone: updated.phone,
      role: updated.role,
      profileImage: updated.profileImage,
      isActive: updated.isActive,
    };
  }

  async updateUserStatus(userId, isActive) {
    const user = await userRepository.findById(userId);
    if (!user) {
      const err = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }
    if (user.role === 'admin') {
      const err = new Error('Cannot change status of an admin account');
      err.statusCode = 400;
      throw err;
    }
    user.isActive = isActive === undefined ? !user.isActive : Boolean(isActive);
    await user.save();
    return { _id: user._id, isActive: user.isActive };
  }

  async updateUserRole(userId, role) {
    if (!['user', 'owner', 'admin'].includes(role)) {
      const err = new Error("role must be 'user', 'owner' or 'admin'");
      err.statusCode = 400;
      throw err;
    }

    const user = await userRepository.findById(userId);
    if (!user) {
      const err = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    if (user.role === 'admin' && role !== 'admin') {
      const adminCount = await userRepository.count({ role: 'admin' });
      if (adminCount <= 1) {
        const err = new Error('Cannot demote the last remaining admin');
        err.statusCode = 400;
        throw err;
      }
    }

    user.role = role;
    await user.save();
    return { _id: user._id, role: user.role };
  }

  async deleteUser(adminUserId, targetUserId) {
    const user = await userRepository.findById(targetUserId);
    if (!user) {
      const err = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }
    if (user._id.toString() === adminUserId.toString()) {
      const err = new Error('You cannot delete your own account');
      err.statusCode = 400;
      throw err;
    }
    if (user.role === 'admin') {
      const adminCount = await userRepository.count({ role: 'admin' });
      if (adminCount <= 1) {
        const err = new Error('Cannot delete the last remaining admin');
        err.statusCode = 400;
        throw err;
      }
    }
    await user.deleteOne();
    return { message: 'User deleted', _id: user._id };
  }
}

module.exports = new AdminService();
