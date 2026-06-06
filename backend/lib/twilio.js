const twilio = require('twilio');
require('dotenv').config();

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

/**
 * Send an SMS via Twilio.
 * @param {string} to   - E.164 phone number e.g. "+15551234567"
 * @param {string} body - Message text
 * @returns {Promise<object>} Twilio message object
 */
async function sendSMS(to, body) {
  const message = await client.messages.create({
    from: process.env.TWILIO_FROM_NUMBER,
    to: `whatsapp:${to}`,
    body,
  });
  console.log(`[Twilio] Message SID: ${message.sid} → whatsapp:${to}`);
  return message;
}

/**
 * Build the appointment confirmation text.
 */
function confirmationText(customerName, appointmentTime) {
  const formatted = new Date(appointmentTime).toLocaleString('en-US', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });
  return `Hi ${customerName}! Your appointment with El Paso Water Quality has been confirmed for ${formatted}. Reply HELP for assistance.`;
}

/**
 * Build the 1-hour reminder text.
 */
function reminderText(customerName, appointmentTime) {
  const formatted = new Date(appointmentTime).toLocaleString('en-US', {
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });
  return `Reminder: Hi ${customerName}, your appointment is coming up at ${formatted} today. We look forward to seeing you!`;
}

module.exports = { sendSMS, confirmationText, reminderText };
