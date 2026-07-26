const paymentService = require('../services/paymentService');
const { asyncHandler } = require('../utils/helpers');

// POST /api/payments/create-intent (seeker)
const createPaymentIntent = asyncHandler(async (req, res) => {
  const result = await paymentService.createPaymentIntent(req.user, req.body.leaseId);
  res.status(201).json(result);
});

// POST /api/payments/verify (seeker)
const verifyPayment = asyncHandler(async (req, res) => {
  const result = await paymentService.verifyPayment(req.user, req.body);
  res.json(result);
});

// GET /api/payments/history (seeker)
const getPaymentHistory = asyncHandler(async (req, res) => {
  const result = await paymentService.getPaymentHistory(req.user._id);
  res.json(result);
});

// GET /api/payments/earnings (owner)
const getEarnings = asyncHandler(async (req, res) => {
  const result = await paymentService.getEarnings(req.user._id);
  res.json(result);
});

module.exports = {
  createPaymentIntent,
  verifyPayment,
  getPaymentHistory,
  getEarnings,
};
