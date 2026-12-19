const { connectDB } = require('../backend/src/config/db');
const config = require('../backend/src/config/env');
const { seedDatabase } = require('../backend/src/services/seedService');
const app = require('../backend/src/app');

const globalState = globalThis.__skillbridgeVercel || (globalThis.__skillbridgeVercel = { seeded: false });

module.exports = async (req, res) => {
  try {
    await connectDB();

    if (config.autoSeed && !globalState.seeded) {
      await seedDatabase();
      globalState.seeded = true;
    }

    return app(req, res);
  } catch (err) {
    console.error('[VERCEL API ERROR]', err.message);
    return res.status(500).json({
      success: false,
      code: 'SERVER_CONFIG_ERROR',
      message: err.message.includes('MONGODB_URI') || err.message.includes('JWT_SECRET')
        ? err.message
        : 'Database connection failed. Verify MONGODB_URI and network access rules in Vercel.',
    });
  }
};
