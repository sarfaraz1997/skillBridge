const { connectDB, disconnectDB } = require('../config/db');
const { seedDatabase } = require('../services/seedService');

async function main() {
  const force = process.argv.includes('--force');
  try {
    await connectDB();
    const res = await seedDatabase({ force });
    console.log('[SEED]', res);
  } finally {
    await disconnectDB();
  }
}

main().catch((err) => {
  console.error('[SEED ERROR]', err);
  process.exit(1);
});
