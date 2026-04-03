#!/usr/bin/env node

/**
 * Shega E2E Test - Seed Script
 * Creates test data for E2E testing
 * 
 * Run: node scripts/e2e-seed.js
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

const TEST_DATA = {
  agent: {
    firstName: 'John',
    lastName: 'Agent',
    email: 'agent@shega.com',
    phone: '+251911223344',
    specialization: ['residential', 'commercial'],
    status: 'active'
  },
  customers: [
    { firstName: 'Alice', lastName: 'Buyer', email: 'alice@buyer.com', phone: '+251911111111', customerType: 'buyer' },
    { firstName: 'Bob', lastName: 'Seller', email: 'bob@seller.com', phone: '+251922222222', customerType: 'seller' }
  ],
  properties: [
    { title: 'Modern Apartment in Addis', propertyType: 'apartment', listingType: 'sale', price: 500000, city: 'Addis Ababa', bedrooms: 2, bathrooms: 1, area: 80 },
    { title: 'Luxury Villa', propertyType: 'villa', listingType: 'sale', price: 2500000, city: 'Addis Ababa', bedrooms: 4, bathrooms: 3, area: 250 },
    { title: 'Office Space', propertyType: 'office', listingType: 'rent', price: 15000, city: 'Addis Ababa', area: 100 }
  ]
};

async function seed() {
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI not set');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  // Clear existing data
  console.log('Clearing existing data...');
  await Promise.all([
    Property.deleteMany({}),
    Customer.deleteMany({}),
    Lead.deleteMany({}),
    Agent.deleteMany({}),
    Inquiry.deleteMany({}),
    Transaction.deleteMany({}),
    NotificationLog.deleteMany({})
  ]);

  // Create agent
  const agent = await Agent.create(TEST_DATA.agent);
  console.log(`Created agent: ${agent.email}`);

  // Create customers
  const customers = await Customer.insertMany(TEST_DATA.customers);
  console.log(`Created ${customers.length} customers`);

  // Create properties
  const properties = await Property.insertMany(
    TEST_DATA.properties.map(p => ({
      ...p,
      description: `${p.title} - ${p.bedrooms} bedroom ${p.propertyType}`,
      agentId: agent._id,
      status: 'available',
      address: { city: p.city, country: 'Ethiopia' }
    }))
  );
  console.log(`Created ${properties.length} properties`);

  // Create leads
  const leads = await Lead.insertMany([
    { name: 'Lead One', phone: '+251933333333', email: 'lead1@test.com', interestType: 'buy', budgetMin: 300000, budgetMax: 600000, source: 'website', assignedTo: agent._id },
    { name: 'Lead Two', phone: '+251944444444', email: 'lead2@test.com', interestType: 'rent', budgetMax: 20000, source: 'facebook', assignedTo: agent._id }
  ]);
  console.log(`Created ${leads.length} leads`);

  // Create inquiry
  const inquiry = await Inquiry.create({
    name: 'Inquiry One',
    email: 'inquiry@test.com',
    phone: '+251955555555',
    inquiryType: 'buying',
    propertyId: properties[0]._id,
    assignedTo: agent._id
  });
  console.log(`Created inquiry: ${inquiry.name}`);

  console.log('\n=== SEED COMPLETE ===\n');
  console.log('Test Data:');
  console.log(`  Agent: ${agent.email}`);
  console.log(`  Customers: ${customers.map(c => c.email).join(', ')}`);
  console.log(`  Properties: ${properties.length}`);
  console.log(`  Leads: ${leads.length}`);
  console.log(`  Inquiries: 1`);

  await mongoose.disconnect();
}

seed().catch(err => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
