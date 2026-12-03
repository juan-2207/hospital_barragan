'use strict';

const AppError = require('../../utils/AppError');
const { toPlain, fullName } = require('../../utils/serializers');
const env = require('../../config/env');
const { buildListCacheKey, buildVersionedCacheKey } = require('../../config/cache');

function toDate(value) {
  if (value === undefined || value === null) return null;
  if (value instanceof Date) return value;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw AppError.badRequest('Fecha inválida');
  }
  return parsed;
}

function serializePatient(instance) {
  const data = toPlain(instance);
  if (!data) return null;
  return {
    id: Number(data.id),
    national_id: data.national_id,
    is_temporary_id: Boolean(data.is_temporary_id),
    first_name: data.first_name,
    middle_name: data.middle_name ?? null,
    last_name: data.last_name,
    second_last_name: data.second_last_name ?? null,
    birth_date: data.birth_date ?? null,
    gender: data.gender,
    phone: data.phone ?? null,
    address: data.address ?? null,
    residence_municipality: data.residence_municipality ?? null,
    created_at: data.created_at ?? null,
  };
}

function serializeMedicalRecord(instance) {
  const data = toPlain(instance);
  if (!data) return null;
  return {
    id: Number(data.id),
    patient_id: Number(data.patient_id),
    patient: data.patient ? fullName(data.patient) : null,
    blood_type: data.blood_type ?? null,
    allergies: data.allergies ?? null,
    medical_history: data.medical_history ?? null,
    opened_at: data.opened_at ?? null,
  };
}

function serializePathology(instance) {
  const data = toPlain(instance);
  if (!data) return null;
  return {
    id: Number(data.id),
    code: data.code,
    category: data.category ?? null,
    pathology_description: data.pathology_description,
    active: Boolean(data.active),
  };
}

class PatientService {
  constructor({ prisma, cache }) {
    this.prisma = prisma;
    this.cache = cache;
  }

  async listPatients(query) {
    const fetch = async () => {
      const { limit, offset } = query;
      const [rows, count] = await Promise.all([
        this.prisma.patient.findMany({
          take: limit,
          skip: offset,
          orderBy: { id: 'desc' },
        }),
        this.prisma.patient.count(),
      ]);
      return { rows: rows.map(serializePatient), meta: { limit, offset, count } };
    };
    if (!this.cache) return fetch();
    const key = await buildListCacheKey(this.cache, 'patients', query);
    return this.cache.wrap(key, env.cache.defaultTtlSeconds, fetch);
  }

  async getPatient(id) {
    const fetch = async () => {
      const patient = await this.prisma.patient.findUnique({
        where: { id: Number(id) },
      });
      if (!patient) throw AppError.notFound('Paciente no encontrado', 'PATIENT_NOT_FOUND');
      return serializePatient(patient);
    };
    if (!this.cache) return fetch();
    const key = await buildVersionedCacheKey(this.cache, 'patients', Number(id));
    return this.cache.wrap(key, env.cache.defaultTtlSeconds, fetch);
  }

  async createPatient(data) {
    const existing = await this.prisma.patient.findUnique({
      where: { national_id: data.national_id },
    });
    if (existing) {
      throw AppError.conflict('Ya existe un paciente con esa identificación', 'NATIONAL_ID_IN_USE');
    }

    const patient = await this.prisma.patient.create({
      data: {
        national_id: data.national_id,
        is_temporary_id: data.is_temporary_id ?? false,
        first_name: data.first_name,
        middle_name: data.middle_name ?? null,
        last_name: data.last_name,
        second_last_name: data.second_last_name ?? null,
        birth_date: data.birth_date ? toDate(data.birth_date) : null,
        gender: data.gender,
        phone: data.phone ?? null,
        address: data.address ?? null,
        residence_municipality: data.residence_municipality ?? null,
      },
    });
    if (this.cache) {
      await Promise.all([
        this.cache.bumpVersion('patients'),
        this.cache.bumpVersion(`patients:${patient.id}`),
      ]);
    }
    return serializePatient(patient);
  }

  async listMedicalRecords(query) {
    const fetch = async () => {
      const { limit, offset } = query;
      const [rows, count] = await Promise.all([
        this.prisma.medicalRecord.findMany({
          include: {
            patient: {
              select: {
                id: true,
                first_name: true,
                middle_name: true,
                last_name: true,
                second_last_name: true,
              },
            },
          },
          take: limit,
          skip: offset,
          orderBy: { id: 'desc' },
        }),
        this.prisma.medicalRecord.count(),
      ]);
      return { rows: rows.map(serializeMedicalRecord), meta: { limit, offset, count } };
    };
    if (!this.cache) return fetch();
    const key = await buildListCacheKey(this.cache, 'medical-records', query);
    return this.cache.wrap(key, env.cache.defaultTtlSeconds, fetch);
  }

  async createMedicalRecord(data) {
    const patientId = Number(data.patient_id);
    const patient = await this.prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) throw AppError.notFound('Paciente no encontrado', 'PATIENT_NOT_FOUND');

    const existing = await this.prisma.medicalRecord.findUnique({
      where: { patient_id: patientId },
    });
    if (existing) {
      throw AppError.conflict('El paciente ya tiene una historia médica', 'MEDICAL_RECORD_EXISTS');
    }

    const createData = {
      patient_id: patientId,
      blood_type: data.blood_type ?? null,
      allergies: data.allergies ?? null,
      medical_history: data.medical_history ?? null,
    };
    if (data.opened_at !== undefined) {
      createData.opened_at = toDate(data.opened_at);
    }

    const record = await this.prisma.medicalRecord.create({
      data: createData,
      include: {
        patient: {
          select: {
            id: true,
            first_name: true,
            middle_name: true,
            last_name: true,
            second_last_name: true,
          },
        },
      },
    });
    if (this.cache) await this.cache.bumpVersion('medical-records');
    return serializeMedicalRecord(record);
  }

  async listPathologies(query) {
    const fetch = async () => {
      const { limit, offset } = query;
      const [rows, count] = await Promise.all([
        this.prisma.clinicalPathology.findMany({
          take: limit,
          skip: offset,
          orderBy: { code: 'asc' },
        }),
        this.prisma.clinicalPathology.count(),
      ]);
      return { rows: rows.map(serializePathology), meta: { limit, offset, count } };
    };
    if (!this.cache) return fetch();
    const key = await buildListCacheKey(this.cache, 'clinical-pathologies', query);
    return this.cache.wrap(key, env.cache.catalogTtlSeconds, fetch);
  }

  async createPathology(data) {
    const existing = await this.prisma.clinicalPathology.findUnique({
      where: { code: data.code },
    });
    if (existing) {
      throw AppError.conflict('Ya existe una patología con ese código', 'PATHOLOGY_CODE_IN_USE');
    }

    const pathology = await this.prisma.clinicalPathology.create({
      data: {
        code: data.code,
        category: data.category ?? null,
        pathology_description: data.pathology_description,
        active: data.active ?? true,
      },
    });
    if (this.cache) await this.cache.bumpVersion('clinical-pathologies');
    return serializePathology(pathology);
  }
}

function createPatientService(deps) {
  return new PatientService(deps);
}

module.exports = { PatientService, createPatientService };
