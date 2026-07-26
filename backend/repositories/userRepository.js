const User = require('../models/User');

class UserRepository {
  async findByEmail(email) {
    return User.findOne({ email: email.toLowerCase() });
  }

  async findWithPasswordByEmail(email) {
    return User.findOne({ email: email.toLowerCase() }).select('+password');
  }

  async findById(id) {
    return User.findById(id);
  }

  async findByIdWithPassword(id) {
    return User.findById(id).select('+password');
  }

  async create(userData) {
    return User.create(userData);
  }

  async updateById(id, updateData) {
    return User.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });
  }

  async findByResetToken(hashedToken) {
    return User.findOne({
      resetToken: hashedToken,
      resetTokenExpiry: { $gt: Date.now() },
    }).select('+password');
  }

  async findPaginated(query = {}, skip = 0, limit = 20) {
    return User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit);
  }

  async count(query = {}) {
    return User.countDocuments(query);
  }
}

module.exports = new UserRepository();
