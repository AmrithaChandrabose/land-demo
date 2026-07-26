const Land = require('../models/Land');

class LandRepository {
  async findPaginated(query = {}, sort = { createdAt: -1 }, skip = 0, limit = 20) {
    return Land.find(query)
      .populate('ownerId', 'fullName email phone profileImage')
      .sort(sort)
      .skip(skip)
      .limit(limit);
  }

  async count(query = {}) {
    return Land.countDocuments(query);
  }

  async findById(id) {
    return Land.findById(id).populate('ownerId', 'fullName email phone profileImage');
  }

  async findRawById(id) {
    return Land.findById(id);
  }

  async findByOwnerId(ownerId, skip = 0, limit = 20) {
    return Land.find({ ownerId }).sort({ createdAt: -1 }).skip(skip).limit(limit);
  }

  async countByOwnerId(ownerId) {
    return Land.countDocuments({ ownerId });
  }

  async create(landData) {
    return Land.create(landData);
  }

  async updateById(id, updateData) {
    return Land.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });
  }

  async deleteById(id) {
    return Land.findByIdAndDelete(id);
  }
}

module.exports = new LandRepository();
