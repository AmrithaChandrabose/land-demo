const ownerService = require('../services/ownerService');
const { asyncHandler } = require('../utils/helpers');

// GET /api/owner/dashboard/stats
const getDashboardStats = asyncHandler(async (req, res) => {
  const result = await ownerService.getDashboardStats(req.user._id);
  res.json(result);
});

// GET /api/owner/dashboard
const getDashboard = asyncHandler(async (req, res) => {
  const result = await ownerService.getDashboard(req.user._id);
  res.json(result);
});

module.exports = { getDashboardStats, getDashboard };
