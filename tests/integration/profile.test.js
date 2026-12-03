'use strict';

const request = require('supertest');
const { createTestContext, expectSchema } = require('../setup');
const schemas = require('../../src/schemas/responseSchemas');

describe('Perfil de usuario', () => {
  let app;
  let token;

  beforeEach(async () => {
    ({ app, token } = await createTestContext());
  });

  const authorized = (req) => req.set('Authorization', `Bearer ${token}`);

  test('GET /api/profile devuelve exactamente id, email, nombre, apellido y rol', async () => {
    const response = await authorized(request(app).get('/api/profile'));

    expect(response.status).toBe(200);
    const parsed = expectSchema(schemas.profileSchema, response.body);
    expect(Object.keys(parsed).sort()).toEqual(
      ['apellido', 'email', 'id', 'nombre', 'rol'].sort(),
    );
    expect(parsed.rol).toBe('Administrator');
  });

  test('GET /api/profile requiere autenticación', async () => {
    const response = await request(app).get('/api/profile');

    expect(response.status).toBe(401);
    expectSchema(schemas.apiErrorSchema, response.body);
  });

  test('PUT /api/profile_update actualiza y devuelve el perfil actualizado', async () => {
    const response = await authorized(request(app).put('/api/profile_update')).send({
      first_name: 'Ana María',
      last_name: 'Torres Ruiz',
      email: 'ana.torres@hospital.com',
    });

    expect(response.status).toBe(200);
    const parsed = expectSchema(schemas.profileSchema, response.body);
    expect(parsed).toEqual({
      id: 1,
      email: 'ana.torres@hospital.com',
      nombre: 'Ana María',
      apellido: 'Torres Ruiz',
      rol: 'Administrator',
    });

    const check = await authorized(request(app).get('/api/profile'));
    expect(check.body.email).toBe('ana.torres@hospital.com');
  });

  test('PUT /api/profile_update acepta los alias nombre y apellido', async () => {
    const response = await authorized(request(app).put('/api/profile_update')).send({
      nombre: 'Ana María',
      apellido: 'Torres Ruiz',
    });

    expect(response.status).toBe(200);
    expectSchema(schemas.profileSchema, response.body);
    expect(response.body.nombre).toBe('Ana María');
    expect(response.body.apellido).toBe('Torres Ruiz');
  });

  test('PUT /api/profile_update no permite modificar el rol', async () => {
    const response = await authorized(request(app).put('/api/profile_update')).send({
      role_id: 2,
    });

    expect(response.status).toBe(400);
    expectSchema(schemas.apiErrorSchema, response.body);
    expect(response.body.code).toBe('VALIDATION_ERROR');

    const check = await authorized(request(app).get('/api/profile'));
    expect(check.body.rol).toBe('Administrator');
  });

  test('PATCH /api/profile_update aplica una actualización parcial', async () => {
    const response = await authorized(request(app).patch('/api/profile_update')).send({
      nombre: 'Ana P.',
    });

    expect(response.status).toBe(200);
    const parsed = expectSchema(schemas.profileSchema, response.body);
    expect(parsed.nombre).toBe('Ana P.');
    expect(parsed.apellido).toBe('Torres');
    expect(parsed.rol).toBe('Administrator');
  });
});
