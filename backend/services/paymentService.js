const crypto = require('crypto');
const paymentRepository = require('../repositories/paymentRepository');
const leaseRepository = require('../repositories/leaseRepository');
const settingsRepository = require('../repositories/settingsRepository');
const { createNotification } = require('../utils/notify');

class PaymentService {
  async createPaymentIntent(user, leaseId) {
    if (!leaseId) {
      const err = new Error('leaseId is required');
      err.statusCode = 400;
      throw err;
    }

    const lease = await leaseRepository.findById(leaseId);
    if (!lease) {
      const err = new Error('Lease not found');
      err.statusCode = 404;
      throw err;
    }
    if (lease.seekerId.toString() !== user._id.toString()) {
      const err = new Error('Not authorized to pay for this lease');
      err.statusCode = 403;
      throw err;
    }
    if (lease.isPaid) {
      const err = new Error('This lease is already paid');
      err.statusCode = 400;
      throw err;
    }

    const demoOrderId = 'demo_order_' + crypto.randomBytes(8).toString('hex');

    const transaction = await paymentRepository.create({
      leaseId: lease._id,
      payerId: lease.seekerId,
      receiverId: lease.ownerId,
      amount: lease.rentAmount,
      paymentMethod: 'demo',
      transactionReference: demoOrderId,
      gatewayOrderId: demoOrderId,
      isDemo: true,
      status: 'pending',
    });

    return {
      message: 'Demo payment intent created. Call /verify to complete.',
      transactionId: transaction._id,
      order: {
        id: demoOrderId,
        amount: lease.rentAmount,
        currency: 'INR',
        mode: 'demo',
      },
    };
  }

  async verifyPayment(user, { transactionId, success = true, paymentMethod }) {
    if (!transactionId) {
      const err = new Error('transactionId is required');
      err.statusCode = 400;
      throw err;
    }

    const transaction = await paymentRepository.findById(transactionId);
    if (!transaction) {
      const err = new Error('Transaction not found');
      err.statusCode = 404;
      throw err;
    }
    if (transaction.payerId.toString() !== user._id.toString()) {
      const err = new Error('Not authorized to verify this transaction');
      err.statusCode = 403;
      throw err;
    }
    if (transaction.status !== 'pending') {
      const err = new Error(`Transaction already ${transaction.status}`);
      err.statusCode = 400;
      throw err;
    }

    const demoPaymentId = 'demo_pay_' + crypto.randomBytes(8).toString('hex');

    if (success) {
      const lease = await leaseRepository.findById(transaction.leaseId);
      const settings = await settingsRepository.getSettings();

      const paidCount = lease ? (lease.paidMonthsCount || 0) : 0;
      const commissionPercent = (paidCount === 0) ? (settings.platform?.commissionPercent || 0) : 0;
      const commissionAmount = Math.round((transaction.amount * commissionPercent) / 100 * 100) / 100;
      const netOwnerAmount = transaction.amount - commissionAmount;

      transaction.status = 'success';
      transaction.gatewayPaymentId = demoPaymentId;
      if (paymentMethod) transaction.paymentMethod = paymentMethod;
      transaction.commissionPercent = commissionPercent;
      transaction.commissionAmount = commissionAmount;
      transaction.netOwnerAmount = netOwnerAmount;
      await transaction.save();

      if (lease) {
        lease.paidMonthsCount = paidCount + 1;
        const currentDueDate = lease.nextPaymentDueDate ? new Date(lease.nextPaymentDueDate) : new Date(lease.startDate);
        currentDueDate.setMonth(currentDueDate.getMonth() + 1);
        lease.nextPaymentDueDate = currentDueDate;
        lease.isPaid = true;
        await lease.save();
      }

      await createNotification({
        userId: transaction.receiverId,
        title: 'Payment Received',
        message: `You received a payment of ${transaction.amount}.`,
        type: 'payment',
      });
      await createNotification({
        userId: transaction.payerId,
        title: 'Payment Successful',
        message: `Your payment of ${transaction.amount} was successful.`,
        type: 'payment',
      });
    } else {
      transaction.status = 'failed';
      await transaction.save();
    }

    return {
      message: success ? 'Payment successful (demo)' : 'Payment failed (demo)',
      transaction,
    };
  }

  async getPaymentHistory(payerId) {
    return paymentRepository.findByPayerId(payerId, 0, 1000);
  }

  async getEarnings(ownerId) {
    const transactions = await paymentRepository.findByReceiverId(ownerId, 0, 1000);

    const totalEarnings = transactions
      .filter((t) => t.status === 'success')
      .reduce((sum, t) => sum + (t.netOwnerAmount != null ? t.netOwnerAmount : t.amount), 0);

    return {
      totalEarnings,
      successfulPayments: transactions.filter((t) => t.status === 'success').length,
      transactions,
    };
  }
}

module.exports = new PaymentService();
