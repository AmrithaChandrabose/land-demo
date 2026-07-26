const ActiveLease = require('../models/ActiveLease');

class LeaseRepository {
  async create(leaseData) {
    return ActiveLease.create(leaseData);
  }

  async findById(id) {
    return ActiveLease.findById(id);
  }

  async findByIdWithDetails(id) {
    return ActiveLease.findById(id)
      .populate('landId')
      .populate('seekerId', 'fullName email phone profileImage')
      .populate('ownerId', 'fullName email phone profileImage')
      .populate('requestId');
  }

  async findBySeekerId(seekerId, skip = 0, limit = 20) {
    return ActiveLease.find({ seekerId })
      .populate('landId')
      .populate('ownerId', 'fullName email phone profileImage')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
  }

  async countBySeekerId(seekerId) {
    return ActiveLease.countDocuments({ seekerId });
  }

  async findByOwnerId(ownerId, skip = 0, limit = 20) {
    return ActiveLease.find({ ownerId })
      .populate('landId')
      .populate('seekerId', 'fullName email phone profileImage')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
  }

  async countByOwnerId(ownerId) {
    return ActiveLease.countDocuments({ ownerId });
  }

  async findPaginated(query = {}, skip = 0, limit = 20) {
    return ActiveLease.find(query)
      .populate('landId')
      .populate('seekerId', 'fullName email phone')
      .populate('ownerId', 'fullName email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
  }

  async count(query = {}) {
    return ActiveLease.countDocuments(query);
  }

  async updateById(id, updateData) {
    return ActiveLease.findByIdAndUpdate(id, updateData, { new: true });
  }
}

module.exports = new LeaseRepository();
