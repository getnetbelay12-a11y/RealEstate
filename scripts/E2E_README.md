# Shega E2E Test Guide

## Overview

This guide provides step-by-step instructions to test the complete Shega platform.

---

## Test Scripts

| Script | Description |
|--------|-------------|
| `scripts/e2e-seed.js` | Seeds database with test data |
| `scripts/e2e-status.js` | Shows current database status |
| `scripts/e2e-test.js` | Interactive Node.js test runner |
| `scripts/e2e-phase11.js` | Automated Phase 1.1 E2E (OTP/JWT + chat sockets + moderation) |
| `scripts/E2E_TEST.sh` | Bash script with all tests |
| `scripts/E2E_TELEGRAM.sh` | Telegram bot specific tests |

---

## Quick Start

### Prerequisites

1. **MongoDB** running on `localhost:27017`
2. **Server** running (`npm run dev` on port 6001)
3. **ngrok** (optional, for Telegram tests)

### Run E2E Tests

**Option 1: Interactive Node.js Script**
```bash
cd /Users/getnetbelay/Documents/RealEstate
node scripts/e2e-test.js
```

**Option 2: Bash Script**
```bash
cd /Users/getnetbelay/Documents/RealEstate
bash scripts/E2E_TEST.sh
```

**Option 3: Automated Phase 1.1 (recommended for latest backend)**
```bash
cd /Users/getnetbelay/Documents/RealEstate
npm run e2e:phase11
```

Notes:
- Uses `API_BASE` if set, otherwise `http://localhost:$PORT` (your current `.env` uses `PORT=6001`).
- If API is not running, the script auto-starts `server.js`.

**Option 4: Step by Step Manual**
```bash
# Step 1: Clear database
node scripts/e2e-seed.js

# Step 2: Check status
node scripts/e2e-status.js
```

---

## Test Workflow

### 1. Data Setup
- Clear database
- Create agent
- Create customers (buyer + seller)
- Create properties (3 types)
- Create leads
- Create inquiry

### 2. Core Operations
- List/filter properties
- Update lead pipeline (new → contacted → qualified → proposal)
- Create transaction
- Complete transaction

### 3. Analytics
- Check dashboard stats
- View commission reports

### 4. Telegram Bot (Optional)
- Configure webhook
- Search properties via bot
- Verify leads from bot

---

## Manual API Testing

### Create Property
```bash
curl -X POST http://localhost:6001/api/properties \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d '{
    "title": "Test Apartment",
    "propertyType": "apartment",
    "listingType": "sale",
    "price": 500000,
    "area": 80,
    "bedrooms": 2,
    "address": {"city": "Addis Ababa"}
  }'
```

### Get Dashboard Stats
```bash
curl http://localhost:6001/api/dashboard/stats \
  -H "x-api-key: YOUR_API_KEY"
```

### Get Commissions
```bash
curl http://localhost:6001/api/transactions/commissions \
  -H "x-api-key: YOUR_API_KEY"
```

---

## Expected Results

After running E2E tests, you should see:

| Metric | Expected |
|--------|----------|
| Properties | 3 |
| Customers | 2 |
| Leads | 2 |
| Transactions | 1 (completed) |
| Commission | ~10,000 ETB (2%) |

---

## Troubleshooting

### Server not running
```bash
npm run dev
```

### MongoDB connection error
- Check MongoDB is running
- Verify `MONGO_URI` in `.env`

### API key error
- Get API key from `.env` file
- Format: `API_KEYS=key1,key2`

### Telegram webhook fails
- Start ngrok: `ngrok http 6001`
- Update `NGROK_URL` in `.env`
- Set webhook again

### Phase 1.1 OTP E2E fails
- Ensure `OTP_DEBUG=true` in `.env` (needed for automated OTP verification in tests)
- Ensure `JWT_SECRET` is set
- Ensure API is running on `API_BASE` (or it will auto-start)
- For moderation checks, ensure `API_KEYS` contains at least one key

---

## Test Data

```
Agent: agent@shega.com
Buyer: alice@buyer.com
Seller: bob@seller.com
Lead: lead1@test.com, lead2@test.com
Inquiry: inquiry@test.com

Properties:
- 2BR Apartment (500,000 ETB) - sale
- 4BR Villa (2,500,000 ETB) - sale
- Office (15,000 ETB/month) - rent
```
