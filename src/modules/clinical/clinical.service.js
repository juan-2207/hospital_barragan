'use strict';

const AppError = require('../../utils/AppError');
const { toPlain } = require('../../utils/serializers');
const env = require('../../config/env');
const { buildListCacheKey, buildVersionedCacheKey } = require('../../config/cache');

const OPEN = 'open';

function toDate(value) {
  if (value === undefined || value === null) return null;
  if (value instanceof Date) return value;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw AppError.badRequest('Fecha inválida');
  }
  return parsed;
}

function serializeEncounter(instance) {
  const data = toPlain(instance);
  if (!data) return null;
  return {
    id: Number(data.id),
    medical_record_id: Number(data.medical_record_id),
    attending_doctor_id: Number(data.attending_doctor_id),
    registered_by: Number(data.registered_by),
    previous_encounter_id: data.previous_encounter_id
      ? Number(data.previous_encounter_id)
      : null,
    admission_origin: data.admission_origin,
    care_type: data.care_type,
    triage_level: data.triage_level ?? null,
    status: data.status,
    admission_date: data.admission_date,
    discharge_date: data.discharge_date ?? null,
    admission_reason: data.admission_reason,
    discharge_status: data.discharge_status ?? null,
    discharged_by: data.discharged_by ? Number(data.discharged_by) : null,
    transfer_destination: data.transfer_destination ?? null,
    general_observations: data.general_observations ?? null,
  };
}

function serializeDiagnosis(instance) {
  const data = toPlain(instance);
  if (!data) return null;
  return {
    id: Number(data.id),
    encounter_id: Number(data.encounter_id),
    pathology_id: Number(data.pathology_id),
    diagnosis_type: data.diagnosis_type,
    diagnosed_by: Number(data.diagnosed_by),
    created_at: data.created_at ?? null,
  };
}

function serializeEvolution(instance) {
  const data = toPlain(instance);
  if (!data) return null;
  return {
    id: Number(data.id),
    encounter_id: Number(data.encounter_id),
    doctor_id: Number(data.doctor_id),
    evolution_date: data.evolution_date,
    symptoms_notes: data.symptoms_notes,
    signature_hash: data.signature_hash ?? null,
    signed_at: data.signed_at ?? null,
    validated: Boolean(data.validated),
  };
}

function serializeDeathRecord(instance) {
  const data = toPlain(instance);
  if (!data) return null;
  return {
    id: Number(data.id),
    encounter_id: Number(data.encounter_id),
    death_datetime: data.death_datetime,
    basic_cause_pathology_id: Number(data.basic_cause_pathology_id),
    immediate_cause_pathology_id: data.immediate_cause_pathology_id
      ? Number(data.immediate_cause_pathology_id)
      : null,
    certificate_number: data.certificate_number,
    certified_by: Number(data.certified_by),
    created_at: data.created_at ?? null,
  };
}

class ClinicalService {
  constructor({ prisma, cache }) {
    this.prisma = prisma;
    this.cache = cache;
  }

  async assertMedicalRecordExists(id) {
    const record = await this.prisma.medicalRecord.findUnique({ where: { id: Number(id) } });
    if (!record) throw AppError.notFound('Historia médica no encontrada', 'MEDICAL_RECORD_NOT_FOUND');
  }

  async assertDoctorExists(id) {
    const doctor = await this.prisma.doctor.findUnique({ where: { id: Number(id) } });
    if (!doctor) throw AppError.notFound('Médico no encontrado', 'DOCTOR_NOT_FOUND');
  }

  async loadEncounter(id) {
    const encounter = await this.prisma.encounter.findUnique({ where: { id: Number(id) } });
    if (!encounter) throw AppError.notFound('Atención no encontrada', 'ENCOUNTER_NOT_FOUND');
    return encounter;
  }

  async getEncounter(id) {
    const fetch = () => this.loadEncounter(id);
    if (!this.cache) return fetch();
    const key = await buildVersionedCacheKey(this.cache, 'encounters', Number(id));
    return this.cache.wrap(key, env.cache.defaultTtlSeconds, fetch);
  }

  async invalidateEncounter(id, includeSubresources = false) {
    if (!this.cache) return;
    const invalidations = [
      this.cache.bumpVersion('encounters'),
      this.cache.bumpVersion(`encounters:${Number(id)}`),
    ];
    if (includeSubresources) {
      invalidations.push(
        this.cache.bumpVersion(`encounters:${Number(id)}:diagnoses`),
        this.cache.bumpVersion(`encounters:${Number(id)}:evolutions`),
        this.cache.bumpVersion(`encounters:${Number(id)}:death-record`),
      );
    }
    await Promise.all(invalidations);
  }

  async listEncounters(query) {
    const fetch = async () => {
      const where = {};
      if (query.status) where.status = query.status;
      if (query.care_type) where.care_type = query.care_type;
      if (query.medical_record_id) where.medical_record_id = Number(query.medical_record_id);

      const [rows, count] = await Promise.all([
        this.prisma.encounter.findMany({
          where,
          take: query.limit,
          skip: query.offset,
          orderBy: { admission_date: 'desc' },
        }),
        this.prisma.encounter.count({ where }),
      ]);

      return {
        rows: rows.map(serializeEncounter),
        meta: { limit: query.limit, offset: query.offset, count },
      };
    };
    if (!this.cache) return fetch();
    const key = await buildListCacheKey(this.cache, 'encounters', query);
    return this.cache.wrap(key, env.cache.defaultTtlSeconds, fetch);
  }

  async createEncounter(data) {
    await this.assertMedicalRecordExists(data.medical_record_id);
    await this.assertDoctorExists(data.attending_doctor_id);

    if (data.previous_encounter_id) {
      await this.getEncounter(data.previous_encounter_id);
    }

    const registeredBy = await this.prisma.user.findUnique({
      where: { id: Number(data.registered_by) },
    });
    if (!registeredBy) throw AppError.notFound('Usuario registrador no encontrado', 'USER_NOT_FOUND');

    const encounter = await this.prisma.encounter.create({
      data: {
        medical_record_id: Number(data.medical_record_id),
        attending_doctor_id: Number(data.attending_doctor_id),
        registered_by: Number(data.registered_by),
        previous_encounter_id: data.previous_encounter_id
          ? Number(data.previous_encounter_id)
          : null,
        admission_origin: data.admission_origin,
        care_type: data.care_type,
        triage_level: data.triage_level ?? null,
        status: OPEN,
        admission_date: toDate(data.admission_date),
        admission_reason: data.admission_reason,
      },
    });
    if (this.cache) await this.cache.bumpVersion('encounters');

    return serializeEncounter(encounter);
  }

  async closeEncounter(id, data) {
    const encounter = await this.loadEncounter(id);
    if (encounter.status !== OPEN) {
      throw AppError.conflict('La atención ya está cerrada o auditada', 'ENCOUNTER_NOT_OPEN');
    }

    if (
      data.discharge_status === 'transfer' &&
      (!data.transfer_destination || !String(data.transfer_destination).trim())
    ) {
      throw AppError.badRequest(
        'transfer_destination es obligatorio cuando discharge_status es "transfer"',
      );
    }

    await this.assertDoctorExists(data.discharged_by);

    const updated = await this.prisma.encounter.update({
      where: { id: Number(id) },
      data: {
        discharge_date: data.discharge_date ? toDate(data.discharge_date) : new Date(),
        discharge_status: data.discharge_status,
        discharged_by: Number(data.discharged_by),
        transfer_destination:
          data.discharge_status === 'transfer'
            ? String(data.transfer_destination).trim()
            : null,
        general_observations: data.general_observations ?? null,
        status: 'closed',
      },
    });
    await this.invalidateEncounter(id, true);

    return serializeEncounter(updated);
  }

  async auditEncounter(id) {
    const encounter = await this.loadEncounter(id);
    if (encounter.status !== 'closed') {
      throw AppError.conflict('Solo se pueden auditar atenciones cerradas', 'ENCOUNTER_NOT_CLOSED');
    }

    const updated = await this.prisma.encounter.update({
      where: { id: Number(id) },
      data: { status: 'audited' },
    });
    await this.invalidateEncounter(id, true);

    return serializeEncounter(updated);
  }

  async listDiagnoses(encounterId) {
    await this.getEncounter(encounterId);
    const fetch = async () => {
      const rows = await this.prisma.encounterDiagnosis.findMany({
        where: { encounter_id: Number(encounterId) },
        orderBy: { id: 'asc' },
      });
      return rows.map(serializeDiagnosis);
    };
    if (!this.cache) return fetch();
    const key = await buildVersionedCacheKey(
      this.cache,
      'encounters',
      `${Number(encounterId)}:diagnoses`,
    );
    return this.cache.wrap(key, env.cache.defaultTtlSeconds, fetch);
  }

  async createDiagnosis(data) {
    const encounterId = Number(data.encounter_id);
    const pathologyId = Number(data.pathology_id);
    const diagnosedBy = Number(data.diagnosed_by);

    await this.getEncounter(encounterId);
    const pathology = await this.prisma.clinicalPathology.findUnique({
      where: { id: pathologyId },
    });
    if (!pathology) throw AppError.notFound('Patología no encontrada', 'PATHOLOGY_NOT_FOUND');
    await this.assertDoctorExists(diagnosedBy);

    const duplicated = await this.prisma.encounterDiagnosis.findFirst({
      where: {
        encounter_id: encounterId,
        pathology_id: pathologyId,
        diagnosis_type: data.diagnosis_type,
      },
    });
    if (duplicated) {
      throw AppError.conflict('El diagnóstico ya fue registrado para esta atención', 'DUPLICATE_DIAGNOSIS');
    }

    const diagnosis = await this.prisma.encounterDiagnosis.create({
      data: {
        encounter_id: encounterId,
        pathology_id: pathologyId,
        diagnosis_type: data.diagnosis_type,
        diagnosed_by: diagnosedBy,
      },
    });
    if (this.cache) {
      await this.cache.bumpVersion(`encounters:${encounterId}:diagnoses`);
    }
    return serializeDiagnosis(diagnosis);
  }

  async listEvolutions(encounterId) {
    await this.getEncounter(encounterId);
    const fetch = async () => {
      const rows = await this.prisma.medicalEvolution.findMany({
        where: { encounter_id: Number(encounterId) },
        orderBy: { evolution_date: 'asc' },
      });
      return rows.map(serializeEvolution);
    };
    if (!this.cache) return fetch();
    const key = await buildVersionedCacheKey(
      this.cache,
      'encounters',
      `${Number(encounterId)}:evolutions`,
    );
    return this.cache.wrap(key, env.cache.defaultTtlSeconds, fetch);
  }

  async createEvolution(data) {
    const encounterId = Number(data.encounter_id);
    const doctorId = Number(data.doctor_id);

    await this.getEncounter(encounterId);
    await this.assertDoctorExists(doctorId);

    const evolution = await this.prisma.medicalEvolution.create({
      data: {
        encounter_id: encounterId,
        doctor_id: doctorId,
        evolution_date: toDate(data.evolution_date),
        symptoms_notes: data.symptoms_notes,
        signature_hash: data.signature_hash ?? null,
        signed_at: data.signed_at ? toDate(data.signed_at) : null,
        validated: data.validated ?? false,
      },
    });
    if (this.cache) {
      await this.cache.bumpVersion(`encounters:${encounterId}:evolutions`);
    }
    return serializeEvolution(evolution);
  }

  async getDeathRecord(encounterId) {
    await this.getEncounter(encounterId);
    const fetch = async () => {
      const record = await this.prisma.deathRecord.findUnique({
        where: { encounter_id: Number(encounterId) },
      });
      if (!record) {
        throw AppError.notFound('Registro de defunción no encontrado', 'DEATH_RECORD_NOT_FOUND');
      }
      return serializeDeathRecord(record);
    };
    if (!this.cache) return fetch();
    const key = await buildVersionedCacheKey(
      this.cache,
      'encounters',
      `${Number(encounterId)}:death-record`,
    );
    return this.cache.wrap(key, env.cache.defaultTtlSeconds, fetch);
  }

  async createDeathRecord(data) {
    const encounterId = Number(data.encounter_id);
    const basicCauseId = Number(data.basic_cause_pathology_id);
    const immediateCauseId = data.immediate_cause_pathology_id
      ? Number(data.immediate_cause_pathology_id)
      : null;
    const certifiedBy = Number(data.certified_by);

    const encounter = await this.loadEncounter(encounterId);
    if (encounter.status === 'audited') {
      throw AppError.conflict('No se puede registrar una defunción en una atención auditada', 'ENCOUNTER_AUDITED');
    }

    const existing = await this.prisma.deathRecord.findUnique({
      where: { encounter_id: encounterId },
    });
    if (existing) {
      throw AppError.conflict('La atención ya tiene un registro de defunción', 'DEATH_RECORD_EXISTS');
    }

    for (const pathologyId of [basicCauseId, immediateCauseId].filter(Boolean)) {
      const pathology = await this.prisma.clinicalPathology.findUnique({
        where: { id: pathologyId },
      });
      if (!pathology) throw AppError.notFound('Patología no encontrada', 'PATHOLOGY_NOT_FOUND');
    }
    await this.assertDoctorExists(certifiedBy);

    const deathDate = toDate(data.death_datetime);

    const [record] = await this.prisma.$transaction([
      this.prisma.deathRecord.create({
        data: {
          encounter_id: encounterId,
          death_datetime: deathDate,
          basic_cause_pathology_id: basicCauseId,
          immediate_cause_pathology_id: immediateCauseId,
          certificate_number: data.certificate_number,
          certified_by: certifiedBy,
        },
      }),
      this.prisma.encounter.update({
        where: { id: encounterId },
        data: {
          status: 'closed',
          discharge_date: deathDate,
          discharge_status: 'deceased',
          discharged_by: certifiedBy,
          transfer_destination: null,
        },
      }),
    ]);
    await this.invalidateEncounter(encounterId, true);

    return serializeDeathRecord(record);
  }
}

function createClinicalService(deps) {
  return new ClinicalService(deps);
}

module.exports = { ClinicalService, createClinicalService, serializeEncounter };
