'use strict';

const AppError = require('../utils/AppError');

function notFoundHandler(req, _res, next) {
  next(new AppError(404, 'ROUTE_NOT_FOUND', `Ruta no encontrada: ${req.method} ${req.originalUrl}`));
}

module.exports = { notFoundHandler };
