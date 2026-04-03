#!/bin/bash

# =============================================================================
# REAL ESTATE TELEGRAM BOT E2E TEST
# =============================================================================

cd /Users/getnetbelay/Documents/RealEstate

API_KEY=$(grep -E '^API_KEYS=' .env | head -n1 | cut -d'=' -f2- | cut -d',' -f1 | tr -d ' ')

print_header() {
  echo -e "\n${BLUE}========================================${NC}"
  echo -e "${BLUE}$1${NC}"
  echo -e "${BLUE}========================================${NC}\n"
}

print_step() {
  echo -e "\n${YELLOW}▶ STEP $1: $2${NC}\n"
}

pause() {
  read -r -p "Press Enter to continue..."
}

# =============================================================================
# STEP 1: SETUP TELEGRAM WEBHOOK
# =============================================================================
print_step "1" "SETUP TELEGRAM WEBHOOK"

# Get ngrok URL
NGROK_URL=$(curl -s http://localhost:4040/api/tunnels 2>/dev/null | grep -o 'https://[^"]*' | head -1)

if [ -z "$NGROK_URL" ]; then
  echo "⚠ ngrok not running. Start with: ngrok http 6001"
  echo "Then continue..."
  pause
  NGROK_URL=$(curl -s http://localhost:4040/api/tunnels 2>/dev/null | grep -o 'https://[^"]*' | head -1)
fi

echo "Using ngrok URL: $NGROK_URL"

# Set webhook
curl -X POST "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook" \
  -H "Content-Type: application/json" \
  -d "{
    \"url\": \"${NGROK_URL}/telegram-webhook/webhook\",
    \"secret_token\": \"${TELEGRAM_WEBHOOK_SECRET}\"
  }"

echo ""
echo "✓ Webhook set"

pause

# =============================================================================
# STEP 2: CREATE TEST PROPERTIES
# =============================================================================
print_step "2" "CREATE TEST PROPERTIES"

echo "Creating properties for bot search..."

curl -s http://localhost:6001/api/properties \
  -H "x-api-key: $API_KEY" | jq '.properties | length' || echo "0 properties"

echo ""
echo "Creating more properties..."

# Apartment for sale
curl -X POST http://localhost:6001/api/properties \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{
    "title": "2BR Apartment in Bole",
    "description": "Modern apartment",
    "propertyType": "apartment",
    "listingType": "sale",
    "price": 500000,
    "area": 80,
    "bedrooms": 2,
    "address": {"city": "Addis Ababa"}
  }' > /dev/null

# Villa for sale  
curl -X POST http://localhost:6001/api/properties \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{
    "title": "4BR Villa in CMC",
    "description": "Luxury villa",
    "propertyType": "villa",
    "listingType": "sale",
    "price": 2000000,
    "area": 200,
    "bedrooms": 4,
    "address": {"city": "Addis Ababa"}
  }' > /dev/null

# Office for rent
curl -X POST http://localhost:6001/api/properties \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{
    "title": "Office in Central",
    "description": "Professional office",
    "propertyType": "office",
    "listingType": "rent",
    "price": 15000,
    "area": 100,
    "address": {"city": "Addis Ababa"}
  }' > /dev/null

echo "✓ Created properties for search"

pause

# =============================================================================
# STEP 3: TEST TELEGRAM BOT
# =============================================================================
print_step "3" "TEST TELEGRAM BOT"

echo "Now test the bot on Telegram:"
echo ""
echo "  1. Open @YourShegaBot"
echo "  2. Send /start"
echo "  3. Select 'Buy Property'"
echo "  4. Select 'Addis Ababa'"
echo "  5. Enter budget: 400000 600000"
echo ""
echo "The bot should show property listings."

pause

# =============================================================================
# STEP 4: VERIFY LEADS FROM BOT
# =============================================================================
print_step "4" "VERIFY LEADS FROM BOT"

echo "Checking leads created via Telegram..."
curl -s http://localhost:6001/api/leads \
  -H "x-api-key: $API_KEY" | jq '.'

pause

# =============================================================================
# COMPLETE
# =============================================================================
print_header "TELEGRAM BOT TEST COMPLETE"

echo "✓ Webhook configured"
echo "✓ Properties created"
echo "✓ Bot tested"
echo ""
echo "Verify in Telegram that you received property listings!"
