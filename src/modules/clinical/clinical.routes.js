'use strict';

const express = require('express');
const { authenticate } = require('../../middlewares/authMiddleware');
const { requireRole } = require('../../middlewares/roleMiddleware');
const { validateRequest } = require('../../middlewares/validateRequest');
const {
  encounterCreateSchema,
  encounterCloseSchema,
  encounterQuerySchema,
  diagnosisCreateSchema,
  evolutionCreateSchema,
  deathRecordCreateSchema,
  idSchema,
} = require('./clinical.schema');
const { createClinicalController } = require('./clinical.controller');

/**
 * @swagger
 * components:
 *   schemas:
 *     Encounter:
 *       type: object
 *       properties:
 *         id: { type: integer }
 *         medical_record_id: { type: integer }
 *         attending_doctor_id: { type: integer }
 *         registered_by: { type: integer }
 *         previous_encounter_id: { type: integer, nullable: true }
 *         admission_origin: { type: string, enum: [emergency, consultation] }
 *         care_type: { type: string, enum: [hospitalization, outpatient_consultation] }
 *         triage_level: { type: integer, nullable: true }
 *         status: { type: string, enum: [open, closed, audited] }
 *         admission_date: { type: string, format: date-time }
 *         discharge_date: { type: string, format: date-time, nullable: true }
 *         admission_reason: { type: string }
 *         discharge_status:
 *           type: string
 *           nullable: true
 *           enum: [medical_discharge, deceased, transfer, requested_discharge]
 *         discharged_by: { type: integer, nullable: true }
 *         transfer_destination: { type: string, nullable: true }
 *         general_observations: { type: string, nullable: true }
 *     Diagnosis:
 *       type: object
 *       properties:
 *         id: { type: integer }
 *         encounter_id: { type: integer }
 *         pathology_id: { type: integer }
 *         diagnosis_type: { type: string, enum: [admission, principal, secondary, discharge] }
 *         diagnosed_by: { type: integer }
 *         created_at: { type: string, format: date-time }
 *     Evolution:
 *       type: object
 *       properties:
 *         id: { type: integer }
 *         encounter_id: { type: integer }
 *         doctor_id: { type: integer }
 *         evolution_date: { type: string, format: date-time }
 *         symptoms_notes: { type: string }
 *         signature_hash: { type: string, nullable: true }
 *         signed_at: { type: string, format: date-time, nullable: true }
 *         validated: { type: boolean }
 *     DeathRecord:
 *       type: object
 *       properties:
 *         id: { type: integer }
 *         encounter_id: { type: integer }
 *         death_datetime: { type: string, format: date-time }
 *         basic_cause_pathology_id: { type: integer }
 *         immediate_cause_pathology_id: { type: integer, nullable: true }
 *         certificate_number: { type: string }
 *         certified_by: { type: integer }
 *         created_at: { type: string, format: date-time }
 */

/**
 * @swagger
 * /api/encounters:
 *   get:
 *     tags: [Clinical]
 *     summary: Lista atenciones médicas con filtros opcionales
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [open, closed, audited] }
 *       - in: query
 *         name: care_type
 *         schema: { type: string, enum: [hospitalization, outpatient_consultation] }
 *       - in: query
 *         name: medical_record_id
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 50 }
 *       - in: query
 *         name: offset
 *         schema: { type: integer, default: 0 }
 *     responses:
 *       200:
 *         description: Lista de atenciones
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Encounter' }
 *       400: { description: Filtros inválidos }
 *       401: { description: No autenticado }
 *   post:
 *     tags: [Clinical]
 *     summary: Crea una atención (emergencia o consulta, con posible self-reference)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               [medical_record_id, attending_doctor_id, registered_by, admission_origin, care_type, admission_date, admission_reason]
 *             properties:
 *               medical_record_id: { type: integer }
 *               attending_doctor_id: { type: integer }
 *               registered_by: { type: integer }
 *               previous_encounter_id: { type: integer }
 *               admission_origin: { type: string, enum: [emergency, consultation] }
 *               care_type: { type: string, enum: [hospitalization, outpatient_consultation] }
 *               triage_level: { type: integer, minimum: 1, maximum: 5 }
 *               admission_date: { type: string, format: date-time }
 *               admission_reason: { type: string }
 *     responses:
 *       201:
 *         description: Atención creada
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data: { $ref: '#/components/schemas/Encounter' }
 *       400: { description: Datos inválidos }
 *       404: { description: Historia médica, médico o atención previa no encontrada }
 */

/**
 * @swagger
 * /api/encounters/{id}:
 *   get:
 *     tags: [Clinical]
 *     summary: Obtiene una atención por id
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Atención encontrada }
 *       404: { description: Atención no encontrada }
 *   patch:
 *     tags: [Clinical]
 *     summary: Cierra una atención registrando el egreso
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
 *             required: [discharge_status, discharged_by]
 *             properties:
 *               discharge_date: { type: string, format: date-time }
 *               discharge_status:
 *                 type: string
 *                 enum: [medical_discharge, deceased, transfer, requested_discharge]
 *               discharged_by: { type: integer }
 *               transfer_destination: { type: string }
 *               general_observations: { type: string }
 *     responses:
 *       200: { description: Atención cerrada }
 *       409: { description: La atención ya está cerrada o auditada }
 */

/**
 * @swagger
 * /api/encounters/{id}/audit:
 *   post:
 *     tags: [Clinical]
 *     summary: Marca una atención cerrada como auditada
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Atención auditada }
 *       409: { description: La atención no está cerrada }
 */

/**
 * @swagger
 * /api/encounters/{id}/diagnoses:
 *   get:
 *     tags: [Clinical]
 *     summary: Lista diagnósticos de una atención
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Diagnósticos
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Diagnosis' }
 *   post:
 *     tags: [Clinical]
 *     summary: Registra un diagnóstico (admisión, principal, secundaria o egreso)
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
 *             required: [pathology_id, diagnosis_type, diagnosed_by]
 *             properties:
 *               pathology_id: { type: integer }
 *               diagnosis_type: { type: string, enum: [admission, principal, secondary, discharge] }
 *               diagnosed_by: { type: integer }
 *     responses:
 *       201: { description: Diagnóstico registrado }
 *       409: { description: Diagnóstico duplicado }
 */

/**
 * @swagger
 * /api/encounters/{id}/evolutions:
 *   get:
 *     tags: [Clinical]
 *     summary: Lista evoluciones médicas de una atención
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Evoluciones
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Evolution' }
 *   post:
 *     tags: [Clinical]
 *     summary: Registra una evolución médica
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
 *             required: [doctor_id, evolution_date, symptoms_notes]
 *             properties:
 *               doctor_id: { type: integer }
 *               evolution_date: { type: string, format: date-time }
 *               symptoms_notes: { type: string }
 *               signature_hash: { type: string }
 *               signed_at: { type: string, format: date-time }
 *               validated: { type: boolean }
 *     responses:
 *       201: { description: Evolución registrada }
 */

/**
 * @swagger
 * /api/encounters/{id}/death-record:
 *   get:
 *     tags: [Clinical]
 *     summary: Obtiene el registro de defunción de una atención
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Registro de defunción
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data: { $ref: '#/components/schemas/DeathRecord' }
 *       404: { description: Registro no encontrado }
 *   post:
 *     tags: [Clinical]
 *     summary: Crea un registro de defunción y cierra la atención como deceased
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
 *             required: [death_datetime, basic_cause_pathology_id, certificate_number, certified_by]
 *             properties:
 *               death_datetime: { type: string, format: date-time }
 *               basic_cause_pathology_id: { type: integer }
 *               immediate_cause_pathology_id: { type: integer }
 *               certificate_number: { type: string }
 *               certified_by: { type: integer }
 *     responses:
 *       201: { description: Registro de defunción creado }
 *       409: { description: La atención ya tiene un registro de defunción }
 */

function createClinicalRouter({ clinicalService }) {
  const router = express.Router();
  const controller = createClinicalController({ clinicalService });

  router.get('/encounters', authenticate, validateRequest(encounterQuerySchema, 'query'), controller.listEncounters);
  router.post('/encounters', authenticate, validateRequest(encounterCreateSchema), controller.createEncounter);
  router.get('/encounters/:id', authenticate, validateRequest(idSchema, 'params'), controller.getEncounter);
  router.patch(
    '/encounters/:id',
    authenticate,
    validateRequest(idSchema, 'params'),
    validateRequest(encounterCloseSchema),
    controller.closeEncounter,
  );
  router.post(
    '/encounters/:id/audit',
    authenticate,
    requireRole('Administrator'),
    validateRequest(idSchema, 'params'),
    controller.auditEncounter,
  );

  router.get(
    '/encounters/:id/diagnoses',
    authenticate,
    validateRequest(idSchema, 'params'),
    controller.listDiagnoses,
  );
  router.post(
    '/encounters/:id/diagnoses',
    authenticate,
    validateRequest(idSchema, 'params'),
    validateRequest(diagnosisCreateSchema.omit({ encounter_id: true })),
    controller.createDiagnosis,
  );

  router.get(
    '/encounters/:id/evolutions',
    authenticate,
    validateRequest(idSchema, 'params'),
    controller.listEvolutions,
  );
  router.post(
    '/encounters/:id/evolutions',
    authenticate,
    validateRequest(idSchema, 'params'),
    validateRequest(evolutionCreateSchema.omit({ encounter_id: true })),
    controller.createEvolution,
  );

  router.get(
    '/encounters/:id/death-record',
    authenticate,
    validateRequest(idSchema, 'params'),
    controller.getDeathRecord,
  );
  router.post(
    '/encounters/:id/death-record',
    authenticate,
    requireRole('Administrator', 'Physician'),
    validateRequest(idSchema, 'params'),
    validateRequest(deathRecordCreateSchema.omit({ encounter_id: true })),
    controller.createDeathRecord,
  );

  return router;
}

module.exports = { createClinicalRouter };
