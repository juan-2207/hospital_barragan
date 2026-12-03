'use strict';

const asyncHandler = require('../../utils/asyncHandler');

function createFacilitiesController({ facilitiesService }) {
  return {
    listAreas: asyncHandler(async (_req, res) => {
      res.status(200).json({ success: true, data: await facilitiesService.listAreas() });
    }),
    createArea: asyncHandler(async (req, res) => {
      res.status(201).json({ success: true, data: await facilitiesService.createArea(req.validated.body) });
    }),
    listBeds: asyncHandler(async (req, res) => {
      const { rows, meta } = await facilitiesService.listBeds(req.validated.query);
      res.status(200).json({ success: true, data: rows, meta });
    }),
    createBed: asyncHandler(async (req, res) => {
      res.status(201).json({ success: true, data: await facilitiesService.createBed(req.validated.body) });
    }),
    updateBed: asyncHandler(async (req, res) => {
      const bed = await facilitiesService.updateBed(req.validated.params.id, req.validated.body);
      res.status(200).json({ success: true, data: bed });
    }),
    listAssignments: asyncHandler(async (_req, res) => {
      res.status(200).json({ success: true, data: await facilitiesService.listAssignments() });
    }),
    assignBed: asyncHandler(async (req, res) => {
      res.status(201).json({ success: true, data: await facilitiesService.assignBed(req.validated.body) });
    }),
    releaseBed: asyncHandler(async (req, res) => {
      const assignment = await facilitiesService.releaseBed(req.validated.params.id, req.validated.body);
      res.status(200).json({ success: true, data: assignment });
    }),
  };
}

module.exports = { createFacilitiesController };
