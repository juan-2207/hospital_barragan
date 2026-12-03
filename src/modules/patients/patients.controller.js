'use strict';

const asyncHandler = require('../../utils/asyncHandler');

function createPatientController({ patientService }) {
  return {
    listPatients: asyncHandler(async (req, res) => {
      const { rows, meta } = await patientService.listPatients(req.validated.query);
      res.status(200).json({ success: true, data: rows, meta });
    }),

    getPatient: asyncHandler(async (req, res) => {
      const patient = await patientService.getPatient(req.validated.params.id);
      res.status(200).json({ success: true, data: patient });
    }),

    createPatient: asyncHandler(async (req, res) => {
      const patient = await patientService.createPatient(req.validated.body);
      res.status(201).json({ success: true, data: patient });
    }),

    listMedicalRecords: asyncHandler(async (req, res) => {
      const { rows, meta } = await patientService.listMedicalRecords(req.validated.query);
      res.status(200).json({ success: true, data: rows, meta });
    }),

    createMedicalRecord: asyncHandler(async (req, res) => {
      const record = await patientService.createMedicalRecord(req.validated.body);
      res.status(201).json({ success: true, data: record });
    }),

    listPathologies: asyncHandler(async (req, res) => {
      const { rows, meta } = await patientService.listPathologies(req.validated.query);
      res.status(200).json({ success: true, data: rows, meta });
    }),

    createPathology: asyncHandler(async (req, res) => {
      const pathology = await patientService.createPathology(req.validated.body);
      res.status(201).json({ success: true, data: pathology });
    }),
  };
}

module.exports = { createPatientController };
