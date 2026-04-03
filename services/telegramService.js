const axios = require('axios');
const { getErrorMessage } = require('../utils/errorUtils');

function isRetryableError(error) {
  const status = error?.response?.status;
  const code = error?.code;

  if (status === 429) return true;
  if (status >= 500) return true;

  return [
    'ETIMEDOUT',
    'ECONNRESET',
    'ECONNABORTED',
    'EHOSTUNREACH',
    'ENETUNREACH'
  ].includes(code);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const sendTelegramMessage = async (chatId, message) => {
  const url = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`;

  let lastError = null;
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await axios.post(
        url,
        {
          chat_id: chatId,
          text: message,
          parse_mode: 'HTML'
        },
        {
          timeout: 12000,
          family: 4
        }
      );

      console.log('Telegram sent to:', chatId);
      return response.data;
    } catch (error) {
      lastError = error;
      const formatted = getErrorMessage(error);
      console.error(`Telegram send failed (attempt ${attempt}/${maxAttempts}): ${formatted}`);

      if (attempt < maxAttempts && isRetryableError(error)) {
        await sleep(attempt * 600);
        continue;
      }

      throw error;
    }
  }

  throw lastError || new Error('Telegram send failed');
};

module.exports = sendTelegramMessage;
