'use strict';

const { z } = require('zod');

const dateTimeSchema = z
  .string()
  .min(1, 'La fecha es obligatoria')
  .refine((value) => !Number.isNaN(Date.parse(value)), 'La fecha no es válida');

const encounterCreateSchema = z
  .object({
    medical_record_id: z.coerce.number().int().positive(),
    attending_doctor_id: z.coerce.number().int().positive(),
    registered_by: z.coerce.number().int().positive(),
    previous_encounter_id: z.coerce.number().int().positive().optional(),
    admission_origin: z.enum(['emergency', 'consultation']),
    care_type: z.enum(['hospitalization', 'outpatient_consultation']),
    triage_level: z.coerce.number().int().min(1).max(5).optional(),
    admission_date: dateTimeSchema,
    admission_reason: z.string().trim().min(1),
  })
  .strict();

const encounterCloseSchema = z
  .object({
    discharge_date: dateTimeSchema.optional(),
    discharge_status: z.enum([
      'medical_discharge',
      'deceased',
      'transfer',
      'requested_discharge',
    ]),
    discharged_by: z.coerce.number().int().positive(),
    transfer_destination: z.string().trim().max(150).optional(),
    general_observations: z.string().optional(),
  })
  .strict();

const encounterQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(200).default(50),
    offset: z.coerce.number().int().min(0).default(0),
    status: z.enum(['open', 'closed', 'audited']).optional(),
    care_type: z.enum(['hospitalization', 'outpatient_consultation']).optional(),
    medical_record_id: z.coerce.number().int().positive().optional(),
  })
  .strict();

const diagnosisCreateSchema = z
  .object({
    encounter_id: z.coerce.number().int().positive(),
    pathology_id: z.coerce.number().int().positive(),
    diagnosis_type: z.enum(['admission', 'principal', 'secondary', 'discharge']),
    diagnosed_by: z.coerce.number().int().positive(),
  })
  .strict();

const evolutionCreateSchema = z
  .object({
    encounter_id: z.coerce.number().int().positive(),
    doctor_id: z.coerce.number().int().positive(),
    evolution_date: dateTimeSchema,
    symptoms_notes: z.string().trim().min(1),
    signature_hash: z.string().trim().max(255).optional(),
    signed_at: dateTimeSchema.optional(),
    validated: z.boolean().optional(),
  })
  .strict();

const deathRecordCreateSchema = z
  .object({
    encounter_id: z.coerce.number().int().positive(),
    death_datetime: dateTimeSchema,
    basic_cause_pathology_id: z.coerce.number().int().positive(),
    immediate_cause_pathology_id: z.coerce.number().int().positive().optional(),
    certificate_number: z.string().trim().min(1).max(30),
    certified_by: z.coerce.number().int().positive(),
  })
  .strict();

const idSchema = z.object({ id: z.coerce.number().int().positive() });

module.exports = {
  encounterCreateSchema,
  encounterCloseSchema,
  encounterQuerySchema,
  diagnosisCreateSchema,
  evolutionCreateSchema,
  deathRecordCreateSchema,
  idSchema,
};
