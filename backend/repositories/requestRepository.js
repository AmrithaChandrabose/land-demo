const LeaseRequest = require('../models/LeaseRequest');

class RequestRepository {
  async create(requestData) {
    return LeaseRequest.create(requestData);
  }

  async findById(id) {
    return LeaseRequest.findById(id);
  }

  async findByIdWithDetails(id) {
    return LeaseRequest.findById(id)
      .populate('landId')
      .populate('seekerId', 'fullName email phone profileImage')
      .populate('ownerId', 'fullName email phone profileImage');
  }

  async findBySeekerId(seekerId, skip = 0, limit = 20) {
    return LeaseRequest.find({ seekerId })
      .populate('landId')
      .populate('ownerId', 'fullName email phone profileImage')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
  }

  async countBySeekerId(seekerId) {
    return LeaseRequest.countDocuments({ seekerId });
  }

  async findByOwnerId(ownerId, skip = 0, limit = 20) {
    return LeaseRequest.find({ ownerId })
      .populate('landId')
      .populate('seekerId', 'fullName email phone profileImage')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
  }

  async countByOwnerId(ownerId) {
    return LeaseRequest.countDocuments({ ownerId });
  }

  async findPaginated(query = {}, skip = 0, limit = 20) {
    return LeaseRequest.find(query)
      .populate('landId')
      .populate('seekerId', 'fullName email phone')
      .populate('ownerId', 'fullName email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
  }

  async count(query = {}) {
    return LeaseRequest.countDocuments(query);
  }

  async updateStatus(id, status) {
    return LeaseRequest.findByIdAndUpdate(id, { status }, { new: true });
  }
}

module.exports = new RequestRepository();
