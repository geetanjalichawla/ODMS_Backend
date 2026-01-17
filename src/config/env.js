
require('dotenv/config');

const env = {
  PORT: Number(process.env.PORT || 4000),
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES: process.env.JWT_EXPIRES || '7d',
  COOKIE_NAME: process.env.COOKIE_NAME || 'od_auth',
  COOKIE_SECURE: process.env.COOKIE_SECURE === 'true',
  ORIGIN: process.env.ORIGIN || 'http://localhost:5173'
};

module.exports = { env };
