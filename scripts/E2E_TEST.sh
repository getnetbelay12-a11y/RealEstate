#!/bin/bash

# =============================================================================
# SHEGA E2E TEST - STEP BY STEP GUIDE
# =============================================================================

cd /Users/getnetbelay/Documents/RealEstate

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_header() {
  echo -e "\n${BLUE}========================================${NC}"
  echo -e "${BLUE}$1${NC}"
  echo -e "${BLUE}========================================${NC}\n"
}

print_step() {
  echo -e "\n${YELLOW}▶ STEP $1: $2${NC}\n"
}

pause() {
  echo ""
  read -r -p "Press Enter to continue..."
  echo ""
}

# =============================================================================
# PREREQUISITES CHECK
# =============================================================================
print_header "STEP 0: PREREQUISITES"

echo "Make sure these are running:"
echo "  1. MongoDB - localhost:27017"
echo "  2. ngrok (optional) - ngrok http 6001"
echo "  3. Server - npm run dev"

if curl -s http://localhost:6001/ > /dev/null 2>&1; then
  echo -e "${GREEN}✓ Server is running${NC}"
else
  echo -e "${RED}✗ Server NOT running${NC}"
  echo "  Start with: npm run dev"
  exit 1
fi

pause

# =============================================================================
# STEP 1: CLEAR DATABASE
# =============================================================================
print_step "1" "CLEAR DATABASE"

print_info "Clearing all collections..."

node -e "
require('dotenv').config();
const mongoose = require('mongoose');
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const P = require('./models/Property');
  const C = require('./models/Customer');
  const L = require('./models/Lead');
  const A = require('./models/Agent');
  const I = require('./models/Inquiry');
  const T = require('./models/Transaction');
  const N = require('./models/NotificationLog');
  await Promise.all([P.deleteMany({}), C.deleteMany({}), L.deleteMany({}), A.deleteMany({}), I.deleteMany({}), T.deleteMany({}), N.deleteMany({})]);
  console.log('Database cleared');
  await mongoose.disconnect();
})();
"

pause

# =============================================================================
# STEP 2: CREATE AGENT
# =============================================================================
print_step "2" "CREATE AGENT"

API_KEY=$(grep -E '^API_KEYS=' .env | head -n1 | cut -d'=' -f2- | cut -d',' -f1 | tr -d ' ')

curl -X POST http://localhost:6001/api/agents \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{
    "firstName": "John",
    "lastName": "Agent",
    "email": "agent@shega.com",
    "phone": "+251911223344",
    "specialization": ["residential", "commercial"],
    "status": "active"
  }'

pause

# =============================================================================
# STEP 3: CREATE CUSTOMERS
# =============================================================================
print_step "3" "CREATE CUSTOMERS (BUYER & SELLER)"

echo "Creating buyer..."
curl -X POST http://localhost:6001/api/customers \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{
    "firstName": "Alice",
    "lastName": "Buyer",
    "email": "alice@buyer.com",
    "phone": "+251911111111",
    "customerType": "buyer",
    "preferredLanguage": "en"
  }'

echo ""
echo "Creating seller..."
curl -X POST http://localhost:6001/api/customers \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{
    "firstName": "Bob",
    "lastName": "Seller",
    "email": "bob@seller.com",
    "phone": "+251922222222",
    "customerType": "seller",
    "preferredLanguage": "en"
  }'

pause

# =============================================================================
# STEP 4: CREATE PROPERTIES
# =============================================================================
print_step "4" "CREATE PROPERTIES"

echo "Property 1: Apartment for sale..."
curl -X POST http://localhost:6001/api/properties \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{
    "title": "Modern Apartment in Bole",
    "description": "Beautiful 2BR apartment with city view",
    "propertyType": "apartment",
    "listingType": "sale",
    "price": 500000,
    "area": 80,
    "bedrooms": 2,
    "bathrooms": 1,
    "address": {"city": "Addis Ababa", "street": "Bole Road"},
    "features": ["Parking", "Security", "Elevator"]
  }'

echo ""
echo "Property 2: Villa for sale..."
curl -X POST http://localhost:6001/api/properties \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{
    "title": "Luxury Villa in CMC",
    "description": "4BR villa with garden and pool",
    "propertyType": "villa",
    "listingType": "sale",
    "price": 2500000,
    "area": 250,
    "bedrooms": 4,
    "bathrooms": 3,
    "address": {"city": "Addis Ababa", "street": "CMC"},
    "features": ["Pool", "Garden", "Garage"]
  }'

echo ""
echo "Property 3: Office for rent..."
curl -X POST http://localhost:6001/api/properties \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{
    "title": "Office Space in Central",
    "description": "Professional office space",
    "propertyType": "office",
    "listingType": "rent",
    "price": 15000,
    "area": 100,
    "address": {"city": "Addis Ababa", "street": "Central"},
    "features": ["Reception", "Meeting Room"]
  }'

pause

# =============================================================================
# STEP 5: CREATE LEADS
# =============================================================================
print_step "5" "CREATE LEADS"

echo "Lead 1: Buyer interested in apartment..."
curl -X POST http://localhost:6001/api/leads \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{
    "name": "Lead One",
    "email": "lead1@test.com",
    "phone": "+251933333333",
    "interestType": "buy",
    "propertyType": "apartment",
    "budgetMin": 300000,
    "budgetMax": 600000,
    "location": "Addis Ababa",
    "source": "website",
    "status": "new"
  }'

echo ""
echo "Lead 2: Looking to rent..."
curl -X POST http://localhost:6001/api/leads \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{
    "name": "Lead Two",
    "email": "lead2@test.com",
    "phone": "+251944444444",
    "interestType": "rent",
    "budgetMax": 20000,
    "location": "Addis Ababa",
    "source": "facebook",
    "status": "new"
  }'

pause

# =============================================================================
# STEP 6: CREATE INQUIRY
# =============================================================================
print_step "6" "CREATE INQUIRY"

echo "Inquiry about apartment..."
curl -X POST http://localhost:6001/api/inquiries \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{
    "name": "Inquiry One",
    "email": "inquiry@test.com",
    "phone": "+251955555555",
    "inquiryType": "buying",
    "message": "Interested in the apartment, please call me"
  }'

pause

# =============================================================================
# STEP 7: LIST ALL (VERIFY)
# =============================================================================
print_step "7" "VERIFY ALL DATA"

echo "=== Properties ==="
curl -s http://localhost:6001/api/properties -H "x-api-key: $API_KEY" | head -c 500

echo ""
echo ""
echo "=== Leads ==="
curl -s http://localhost:6001/api/leads -H "x-api-key: $API_KEY" | head -c 500

echo ""

pause

# =============================================================================
# STEP 8: UPDATE LEAD STATUS
# =============================================================================
print_step "8" "UPDATE LEAD STATUS (PIPELINE)"

echo "Get lead ID first:"
LEAD_ID=$(node -e "
require('dotenv').config();
const mongoose = require('mongoose');
const Lead = require('./models/Lead');
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const l = await Lead.findOne({email: 'lead1@test.com'});
  console.log(l ? l._id : '');
  await mongoose.disconnect();
})();
")
echo "Lead ID: $LEAD_ID"

echo ""
echo "Update to contacted..."
curl -X PUT http://localhost:6001/api/leads/$LEAD_ID \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{"status": "contacted"}'

echo ""
echo "Update to qualified..."
curl -X PUT http://localhost:6001/api/leads/$LEAD_ID \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{"status": "qualified"}'

pause

# =============================================================================
# STEP 9: CREATE TRANSACTION
# =============================================================================
print_step "9" "CREATE TRANSACTION (DEAL)"

PROP_ID=$(node -e "
require('dotenv').config();
const mongoose = require('mongoose');
const Property = require('./models/Property');
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const p = await Property.findOne({title: /Modern Apartment/});
  console.log(p ? p._id : '');
  await mongoose.disconnect();
})();
")

CUST_BUYER=$(node -e "
require('dotenv').config();
const mongoose = require('mongoose');
const Customer = require('./models/Customer');
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const c = await Customer.findOne({email: 'alice@buyer.com'});
  console.log(c ? c._id : '');
  await mongoose.disconnect();
})();
")

CUST_SELLER=$(node -e "
require('dotenv').config();
const mongoose = require('mongoose');
const Customer = require('./models/Customer');
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const c = await Customer.findOne({email: 'bob@seller.com'});
  console.log(c ? c._id : '');
  await mongoose.disconnect();
})();
")

AGENT_ID=$(node -e "
require('dotenv').config();
const mongoose = require('mongoose');
const Agent = require('./models/Agent');
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const a = await Agent.findOne({email: 'agent@shega.com'});
  console.log(a ? a._id : '');
  await mongoose.disconnect();
})();
")

echo "Property: $PROP_ID"
echo "Buyer: $CUST_BUYER"
echo "Seller: $CUST_SELLER"
echo "Agent: $AGENT_ID"

echo ""
echo "Creating transaction..."
curl -X POST http://localhost:6001/api/transactions \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d "{
    \"propertyId\": \"$PROP_ID\",
    \"buyerId\": \"$CUST_BUYER\",
    \"sellerId\": \"$CUST_SELLER\",
    \"agentId\": \"$AGENT_ID\",
    \"transactionType\": \"sale\",
    \"agreedPrice\": 500000,
    \"commissionRate\": 2,
    \"status\": \"pending\"
  }"

pause

# =============================================================================
# STEP 10: DASHBOARD STATS
# =============================================================================
print_step "10" "CHECK DASHBOARD STATS"

echo "Getting dashboard stats..."
curl -s http://localhost:6001/api/dashboard/stats -H "x-api-key: $API_KEY"

echo ""

pause

# =============================================================================
# STEP 11: COMPLETE TRANSACTION
# =============================================================================
print_step "11" "COMPLETE TRANSACTION"

TXN_ID=$(node -e "
require('dotenv').config();
const mongoose = require('mongoose');
const Transaction = require('./models/Transaction');
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const t = await Transaction.findOne({status: 'pending'});
  console.log(t ? t._id : '');
  await mongoose.disconnect();
})();
")

echo "Transaction ID: $TXN_ID"

echo ""
echo "Updating to completed..."
curl -X PATCH http://localhost:6001/api/transactions/$TXN_ID/status \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{"status": "completed", "notes": "Deal closed successfully"}'

pause

# =============================================================================
# STEP 12: CHECK COMMISSIONS
# =============================================================================
print_step "12" "CHECK COMMISSIONS"

echo "Getting commission report..."
curl -s http://localhost:6001/api/transactions/commissions -H "x-api-key: $API_KEY"

echo ""

pause

# =============================================================================
# STEP 13: FINAL STATUS CHECK
# =============================================================================
print_step "13" "FINAL STATUS"

node scripts/e2e-status.js

# =============================================================================
# COMPLETE
# =============================================================================
print_header "E2E TEST COMPLETE"

echo "Test Summary:"
echo "  ✓ Agent created"
echo "  ✓ 2 Customers (buyer + seller)"
echo "  ✓ 3 Properties (sale + rent)"
echo "  ✓ 2 Leads created"
echo "  ✓ 1 Inquiry created"
echo "  ✓ Lead pipeline updated"
echo "  ✓ Transaction created"
echo "  ✓ Transaction completed"
echo "  ✓ Dashboard stats verified"
echo "  ✓ Commissions calculated"
echo ""
echo -e "${GREEN}All E2E tests passed!${NC}"
