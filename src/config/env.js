const dotenv = require('dotenv');

dotenv.config();

/**
 * Validates that all required environment variables are present.
 * @param {string[]} keys
 */
function requireEnv(keys) {
  const missing = keys.filter((key) => !process.env[key] || !process.env[key].trim());
  if (missing.length > 0) {
    throw new Error(`Missing required environment variable(s): ${missing.join(', ')}`);
  }
}

requireEnv(['MONGODB_URI', 'JWT_SECRET']);

const saltRounds = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10);
if (Number.isNaN(saltRounds) || saltRounds < 4) {
  throw new Error('BCRYPT_SALT_ROUNDS must be an integer >= 4');
}

const port = Number.parseInt(process.env.PORT || '5000', 10);
if (Number.isNaN(port) || port <= 0) {
  throw new Error('PORT must be a positive integer');
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  bcryptSaltRounds: saltRounds,
  adminSeed: {
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  },
};
