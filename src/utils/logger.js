'use strict';

const env = require('../config/env');

function log(level, message, meta) {
  if (env.isTest) return;
  const entry = { level, message, time: new Date().toISOString() };
  if (meta) entry.meta = meta;
  // eslint-disable-next-line no-console
  console.log(JSON.stringify(entry));
}

module.exports = {
  info: (message, meta) => log('info', message, meta),
  error: (message, meta) => log('error', message, meta),
};
