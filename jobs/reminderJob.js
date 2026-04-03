const cron = require('node-cron');
const mongoose = require('mongoose');
const Lead = require('../models/Lead');
const Inquiry = require('../models/Inquiry');
const Customer = require('../models/Customer');
const sendEmail = require('../services/emailService');
const sendTelegram = require('../services/telegramService');
const { logNotification } = require('../services/notificationLogService');
const { getErrorMessage } = require('../utils/errorUtils');

const FOLLOWUP_DAYS = {
  new: 1,
  contacted: 3,
  qualified: 5,
  proposal: 2
};

async function processLeadFollowups() {
  const now = new Date();
  const leads = await Lead.find({
    status: { $in: ['new', 'contacted', 'qualified', 'proposal'] },
    $or: [
      { followUpDate: { $lte: now } },
      { followUpDate: { $exists: false } },
      { followUpDate: null }
    ]
  }).populate('assignedTo').lean();

  console.log(`Processing ${leads.length} leads for follow-up`);

  for (const lead of leads) {
    try {
      const daysSinceCreated = Math.floor((now - lead.createdAt) / (1000 * 60 * 60 * 24));
      const requiredDays = FOLLOWUP_DAYS[lead.status] || 3;

      if (daysSinceCreated < requiredDays) continue;

      if (lead.assignedTo?.telegramChatId) {
        const message = `📋 Lead Follow-up Reminder\n\nName: ${lead.name}\nInterest: ${lead.interestType}\nStatus: ${lead.status}\nPhone: ${lead.phone}\n\nPlease follow up with this lead.`;
        
        await sendTelegram(lead.assignedTo.telegramChatId, message);
        
        await logNotification({
          channel: 'telegram',
          eventType: 'LEAD_FOLLOWUP_REMINDER',
          leadId: lead._id,
          destination: lead.assignedTo.telegramChatId,
          status: 'SENT'
        });
      }

      await Lead.updateOne(
        { _id: lead._id },
        { $set: { followUpDate: new Date(Date.now() + requiredDays * 24 * 60 * 60 * 1000) } }
      );

    } catch (error) {
      console.error(`Lead followup error for ${lead._id}:`, getErrorMessage(error));
    }
  }
}

async function processInquiryFollowups() {
  const now = new Date();
  const oneDayAgo = new Date(now - 24 * 60 * 60 * 1000);

  const inquiries = await Inquiry.find({
    status: 'new',
    createdAt: { $lte: oneDayAgo }
  }).populate('assignedTo').lean();

  console.log(`Processing ${inquiries.length} inquiries for follow-up`);

  for (const inquiry of inquiries) {
    try {
      if (inquiry.assignedTo?.telegramChatId) {
        const message = `💬 New Inquiry Follow-up\n\nName: ${inquiry.name}\nType: ${inquiry.inquiryType}\nProperty: ${inquiry.propertyId || 'General'}\nPhone: ${inquiry.phone}\n\nThis inquiry needs attention.`;
        
        await sendTelegram(inquiry.assignedTo.telegramChatId, message);
      }

      await Inquiry.updateOne(
        { _id: inquiry._id },
        { $set: { status: 'follow_up' } }
      );

    } catch (error) {
      console.error(`Inquiry followup error:`, getErrorMessage(error));
    }
  }
}

async function processStaleLeads() {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const staleLeads = await Lead.find({
    status: { $in: ['new', 'contacted'] },
    createdAt: { $lte: thirtyDaysAgo }
  }).lean();

  console.log(`Marking ${staleLeads.length} leads as stale`);

  await Lead.updateMany(
    { _id: { $in: staleLeads.map(l => l._id) } },
    { $set: { status: 'closed_lost', notes: 'Auto-closed: No activity for 30 days' } }
  );
}

function startReminderJobs() {
  console.log('Starting reminder jobs...');

  cron.schedule('*/15 * * * *', async () => {
    if (mongoose.connection.readyState !== 1) return;
    
    try {
      await processLeadFollowups();
      await processInquiryFollowups();
    } catch (error) {
      console.error('Reminder job error:', getErrorMessage(error));
    }
  });

  cron.schedule('0 8 * * *', async () => {
    if (mongoose.connection.readyState !== 1) return;
    
    try {
      await processStaleLeads();
    } catch (error) {
      console.error('Stale lead job error:', getErrorMessage(error));
    }
  });

  console.log('Reminder jobs scheduled');
}

module.exports = startReminderJobs;
