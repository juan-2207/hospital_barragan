'use strict';

const express = require('express');
const { authenticate } = require('../../middlewares/authMiddleware');
const { validateRequest } = require('../../middlewares/validateRequest');
const {
  patientCreateSchema,
  medicalRecordCreateSchema,
  clinicalPathologyCreateSchema,
  paginationSchema,
  idSchema,
} = require('./patients.schema');
const { createPatientController } = require('./patients.controller');

/**
 * @swagger
 * /api/patients:
 *   get:
 *     tags: [Patients]
 *     summary: Lista pacientes
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 50, maximum: 200 }
 *       - in: query
 *         name: offset
 *         schema: { type: integer, default: 0 }
 *     responses:
 *       200:
 *         description: Lista de pacientes
 *       401:
 *         description: No autenticado
 *   post:
 *     tags: [Patients]
 *     summary: Crea un paciente
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [national_id, first_name, last_name, gender]
 *             properties:
 *               national_id: { type: string }
 *               is_temporary_id: { type: boolean }
 *               first_name: { type: string }
 *               middle_name: { type: string }
 *               last_name: { type: string }
 *               second_last_name: { type: string }
 *               birth_date: { type: string, example: '1990-05-20' }
 *               gender: { type: string, enum: [female, male, other] }
 *               phone: { type: string }
 *               address: { type: string }
 *               residence_municipality: { type: string }
 *     responses:
 *       201:
 *         description: Paciente creado
 *       400:
 *         description: Datos inválidos
 *       409:
 *         description: Identificación duplicada
 */

/**
 * @swagger
 * /api/patients/{id}:
 *   get:
 *     tags: [Patients]
 *     summary: Obtiene un paciente por id
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Paciente encontrado
 *       401:
 *         description: No autenticado
 *       404:
 *         description: Paciente no encontrado
 */

/**
 * @swagger
 * /api/medical-records:
 *   get:
 *     tags: [Patients]
 *     summary: Lista historias médicas (una por paciente)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Historias médicas
 *   post:
 *     tags: [Patients]
 *     summary: Crea la historia médica de un paciente
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [patient_id]
 *             properties:
 *               patient_id: { type: integer }
 *               blood_type: { type: string }
 *               allergies: { type: string }
 *               medical_history: { type: string }
 *               opened_at: { type: string, format: date-time }
 *     responses:
 *       201:
 *         description: Historia médica creada
 *       409:
 *         description: El paciente ya tiene una historia médica
 */

/**
 * @swagger
 * /api/clinical-pathologies:
 *   get:
 *     tags: [Patients]
 *     summary: Lista patologías clínicas (CIE-10)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Patologías
 *   post:
 *     tags: [Patients]
 *     summary: Crea una patología clínica
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code, pathology_description]
 *             properties:
 *               code: { type: string }
 *               category: { type: string }
 *               pathology_description: { type: string }
 *               active: { type: boolean }
 *     responses:
 *       201:
 *         description: Patología creada
 */
function createPatientRouter({ patientService }) {
  const router = express.Router();
  const controller = createPatientController({ patientService });

  router.get('/patients', authenticate, validateRequest(paginationSchema, 'query'), controller.listPatients);
  router.post('/patients', authenticate, validateRequest(patientCreateSchema), controller.createPatient);
  router.get('/patients/:id', authenticate, validateRequest(idSchema, 'params'), controller.getPatient);

  router.get(
    '/medical-records',
    authenticate,
    validateRequest(paginationSchema, 'query'),
    controller.listMedicalRecords,
  );
  router.post(
    '/medical-records',
    authenticate,
    validateRequest(medicalRecordCreateSchema),
    controller.createMedicalRecord,
  );

  router.get(
    '/clinical-pathologies',
    authenticate,
    validateRequest(paginationSchema, 'query'),
    controller.listPathologies,
  );
  router.post(
    '/clinical-pathologies',
    authenticate,
    validateRequest(clinicalPathologyCreateSchema),
    controller.createPathology,
  );

  return router;
}

module.exports = { createPatientRouter };
