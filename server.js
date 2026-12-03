'use strict';

const env = require('./src/config/env');
const { createApp } = require('./src/app');
const { connectDb, closeDb } = require('./src/config/db');
const logger = require('./src/utils/logger');

async function start() {
  try {
    await connectDb();
    logger.info('Conexión a la base de datos establecida');
  } catch (error) {
    logger.error('No fue posible conectar a la base de datos', { message: error.message });
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    logger.info(`API escuchando en ${env.apiBaseUrl} (${env.nodeEnv})`);
    logger.info(`Swagger disponible en ${env.apiBaseUrl}/api-docs`);
  });

  async function shutdown(signal) {
    logger.info(`Cerrando servidor por ${signal}`);
    server.close(async () => {
      await closeDb().catch(() => {});
      process.exit(0);
    });
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled rejection', { reason: String(reason) });
  });

  return server;
}

if (require.main === module) {
  start();
}

module.exports = { start };
