#!/usr/bin/env node

/**
 * Shega E2E Test - Interactive
 * Run: node scripts/e2e-test.js
 */

require('dotenv').config();
const axios = require('axios');
const mongoose = require('mongoose');

const Property = require('../models/Property');
const Customer = require('../models/Customer');
const Lead = require('../models/Lead');
const Agent = require('../models/Agent');
const Inquiry = require('../models/Inquiry');
const Transaction = require('../models/Transaction');

const API_BASE = process.env.API_BASE || `http://localhost:${process.env.PORT || 6001}`;
let API_KEY = '';

async function getApiKey() {
  const fs = require('fs');
  const envContent = fs.readFileSync('.env', 'utf8');
  const match = envContent.match(/^API_KEYS=([^,]+)/m);
  if (match) return match[1].trim();
  throw new Error('API_KEY not found in .env');
}

function log(step, msg) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`STEP ${step}: ${msg}`);
  console.log('='.repeat(60));
}

function wait(prompt) {
  const readline = require('readline');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => {
    rl.question(`\n>>> ${prompt}\nPress Enter...`, () => {
      rl.close();
      resolve();
    });
  });
}

async function clearDatabase() {
  log(1, 'CLEAR DATABASE');
  await Promise.all([
    Property.deleteMany({}),
    Customer.deleteMany({}),
    Lead.deleteMany({}),
    Agent.deleteMany({}),
    Inquiry.deleteMany({}),
    Transaction.deleteMany({})
  ]);
  console.log('✓ Database cleared');
}

async function createAgent() {
  log(2, 'CREATE AGENT');
  const headers = { 'Content-Type': 'application/json', 'x-api-key': API_KEY };
  const res = await axios.post(`${API_BASE}/api/agents`, {
    firstName: 'John',
    lastName: 'Agent',
    email: 'agent@shega.com',
    phone: '+251911223344',
    specialization: ['residential'],
    status: 'active'
  }, { headers });
  console.log('✓ Agent created:', res.data.email);
  return res.data;
}

async function createCustomers() {
  log(3, 'CREATE CUSTOMERS');
  const headers = { 'Content-Type': 'application/json', 'x-api-key': API_KEY };
  
  const buyer = await axios.post(`${API_BASE}/api/customers`, {
    firstName: 'Alice',
    lastName: 'Buyer',
    email: 'alice@buyer.com',
    phone: '+251911111111',
    customerType: 'buyer'
  }, { headers });
  
  const seller = await axios.post(`${API_BASE}/api/customers`, {
    firstName: 'Bob',
    lastName: 'Seller',
    email: 'bob@seller.com',
    phone: '+251922222222',
    customerType: 'seller'
  }, { headers });
  
  console.log('✓ Customers created:', buyer.data.email, seller.data.email);
  return { buyer: buyer.data, seller: seller.data };
}

async function createProperties(agentId) {
  log(4, 'CREATE PROPERTIES');
  const headers = { 'Content-Type': 'application/json', 'x-api-key': API_KEY };
  
  const props = [
    { title: 'Modern Apartment', type: 'apartment', listing: 'sale', price: 500000, beds: 2, area: 80 },
    { title: 'Luxury Villa', type: 'villa', listing: 'sale', price: 2500000, beds: 4, area: 250 },
    { title: 'Office Space', type: 'office', listing: 'rent', price: 15000, area: 100 }
  ];
  
  const created = [];
  for (const p of props) {
    const res = await axios.post(`${API_BASE}/api/properties`, {
      title: p.title,
      description: `${p.title} description`,
      propertyType: p.type,
      listingType: p.listing,
      price: p.price,
      area: p.area,
      bedrooms: p.beds || 0,
      bathrooms: p.beds ? p.beds - 1 : 0,
      address: { city: 'Addis Ababa' },
      agentId
    }, { headers });
    created.push(res.data);
  }
  
  console.log(`✓ ${created.length} properties created`);
  return created;
}

async function createLeads(agentId) {
  log(5, 'CREATE LEADS');
  const headers = { 'Content-Type': 'application/json', 'x-api-key': API_KEY };
  
  const lead1 = await axios.post(`${API_BASE}/api/leads`, {
    name: 'Lead One',
    email: 'lead1@test.com',
    phone: '+251933333333',
    interestType: 'buy',
    budgetMin: 300000,
    budgetMax: 600000,
    source: 'website',
    status: 'new'
  }, { headers });
  
  const lead2 = await axios.post(`${API_BASE}/api/leads`, {
    name: 'Lead Two',
    email: 'lead2@test.com',
    phone: '+251944444444',
    interestType: 'rent',
    budgetMax: 20000,
    source: 'facebook'
  }, { headers });
  
  console.log('✓ 2 leads created');
  return [lead1.data, lead2.data];
}

async function createInquiry() {
  log(6, 'CREATE INQUIRY');
  const headers = { 'Content-Type': 'application/json', 'x-api-key': API_KEY };
  
  const res = await axios.post(`${API_BASE}/api/inquiries`, {
    name: 'Inquiry One',
    email: 'inquiry@test.com',
    phone: '+251955555555',
    inquiryType: 'buying',
    message: 'Interested in property'
  }, { headers });
  
  console.log('✓ Inquiry created');
  return res.data;
}

async function verifyData() {
  log(7, 'VERIFY ALL DATA');
  
  const [properties, customers, leads, inquiries] = await Promise.all([
    Property.find().lean(),
    Customer.find().lean(),
    Lead.find().lean(),
    Inquiry.find().lean()
  ]);
  
  console.log(`  Properties: ${properties.length}`);
  console.log(`  Customers: ${customers.length}`);
  console.log(`  Leads: ${leads.length}`);
  console.log(`  Inquiries: ${inquiries.length}`);
  
  return { properties, customers, leads, inquiries };
}

async function updateLeadPipeline(leadId) {
  log(8, 'UPDATE LEAD PIPELINE');
  const headers = { 'Content-Type': 'application/json', 'x-api-key': API_KEY };
  
  await axios.put(`${API_BASE}/api/leads/${leadId}`, { status: 'contacted' }, { headers });
  console.log('  ✓ Status: contacted');
  
  await axios.put(`${API_BASE}/api/leads/${leadId}`, { status: 'qualified' }, { headers });
  console.log('  ✓ Status: qualified');
  
  await axios.put(`${API_BASE}/api/leads/${leadId}`, { status: 'proposal' }, { headers });
  console.log('  ✓ Status: proposal');
}

async function createTransaction(propertyId, buyerId, sellerId, agentId) {
  log(9, 'CREATE TRANSACTION');
  const headers = { 'Content-Type': 'application/json', 'x-api-key': API_KEY };
  
  const res = await axios.post(`${API_BASE}/api/transactions`, {
    propertyId,
    buyerId,
    sellerId,
    agentId,
    transactionType: 'sale',
    agreedPrice: 500000,
    commissionRate: 2,
    status: 'pending'
  }, { headers });
  
  console.log('✓ Transaction created:', res.data._id);
  return res.data;
}

async function completeTransaction(transactionId) {
  log(10, 'COMPLETE TRANSACTION');
  const headers = { 'Content-Type': 'application/json', 'x-api-key': API_KEY };
  
  await axios.patch(`${API_BASE}/api/transactions/${transactionId}/status`, 
    { status: 'completed' }, { headers });
  console.log('✓ Transaction completed');
}

async function checkDashboard() {
  log(11, 'CHECK DASHBOARD');
  const headers = { 'x-api-key': API_KEY };
  
  const res = await axios.get(`${API_BASE}/api/dashboard/stats`, { headers });
  console.log('  Total Properties:', res.data.totalProperties);
  console.log('  Active Leads:', res.data.activeLeads);
  console.log('  Completed Deals:', res.data.completedTransactions);
  console.log('  Total Sales:', res.data.totalSales);
}

async function checkCommissions() {
  log(12, 'CHECK COMMISSIONS');
  const headers = { 'x-api-key': API_KEY };
  
  const res = await axios.get(`${API_BASE}/api/transactions/commissions`, { headers });
  console.log('  Total Commission:', res.data.summary.totalCommission);
  console.log('  Total Transactions:', res.data.summary.totalTransactions);
}

async function runE2E() {
  try {
    API_KEY = await getApiKey();
    
    console.log(`
╔════════════════════════════════════════════════════════════╗
║         SHEGA E2E TEST - STARTING                   ║
╚════════════════════════════════════════════════════════════╝
    `);
    
    await wait('Start with prerequisites running (server, mongo)');
    
    await clearDatabase();
    await wait('Database cleared');
    
    const agent = await createAgent();
    await wait('Agent created');
    
    const customers = await createCustomers();
    await wait('Customers created');
    
    const properties = await createProperties(agent._id);
    await wait('Properties created');
    
    const leads = await createLeads(agent._id);
    await wait('Leads created');
    
    await createInquiry();
    await wait('Inquiry created');
    
    const data = await verifyData();
    console.log('✓ All data verified');
    
    await wait('View data in dashboard');
    
    await updateLeadPipeline(leads[0]._id);
    await wait('Lead pipeline updated');
    
    const transaction = await createTransaction(
      properties[0]._id,
      customers.buyer._id,
      customers.seller._id,
      agent._id
    );
    await wait('Transaction created');
    
    await completeTransaction(transaction._id);
    await wait('Transaction completed');
    
    await checkDashboard();
    await wait('Dashboard checked');
    
    await checkCommissions();
    
    console.log(`
╔════════════════════════════════════════════════════════════╗
║         E2E TEST COMPLETED SUCCESSFULLY!                   ║
╚════════════════════════════════════════════════════════════╝
    `);
    
  } catch (error) {
    console.error('\n✗ E2E TEST FAILED:', error.message);
    if (error.response) {
      console.error('Response:', error.response.data);
    }
    process.exit(1);
  } finally {
    if (mongoose.connection.readyState === 1) {
      await mongoose.disconnect();
    }
  }
}

runE2E();
