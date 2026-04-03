#!/usr/bin/env node

/**
 * Shega E2E Test - Status Checker
 * 
 * Run: node scripts/e2e-status.js
 */

require('dotenv').config();
const mongoose = require('mongoose');

const Property = require('../models/Property');
const Customer = require('../models/Customer');
const Lead = require('../models/Lead');
const Agent = require('../models/Agent');
const Inquiry = require('../models/Inquiry');
const Transaction = require('../models/Transaction');
const NotificationLog = require('../models/NotificationLog');

async function checkStatus() {
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI not set');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('\n=== SHEGA E2E STATUS ===\n');

  // Collection counts
  const [properties, customers, leads, agents, inquiries, transactions, logs] = await Promise.all([
    Property.countDocuments(),
    Customer.countDocuments(),
    Lead.countDocuments(),
    Agent.countDocuments(),
    Inquiry.countDocuments(),
    Transaction.countDocuments(),
    NotificationLog.countDocuments()
  ]);

  console.log('📊 Collection Counts:');
  console.log(`  Properties:    ${properties}`);
  console.log(`  Customers:     ${customers}`);
  console.log(`  Leads:         ${leads}`);
  console.log(`  Agents:        ${agents}`);
  console.log(`  Inquiries:     ${inquiries}`);
  console.log(`  Transactions:  ${transactions}`);
  console.log(`  Notifications: ${logs}`);

  // Recent properties
  const recentProps = await Property.find().sort({ createdAt: -1 }).limit(3).lean();
  if (recentProps.length > 0) {
    console.log('\n🏠 Recent Properties:');
    recentProps.forEach(p => {
      console.log(`  - ${p.title} (${p.listingType}) - ETB ${p.price?.toLocaleString()} - ${p.status}`);
    });
  }

  // Recent leads
  const recentLeads = await Lead.find().sort({ createdAt: -1 }).limit(3).lean();
  if (recentLeads.length > 0) {
    console.log('\n👥 Recent Leads:');
    recentLeads.forEach(l => {
      console.log(`  - ${l.name} | ${l.interestType} | ${l.status}`);
    });
  }

  // Active transactions
  const activeTxns = await Transaction.find({ status: { $ne: 'completed' } }).lean();
  if (activeTxns.length > 0) {
    console.log('\n💼 Active Transactions:');
    activeTxns.forEach(t => {
      console.log(`  - ${t.transactionType} | ETB ${t.agreedPrice?.toLocaleString()} | ${t.status}`);
    });
  }

  // Recent notifications
  const recentLogs = await NotificationLog.find().sort({ createdAt: -1 }).limit(5).lean();
  if (recentLogs.length > 0) {
    console.log('\n📧 Recent Notifications:');
    recentLogs.forEach(n => {
      const time = n.createdAt?.toISOString().slice(11, 19) || '';
      console.log(`  ${time} | ${n.channel} | ${n.eventType} | ${n.status}`);
    });
  }

  console.log('\n=== END STATUS ===\n');

  await mongoose.disconnect();
}

checkStatus().catch(err => {
  console.error('Status check failed:', err.message);
  process.exit(1);
});
