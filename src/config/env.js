'use strict';

require('dotenv').config();

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const isTest = nodeEnv === 'test';

function numberFrom(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function positiveNumberFrom(value, fallback) {
  const parsed = numberFrom(value, fallback);
  return parsed > 0 ? parsed : fallback;
}

function booleanFrom(value, fallback = false) {
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
}

const env = {
  nodeEnv,
  isProduction,
  isTest,
  port: numberFrom(process.env.PORT, 3000),
  apiBaseUrl: process.env.API_BASE_URL || `http://localhost:${numberFrom(process.env.PORT, 3000)}`,

  db: {
    url: process.env.DATABASE_URL || '',
    host: process.env.DB_HOST || 'localhost',
    port: numberFrom(process.env.DB_PORT, 5432),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'hospital_registry',
    ssl: booleanFrom(process.env.DB_SSL, false),
    connectionLimit: numberFrom(process.env.DB_CONNECTION_LIMIT, 10),
  },

  jwt: {
    secret:
      process.env.JWT_SECRET ||
      (isProduction ? '' : 'only-for-local-development-change-me'),
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  },

  security: {
    bcryptRounds: numberFrom(process.env.BCRYPT_ROUNDS, 12),
    defaultRoleName: process.env.DEFAULT_ROLE_NAME || 'Physician',
  },

  cache: {
    enabled: booleanFrom(process.env.CACHE_ENABLED, true),
    redisUrl: process.env.REDIS_URL || '',
    defaultTtlSeconds: positiveNumberFrom(process.env.CACHE_TTL_DEFAULT, 60),
    catalogTtlSeconds: positiveNumberFrom(process.env.CACHE_TTL_CATALOGS, 600),
    bedsEnabled: booleanFrom(process.env.CACHE_BEDS_ENABLED, false),
  },

  mail: {
    transport: process.env.MAIL_TRANSPORT || 'smtp',
    host: process.env.SMTP_HOST || 'localhost',
    port: numberFrom(process.env.SMTP_PORT, 587),
    secure: booleanFrom(process.env.SMTP_SECURE, false),
    user: process.env.SMTP_USER || '',
    password: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || 'Hospital Registro <no-reply@localhost>',
  },
};

if (isProduction && (!env.jwt.secret || (!env.db.url && !env.db.database))) {
  throw new Error('JWT_SECRET y DATABASE_URL (o DB_NAME) son obligatorios en producción');
}

module.exports = env;
