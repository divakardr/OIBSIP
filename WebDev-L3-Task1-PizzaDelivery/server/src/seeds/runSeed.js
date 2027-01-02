const connectDB = require('../config/db');
const { seedDatabase } = require('./seedData');

async function main() {
  await connectDB();
  await seedDatabase({ quiet: false });
  process.exit(0);
}

main().catch((err) => {
  console.error('[SEED] Failed:', err);
  process.exit(1);
});
