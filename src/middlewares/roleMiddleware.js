'use strict';

const AppError = require('../utils/AppError');

/**
 * Autoriza por rol usando el rol incluido en el JWT (req.auth.rol).
 * Uso: router.post('/', authenticate, requireRole('Administrator', 'Physician'), handler)
 */
function requireRole(...allowedRoles) {
  const normalized = allowedRoles.flat().map((role) => String(role).toLowerCase());

  return (req, _res, next) => {
    if (!req.auth) {
      return next(new AppError(401, 'AUTH_REQUIRED', 'Se requiere autenticación'));
    }

    const currentRole = String(req.auth.rol || '').toLowerCase();
    if (!normalized.includes(currentRole)) {
      return next(
        new AppError(403, 'ROLE_FORBIDDEN', 'Tu rol no tiene permisos para esta acción'),
      );
    }

    return next();
  };
}

module.exports = { requireRole };
