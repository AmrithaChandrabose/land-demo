const Transaction = require('../models/Transaction');

class PaymentRepository {
  async create(txData) {
    return Transaction.create(txData);
  }

  async findById(id) {
    return Transaction.findById(id);
  }

  async findByIdWithDetails(id) {
    return Transaction.findById(id)
      .populate({
        path: 'leaseId',
        populate: { path: 'landId', select: 'title location images' },
      })
      .populate('payerId', 'fullName email phone')
      .populate('receiverId', 'fullName email phone');
  }

  async findByPayerId(payerId, skip = 0, limit = 20) {
    return Transaction.find({ payerId })
      .populate({
        path: 'leaseId',
        populate: { path: 'landId', select: 'title location' },
      })
      .populate('receiverId', 'fullName email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
  }

  async countByPayerId(payerId) {
    return Transaction.countDocuments({ payerId });
  }

  async findByReceiverId(receiverId, skip = 0, limit = 20) {
    return Transaction.find({ receiverId })
      .populate({
        path: 'leaseId',
        populate: { path: 'landId', select: 'title location' },
      })
      .populate('payerId', 'fullName email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
  }

  async countByReceiverId(receiverId) {
    return Transaction.countDocuments({ receiverId });
  }

  async getOwnerEarningsStats(receiverId) {
    return Transaction.aggregate([
      { $match: { receiverId, status: 'success' } },
      {
        $group: {
          _id: null,
          totalEarned: { $sum: '$netOwnerAmount' },
          totalGross: { $sum: '$amount' },
          totalCommission: { $sum: '$commissionAmount' },
          transactionCount: { $sum: 1 },
        },
      },
    ]);
  }

  async findPaginated(query = {}, skip = 0, limit = 20) {
    return Transaction.find(query)
      .populate({
        path: 'leaseId',
        populate: { path: 'landId', select: 'title' },
      })
      .populate('payerId', 'fullName email')
      .populate('receiverId', 'fullName email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
  }

  async count(query = {}) {
    return Transaction.countDocuments(query);
  }

  async updateById(id, updateData) {
    return Transaction.findByIdAndUpdate(id, updateData, { new: true });
  }
}

module.exports = new PaymentRepository();
