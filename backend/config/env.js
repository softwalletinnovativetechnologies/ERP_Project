require('dotenv').config();

module.exports = {
  PORT: process.env.PORT || 5000,
  MONGO_URI: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/erp_db',
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT_SECRET: process.env.JWT_SECRET || 'supersecretkey',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1d',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  AI_PROVIDER: process.env.AI_PROVIDER || 'gemini',
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
};
