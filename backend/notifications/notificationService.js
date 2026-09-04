const Notification = require('../models/Notification');
const { broadcastNotification } = require('../socket/socketHandler');

const createNotification = async ({ title, message, type = 'system', severity = 'info', relatedId = '', link = '' }) => {
  try {
    const notification = await Notification.create({
      title,
      message,
      type,
      severity,
      relatedId,
      link,
    });

    broadcastNotification(notification);
    return notification;
  } catch (error) {
    console.error('[NotificationService] Error creating notification:', error.message);
  }
};

module.exports = {
  createNotification,
};
