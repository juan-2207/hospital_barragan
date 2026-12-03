'use strict';

function toPlain(instance) {
  if (!instance) return null;
  return typeof instance.toJSON === 'function' ? instance.toJSON() : { ...instance };
}

/**
 * Contrato público legacy exigido para el perfil:
 * id, email, nombre, apellido y rol.
 */
function toPublicProfile(user) {
  const data = toPlain(user);
  if (!data) return null;

  const role = data.role || data.Role || null;
  return {
    id: Number(data.id),
    email: data.email ?? null,
    nombre: data.first_name ?? data.nombre ?? null,
    apellido: data.last_name ?? data.apellido ?? null,
    rol: role?.name ?? data.rol ?? null,
  };
}

function fullName(person) {
  if (!person) return null;
  const parts = [
    person.first_name ?? person.nombre,
    person.middle_name,
    person.last_name ?? person.apellido,
    person.second_last_name,
  ].filter(Boolean);
  return parts.join(' ') || null;
}

function nullableDate(value) {
  if (value === undefined || value === null) return null;
  return value;
}

module.exports = { toPlain, toPublicProfile, fullName, nullableDate };
