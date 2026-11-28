const mongoose = require('mongoose');
const env = require('./env');

/**
 * Establishes a MongoDB connection using Mongoose.
 * @returns {Promise<typeof mongoose>}
 */
async function connectDB() {
  const conn = await mongoose.connect(env.mongoUri);
  return conn;
}

module.exports = connectDB;
