const axios = require('axios');
const { getErrorMessage } = require('../utils/errorUtils');

const TELEGRAM_API = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}`;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function sendMessage(chatId, text, replyMarkup = null) {
  const payload = {
    chat_id: chatId,
    text,
    parse_mode: 'HTML'
  };
  if (replyMarkup) {
    payload.reply_markup = replyMarkup;
  }

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await axios.post(`${TELEGRAM_API}/sendMessage`, payload, {
        timeout: 10000
      });
      return response.data;
    } catch (error) {
      console.error(`Telegram send failed (attempt ${attempt}):`, getErrorMessage(error));
      if (attempt < 3) await sleep(attempt * 500);
      else throw error;
    }
  }
}

async function sendPhoto(chatId, photoUrl, caption) {
  const payload = {
    chat_id: chatId,
    photo: photoUrl,
    caption,
    parse_mode: 'HTML'
  };

  try {
    const response = await axios.post(`${TELEGRAM_API}/sendPhoto`, payload, {
      timeout: 15000
    });
    return response.data;
  } catch (error) {
    console.error('Telegram photo send failed:', getErrorMessage(error));
    return sendMessage(chatId, caption);
  }
}

async function answerCallback(callbackQueryId, text) {
  try {
    await axios.post(`${TELEGRAM_API}/answerCallbackQuery`, {
      callback_query_id: callbackQueryId,
      text
    });
  } catch (error) {
    console.error('Callback answer failed:', getErrorMessage(error));
  }
}

function buildPropertyKeyboard(properties, page = 0) {
  const itemsPerPage = 5;
  const start = page * itemsPerPage;
  const pageItems = properties.slice(start, start + itemsPerPage);

  const buttons = pageItems.map((p, i) => [
    { text: `${start + i + 1}. ${p.title.substring(0, 40)}`, callback_data: `prop_${p._id}` }
  ]);

  const navButtons = [];
  if (page > 0) {
    navButtons.push({ text: '⬅️ Prev', callback_data: `page_${page - 1}` });
  }
  if (start + itemsPerPage < properties.length) {
    navButtons.push({ text: 'Next ➡️', callback_data: `page_${page + 1}` });
  }

  if (navButtons.length > 0) {
    buttons.push(navButtons);
  }

  buttons.push([{ text: '🔍 New Search', callback_data: 'search_reset' }]);

  return { inline_keyboard: buttons };
}

function buildMainMenuKeyboard() {
  return {
    inline_keyboard: [
      [{ text: '🏠 Buy Property', callback_data: 'type_sale' }],
      [{ text: '🏢 Rent Property', callback_data: 'type_rent' }],
      [{ text: '💰 Sell Property', callback_data: 'type_sell' }],
      [{ text: '📞 Contact Agent', callback_data: 'contact' }]
    ]
  };
}

function buildLocationKeyboard(cities) {
  const buttons = cities.map(city => [{ text: city, callback_data: `city_${city}` }]);
  return { inline_keyboard: buttons };
}

module.exports = {
  sendMessage,
  sendPhoto,
  answerCallback,
  buildPropertyKeyboard,
  buildMainMenuKeyboard,
  buildLocationKeyboard,
  TELEGRAM_API
};
