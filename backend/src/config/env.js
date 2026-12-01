/**
 * Polaris NIDS — Environment Configuration
 * Centralized env var loading with defaults.
 */

require('dotenv').config();

const env = {
  // App
  NODE_ENV: process.env.NODE_ENV || 'development',
  isDev: (process.env.NODE_ENV || 'development') === 'development',

  // Backend Server
  BACKEND_PORT: parseInt(process.env.BACKEND_PORT, 10) || 3001,
  BACKEND_HOST: process.env.BACKEND_HOST || '0.0.0.0',

  // ML Service
  ML_SERVICE_URL: process.env.ML_SERVICE_URL || 'http://localhost:8000',

  // Database (PostgreSQL — optional, in-memory fallback)
  DB_HOST: process.env.DB_HOST || 'localhost',
  DB_PORT: parseInt(process.env.DB_PORT, 10) || 5432,
  DB_NAME: process.env.DB_NAME || 'nids_db',
  DB_USER: process.env.DB_USER || 'nids_user',
  DB_PASSWORD: process.env.DB_PASSWORD || 'changeme_secure_password',
  DATABASE_URL: process.env.DATABASE_URL || null,

  // Frontend (for CORS)
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',

  // Logging
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',

  // Upload limits
  MAX_CSV_SIZE_MB: parseInt(process.env.MAX_CSV_SIZE_MB, 10) || 50,
};

module.exports = env;
