'use strict';

const { z } = require('zod');

const profileSchema = z
  .object({
    id: z.number().int().positive(),
    email: z.string().email(),
    nombre: z.string(),
    apellido: z.string(),
    rol: z.string(),
  })
  .strict();

const apiErrorSchema = z.object({
  success: z.literal(false),
  code: z.string().optional(),
  message: z.string(),
  details: z.array(z.unknown()).optional(),
  stack: z.string().optional(),
});

const emailNotFoundSchema = apiErrorSchema.extend({
  code: z.literal('EMAIL_NOT_FOUND'),
});

const loginResponseSchema = z
  .object({
    success: z.literal(true),
    data: z
      .object({
        token: z.string().min(10),
        user: profileSchema,
      })
      .strict(),
  })
  .strict();

const forgotPasswordResponseSchema = z
  .object({
    success: z.literal(true),
    message: z.string(),
    data: z.object({ email: z.string().email() }).strict(),
  })
  .strict();

const nullableDate = z.string().nullable();
const nullableInt = z.number().int().positive().nullable();

const patientSchema = z
  .object({
    id: z.number().int().positive(),
    national_id: z.string(),
    is_temporary_id: z.boolean(),
    first_name: z.string(),
    middle_name: z.string().nullable(),
    last_name: z.string(),
    second_last_name: z.string().nullable(),
    birth_date: nullableDate,
    gender: z.enum(['female', 'male', 'other']),
    phone: z.string().nullable(),
    address: z.string().nullable(),
    residence_municipality: z.string().nullable(),
    created_at: nullableDate,
  })
  .strict();

const medicalRecordSchema = z
  .object({
    id: z.number().int().positive(),
    patient_id: z.number().int().positive(),
    patient: z.string().nullable(),
    blood_type: z.string().nullable(),
    allergies: z.string().nullable(),
    medical_history: z.string().nullable(),
    opened_at: nullableDate,
  })
  .strict();

const pathologySchema = z
  .object({
    id: z.number().int().positive(),
    code: z.string(),
    category: z.string().nullable(),
    pathology_description: z.string(),
    active: z.boolean(),
  })
  .strict();

const encounterSchema = z
  .object({
    id: z.number().int().positive(),
    medical_record_id: z.number().int().positive(),
    attending_doctor_id: z.number().int().positive(),
    registered_by: z.number().int().positive(),
    previous_encounter_id: nullableInt,
    admission_origin: z.enum(['emergency', 'consultation']),
    care_type: z.enum(['hospitalization', 'outpatient_consultation']),
    triage_level: z.number().int().nullable(),
    status: z.enum(['open', 'closed', 'audited']),
    admission_date: z.string(),
    discharge_date: nullableDate,
    admission_reason: z.string(),
    discharge_status: z
      .enum(['medical_discharge', 'deceased', 'transfer', 'requested_discharge'])
      .nullable(),
    discharged_by: nullableInt,
    transfer_destination: z.string().nullable(),
    general_observations: z.string().nullable(),
  })
  .strict();

const diagnosisSchema = z
  .object({
    id: z.number().int().positive(),
    encounter_id: z.number().int().positive(),
    pathology_id: z.number().int().positive(),
    diagnosis_type: z.enum(['admission', 'principal', 'secondary', 'discharge']),
    diagnosed_by: z.number().int().positive(),
    created_at: nullableDate,
  })
  .strict();

const evolutionSchema = z
  .object({
    id: z.number().int().positive(),
    encounter_id: z.number().int().positive(),
    doctor_id: z.number().int().positive(),
    evolution_date: z.string(),
    symptoms_notes: z.string(),
    signature_hash: z.string().nullable(),
    signed_at: nullableDate,
    validated: z.boolean(),
  })
  .strict();

const deathRecordSchema = z
  .object({
    id: z.number().int().positive(),
    encounter_id: z.number().int().positive(),
    death_datetime: z.string(),
    basic_cause_pathology_id: z.number().int().positive(),
    immediate_cause_pathology_id: nullableInt,
    certificate_number: z.string(),
    certified_by: z.number().int().positive(),
    created_at: nullableDate,
  })
  .strict();

const areaSchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string(),
    area_type: z.string(),
    active: z.boolean(),
  })
  .strict();

const bedSchema = z
  .object({
    id: z.number().int().positive(),
    bed_number: z.string(),
    area_id: z.number().int().positive(),
    status: z.enum(['available', 'occupied', 'maintenance', 'disinfection']),
    observation: z.string().nullable(),
  })
  .strict();

const bedAssignmentSchema = z
  .object({
    id: z.number().int().positive(),
    encounter_id: z.number().int().positive(),
    bed_id: z.number().int().positive(),
    assigned_at: z.string(),
    released_at: nullableDate,
  })
  .strict();

const roleSchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string(),
    description: z.string().nullable(),
  })
  .strict();

const staffUserSchema = z
  .object({
    id: z.number().int().positive(),
    national_id: z.string(),
    first_name: z.string(),
    middle_name: z.string().nullable(),
    last_name: z.string(),
    second_last_name: z.string().nullable(),
    email: z.string().email().nullable(),
    role_id: z.number().int().positive(),
    active: z.boolean(),
    created_at: nullableDate,
  })
  .strict();

const doctorSchema = z
  .object({
    id: z.number().int().positive(),
    user_id: z.number().int().positive(),
    specialty: z.string(),
    license_number: z.string(),
    active: z.boolean(),
  })
  .strict();

const metaSchema = z
  .object({
    limit: z.number().int(),
    offset: z.number().int(),
    count: z.number().int(),
  })
  .strict();

const listResponseSchema = (itemSchema) =>
  z
    .object({
      success: z.literal(true),
      data: z.array(itemSchema),
    })
    .strict();

const paginatedResponseSchema = (itemSchema) =>
  z
    .object({
      success: z.literal(true),
      data: z.array(itemSchema),
      meta: metaSchema,
    })
    .strict();

const dataResponseSchema = (itemSchema) =>
  z
    .object({
      success: z.literal(true),
      data: itemSchema,
    })
    .strict();

const healthResponseSchema = z
  .object({
    success: z.literal(true),
    data: z
      .object({
        status: z.literal('ok'),
        environment: z.string(),
        timestamp: z.string(),
      })
      .strict(),
  })
  .strict();

module.exports = {
  profileSchema,
  apiErrorSchema,
  emailNotFoundSchema,
  loginResponseSchema,
  forgotPasswordResponseSchema,
  patientSchema,
  medicalRecordSchema,
  pathologySchema,
  encounterSchema,
  diagnosisSchema,
  evolutionSchema,
  deathRecordSchema,
  areaSchema,
  bedSchema,
  bedAssignmentSchema,
  roleSchema,
  staffUserSchema,
  doctorSchema,
  patientListSchema: paginatedResponseSchema(patientSchema),
  patientResponseSchema: dataResponseSchema(patientSchema),
  medicalRecordListSchema: paginatedResponseSchema(medicalRecordSchema),
  medicalRecordResponseSchema: dataResponseSchema(medicalRecordSchema),
  pathologyListSchema: paginatedResponseSchema(pathologySchema),
  pathologyResponseSchema: dataResponseSchema(pathologySchema),
  encounterListSchema: paginatedResponseSchema(encounterSchema),
  encounterResponseSchema: dataResponseSchema(encounterSchema),
  diagnosisListSchema: listResponseSchema(diagnosisSchema),
  diagnosisResponseSchema: dataResponseSchema(diagnosisSchema),
  evolutionListSchema: listResponseSchema(evolutionSchema),
  evolutionResponseSchema: dataResponseSchema(evolutionSchema),
  deathRecordResponseSchema: dataResponseSchema(deathRecordSchema),
  areaListSchema: listResponseSchema(areaSchema),
  areaResponseSchema: dataResponseSchema(areaSchema),
  bedListSchema: paginatedResponseSchema(bedSchema),
  bedResponseSchema: dataResponseSchema(bedSchema),
  bedAssignmentListSchema: listResponseSchema(bedAssignmentSchema),
  bedAssignmentResponseSchema: dataResponseSchema(bedAssignmentSchema),
  roleListSchema: listResponseSchema(roleSchema),
  roleResponseSchema: dataResponseSchema(roleSchema),
  staffUserListSchema: listResponseSchema(staffUserSchema),
  staffUserResponseSchema: dataResponseSchema(staffUserSchema),
  doctorListSchema: listResponseSchema(doctorSchema),
  doctorResponseSchema: dataResponseSchema(doctorSchema),
  listResponseSchema,
  paginatedResponseSchema,
  dataResponseSchema,
  healthResponseSchema,
};
