'use strict';

const express = require('express');
const { authenticate } = require('../../middlewares/authMiddleware');
const { validateRequest } = require('../../middlewares/validateRequest');
const { profileUpdateSchema } = require('./profile.schema');
const { createProfileController } = require('./profile.controller');

/**
 * @swagger
 * /api/profile:
 *   get:
 *     tags: [Profile]
 *     summary: Obtiene el perfil del usuario autenticado
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Perfil del usuario en sesión
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Profile' }
 *       401:
 *         description: Token ausente, inválido o expirado
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ApiError' }
 *       404:
 *         description: Usuario no encontrado
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ApiError' }
 */

/**
 * @swagger
 * /api/profile_update:
 *   put:
 *     tags: [Profile]
 *     summary: Actualiza el perfil del usuario autenticado
 *     description: >
 *       Permite actualizar nombre, apellido, email y contraseña. El rol y otros
 *       campos privados están explícitamente prohibidos (el esquema es strict).
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ProfileUpdateRequest' }
 *     responses:
 *       200:
 *         description: Perfil actualizado
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Profile' }
 *       400:
 *         description: Datos inválidos o intento de modificar el rol
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ApiError' }
 *       401:
 *         description: Token ausente, inválido o expirado
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ApiError' }
 *       409:
 *         description: Email ya en uso
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ApiError' }
 *   patch:
 *     tags: [Profile]
 *     summary: Actualización parcial del perfil del usuario autenticado
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ProfileUpdateRequest' }
 *     responses:
 *       200:
 *         description: Perfil actualizado
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Profile' }
 *       400:
 *         description: Datos inválidos o intento de modificar el rol
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ApiError' }
 *       401:
 *         description: Token ausente, inválido o expirado
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ApiError' }
 */
function createProfileRouter({ profileService }) {
  const router = express.Router();
  const controller = createProfileController({ profileService });

  router.get('/profile', authenticate, controller.get);
  router.put(
    '/profile_update',
    authenticate,
    validateRequest(profileUpdateSchema),
    controller.update,
  );
  router.patch(
    '/profile_update',
    authenticate,
    validateRequest(profileUpdateSchema),
    controller.update,
  );

  return router;
}

module.exports = { createProfileRouter };
