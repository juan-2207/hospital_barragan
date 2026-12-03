'use strict';

const { z } = require('zod');

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}(?:[T\s].*)?$/, 'La fecha debe tener formato YYYY-MM-DD');

const patientCreateSchema = z
  .object({
    national_id: z.string().trim().min(1).max(20),
    is_temporary_id: z.boolean().optional(),
    first_name: z.string().trim().min(1).max(50),
    middle_name: z.string().trim().max(50).optional(),
    last_name: z.string().trim().min(1).max(50),
    second_last_name: z.string().trim().max(50).optional(),
    birth_date: dateSchema.optional(),
    gender: z.enum(['female', 'male', 'other']),
    phone: z.string().trim().max(20).optional(),
    address: z.string().trim().max(255).optional(),
    residence_municipality: z.string().trim().max(100).optional(),
  })
  .strict();

const medicalRecordCreateSchema = z
  .object({
    patient_id: z.coerce.number().int().positive(),
    blood_type: z.string().trim().max(5).optional(),
    allergies: z.string().optional(),
    medical_history: z.string().optional(),
    opened_at: z.string().min(1).optional(),
  })
  .strict();

const clinicalPathologyCreateSchema = z
  .object({
    code: z.string().trim().min(1).max(10),
    category: z.string().trim().max(100).optional(),
    pathology_description: z.string().trim().min(1),
    active: z.boolean().optional(),
  })
  .strict();

const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

const idSchema = z.object({
  id: z.coerce.number().int().positive(),
});

module.exports = {
  patientCreateSchema,
  medicalRecordCreateSchema,
  clinicalPathologyCreateSchema,
  paginationSchema,
  idSchema,
};
