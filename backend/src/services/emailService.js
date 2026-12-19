const config = require('../config/env');

async function sendEmail({ to, subject, text }) {
  if (config.isTest) {
    return { queued: true, provider: 'test' };
  }
  // Safe adapter: logs simulated delivery in development so no external credentials are required.
  // In production, configure SMTP credentials via environment variables.
  console.log(`[EMAIL:${config.emailProvider}] To: ${to} | Subject: ${subject}`);
  if (!config.isProduction && text) {
    console.log(`[EMAIL:PREVIEW] ${text}`);
  }
  return { queued: true, provider: config.emailProvider };
}

module.exports = { sendEmail };
