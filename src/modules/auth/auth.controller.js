'use strict';

const asyncHandler = require('../../utils/asyncHandler');

function createAuthController({ authService }) {
  return {
    register: asyncHandler(async (req, res) => {
      const profile = await authService.register(req.validated.body);
      res.status(201).json({ success: true, data: profile });
    }),

    login: asyncHandler(async (req, res) => {
      const result = await authService.login(req.validated.body);
      res.status(200).json({ success: true, data: result });
    }),

    forgotPassword: asyncHandler(async (req, res) => {
      const result = await authService.forgotPassword(req.validated.body.email);
      res.status(200).json({
        success: true,
        message: 'Se envió una nueva contraseña temporal al correo registrado',
        data: result,
      });
    }),
  };
}

module.exports = { createAuthController };
