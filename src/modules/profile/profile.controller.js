'use strict';

const asyncHandler = require('../../utils/asyncHandler');

function createProfileController({ profileService }) {
  return {
    get: asyncHandler(async (req, res) => {
      const profile = await profileService.getProfile(req.auth.id);
      // Contrato exigido: exactamente id, email, nombre, apellido y rol.
      res.status(200).json(profile);
    }),

    update: asyncHandler(async (req, res) => {
      const profile = await profileService.updateProfile(req.auth.id, req.validated.body);
      res.status(200).json(profile);
    }),
  };
}

module.exports = { createProfileController };
