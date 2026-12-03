'use strict';

const AppError = require('../../utils/AppError');
const { hashPassword } = require('../../utils/hash');
const { toPublicProfile } = require('../../utils/serializers');
const env = require('../../config/env');
const { buildVersionedCacheKey } = require('../../config/cache');

const EDITABLE_FIELDS = new Set([
  'first_name',
  'middle_name',
  'last_name',
  'second_last_name',
  'nombre',
  'apellido',
  'email',
  'password',
]);

class ProfileService {
  constructor({ prisma, cache }) {
    this.prisma = prisma;
    this.cache = cache;
  }

  findById(id) {
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return Promise.resolve(null);
    }
    return this.prisma.user.findUnique({
      where: { id: numericId },
      include: { role: true },
    });
  }

  async getProfile(userId) {
    const fetch = async () => {
      const user = await this.findById(userId);
      if (!user) {
        throw AppError.notFound('Usuario no encontrado', 'USER_NOT_FOUND');
      }
      return toPublicProfile(user);
    };
    if (!this.cache) return fetch();
    const key = await buildVersionedCacheKey(this.cache, 'profile', Number(userId));
    return this.cache.wrap(key, env.cache.defaultTtlSeconds, fetch);
  }

  async updateProfile(userId, changes) {
    const unsupported = Object.keys(changes).filter((key) => !EDITABLE_FIELDS.has(key));
    if (unsupported.length > 0) {
      throw new AppError(
        400,
        'PROFILE_FIELD_NOT_ALLOWED',
        `No se permite modificar: ${unsupported.join(', ')}`,
      );
    }

    const current = await this.findById(userId);
    if (!current) {
      throw AppError.notFound('Usuario no encontrado', 'USER_NOT_FOUND');
    }

    const update = {};
    if (changes.first_name !== undefined) update.first_name = changes.first_name;
    if (changes.nombre !== undefined) update.first_name = changes.nombre;
    if (changes.middle_name !== undefined) update.middle_name = changes.middle_name;
    if (changes.last_name !== undefined) update.last_name = changes.last_name;
    if (changes.apellido !== undefined) update.last_name = changes.apellido;
    if (changes.second_last_name !== undefined) {
      update.second_last_name = changes.second_last_name;
    }

    if (changes.email !== undefined) {
      const normalizedEmail = changes.email.toLowerCase();
      const owner = await this.prisma.user.findUnique({
        where: { email: normalizedEmail },
      });
      if (owner && owner.id !== current.id) {
        throw AppError.conflict('El email ya está en uso', 'EMAIL_IN_USE');
      }
      update.email = normalizedEmail;
    }

    if (changes.password !== undefined) {
      update.password_hash = await hashPassword(changes.password);
    }

    const updated = await this.prisma.user.update({
      where: { id: current.id },
      data: update,
      include: { role: true },
    });

    if (this.cache) {
      await Promise.all([
        this.cache.bumpVersion(`profile:${current.id}`),
        this.cache.bumpVersion('staff/users'),
        this.cache.bumpVersion('doctors'),
      ]);
    }

    return toPublicProfile(updated);
  }
}

function createProfileService(deps) {
  return new ProfileService(deps);
}

module.exports = { ProfileService, createProfileService };
