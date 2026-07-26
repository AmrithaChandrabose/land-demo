const notificationRepository = require('../repositories/notificationRepository');

class NotificationService {
  async getNotifications(userId) {
    const notifications = await notificationRepository.findByUserId(userId, 0, 1000);
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return { data: notifications, unreadCount };
  }

  async markAsRead(notificationId, userId) {
    const notification = await notificationRepository.markAsRead(notificationId, userId);
    if (!notification) {
      const err = new Error('Notification not found');
      err.statusCode = 404;
      throw err;
    }
    return notification;
  }

  async markAllAsRead(userId) {
    await notificationRepository.markAllAsRead(userId);
    return { message: 'All notifications marked as read' };
  }
}

module.exports = new NotificationService();
