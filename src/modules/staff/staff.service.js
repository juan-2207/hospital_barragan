'use strict';

const AppError = require('../../utils/AppError');
const { hashPassword } = require('../../utils/hash');
const { toPlain } = require('../../utils/serializers');
const env = require('../../config/env');
const { buildListCacheKey } = require('../../config/cache');

function serializeRole(instance) {
  const data = toPlain(instance);
  if (!data) return null;
  return { id: Number(data.id), name: data.name, description: data.description ?? null };
}

function serializeUser(instance) {
  const data = toPlain(instance);
  if (!data) return null;
  return {
    id: Number(data.id),
    national_id: data.national_id,
    first_name: data.first_name,
    middle_name: data.middle_name ?? null,
    last_name: data.last_name,
    second_last_name: data.second_last_name ?? null,
    email: data.email ?? null,
    role_id: Number(data.role_id),
    active: Boolean(data.active),
    created_at: data.created_at ?? null,
  };
}

function serializeDoctor(instance) {
  const data = toPlain(instance);
  if (!data) return null;
  return {
    id: Number(data.id),
    user_id: Number(data.user_id),
    specialty: data.specialty,
    license_number: data.license_number,
    active: Boolean(data.active),
  };
}

class StaffService {
  constructor({ prisma, cache }) {
    this.prisma = prisma;
    this.cache = cache;
  }

  async listRoles() {
    const fetch = async () => {
      const rows = await this.prisma.role.findMany({ orderBy: { name: 'asc' } });
      return rows.map(serializeRole);
    };
    if (!this.cache) return fetch();
    const key = await buildListCacheKey(this.cache, 'roles', {});
    return this.cache.wrap(key, env.cache.catalogTtlSeconds, fetch);
  }

  async createRole(data) {
    const existing = await this.prisma.role.findUnique({ where: { name: data.name } });
    if (existing) throw AppError.conflict('Ya existe un rol con ese nombre', 'ROLE_NAME_IN_USE');

    const role = await this.prisma.role.create({
      data: {
        name: data.name,
        description: data.description ?? null,
      },
    });
    if (this.cache) await this.cache.bumpVersion('roles');
    return serializeRole(role);
  }

  async listUsers() {
    const fetch = async () => {
      const rows = await this.prisma.user.findMany({ orderBy: { id: 'desc' } });
      return rows.map(serializeUser);
    };
    if (!this.cache) return fetch();
    const key = await buildListCacheKey(this.cache, 'staff/users', {});
    return this.cache.wrap(key, env.cache.defaultTtlSeconds, fetch);
  }

  async createUser(data) {
    const existingId = await this.prisma.user.findUnique({
      where: { national_id: data.national_id },
    });
    if (existingId) {
      throw AppError.conflict('Ya existe un usuario con esa identificación', 'NATIONAL_ID_IN_USE');
    }

    const normalizedEmail = data.email ? data.email.toLowerCase() : null;
    if (normalizedEmail) {
      const existingEmail = await this.prisma.user.findUnique({
        where: { email: normalizedEmail },
      });
      if (existingEmail) throw AppError.conflict('El email ya está en uso', 'EMAIL_IN_USE');
    }

    const roleId = Number(data.role_id);
    const role = await this.prisma.role.findUnique({ where: { id: roleId } });
    if (!role) throw AppError.notFound('Rol no encontrado', 'ROLE_NOT_FOUND');

    const user = await this.prisma.user.create({
      data: {
        national_id: data.national_id,
        first_name: data.first_name,
        middle_name: data.middle_name ?? null,
        last_name: data.last_name,
        second_last_name: data.second_last_name ?? null,
        email: normalizedEmail,
        password_hash: await hashPassword(data.password),
        role_id: roleId,
        active: data.active ?? true,
      },
    });
    if (this.cache) {
      await Promise.all([
        this.cache.bumpVersion('staff/users'),
        this.cache.bumpVersion('doctors'),
      ]);
    }
    return serializeUser(user);
  }

  async listDoctors() {
    const fetch = async () => {
      const rows = await this.prisma.doctor.findMany({ orderBy: { id: 'desc' } });
      return rows.map(serializeDoctor);
    };
    if (!this.cache) return fetch();
    const key = await buildListCacheKey(this.cache, 'doctors', {});
    return this.cache.wrap(key, env.cache.defaultTtlSeconds, fetch);
  }

  async createDoctor(data) {
    const userId = Number(data.user_id);
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw AppError.notFound('Usuario no encontrado', 'USER_NOT_FOUND');

    const existingUser = await this.prisma.doctor.findUnique({ where: { user_id: userId } });
    if (existingUser) {
      throw AppError.conflict('El usuario ya está registrado como médico', 'DOCTOR_USER_IN_USE');
    }

    const existingLicense = await this.prisma.doctor.findUnique({
      where: { license_number: data.license_number },
    });
    if (existingLicense) {
      throw AppError.conflict('Ya existe un médico con esa cédula', 'LICENSE_IN_USE');
    }

    const doctor = await this.prisma.doctor.create({
      data: {
        user_id: userId,
        specialty: data.specialty,
        license_number: data.license_number,
        active: data.active ?? true,
      },
    });
    if (this.cache) await this.cache.bumpVersion('doctors');
    return serializeDoctor(doctor);
  }
}

function createStaffService(deps) {
  return new StaffService(deps);
}

module.exports = { StaffService, createStaffService };
