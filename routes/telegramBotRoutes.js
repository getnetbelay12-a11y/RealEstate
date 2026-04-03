const express = require('express');
const axios = require('axios');
const Property = require('../models/Property');
const Lead = require('../models/Lead');
const Customer = require('../models/Customer');
const { sendMessage, buildMainMenuKeyboard, buildPropertyKeyboard, buildLocationKeyboard, answerCallback } = require('../services/telegramBotService');
const { requireApiKey } = require('../middleware/auth');
const { getErrorMessage } = require('../utils/errorUtils');

const router = express.Router();

const CITIES = ['Addis Ababa', 'Dire Dawa', 'Hawassa', 'Bahir Dar', 'Adama', 'Jimma', 'Gondar', 'Mekelle'];

const PROPERTY_TYPES = {
  apartment: 'Apartment',
  house: 'House',
  villa: 'Villa',
  condo: 'Condo',
  land: 'Land',
  commercial: 'Commercial',
  office: 'Office',
  warehouse: 'Warehouse'
};

const SESSION_STORE = new Map();

function getSession(chatId) {
  if (!SESSION_STORE.has(chatId)) {
    SESSION_STORE.set(chatId, {
      step: 'start',
      filters: {},
      searchResults: [],
      page: 0
    });
  }
  return SESSION_STORE.get(chatId);
}

function updateSession(chatId, data) {
  const session = getSession(chatId);
  Object.assign(session, data);
  SESSION_STORE.set(chatId, session);
}

async function handleStart(chatId, name) {
  const welcome = `🏠 Welcome to Shega!${name ? ` Hello, ${name}!` : ''}

I can help you find:
• Properties for sale
• Properties for rent
• Sell your property
• Contact an agent

What are you looking for?`;

  await sendMessage(chatId, welcome, buildMainMenuKeyboard());
}

async function handleTypeSelection(chatId, type) {
  const typeMap = { sale: 'buy', rent: 'rent', sell: 'sell' };
  updateSession(chatId, { step: 'location', filters: { listingType: typeMap[type] } });

  const message = '📍 Select your preferred location:';
  await sendMessage(chatId, message, buildLocationKeyboard(CITIES));
}

async function handleLocationSelection(chatId, city) {
  const session = getSession(chatId);
  session.filters.city = city;
  session.step = 'price';

  await sendMessage(chatId, `📍 Location: ${city}\n\n💰 Enter your budget range (min max) separated by space.\n\nExample: 100000 500000\n\nOr just send a single max budget.`);
}

async function handlePriceRange(chatId, text) {
  const session = getSession(chatId);
  const prices = text.trim().split(/\s+/).map(p => parseInt(p.replace(/[,ETB]/g, '')));

  if (prices.length >= 1 && prices[0] > 0) {
    session.filters.minPrice = prices[0];
  }
  if (prices.length >= 2 && prices[1] > 0) {
    session.filters.maxPrice = prices[1];
  }

  await searchProperties(chatId);
}

async function searchProperties(chatId) {
  const session = getSession(chatId);
  const { filters } = session;

  const query = {
    status: 'available',
    listingType: filters.listingType
  };

  if (filters.city) {
    query['address.city'] = filters.city;
  }

  if (filters.minPrice || filters.maxPrice) {
    query.price = {};
    if (filters.minPrice) query.price.$gte = filters.minPrice;
    if (filters.maxPrice) query.price.$lte = filters.maxPrice;
  }

  try {
    const properties = await Property.find(query)
      .populate('agentId', 'firstName lastName phone')
      .sort({ listedAt: -1 })
      .limit(20)
      .lean();

    if (properties.length === 0) {
      await sendMessage(chatId, '😕 No properties found matching your criteria.\n\nTry adjusting your budget or search again.', buildMainMenuKeyboard());
      return;
    }

    session.searchResults = properties;
    session.page = 0;

    await showPropertyPage(chatId, 0);
  } catch (error) {
    console.error('Search error:', error);
    await sendMessage(chatId, '❌ Error searching properties. Please try again.');
  }
}

async function showPropertyPage(chatId, page) {
  const session = getSession(chatId);
  session.page = page;
  const properties = session.searchResults;

  if (!properties || properties.length === 0) {
    await sendMessage(chatId, 'No properties found.');
    return;
  }

  const start = page * 5;
  const pageItems = properties.slice(start, start + 5);

  let message = `🏠 Found ${properties.length} properties:\n\n`;

  for (let i = 0; i < pageItems.length; i++) {
    const p = pageItems[i];
    message += `${start + i + 1}. <b>${p.title}</b>\n`;
    message += `   💰 ${p.price.toLocaleString()} ETB (${p.listingType})\n`;
    message += `   📍 ${p.address?.city || 'N/A'}\n`;
    if (p.bedrooms) message += `   🛏️ ${p.bedrooms} bed | `;
    if (p.bathrooms) message += `🛁 ${p.bathrooms} bath | `;
    if (p.area) message += `📐 ${p.area} sqm`;
    message += `\n\n`;
  }

  message += `Page ${page + 1} of ${Math.ceil(properties.length / 5)}`;

  await sendMessage(chatId, message, buildPropertyKeyboard(properties, page));
}

async function handlePropertyDetail(chatId, propertyId) {
  try {
    const property = await Property.findById(propertyId)
      .populate('agentId', 'firstName lastName phone email')
      .lean();

    if (!property) {
      await sendMessage(chatId, 'Property not found.');
      return;
    }

    let message = `<b>${property.title}</b>\n\n`;
    message += `💰 Price: <b>${property.price.toLocaleString()} ETB</b>\n`;
    message += `📋 Type: ${PROPERTY_TYPES[property.propertyType] || property.propertyType}\n`;
    message += `🏷️ For: ${property.listingType === 'sale' ? 'Sale' : 'Rent'}\n`;
    message += `📍 Location: ${property.address?.city || 'N/A'}\n`;
    if (property.address?.street) message += `   ${property.address.street}\n`;
    message += `\n${property.description.substring(0, 300)}...\n\n`;

    if (property.bedrooms || property.bathrooms || property.area) {
      message += `📐 Details:\n`;
      if (property.bedrooms) message += `   🛏️ Bedrooms: ${property.bedrooms}\n`;
      if (property.bathrooms) message += `   🛁 Bathrooms: ${property.bathrooms}\n`;
      if (property.area) message += `   📐 Area: ${property.area} sqm\n`;
      if (property.yearBuilt) message += `   🏗️ Year Built: ${property.yearBuilt}\n`;
    }

    if (property.agentId) {
      message += `\n👤 Agent: ${property.agentId.firstName} ${property.agentId.lastName}\n`;
      message += `📞 Phone: ${property.agentId.phone}\n`;
    }

    message += `\n🔗 <a href="https://your-domain.com/properties/${property._id}">View Full Details</a>`;

    await sendMessage(chatId, message);
  } catch (error) {
    console.error('Property detail error:', error);
    await sendMessage(chatId, 'Error loading property details.');
  }
}

async function handleContact(chatId) {
  await sendMessage(chatId, '📞 Contact Us:\n\nPhone: +251-XXX-XXXX\nEmail: info@shega.com\n\nOr leave your contact info and we will call you.');
  updateSession(chatId, { step: 'contact_request' });
}

async function handleContactInfo(chatId, text) {
  const session = getSession(chatId);
  
  await Lead.create({
    name: 'Telegram User',
    phone: text,
    telegramChatId: String(chatId),
    interestType: session.filters.listingType === 'rent' ? 'rent' : 'buy',
    source: 'telegram',
    status: 'new'
  });

  await sendMessage(chatId, '✅ Thank you! An agent will contact you soon.\n\n🔍 Start a new search?', buildMainMenuKeyboard());
  updateSession(chatId, { step: 'start' });
}

router.post('/webhook', async (req, res) => {
  try {
    const { message, callback_query } = req.body;

    if (callback_query) {
      const { id, data, message: cbMessage } = callback_query;
      const chatId = cbMessage.chat.id;

      await answerCallback(id, '');

      if (data.startsWith('type_')) {
        await handleTypeSelection(chatId, data.replace('type_', ''));
      } else if (data.startsWith('city_')) {
        await handleLocationSelection(chatId, data.replace('city_', ''));
      } else if (data.startsWith('page_')) {
        await showPropertyPage(chatId, parseInt(data.replace('page_', '')));
      } else if (data.startsWith('prop_')) {
        await handlePropertyDetail(chatId, data.replace('prop_', ''));
      } else if (data === 'contact') {
        await handleContact(chatId);
      } else if (data === 'search_reset') {
        await handleStart(chatId);
      }

      return res.ok();
    }

    if (message) {
      const { text, chat } = message;
      const chatId = chat.id;
      const name = message.from?.first_name;

      if (text === '/start') {
        await handleStart(chatId, name);
      } else if (text === '/search') {
        await handleStart(chatId, name);
      } else if (text === '/help') {
        await sendMessage(chatId, 'Commands:\n/start - Start new search\n/help - Help');
      } else {
        const session = getSession(chatId);
        
        if (session.step === 'price') {
          await handlePriceRange(chatId, text);
        } else if (session.step === 'contact_request') {
          await handleContactInfo(chatId, text);
        } else {
          await handleStart(chatId, name);
        }
      }
    }

    res.json({ ok: true });
  } catch (error) {
    console.error('Telegram webhook error:', getErrorMessage(error));
    res.json({ ok: false, error: getErrorMessage(error) });
  }
});

router.post('/set-webhook', requireApiKey, async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) {
      return res.status(400).json({ error: 'url is required' });
    }

    const webhookUrl = `${url}/telegram-webhook/webhook`;
    const secret = process.env.TELEGRAM_WEBHOOK_SECRET;

    const response = await axios.post(
      `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/setWebhook`,
      { url: webhookUrl, secret_token: secret }
    );

    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: getErrorMessage(error) });
  }
});

module.exports = router;
