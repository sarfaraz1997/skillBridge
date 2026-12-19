const config = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { seedDatabase } = require('./services/seedService');
const app = require('./app');

async function start() {
  try {
    await connectDB();

    if (config.autoSeed) {
      const result = await seedDatabase();
      if (result.seeded) {
        console.log('[SEED] Loaded demo dataset:', result.counts);
      }
    }

    const server = app.listen(config.port, () => {
      console.log(`[API] SkillBridge backend listening on http://localhost:${config.port}`);
      console.log(`[API] Health check: http://localhost:${config.port}/api/v1/health`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[API] Received ${signal}, shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 5000);
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[FATAL] Failed to start SkillBridge backend:', err);
    process.exit(1);
  }
}

start();
