'use strict';

const asyncHandler = require('../../utils/asyncHandler');

function createClinicalController({ clinicalService }) {
  return {
    listEncounters: asyncHandler(async (req, res) => {
      const { rows, meta } = await clinicalService.listEncounters(req.validated.query);
      res.status(200).json({ success: true, data: rows, meta });
    }),

    getEncounter: asyncHandler(async (req, res) => {
      const encounter = await clinicalService.getEncounter(req.validated.params.id);
      const { serializeEncounter } = require('./clinical.service');
      res.status(200).json({ success: true, data: serializeEncounter(encounter) });
    }),

    createEncounter: asyncHandler(async (req, res) => {
      const encounter = await clinicalService.createEncounter(req.validated.body);
      res.status(201).json({ success: true, data: encounter });
    }),

    closeEncounter: asyncHandler(async (req, res) => {
      const encounter = await clinicalService.closeEncounter(req.validated.params.id, req.validated.body);
      res.status(200).json({ success: true, data: encounter });
    }),

    auditEncounter: asyncHandler(async (req, res) => {
      const encounter = await clinicalService.auditEncounter(req.validated.params.id);
      res.status(200).json({ success: true, data: encounter });
    }),

    listDiagnoses: asyncHandler(async (req, res) => {
      const data = await clinicalService.listDiagnoses(req.validated.params.id);
      res.status(200).json({ success: true, data });
    }),

    createDiagnosis: asyncHandler(async (req, res) => {
      const diagnosis = await clinicalService.createDiagnosis({
        ...req.validated.body,
        encounter_id: req.validated.params.id,
      });
      res.status(201).json({ success: true, data: diagnosis });
    }),

    listEvolutions: asyncHandler(async (req, res) => {
      const data = await clinicalService.listEvolutions(req.validated.params.id);
      res.status(200).json({ success: true, data });
    }),

    createEvolution: asyncHandler(async (req, res) => {
      const evolution = await clinicalService.createEvolution({
        ...req.validated.body,
        encounter_id: req.validated.params.id,
      });
      res.status(201).json({ success: true, data: evolution });
    }),

    getDeathRecord: asyncHandler(async (req, res) => {
      const record = await clinicalService.getDeathRecord(req.validated.params.id);
      res.status(200).json({ success: true, data: record });
    }),

    createDeathRecord: asyncHandler(async (req, res) => {
      const record = await clinicalService.createDeathRecord({
        ...req.validated.body,
        encounter_id: req.validated.params.id,
      });
      res.status(201).json({ success: true, data: record });
    }),
  };
}

module.exports = { createClinicalController };
