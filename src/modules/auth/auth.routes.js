'use strict';

const express = require('express');
const { validateRequest } = require('../../middlewares/validateRequest');
const { loginSchema, forgotPasswordSchema, registerSchema } = require('./auth.schema');
const { createAuthController } = require('./auth.controller');

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Registra un usuario con el rol por defecto
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [national_id, first_name, last_name, email, password]
 *             properties:
 *               national_id: { type: string, example: '1010101010' }
 *               first_name: { type: string }
 *               middle_name: { type: string }
 *               last_name: { type: string }
 *               second_last_name: { type: string }
 *               email: { type: string, format: email }
 *               password: { type: string, minLength: 8 }
 *     responses:
 *       201:
 *         description: Usuario creado
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data: { $ref: '#/components/schemas/Profile' }
 *       400:
 *         description: Datos inválidos
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ApiError' }
 *       409:
 *         description: Email ya registrado
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ApiError' }
 */

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Inicia sesión y devuelve un JWT
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/LoginRequest' }
 *     responses:
 *       200:
 *         description: Login correcto
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/LoginResponse' }
 *       400:
 *         description: Datos inválidos
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ApiError' }
 *       401:
 *         description: Credenciales incorrectas
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ApiError' }
 */

/**
 * @swagger
 * /api/auth/forgot-password:
 *   post:
 *     tags: [Auth]
 *     summary: Genera una contraseña temporal y la envía por correo
 *     description: >
 *       Busca el email en usuarios, genera una contraseña segura, la encripta con bcrypt,
 *       actualiza el usuario y envía la contraseña temporal con nodemailer.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ForgotPasswordRequest' }
 *     responses:
 *       200:
 *         description: Contraseña temporal enviada
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ForgotPasswordResponse' }
 *       400:
 *         description: Email con formato inválido
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ApiError' }
 *       404:
 *         description: El correo no está registrado
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ApiError' }
 *             example:
 *               success: false
 *               code: EMAIL_NOT_FOUND
 *               message: El correo "noexiste@hospital.com" no está registrado
 *       502:
 *         description: Falló el envío del correo
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ApiError' }
 */
function createAuthRouter({ authService }) {
  const router = express.Router();
  const controller = createAuthController({ authService });

  router.post('/register', validateRequest(registerSchema), controller.register);
  router.post('/login', validateRequest(loginSchema), controller.login);
  router.post(
    '/forgot-password',
    validateRequest(forgotPasswordSchema),
    controller.forgotPassword,
  );

  return router;
}

module.exports = { createAuthRouter };
