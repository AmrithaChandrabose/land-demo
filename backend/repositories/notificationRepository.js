const Notification = require('../models/Notification');

class NotificationRepository {
  async create(notificationData) {
    return Notification.create(notificationData);
  }

  async findByUserId(userId, skip = 0, limit = 20) {
    return Notification.find({ userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
  }

  async countByUserId(userId) {
    return Notification.countDocuments({ userId });
  }

  async countUnreadByUserId(userId) {
    return Notification.countDocuments({ userId, isRead: false });
  }

  async markAsRead(id, userId) {
    return Notification.findOneAndUpdate(
      { _id: id, userId },
      { isRead: true },
      { new: true }
    );
  }

  async markAllAsRead(userId) {
    return Notification.updateMany({ userId, isRead: false }, { isRead: true });
  }
}

module.exports = new NotificationRepository();
