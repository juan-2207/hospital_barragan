'use strict';

const { z } = require('zod');
const { emailSchema } = require('../auth/auth.schema');

const roleCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(50),
    description: z.string().optional(),
  })
  .strict();

const doctorCreateSchema = z
  .object({
    user_id: z.coerce.number().int().positive(),
    specialty: z.string().trim().min(1).max(100),
    license_number: z.string().trim().min(1).max(30),
    active: z.boolean().optional(),
  })
  .strict();

const staffUserCreateSchema = z
  .object({
    national_id: z.string().trim().min(1).max(20),
    first_name: z.string().trim().min(1).max(50),
    middle_name: z.string().trim().max(50).optional(),
    last_name: z.string().trim().min(1).max(50),
    second_last_name: z.string().trim().max(50).optional(),
    email: emailSchema.optional(),
    password: z.string().min(8).max(128),
    role_id: z.coerce.number().int().positive(),
    active: z.boolean().optional(),
  })
  .strict();

const idSchema = z.object({ id: z.coerce.number().int().positive() });

module.exports = { roleCreateSchema, doctorCreateSchema, staffUserCreateSchema, idSchema };
