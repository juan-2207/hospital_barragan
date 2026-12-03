'use strict';

const ws = require('ws');
const { neonConfig } = require('@neondatabase/serverless');
const { PrismaNeon } = require('@prisma/adapter-neon');
const { PrismaClient } = require('@prisma/client');
const env = require('./env');

neonConfig.webSocketConstructor = ws;

let prisma = null;

function buildDatasourceUrl() {
  if (env.db.url) {
    return env.db.url;
  }

  const user = encodeURIComponent(env.db.user);
  const password = encodeURIComponent(env.db.password);
  const host = env.db.host;
  const port = env.db.port;
  const database = env.db.database;
  const sslParam = env.db.ssl ? '?sslmode=require' : '';

  return `postgresql://${user}:${password}@${host}:${port}/${database}${sslParam}`;
}

function isNeonUrl(url) {
  if (!url) return false;
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return hostname.endsWith('.neon.tech') || hostname === 'neon.tech';
  } catch {
    return String(url).toLowerCase().includes('neon.tech');
  }
}

function createPrismaClient(url = buildDatasourceUrl()) {
  const log = env.isProduction ? ['error'] : ['warn', 'error'];

  if (isNeonUrl(url)) {
    const adapter = new PrismaNeon({ connectionString: url });
    return new PrismaClient({ adapter, log });
  }

  return new PrismaClient({
    datasources: {
      db: { url },
    },
    log,
  });
}

function getPrisma() {
  if (!prisma) {
    prisma = createPrismaClient();
  }
  return prisma;
}

async function connectDb() {
  const client = getPrisma();
  await client.$connect();
  await client.$queryRaw`SELECT 1`;
  return client;
}

async function closeDb() {
  if (!prisma) return;
  const current = prisma;
  prisma = null;
  await current.$disconnect();
}

module.exports = {
  getPrisma,
  createPrismaClient,
  connectDb,
  closeDb,
  buildDatasourceUrl,
  isNeonUrl,
};
