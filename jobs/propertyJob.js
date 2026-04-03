const cron = require('node-cron');
const mongoose = require('mongoose');
const Property = require('../models/Property');
const sendTelegram = require('../services/telegramService');
const { logNotification } = require('../services/notificationLogService');
const { getErrorMessage } = require('../utils/errorUtils');

async function processPropertyReview() {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const staleProperties = await Property.find({
    status: 'available',
    listedAt: { $lte: thirtyDaysAgo }
  }).populate('agentId').lean();

  console.log(`Processing ${staleProperties.length} properties for review`);

  for (const property of staleProperties) {
    if (property.agentId?.telegramChatId) {
      const message = `🏠 Property Review Reminder\n\n"${property.title}"\nListed: ${new Date(property.listedAt).toLocaleDateString()}\nViews: ${property.views}\nInquiries: ${property.inquiryCount}\n\nThis property has been listed for 30+ days. Consider reviewing the price or marketing.`;

      try {
        await sendTelegram(property.agentId.telegramChatId, message);
        
        await logNotification({
          channel: 'telegram',
          eventType: 'PROPERTY_REVIEW_REMINDER',
          propertyId: property._id,
          destination: property.agentId.telegramChatId,
          status: 'SENT'
        });
      } catch (error) {
        console.error(`Property review notify error:`, getErrorMessage(error));
      }
    }
  }
}

async function processHighViewNoInquiry() {
  const properties = await Property.find({
    status: 'available',
    views: { $gte: 50 },
    inquiryCount: 0
  }).populate('agentId').lean();

  console.log(`Checking ${properties.length} high-view properties with no inquiries`);

  for (const property of properties) {
    if (property.agentId?.telegramChatId) {
      const message = `📊 High Interest Alert\n\n"${property.title}"\nViews: ${property.views}\nInquiries: 0\n\nMany people are viewing this but not inquiring. Consider checking the price or description.`;

      try {
        await sendTelegram(property.agentId.telegramChatId, message);
      } catch (error) {
        console.error(`High view alert error:`, getErrorMessage(error));
      }
    }
  }
}

async function markExpiredListings() {
  const now = new Date();

  const expiredResult = await Property.updateMany(
    {
      status: { $in: ['available', 'pending'] },
      expiresAt: { $lte: now }
    },
    { $set: { status: 'expired' } }
  );

  if (expiredResult.modifiedCount > 0) {
    console.log(`Marked ${expiredResult.modifiedCount} properties as expired`);
  }

  const featuredExpiredResult = await Property.updateMany(
    {
      isFeatured: true,
      featuredUntil: { $lte: now }
    },
    {
      $set: { isFeatured: false },
      $unset: { featuredUntil: '' }
    }
  );

  if (featuredExpiredResult.modifiedCount > 0) {
    console.log(`Disabled featured status on ${featuredExpiredResult.modifiedCount} properties`);
  }

  const boostedExpiredResult = await Property.updateMany(
    {
      isBoosted: true,
      boostedUntil: { $lte: now }
    },
    {
      $set: { isBoosted: false },
      $unset: { boostedUntil: '' }
    }
  );

  if (boostedExpiredResult.modifiedCount > 0) {
    console.log(`Disabled boosted status on ${boostedExpiredResult.modifiedCount} properties`);
  }
}

function startPropertyJobs() {
  console.log('Starting property jobs...');

  cron.schedule('0 9 * * *', async () => {
    if (mongoose.connection.readyState !== 1) return;
    
    try {
      await processPropertyReview();
      await processHighViewNoInquiry();
      await markExpiredListings();
    } catch (error) {
      console.error('Property job error:', getErrorMessage(error));
    }
  });

  console.log('Property jobs scheduled');
}

module.exports = startPropertyJobs;
