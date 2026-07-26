const notificationService = require('../services/notificationService');
const { asyncHandler } = require('../utils/helpers');

// GET /api/notifications
const getNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.getNotifications(req.user._id);
  res.json(result);
});

// PUT /api/notifications/:id/read
const markAsRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAsRead(req.params.id, req.user._id);
  res.json(result);
});

// PUT /api/notifications/read-all
const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllAsRead(req.user._id);
  res.json(result);
});

module.exports = { getNotifications, markAsRead, markAllAsRead };
