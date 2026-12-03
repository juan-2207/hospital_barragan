'use strict';

const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');

function authenticate(req, _res, next) {
  const header = req.get('authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return next(new AppError(401, 'AUTH_REQUIRED', 'Se requiere un token Bearer'));
  }

  try {
    const payload = jwt.verify(match[1], env.jwt.secret, {
      issuer: 'hospital-registry-api',
      audience: 'hospital-registry-client',
    });
    req.auth = {
      id: payload.sub,
      email: payload.email,
      rol: payload.rol,
    };
    return next();
  } catch (error) {
    const code = error.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID';
    return next(new AppError(401, code, 'Token inválido o expirado'));
  }
}

module.exports = { authenticate };
