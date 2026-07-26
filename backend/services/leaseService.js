const leaseRepository = require('../repositories/leaseRepository');

class LeaseService {
  async getSeekerLeases(seekerId) {
    return leaseRepository.findBySeekerId(seekerId, 0, 1000);
  }

  async getOwnerLeases(ownerId) {
    return leaseRepository.findByOwnerId(ownerId, 0, 1000);
  }

  async getLeaseById(leaseId, user) {
    const lease = await leaseRepository.findByIdWithDetails(leaseId);
    if (!lease) {
      const err = new Error('Lease not found');
      err.statusCode = 404;
      throw err;
    }

    const isParty =
      lease.seekerId._id.toString() === user._id.toString() ||
      lease.ownerId._id.toString() === user._id.toString();

    if (!isParty && user.role !== 'admin') {
      const err = new Error('Not authorized to view this lease');
      err.statusCode = 403;
      throw err;
    }

    return lease;
  }
}

module.exports = new LeaseService();
