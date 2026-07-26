const userService = require('../services/userService');
const { asyncHandler } = require('../utils/helpers');

// GET /api/user/dashboard/stats
const getDashboardStats = asyncHandler(async (req, res) => {
  const result = await userService.getDashboardStats(req.user._id);
  res.json(result);
});

// GET /api/user/dashboard
const getDashboard = asyncHandler(async (req, res) => {
  const result = await userService.getDashboard(req.user._id);
  res.json(result);
});

module.exports = { getDashboardStats, getDashboard };
