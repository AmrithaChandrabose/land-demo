const LeaseRequest = require('../models/LeaseRequest');
const ActiveLease = require('../models/ActiveLease');
const Transaction = require('../models/Transaction');

class UserService {
  async getDashboardStats(seekerId) {
    const [
      pendingRequests,
      approvedRequests,
      rejectedRequests,
      activeLeases,
      completedLeases,
      unpaidLeases,
      spentAgg,
    ] = await Promise.all([
      LeaseRequest.countDocuments({ seekerId, status: 'pending' }),
      LeaseRequest.countDocuments({ seekerId, status: 'approved' }),
      LeaseRequest.countDocuments({ seekerId, status: 'rejected' }),
      ActiveLease.countDocuments({ seekerId, status: 'active' }),
      ActiveLease.countDocuments({ seekerId, status: 'completed' }),
      ActiveLease.countDocuments({ seekerId, status: 'active', isPaid: false }),
      Transaction.aggregate([
        { $match: { payerId: seekerId, status: 'success' } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
    ]);

    return {
      requests: {
        pending: pendingRequests,
        approved: approvedRequests,
        rejected: rejectedRequests,
      },
      leases: {
        active: activeLeases,
        completed: completedLeases,
        unpaid: unpaidLeases,
      },
      spending: {
        total: spentAgg[0] ? spentAgg[0].total : 0,
        payments: spentAgg[0] ? spentAgg[0].count : 0,
      },
    };
  }

  async getDashboard(seekerId) {
    const [
      pendingRequests,
      activeLeases,
      unpaidLeases,
      spentAgg,
      recentRequests,
      recentLeases,
      recentTransactions,
    ] = await Promise.all([
      LeaseRequest.countDocuments({ seekerId, status: 'pending' }),
      ActiveLease.countDocuments({ seekerId, status: 'active' }),
      ActiveLease.countDocuments({ seekerId, status: 'active', isPaid: false }),
      Transaction.aggregate([
        { $match: { payerId: seekerId, status: 'success' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      LeaseRequest.find({ seekerId })
        .sort('-createdAt')
        .limit(5)
        .populate('landId', 'title location price')
        .populate('ownerId', 'fullName'),
      ActiveLease.find({ seekerId })
        .sort('-createdAt')
        .limit(5)
        .populate('landId', 'title location')
        .populate('ownerId', 'fullName'),
      Transaction.find({ payerId: seekerId })
        .sort('-createdAt')
        .limit(5)
        .populate('receiverId', 'fullName'),
    ]);

    return {
      stats: {
        pendingRequests,
        activeLeases,
        unpaidLeases,
        totalSpent: spentAgg[0] ? spentAgg[0].total : 0,
      },
      recent: {
        requests: recentRequests,
        leases: recentLeases,
        transactions: recentTransactions,
      },
    };
  }
}

module.exports = new UserService();
