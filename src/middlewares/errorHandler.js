'use strict';

const { ZodError } = require('zod');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');

function normalizeError(error) {
  if (error instanceof AppError) return error;

  if (error instanceof ZodError) {
    return new AppError(400, 'VALIDATION_ERROR', 'Los datos enviados no son válidos', error.issues);
  }

  if (error?.code === 'P2002') {
    const target = Array.isArray(error?.meta?.target)
      ? error.meta.target.join(', ')
      : error?.meta?.target;
    return new AppError(
      409,
      'DUPLICATE_RESOURCE',
      target
        ? `Ya existe un registro con ese valor en "${target}"`
        : 'Ya existe un registro con esos datos',
    );
  }

  if (error?.code === 'P2025') {
    return new AppError(404, 'NOT_FOUND', 'El recurso solicitado no existe');
  }

  if (error?.code === 'P2003') {
    return new AppError(409, 'FK_CONSTRAINT', 'Existe una referencia inválida a otro registro');
  }

  if (error && (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError')) {
    return new AppError(401, 'TOKEN_INVALID', 'Token inválido o expirado');
  }

  if (error && error.type === 'entity.parse.failed') {
    return new AppError(400, 'INVALID_JSON', 'El cuerpo de la petición no es un JSON válido');
  }

  if (error && error.type === 'entity.too.large') {
    return new AppError(413, 'PAYLOAD_TOO_LARGE', 'El cuerpo de la petición es demasiado grande');
  }

  return new AppError(500, 'INTERNAL_SERVER_ERROR', 'Error interno del servidor');
}

// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, _next) {
  const normalized = normalizeError(error);

  if (normalized.statusCode >= 500) {
    logger.error('Unhandled request error', {
      method: req.method,
      url: req.originalUrl,
      message: error?.message,
      stack: env.isProduction ? undefined : error?.stack,
    });
  }

  const body = {
    success: false,
    code: normalized.code,
    message: normalized.message,
  };

  if (normalized.details !== undefined) body.details = normalized.details;
  if (!env.isProduction && normalized.statusCode >= 500 && error?.stack) {
    body.stack = error.stack;
  }

  res.status(normalized.statusCode).json(body);
}

module.exports = { errorHandler };
