'use strict';

const jwt = require('jsonwebtoken');
const env = require('../config/env');

function signToken(profile) {
  return jwt.sign(
    { email: profile.email, rol: profile.rol },
    env.jwt.secret,
    {
      expiresIn: env.jwt.expiresIn,
      subject: String(profile.id),
      issuer: 'hospital-registry-api',
      audience: 'hospital-registry-client',
    },
  );
}

module.exports = { signToken };
