const NotificationLog = require('../models/NotificationLog');

const logNotification = async ({
  channel,
  eventType,
  customerId,
  leadId,
  propertyId,
  destination,
  status,
  providerMessageId,
  errorMessage,
  metadata
}) => {
  try {
    const log = await NotificationLog.create({
      channel,
      eventType,
      customerId,
      leadId,
      propertyId,
      destination,
      status,
      providerMessageId,
      errorMessage,
      metadata,
      sentAt: new Date()
    });
    return log;
  } catch (error) {
    console.error('Failed to log notification:', error.message);
    return null;
  }
};

module.exports = { logNotification };
