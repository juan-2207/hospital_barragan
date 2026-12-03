'use strict';

const AppError = require('../../utils/AppError');
const { toPlain } = require('../../utils/serializers');
const env = require('../../config/env');
const { buildListCacheKey } = require('../../config/cache');

function toDate(value) {
  if (value === undefined || value === null) return null;
  if (value instanceof Date) return value;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw AppError.badRequest('Fecha inválida');
  }
  return parsed;
}

function serializeArea(instance) {
  const data = toPlain(instance);
  if (!data) return null;
  return {
    id: Number(data.id),
    name: data.name,
    area_type: data.area_type,
    active: Boolean(data.active),
  };
}

function serializeBed(instance) {
  const data = toPlain(instance);
  if (!data) return null;
  return {
    id: Number(data.id),
    bed_number: data.bed_number,
    area_id: Number(data.area_id),
    status: data.status,
    observation: data.observation ?? null,
  };
}

function serializeAssignment(instance) {
  const data = toPlain(instance);
  if (!data) return null;
  return {
    id: Number(data.id),
    encounter_id: Number(data.encounter_id),
    bed_id: Number(data.bed_id),
    assigned_at: data.assigned_at,
    released_at: data.released_at ?? null,
  };
}

class FacilitiesService {
  constructor({ prisma, cache }) {
    this.prisma = prisma;
    this.cache = cache;
  }

  async listAreas() {
    const fetch = async () => {
      const rows = await this.prisma.hospitalArea.findMany({ orderBy: { id: 'asc' } });
      return rows.map(serializeArea);
    };
    if (!this.cache) return fetch();
    const key = await buildListCacheKey(this.cache, 'hospital-areas', {});
    return this.cache.wrap(key, env.cache.catalogTtlSeconds, fetch);
  }

  async createArea(data) {
    const existing = await this.prisma.hospitalArea.findUnique({ where: { name: data.name } });
    if (existing) throw AppError.conflict('Ya existe un área con ese nombre', 'AREA_NAME_IN_USE');

    const area = await this.prisma.hospitalArea.create({
      data: {
        name: data.name,
        area_type: data.area_type,
        active: data.active ?? true,
      },
    });
    if (this.cache) await this.cache.bumpVersion('hospital-areas');
    return serializeArea(area);
  }

  async listBeds(query) {
    const fetch = async () => {
      const where = {};
      if (query.area_id) where.area_id = Number(query.area_id);
      if (query.status) where.status = query.status;

      const [rows, count] = await Promise.all([
        this.prisma.bed.findMany({
          where,
          take: query.limit,
          skip: query.offset,
          orderBy: { bed_number: 'asc' },
        }),
        this.prisma.bed.count({ where }),
      ]);

      return {
        rows: rows.map(serializeBed),
        meta: { limit: query.limit, offset: query.offset, count },
      };
    };
    if (!this.cache || !env.cache.bedsEnabled) return fetch();
    const key = await buildListCacheKey(this.cache, 'beds', query);
    return this.cache.wrap(key, env.cache.defaultTtlSeconds, fetch);
  }

  async createBed(data) {
    const areaId = Number(data.area_id);
    const area = await this.prisma.hospitalArea.findUnique({ where: { id: areaId } });
    if (!area) throw AppError.notFound('Área hospitalaria no encontrada', 'AREA_NOT_FOUND');

    const existing = await this.prisma.bed.findUnique({ where: { bed_number: data.bed_number } });
    if (existing) throw AppError.conflict('Ya existe una cama con ese número', 'BED_NUMBER_IN_USE');

    const bed = await this.prisma.bed.create({
      data: {
        bed_number: data.bed_number,
        area_id: areaId,
        status: data.status ?? 'available',
        observation: data.observation ?? null,
      },
    });
    if (this.cache) await this.cache.bumpVersion('beds');
    return serializeBed(bed);
  }

  async updateBed(id, data) {
    const bedId = Number(id);
    const bed = await this.prisma.bed.findUnique({ where: { id: bedId } });
    if (!bed) throw AppError.notFound('Cama no encontrada', 'BED_NOT_FOUND');

    const updated = await this.prisma.bed.update({
      where: { id: bedId },
      data,
    });
    if (this.cache) await this.cache.bumpVersion('beds');
    return serializeBed(updated);
  }

  async listAssignments() {
    const fetch = async () => {
      const rows = await this.prisma.bedAssignment.findMany({
        orderBy: { assigned_at: 'desc' },
      });
      return rows.map(serializeAssignment);
    };
    if (!this.cache || !env.cache.bedsEnabled) return fetch();
    const key = await buildListCacheKey(this.cache, 'bed-assignments', {});
    return this.cache.wrap(key, env.cache.defaultTtlSeconds, fetch);
  }

  async assignBed(data) {
    const encounterId = Number(data.encounter_id);
    const bedId = Number(data.bed_id);

    const encounter = await this.prisma.encounter.findUnique({ where: { id: encounterId } });
    if (!encounter) throw AppError.notFound('Atención no encontrada', 'ENCOUNTER_NOT_FOUND');
    if (encounter.status !== 'open') {
      throw AppError.conflict('Solo se pueden asignar camas a atenciones abiertas', 'ENCOUNTER_NOT_OPEN');
    }

    const bed = await this.prisma.bed.findUnique({ where: { id: bedId } });
    if (!bed) throw AppError.notFound('Cama no encontrada', 'BED_NOT_FOUND');
    if (bed.status !== 'available') {
      throw AppError.conflict('La cama no está disponible', 'BED_NOT_AVAILABLE');
    }

    const active = await this.prisma.bedAssignment.findFirst({
      where: { bed_id: bedId, released_at: null },
    });
    if (active) throw AppError.conflict('La cama ya tiene una asignación activa', 'BED_ALREADY_ASSIGNED');

    const [assignment] = await this.prisma.$transaction([
      this.prisma.bedAssignment.create({
        data: {
          encounter_id: encounterId,
          bed_id: bedId,
          assigned_at: data.assigned_at ? toDate(data.assigned_at) : new Date(),
          released_at: null,
        },
      }),
      this.prisma.bed.update({
        where: { id: bedId },
        data: { status: 'occupied' },
      }),
    ]);
    if (this.cache) {
      await Promise.all([
        this.cache.bumpVersion('beds'),
        this.cache.bumpVersion('bed-assignments'),
      ]);
    }

    return serializeAssignment(assignment);
  }

  async releaseBed(id, data) {
    const assignmentId = Number(id);
    const assignment = await this.prisma.bedAssignment.findUnique({
      where: { id: assignmentId },
    });
    if (!assignment) throw AppError.notFound('Asignación no encontrada', 'ASSIGNMENT_NOT_FOUND');
    if (assignment.released_at) {
      throw AppError.conflict('La asignación ya fue liberada', 'ASSIGNMENT_ALREADY_RELEASED');
    }

    const releasedAt = data.released_at ? toDate(data.released_at) : new Date();

    const [updated] = await this.prisma.$transaction([
      this.prisma.bedAssignment.update({
        where: { id: assignmentId },
        data: { released_at: releasedAt },
      }),
      this.prisma.bed.update({
        where: { id: assignment.bed_id },
        data: { status: 'available' },
      }),
    ]);
    if (this.cache) {
      await Promise.all([
        this.cache.bumpVersion('beds'),
        this.cache.bumpVersion('bed-assignments'),
      ]);
    }

    return serializeAssignment(updated);
  }
}

function createFacilitiesService(deps) {
  return new FacilitiesService(deps);
}

module.exports = { FacilitiesService, createFacilitiesService };
