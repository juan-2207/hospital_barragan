'use strict';

const AppError = require('../utils/AppError');

/**
 * Valida una parte de la petición con un esquema zod.
 * Los datos parseados quedan en req.validated[source].
 */
function validateRequest(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return next(
        new AppError(
          400,
          'VALIDATION_ERROR',
          'Los datos enviados no son válidos',
          result.error.issues,
        ),
      );
    }
    req.validated = req.validated || {};
    req.validated[source] = result.data;
    return next();
  };
}

module.exports = { validateRequest };
