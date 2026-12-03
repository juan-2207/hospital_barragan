'use strict';

const express = require('express');
const { authenticate } = require('../../middlewares/authMiddleware');
const { requireRole } = require('../../middlewares/roleMiddleware');
const { validateRequest } = require('../../middlewares/validateRequest');
const {
  roleCreateSchema,
  doctorCreateSchema,
  staffUserCreateSchema,
} = require('./staff.schema');
const { createStaffController } = require('./staff.controller');

/**
 * @swagger
 * components:
 *   schemas:
 *     Role:
 *       type: object
 *       properties:
 *         id: { type: integer }
 *         name: { type: string, example: Administrator }
 *         description: { type: string, nullable: true }
 *     StaffUser:
 *       type: object
 *       properties:
 *         id: { type: integer }
 *         national_id: { type: string }
 *         first_name: { type: string }
 *         middle_name: { type: string, nullable: true }
 *         last_name: { type: string }
 *         second_last_name: { type: string, nullable: true }
 *         email: { type: string, format: email, nullable: true }
 *         role_id: { type: integer }
 *         active: { type: boolean }
 *         created_at: { type: string, format: date-time }
 *     Doctor:
 *       type: object
 *       properties:
 *         id: { type: integer }
 *         user_id: { type: integer }
 *         specialty: { type: string }
 *         license_number: { type: string }
 *         active: { type: boolean }
 */

/**
 * @swagger
 * /api/roles:
 *   get:
 *     tags: [Staff]
 *     summary: Lista roles del sistema
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Roles
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Role' }
 *   post:
 *     tags: [Staff]
 *     summary: Crea un rol
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *     responses:
 *       201: { description: Rol creado }
 *       409: { description: El rol ya existe }
 */

/**
 * @swagger
 * /api/staff/users:
 *   get:
 *     tags: [Staff]
 *     summary: Lista usuarios del personal
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Usuarios (sin contraseña)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/StaffUser' }
 *   post:
 *     tags: [Staff]
 *     summary: Crea un usuario del personal
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [national_id, first_name, last_name, password, role_id]
 *             properties:
 *               national_id: { type: string }
 *               first_name: { type: string }
 *               middle_name: { type: string }
 *               last_name: { type: string }
 *               second_last_name: { type: string }
 *               email: { type: string, format: email }
 *               password: { type: string, minLength: 8 }
 *               role_id: { type: integer }
 *               active: { type: boolean }
 *     responses:
 *       201: { description: Usuario creado }
 *       404: { description: Rol no encontrado }
 *       409: { description: Identificación o email duplicado }
 */

/**
 * @swagger
 * /api/doctors:
 *   get:
 *     tags: [Staff]
 *     summary: Lista médicos
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Médicos
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Doctor' }
 *   post:
 *     tags: [Staff]
 *     summary: Registra un médico asociado 1:1 a un usuario
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [user_id, specialty, license_number]
 *             properties:
 *               user_id: { type: integer }
 *               specialty: { type: string }
 *               license_number: { type: string }
 *               active: { type: boolean }
 *     responses:
 *       201: { description: Médico registrado }
 *       404: { description: Usuario no encontrado }
 *       409: { description: Usuario o cédula ya registrada }
 */

function createStaffRouter({ staffService }) {
  const router = express.Router();
  const controller = createStaffController({ staffService });

  router.get('/roles', authenticate, controller.listRoles);
  router.post(
    '/roles',
    authenticate,
    requireRole('Administrator'),
    validateRequest(roleCreateSchema),
    controller.createRole,
  );

  router.get('/staff/users', authenticate, controller.listUsers);
  router.post(
    '/staff/users',
    authenticate,
    requireRole('Administrator'),
    validateRequest(staffUserCreateSchema),
    controller.createUser,
  );

  router.get('/doctors', authenticate, controller.listDoctors);
  router.post('/doctors', authenticate, validateRequest(doctorCreateSchema), controller.createDoctor);

  return router;
}

module.exports = { createStaffRouter };
