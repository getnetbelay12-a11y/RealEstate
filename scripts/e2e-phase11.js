#!/usr/bin/env node

/**
 * Automated E2E for Phase 1.1
 * Coverage:
 * - OTP auth and JWT
 * - Role-based property creation
 * - Favorites, reports, verification requests
 * - Admin moderation queue + decisions
 * - Viewing scheduling
 * - REST + Socket.IO chat with unread counters
 *
 * Run:
 *   node scripts/e2e-phase11.js
 */

require('dotenv').config();
const axios = require('axios');
const assert = require('assert/strict');
const mongoose = require('mongoose');
const { io } = require('socket.io-client');
const { spawn } = require('child_process');

const User = require('../models/User');
const OtpCode = require('../models/OtpCode');
const Property = require('../models/Property');
const SavedListing = require('../models/SavedListing');
const ListingReport = require('../models/ListingReport');
const VerificationRequest = require('../models/VerificationRequest');
const PropertyViewing = require('../models/PropertyViewing');
const ChatConversation = require('../models/ChatConversation');
const ChatMessage = require('../models/ChatMessage');

const API_BASE = process.env.API_BASE || `http://localhost:${process.env.PORT || 6001}`;
const API_TIMEOUT = Number(process.env.E2E_TIMEOUT_MS || 20000);
const SOCKET_TIMEOUT = Number(process.env.E2E_SOCKET_TIMEOUT_MS || 12000);

const createdIds = {
  userIds: [],
  propertyIds: [],
  savedListingIds: [],
  listingReportIds: [],
  verificationRequestIds: [],
  viewingIds: [],
  conversationIds: [],
  messageIds: []
};

const runId = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
const sellerPhone = `+251911${runId.slice(-6)}`;
const buyerPhone = `+251922${runId.slice(-6)}`;
const adminPhone = `+251933${runId.slice(-6)}`;
const buyerEmail = `buyer.${runId}@e2e.test`;
const sellerEmail = `seller.${runId}@e2e.test`;
const adminEmail = `admin.${runId}@e2e.test`;
const sellerName = `Seller${runId.slice(-4)}`;
const buyerName = `Buyer${runId.slice(-4)}`;
const adminName = `Admin${runId.slice(-4)}`;

let apiKey = null;
let sellerToken = null;
let buyerToken = null;
let adminToken = null;
let sellerUser = null;
let buyerUser = null;
let createdProperty = null;
let conversation = null;
let serverProcess = null;
let autoStartApiKey = null;

function logStep(step, message) {
  console.log(`\n[${step}] ${message}`);
}

function logOk(message) {
  console.log(`   ✓ ${message}`);
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function isServerReachable() {
  try {
    const res = await axios.get(`${API_BASE}/`, { timeout: 1500 });
    return res.status >= 200 && res.status < 500;
  } catch (_error) {
    return false;
  }
}

async function ensureServerRunning() {
  const alreadyUp = await isServerReachable();
  if (alreadyUp) {
    logOk('Server already running');
    return;
  }

  logStep('0.1', 'Server not detected, starting server.js automatically');
  const childEnv = { ...process.env };

  if (!childEnv.JWT_SECRET) {
    childEnv.JWT_SECRET = `e2e-jwt-secret-${runId}`;
    console.log('   [e2e] JWT_SECRET missing; using temporary secret for auto-start');
  }

  if (!childEnv.API_KEYS) {
    autoStartApiKey = `e2e-api-key-${runId}`;
    childEnv.API_KEYS = autoStartApiKey;
    console.log('   [e2e] API_KEYS missing; using temporary API key for auto-start');
  }

  childEnv.ENABLE_API_KEY_AUTH = 'true';
  childEnv.ADMIN_BOOTSTRAP_PHONES = adminPhone;

  serverProcess = spawn('node', ['server.js'], {
    cwd: process.cwd(),
    env: childEnv,
    stdio: ['ignore', 'pipe', 'pipe']
  });

  serverProcess.stdout.on('data', (chunk) => {
    const text = chunk.toString().trim();
    if (text) {
      console.log(`   [server] ${text}`);
    }
  });

  serverProcess.stderr.on('data', (chunk) => {
    const text = chunk.toString().trim();
    if (text) {
      console.error(`   [server:err] ${text}`);
    }
  });

  const deadline = Date.now() + 25000;
  while (Date.now() < deadline) {
    if (await isServerReachable()) {
      logOk('Server started by E2E runner');
      return;
    }
    await sleep(1000);
  }

  throw new Error('Failed to auto-start API server within timeout');
}

async function stopServerIfStarted() {
  if (!serverProcess) return;

  const pid = serverProcess.pid;
  serverProcess.kill('SIGTERM');
  await sleep(1200);

  if (!serverProcess.killed) {
    serverProcess.kill('SIGKILL');
  }

  logOk(`Stopped auto-started server (pid=${pid})`);
  serverProcess = null;
}

function getApiKey() {
  const keys = (process.env.API_KEYS || '')
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
  return keys[0] || null;
}

function authHeader(token) {
  return { Authorization: `Bearer ${token}` };
}

function apiHeaders(token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function apiKeyHeaders() {
  if (!apiKey) {
    throw new Error('Missing API key for admin E2E checks. Set API_KEYS in .env');
  }
  return { 'Content-Type': 'application/json', 'x-api-key': apiKey };
}

function moderationHeaders() {
  if (adminToken) {
    return apiHeaders(adminToken);
  }

  if (apiKey) {
    return apiKeyHeaders();
  }

  throw new Error('No moderation credentials available (admin JWT or API key)');
}

async function waitForEvent(socket, eventName, matcher, timeoutMs = SOCKET_TIMEOUT) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(eventName, handler);
      reject(new Error(`Timeout waiting for socket event: ${eventName}`));
    }, timeoutMs);

    const handler = (payload) => {
      try {
        if (!matcher || matcher(payload)) {
          clearTimeout(timer);
          socket.off(eventName, handler);
          resolve(payload);
        }
      } catch (error) {
        clearTimeout(timer);
        socket.off(eventName, handler);
        reject(error);
      }
    };

    socket.on(eventName, handler);
  });
}

async function requestAndVerifyOtp({ phone, role, firstName, email }) {
  const requestRes = await axios.post(
    `${API_BASE}/api/auth/request-otp`,
    { phone, purpose: 'signup' },
    { headers: apiHeaders(), timeout: API_TIMEOUT }
  );

  assert.equal(requestRes.status, 200);
  const otpCode = requestRes.data.otpCode;
  assert.ok(
    otpCode,
    'OTP code was not returned. Set OTP_DEBUG=true in server .env for automated E2E.'
  );

  const verifyRes = await axios.post(
    `${API_BASE}/api/auth/verify-otp`,
    {
      phone,
      code: otpCode,
      purpose: 'signup',
      role,
      firstName,
      lastName: 'E2E',
      email,
      preferredLanguage: 'en'
    },
    { headers: apiHeaders(), timeout: API_TIMEOUT }
  );

  assert.equal(verifyRes.status, 200);
  assert.ok(verifyRes.data.token);
  assert.ok(verifyRes.data.user?.id);
  return verifyRes.data;
}

async function runOtpAndJwtFlow() {
  logStep('1', 'OTP auth and JWT issue for seller/buyer/admin');

  const sellerAuth = await requestAndVerifyOtp({
    phone: sellerPhone,
    role: 'seller',
    firstName: sellerName,
    email: sellerEmail
  });

  const buyerAuth = await requestAndVerifyOtp({
    phone: buyerPhone,
    role: 'buyer',
    firstName: buyerName,
    email: buyerEmail
  });

  sellerToken = sellerAuth.token;
  buyerToken = buyerAuth.token;
  sellerUser = sellerAuth.user;
  buyerUser = buyerAuth.user;

  createdIds.userIds.push(String(sellerUser.id), String(buyerUser.id));

  try {
    const adminAuth = await requestAndVerifyOtp({
      phone: adminPhone,
      role: 'admin',
      firstName: adminName,
      email: adminEmail
    });

    adminToken = adminAuth.token;
    createdIds.userIds.push(String(adminAuth.user.id));
    logOk('Admin OTP auth ready');
  } catch (error) {
    if (apiKey) {
      console.log('   [e2e] Admin OTP unavailable; using API key for moderation checks');
    } else {
      throw error;
    }
  }

  const meSeller = await axios.get(`${API_BASE}/api/auth/me`, {
    headers: authHeader(sellerToken),
    timeout: API_TIMEOUT
  });
  assert.equal(meSeller.status, 200);
  assert.equal(meSeller.data.phone, sellerPhone);

  const meBuyer = await axios.get(`${API_BASE}/api/auth/me`, {
    headers: authHeader(buyerToken),
    timeout: API_TIMEOUT
  });
  assert.equal(meBuyer.status, 200);
  assert.equal(meBuyer.data.phone, buyerPhone);

  logOk('OTP/JWT auth flow passed');
}

async function runRolePropertyFlow() {
  logStep('2', 'Role-based property creation as seller');

  const propertyRes = await axios.post(
    `${API_BASE}/api/properties`,
    {
      title: `E2E Condo ${runId}`,
      description: 'End-to-end automated listing for Phase 1.1',
      propertyType: 'condo',
      listingType: 'sale',
      price: 17500000,
      area: 140,
      bedrooms: 3,
      bathrooms: 2,
      address: {
        city: 'Addis Ababa',
        street: 'Bole'
      },
      geoLocation: {
        type: 'Point',
        coordinates: [38.7578, 8.9806]
      }
    },
    { headers: apiHeaders(sellerToken), timeout: API_TIMEOUT }
  );

  assert.equal(propertyRes.status, 201);
  assert.ok(propertyRes.data._id);
  assert.equal(String(propertyRes.data.ownerUserId), String(sellerUser.id));

  createdProperty = propertyRes.data;
  createdIds.propertyIds.push(String(createdProperty._id));

  const listRes = await axios.get(`${API_BASE}/api/properties?verifiedOnly=false&city=Addis`, {
    headers: apiHeaders(),
    timeout: API_TIMEOUT
  });
  assert.equal(listRes.status, 200);
  assert.ok(Array.isArray(listRes.data.properties));
  assert.ok(listRes.data.properties.some((p) => String(p._id) === String(createdProperty._id)));

  logOk('Property role write + public read passed');
}

async function runTrustAndModerationFlow() {
  logStep('3', 'Favorites, report, verification, moderation queue');

  const savedRes = await axios.post(
    `${API_BASE}/api/saved-listings`,
    {
      propertyId: createdProperty._id,
      notes: 'High priority shortlist'
    },
    { headers: apiHeaders(buyerToken), timeout: API_TIMEOUT }
  );
  assert.equal(savedRes.status, 201);
  createdIds.savedListingIds.push(String(savedRes.data._id));

  const reportRes = await axios.post(
    `${API_BASE}/api/listing-reports`,
    {
      propertyId: createdProperty._id,
      reason: 'wrong_price',
      details: 'Testing moderation flow'
    },
    { headers: apiHeaders(buyerToken), timeout: API_TIMEOUT }
  );
  assert.equal(reportRes.status, 201);
  createdIds.listingReportIds.push(String(reportRes.data._id));

  const verificationRes = await axios.post(
    `${API_BASE}/api/verifications`,
    {
      requestType: 'listing',
      propertyId: createdProperty._id,
      notes: 'Ownership document uploaded (e2e)'
    },
    { headers: apiHeaders(sellerToken), timeout: API_TIMEOUT }
  );
  assert.equal(verificationRes.status, 201);
  createdIds.verificationRequestIds.push(String(verificationRes.data._id));

  const queueRes = await axios.get(`${API_BASE}/api/admin/moderation/queue`, {
    headers: moderationHeaders(),
    timeout: API_TIMEOUT
  });
  assert.equal(queueRes.status, 200);
  assert.ok(Array.isArray(queueRes.data.items));
  assert.ok(
    queueRes.data.items.some(
      (item) => item.type === 'listing_report' && String(item.id) === String(reportRes.data._id)
    )
  );
  assert.ok(
    queueRes.data.items.some(
      (item) =>
        item.type === 'verification_request' && String(item.id) === String(verificationRes.data._id)
    )
  );

  const reportDecisionRes = await axios.patch(
    `${API_BASE}/api/admin/moderation/reports/${reportRes.data._id}`,
    {
      status: 'resolved',
      resolutionNote: 'Confirmed as valid in e2e workflow'
    },
    { headers: moderationHeaders(), timeout: API_TIMEOUT }
  );
  assert.equal(reportDecisionRes.status, 200);
  assert.equal(reportDecisionRes.data.status, 'resolved');

  const verificationDecisionRes = await axios.patch(
    `${API_BASE}/api/admin/moderation/verifications/${verificationRes.data._id}`,
    {
      status: 'approved',
      reviewedBy: 'e2e-admin'
    },
    { headers: moderationHeaders(), timeout: API_TIMEOUT }
  );
  assert.equal(verificationDecisionRes.status, 200);
  assert.equal(verificationDecisionRes.data.status, 'approved');

  const propertyAfterVerify = await axios.get(`${API_BASE}/api/properties/${createdProperty._id}`, {
    headers: apiHeaders(),
    timeout: API_TIMEOUT
  });
  assert.equal(propertyAfterVerify.status, 200);
  assert.equal(propertyAfterVerify.data.verificationStatus, 'verified');

  logOk('Trust + moderation flow passed');
}

async function runViewingFlow() {
  logStep('4', 'Viewing schedule flow');

  const viewingRes = await axios.post(
    `${API_BASE}/api/viewings`,
    {
      propertyId: createdProperty._id,
      hostUserId: sellerUser.id,
      scheduledAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      duration: 45,
      notes: 'Buyer requested evening slot'
    },
    { headers: apiHeaders(buyerToken), timeout: API_TIMEOUT }
  );
  assert.equal(viewingRes.status, 201);
  assert.ok(viewingRes.data._id);
  createdIds.viewingIds.push(String(viewingRes.data._id));

  const listRes = await axios.get(`${API_BASE}/api/viewings`, {
    headers: apiHeaders(buyerToken),
    timeout: API_TIMEOUT
  });
  assert.equal(listRes.status, 200);
  assert.ok(listRes.data.viewings.some((v) => String(v._id) === String(viewingRes.data._id)));

  logOk('Viewing schedule flow passed');
}

async function runChatFlow() {
  logStep('5', 'REST chat + real-time socket events/unread counters');

  const conversationRes = await axios.post(
    `${API_BASE}/api/chats/conversations`,
    {
      participantId: sellerUser.id,
      propertyId: createdProperty._id
    },
    { headers: apiHeaders(buyerToken), timeout: API_TIMEOUT }
  );
  assert.equal(conversationRes.status, 201);
  conversation = conversationRes.data;
  assert.ok(conversation._id);
  createdIds.conversationIds.push(String(conversation._id));

  const sellerSocket = io(API_BASE, {
    auth: { token: sellerToken },
    transports: ['websocket'],
    reconnection: false,
    timeout: SOCKET_TIMEOUT
  });

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Socket connect timeout')), SOCKET_TIMEOUT);
    sellerSocket.on('connect', () => {
      clearTimeout(timer);
      resolve();
    });
    sellerSocket.on('connect_error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
  });

  const expectedMessageEvent = waitForEvent(
    sellerSocket,
    'chat:new_message',
    (payload) =>
      String(payload.conversationId) === String(conversation._id) &&
      payload.message &&
      payload.message.text === `Hello from buyer ${runId}`
  );

  const sendRes = await axios.post(
    `${API_BASE}/api/chats/conversations/${conversation._id}/messages`,
    { text: `Hello from buyer ${runId}` },
    { headers: apiHeaders(buyerToken), timeout: API_TIMEOUT }
  );
  assert.equal(sendRes.status, 201);
  assert.ok(sendRes.data._id);
  createdIds.messageIds.push(String(sendRes.data._id));

  const socketMessage = await expectedMessageEvent;
  assert.equal(socketMessage.message.text, `Hello from buyer ${runId}`);

  const sellerConversationsBeforeRead = await axios.get(`${API_BASE}/api/chats/conversations`, {
    headers: apiHeaders(sellerToken),
    timeout: API_TIMEOUT
  });
  const conversationBeforeRead = sellerConversationsBeforeRead.data.conversations.find(
    (c) => String(c._id) === String(conversation._id)
  );
  assert.ok(conversationBeforeRead, 'Seller conversation should exist');
  assert.ok(Number(conversationBeforeRead.unreadCount) >= 1, 'Unread count should increase');

  const markReadRes = await axios.post(
    `${API_BASE}/api/chats/conversations/${conversation._id}/read`,
    {},
    { headers: apiHeaders(sellerToken), timeout: API_TIMEOUT }
  );
  assert.equal(markReadRes.status, 200);

  const sellerConversationsAfterRead = await axios.get(`${API_BASE}/api/chats/conversations`, {
    headers: apiHeaders(sellerToken),
    timeout: API_TIMEOUT
  });
  const conversationAfterRead = sellerConversationsAfterRead.data.conversations.find(
    (c) => String(c._id) === String(conversation._id)
  );
  assert.ok(conversationAfterRead, 'Seller conversation should exist after read');
  assert.equal(Number(conversationAfterRead.unreadCount), 0);

  sellerSocket.disconnect();
  logOk('REST + real-time chat flow passed');
}

async function cleanup() {
  if (!process.env.MONGO_URI) {
    return;
  }

  if (mongoose.connection.readyState !== 1) {
    await mongoose.connect(process.env.MONGO_URI);
  }

  await Promise.all([
    createdIds.messageIds.length
      ? ChatMessage.deleteMany({ _id: { $in: createdIds.messageIds } })
      : Promise.resolve(),
    createdIds.conversationIds.length
      ? ChatConversation.deleteMany({ _id: { $in: createdIds.conversationIds } })
      : Promise.resolve(),
    createdIds.viewingIds.length
      ? PropertyViewing.deleteMany({ _id: { $in: createdIds.viewingIds } })
      : Promise.resolve(),
    createdIds.verificationRequestIds.length
      ? VerificationRequest.deleteMany({ _id: { $in: createdIds.verificationRequestIds } })
      : Promise.resolve(),
    createdIds.listingReportIds.length
      ? ListingReport.deleteMany({ _id: { $in: createdIds.listingReportIds } })
      : Promise.resolve(),
    createdIds.savedListingIds.length
      ? SavedListing.deleteMany({ _id: { $in: createdIds.savedListingIds } })
      : Promise.resolve(),
    createdIds.propertyIds.length
      ? Property.deleteMany({ _id: { $in: createdIds.propertyIds } })
      : Promise.resolve(),
    createdIds.userIds.length
      ? User.deleteMany({ _id: { $in: createdIds.userIds } })
      : Promise.resolve(),
    OtpCode.deleteMany({ phone: { $in: [sellerPhone, buyerPhone, adminPhone] } })
  ]);
}

async function run() {
  apiKey = getApiKey();
  let failed = false;

  try {
    logStep('0', `Starting Phase 1.1 E2E on ${API_BASE}`);
    await ensureServerRunning();
    apiKey = apiKey || autoStartApiKey;
    await axios.get(`${API_BASE}/`, { timeout: API_TIMEOUT });
    logOk('Server reachable');

    await runOtpAndJwtFlow();
    await runRolePropertyFlow();
    await runTrustAndModerationFlow();
    await runViewingFlow();
    await runChatFlow();

    console.log('\n✅ Phase 1.1 E2E completed successfully');
  } catch (error) {
    failed = true;
    console.error('\n❌ E2E failed:', error.message || error.toString());
    if (error.response?.data) {
      console.error('Response:', error.response.data);
    }
  } finally {
    try {
      await cleanup();
      if (mongoose.connection.readyState === 1) {
        await mongoose.disconnect();
      }
      await stopServerIfStarted();
      logOk('Cleanup completed');
    } catch (cleanupError) {
      console.error('Cleanup error:', cleanupError.message);
      failed = true;
    }
  }

  if (failed) {
    process.exit(1);
  }
}

run();
