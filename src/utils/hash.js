'use strict';

const bcrypt = require('bcrypt');
const env = require('../config/env');

function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, env.security.bcryptRounds);
}

function comparePassword(plainPassword, passwordHash) {
  return bcrypt.compare(plainPassword, passwordHash);
}

module.exports = { hashPassword, comparePassword };
