const landRepository = require('../repositories/landRepository');
const requestRepository = require('../repositories/requestRepository');
const leaseRepository = require('../repositories/leaseRepository');
const paymentRepository = require('../repositories/paymentRepository');
const Land = require('../models/Land');
const LeaseRequest = require('../models/LeaseRequest');
const ActiveLease = require('../models/ActiveLease');
const Transaction = require('../models/Transaction');
const { getPagination, paginatedResponse, parseLeadingNumber } = require('../utils/helpers');

class OwnerService {
  async getDashboardStats(ownerId) {
    const [
      totalLands,
      availableLands,
      leasedLands,
      unavailableLands,
      pendingRequests,
      activeLeases,
      completedLeases,
      earningsAgg,
      pendingPaymentsAgg,
    ] = await Promise.all([
      Land.countDocuments({ ownerId }),
      Land.countDocuments({ ownerId, status: 'available' }),
      Land.countDocuments({ ownerId, status: 'leased' }),
      Land.countDocuments({ ownerId, status: 'unavailable' }),
      LeaseRequest.countDocuments({ ownerId, status: 'pending' }),
      ActiveLease.countDocuments({ ownerId, status: 'active' }),
      ActiveLease.countDocuments({ ownerId, status: 'completed' }),
      Transaction.aggregate([
        { $match: { receiverId: ownerId, status: 'success' } },
        { $group: { _id: null, total: { $sum: { $ifNull: ['$netOwnerAmount', '$amount'] } }, count: { $sum: 1 } } },
      ]),
      Transaction.aggregate([
        { $match: { receiverId: ownerId, status: 'pending' } },
        { $group: { _id: null, total: { $sum: { $ifNull: ['$netOwnerAmount', '$amount'] } }, count: { $sum: 1 } } },
      ]),
    ]);

    return {
      lands: {
        total: totalLands,
        available: availableLands,
        leased: leasedLands,
        unavailable: unavailableLands,
      },
      requests: { pending: pendingRequests },
      leases: { active: activeLeases, completed: completedLeases },
      earnings: {
        total: earningsAgg[0] ? earningsAgg[0].total : 0,
        successfulPayments: earningsAgg[0] ? earningsAgg[0].count : 0,
        pending: pendingPaymentsAgg[0] ? pendingPaymentsAgg[0].total : 0,
      },
    };
  }

  async getDashboard(ownerId) {
    const [
      totalLands,
      leasedLands,
      pendingRequests,
      activeLeases,
      earningsAgg,
      recentRequests,
      recentLeases,
      recentTransactions,
    ] = await Promise.all([
      Land.countDocuments({ ownerId }),
      Land.countDocuments({ ownerId, status: 'leased' }),
      LeaseRequest.countDocuments({ ownerId, status: 'pending' }),
      ActiveLease.countDocuments({ ownerId, status: 'active' }),
      Transaction.aggregate([
        { $match: { receiverId: ownerId, status: 'success' } },
        { $group: { _id: null, total: { $sum: { $ifNull: ['$netOwnerAmount', '$amount'] } } } },
      ]),
      LeaseRequest.find({ ownerId })
        .sort('-createdAt')
        .limit(5)
        .populate('landId', 'title location')
        .populate('seekerId', 'fullName'),
      ActiveLease.find({ ownerId })
        .sort('-createdAt')
        .limit(5)
        .populate('landId', 'title location')
        .populate('seekerId', 'fullName'),
      Transaction.find({ receiverId: ownerId })
        .sort('-createdAt')
        .limit(5)
        .populate('payerId', 'fullName'),
    ]);

    return {
      stats: {
        totalLands,
        leasedLands,
        pendingRequests,
        activeLeases,
        earnings: earningsAgg[0] ? earningsAgg[0].total : 0,
      },
      recent: {
        requests: recentRequests,
        leases: recentLeases,
        transactions: recentTransactions,
      },
    };
  }

  async getMyLands(ownerId, queryParams) {
    const { status, location, search, minPrice, maxPrice, sort = '-createdAt' } = queryParams;
    const { page, limit, skip } = getPagination(queryParams);

    const filter = { ownerId };
    if (status) filter.status = status;
    if (location) filter.location = { $regex: location, $options: 'i' };
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
      ];
    }
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    const [lands, total] = await Promise.all([
      landRepository.findPaginated(filter, sort, skip, limit),
      landRepository.count(filter),
    ]);

    return paginatedResponse(lands, total, page, limit);
  }

  async getMyLandById(ownerId, landId) {
    const land = await landRepository.findRawById(landId);
    if (!land) {
      const err = new Error('Land not found');
      err.statusCode = 404;
      throw err;
    }
    if (land.ownerId.toString() !== ownerId.toString()) {
      const err = new Error('Not authorized to view this land');
      err.statusCode = 403;
      throw err;
    }

    const [activeLease, pendingRequests] = await Promise.all([
      ActiveLease.findOne({ landId: land._id, status: 'active' }).populate(
        'seekerId',
        'fullName email phone'
      ),
      LeaseRequest.countDocuments({ landId: land._id, status: 'pending' }),
    ]);

    return { land, activeLease, pendingRequests };
  }

  async updateLandStatus(ownerId, landId, status) {
    if (!['available', 'unavailable'].includes(status)) {
      const err = new Error("status must be 'available' or 'unavailable'");
      err.statusCode = 400;
      throw err;
    }

    const land = await landRepository.findRawById(landId);
    if (!land) {
      const err = new Error('Land not found');
      err.statusCode = 404;
      throw err;
    }
    if (land.ownerId.toString() !== ownerId.toString()) {
      const err = new Error('Not authorized to update this land');
      err.statusCode = 403;
      throw err;
    }
    if (land.status === 'leased') {
      const err = new Error('Cannot change status while the land is leased');
      err.statusCode = 400;
      throw err;
    }

    land.status = status;
    await land.save();
    return { _id: land._id, status: land.status };
  }

  async deleteOwnerLand(ownerId, landId) {
    const land = await landRepository.findRawById(landId);
    if (!land) {
      const err = new Error('Land not found');
      err.statusCode = 404;
      throw err;
    }
    if (land.ownerId.toString() !== ownerId.toString()) {
      const err = new Error('Not authorized to delete this land');
      err.statusCode = 403;
      throw err;
    }
    const active = await ActiveLease.findOne({
      landId: land._id,
      status: 'active',
    });
    if (active) {
      const err = new Error('Cannot delete land with an active lease');
      err.statusCode = 400;
      throw err;
    }
    await land.deleteOne();
    return { message: 'Land deleted', _id: land._id };
  }
}

module.exports = new OwnerService();
