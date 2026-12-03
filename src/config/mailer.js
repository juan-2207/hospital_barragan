'use strict';

const nodemailer = require('nodemailer');
const env = require('./env');

/**
 * Crea el transporte de correo. En entorno de tests o con MAIL_TRANSPORT=test
 * usa jsonTransport para evitar envíos reales.
 */
function createMailer(overrides = {}) {
  if (env.isTest || env.mail.transport === 'test') {
    return nodemailer.createTransport({ jsonTransport: true, ...overrides });
  }

  return nodemailer.createTransport({
    host: env.mail.host,
    port: env.mail.port,
    secure: env.mail.secure,
    auth:
      env.mail.user || env.mail.password
        ? { user: env.mail.user, pass: env.mail.password }
        : undefined,
    ...overrides,
  });
}

module.exports = { createMailer };
