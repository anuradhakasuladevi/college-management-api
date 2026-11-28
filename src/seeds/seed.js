const mongoose = require('mongoose');
const connectDB = require('../config/db');
const env = require('../config/env');
const { seedRoles, seedDefaultAdmin } = require('./startupSeed');

async function runSeed() {
  try {
    await connectDB();
    console.log('Connected to MongoDB for seeding.');

    await seedRoles();
    console.log('Seeded predefined roles: admin, faculty, student.');

    if (!env.adminSeed.name || !env.adminSeed.email || !env.adminSeed.password) {
      throw new Error('ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be set in .env to run seed.');
    }

    const result = await seedDefaultAdmin();
    if (result && result.created) {
      console.log(`Created default admin: ${result.admin.email}`);
    } else if (result) {
      console.log(`Default admin already exists: ${result.admin.email}`);
    }

    await mongoose.disconnect();
    console.log('Seeding completed successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err.message);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  }
}

runSeed();
