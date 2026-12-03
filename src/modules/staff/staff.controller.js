'use strict';

const asyncHandler = require('../../utils/asyncHandler');

function createStaffController({ staffService }) {
  return {
    listRoles: asyncHandler(async (_req, res) => {
      res.status(200).json({ success: true, data: await staffService.listRoles() });
    }),
    createRole: asyncHandler(async (req, res) => {
      res.status(201).json({ success: true, data: await staffService.createRole(req.validated.body) });
    }),
    listUsers: asyncHandler(async (_req, res) => {
      res.status(200).json({ success: true, data: await staffService.listUsers() });
    }),
    createUser: asyncHandler(async (req, res) => {
      res.status(201).json({ success: true, data: await staffService.createUser(req.validated.body) });
    }),
    listDoctors: asyncHandler(async (_req, res) => {
      res.status(200).json({ success: true, data: await staffService.listDoctors() });
    }),
    createDoctor: asyncHandler(async (req, res) => {
      res.status(201).json({ success: true, data: await staffService.createDoctor(req.validated.body) });
    }),
  };
}

module.exports = { createStaffController };
