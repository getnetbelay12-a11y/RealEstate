const twilio = require('twilio');
const { getErrorMessage } = require('../utils/errorUtils');

function createTwilioClient() {
  if (process.env.SMS_ENABLED === 'false') {
    return null;
  }

  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;

  if (!sid || !token) {
    return null;
  }

  if (!sid.startsWith('AC')) {
    console.log('SMS disabled - invalid TWILIO_ACCOUNT_SID format');
    return null;
  }

  try {
    return twilio(sid, token);
  } catch (error) {
    console.log('SMS disabled - Twilio init failed:', getErrorMessage(error));
    return null;
  }
}

const client = createTwilioClient();

const sendSMS = async ({ to, name, message, propertyTitle }) => {
  if (process.env.SMS_ENABLED === 'false') {
    console.log('SMS disabled via SMS_ENABLED=false');
    return { sid: 'DISABLED', status: 'skipped' };
  }

  if (!client) {
    console.log('SMS disabled - no Twilio credentials');
    return { sid: 'DISABLED', status: 'skipped' };
  }

  const fullMessage = propertyTitle
    ? `${message} Property: ${propertyTitle}`
    : message;

  try {
    const result = await client.messages.create({
      body: fullMessage,
      from: process.env.TWILIO_PHONE_NUMBER,
      to
    });

    console.log('SMS sent:', result.sid);
    return { sid: result.sid, status: result.status };
  } catch (error) {
    console.error('SMS failed:', getErrorMessage(error));
    throw error;
  }
};

module.exports = sendSMS;
