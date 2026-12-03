'use strict';

const { z } = require('zod');

const areaCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    area_type: z.string().trim().min(1).max(30),
    active: z.boolean().optional(),
  })
  .strict();

const bedCreateSchema = z
  .object({
    bed_number: z.string().trim().min(1).max(20),
    area_id: z.coerce.number().int().positive(),
    status: z.enum(['available', 'occupied', 'maintenance', 'disinfection']).optional(),
    observation: z.string().trim().max(255).optional(),
  })
  .strict();

const bedUpdateSchema = z
  .object({
    status: z.enum(['available', 'occupied', 'maintenance', 'disinfection']).optional(),
    observation: z.string().trim().max(255).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debes enviar al menos un campo',
  });

const bedQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(200).default(50),
    offset: z.coerce.number().int().min(0).default(0),
    area_id: z.coerce.number().int().positive().optional(),
    status: z.enum(['available', 'occupied', 'maintenance', 'disinfection']).optional(),
  })
  .strict();

const assignmentCreateSchema = z
  .object({
    encounter_id: z.coerce.number().int().positive(),
    bed_id: z.coerce.number().int().positive(),
    assigned_at: z.string().min(1).optional(),
  })
  .strict();

const assignmentReleaseSchema = z
  .object({
    released_at: z.string().min(1).optional(),
  })
  .strict();

const idSchema = z.object({ id: z.coerce.number().int().positive() });

module.exports = {
  areaCreateSchema,
  bedCreateSchema,
  bedUpdateSchema,
  bedQuerySchema,
  assignmentCreateSchema,
  assignmentReleaseSchema,
  idSchema,
};
