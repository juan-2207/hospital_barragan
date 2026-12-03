'use strict';

const express = require('express');
const { authenticate } = require('../../middlewares/authMiddleware');
const { validateRequest } = require('../../middlewares/validateRequest');
const {
  areaCreateSchema,
  bedCreateSchema,
  bedUpdateSchema,
  bedQuerySchema,
  assignmentCreateSchema,
  assignmentReleaseSchema,
  idSchema,
} = require('./facilities.schema');
const { createFacilitiesController } = require('./facilities.controller');

/**
 * @swagger
 * components:
 *   schemas:
 *     HospitalArea:
 *       type: object
 *       properties:
 *         id: { type: integer }
 *         name: { type: string }
 *         area_type: { type: string }
 *         active: { type: boolean }
 *     Bed:
 *       type: object
 *       properties:
 *         id: { type: integer }
 *         bed_number: { type: string }
 *         area_id: { type: integer }
 *         status: { type: string, enum: [available, occupied, maintenance, disinfection] }
 *         observation: { type: string, nullable: true }
 *     BedAssignment:
 *       type: object
 *       properties:
 *         id: { type: integer }
 *         encounter_id: { type: integer }
 *         bed_id: { type: integer }
 *         assigned_at: { type: string, format: date-time }
 *         released_at: { type: string, format: date-time, nullable: true }
 */

/**
 * @swagger
 * /api/hospital-areas:
 *   get:
 *     tags: [Facilities]
 *     summary: Lista áreas hospitalarias
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Áreas
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/HospitalArea' }
 *   post:
 *     tags: [Facilities]
 *     summary: Crea un área hospitalaria
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, area_type]
 *             properties:
 *               name: { type: string }
 *               area_type: { type: string }
 *               active: { type: boolean }
 *     responses:
 *       201: { description: Área creada }
 *       409: { description: El nombre ya está en uso }
 */

/**
 * @swagger
 * /api/beds:
 *   get:
 *     tags: [Facilities]
 *     summary: Lista camas
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: area_id
 *         schema: { type: integer }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [available, occupied, maintenance, disinfection] }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 50 }
 *       - in: query
 *         name: offset
 *         schema: { type: integer, default: 0 }
 *     responses:
 *       200:
 *         description: Camas
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Bed' }
 *   post:
 *     tags: [Facilities]
 *     summary: Crea una cama
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [bed_number, area_id]
 *             properties:
 *               bed_number: { type: string }
 *               area_id: { type: integer }
 *               status: { type: string, enum: [available, occupied, maintenance, disinfection] }
 *               observation: { type: string }
 *     responses:
 *       201: { description: Cama creada }
 *       404: { description: Área no encontrada }
 *       409: { description: Número de cama duplicado }
 */

/**
 * @swagger
 * /api/beds/{id}:
 *   patch:
 *     tags: [Facilities]
 *     summary: Actualiza el estado o la observación de una cama
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status: { type: string, enum: [available, occupied, maintenance, disinfection] }
 *               observation: { type: string }
 *     responses:
 *       200: { description: Cama actualizada }
 *       404: { description: Cama no encontrada }
 */

/**
 * @swagger
 * /api/bed-assignments:
 *   get:
 *     tags: [Facilities]
 *     summary: Lista asignaciones de camas
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Asignaciones
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/BedAssignment' }
 *   post:
 *     tags: [Facilities]
 *     summary: Asigna una cama a una atención y la marca como ocupada
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [encounter_id, bed_id]
 *             properties:
 *               encounter_id: { type: integer }
 *               bed_id: { type: integer }
 *               assigned_at: { type: string, format: date-time }
 *     responses:
 *       201: { description: Cama asignada }
 *       409: { description: La cama ya tiene una asignación activa }
 */

/**
 * @swagger
 * /api/bed-assignments/{id}/release:
 *   patch:
 *     tags: [Facilities]
 *     summary: Libera una cama asignada
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               released_at: { type: string, format: date-time }
 *     responses:
 *       200: { description: Cama liberada }
 *       409: { description: La asignación ya fue liberada }
 */

function createFacilitiesRouter({ facilitiesService }) {
  const router = express.Router();
  const controller = createFacilitiesController({ facilitiesService });

  router.get('/hospital-areas', authenticate, controller.listAreas);
  router.post('/hospital-areas', authenticate, validateRequest(areaCreateSchema), controller.createArea);

  router.get('/beds', authenticate, validateRequest(bedQuerySchema, 'query'), controller.listBeds);
  router.post('/beds', authenticate, validateRequest(bedCreateSchema), controller.createBed);
  router.patch(
    '/beds/:id',
    authenticate,
    validateRequest(idSchema, 'params'),
    validateRequest(bedUpdateSchema),
    controller.updateBed,
  );

  router.get('/bed-assignments', authenticate, controller.listAssignments);
  router.post(
    '/bed-assignments',
    authenticate,
    validateRequest(assignmentCreateSchema),
    controller.assignBed,
  );
  router.patch(
    '/bed-assignments/:id/release',
    authenticate,
    validateRequest(idSchema, 'params'),
    validateRequest(assignmentReleaseSchema),
    controller.releaseBed,
  );

  return router;
}

module.exports = { createFacilitiesRouter };
