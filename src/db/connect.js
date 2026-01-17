
const mongoose = require('mongoose');
const { env } = require('../config/env');

async function connectDB() {
  if (!env.MONGO_URI) {
    console.error('❌ Missing MONGO_URI in .env');
    process.exit(1);
  }
  await mongoose.connect(env.MONGO_URI);
  console.log('✅ Mongo connected');
}

module.exports = { connectDB };
