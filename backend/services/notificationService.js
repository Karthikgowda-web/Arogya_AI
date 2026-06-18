const twilio = require('twilio');

let client = null;
const TWILIO_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_TOKEN = process.env.TWILIO_AUTH_TOKEN;

if (TWILIO_SID && TWILIO_TOKEN) {
  try {
    client = twilio(TWILIO_SID, TWILIO_TOKEN);
    console.log('[SMS] Twilio client initialised — live SMS enabled.');
  } catch (err) {
    console.warn('[SMS] Failed to initialize Twilio client:', err.message);
  }
} else {
  console.log('[SMS] Twilio credentials not configured — SMS will be logged to console only.');
}

exports.sendSMSAlert = async (toMobile, textMessage) => {
  if (client) {
    try {
      await client.messages.create({
        body: textMessage,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: toMobile
      });
      console.log(`Notification dispatched successfully to ${toMobile}`);
    } catch (err) {
      console.error("SMS Broadcast failure engine logging:", err.message);
    }
  } else {
    // Fallback log stub to prevent failures in local development without API keys
    console.log(`[SMS STUB] TO: ${toMobile} | MESSAGE: ${textMessage}`);
  }
};
