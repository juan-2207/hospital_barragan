'use strict';

const request = require('supertest');
const { createTestContext, expectSchema } = require('../setup');
const schemas = require('../../src/schemas/responseSchemas');
const { extractPasswordFromEmail } = require('../../src/utils/passwordGenerator');

describe('Autenticación', () => {
  let app;
  let mailer;

  beforeEach(async () => {
    ({ app, mailer } = await createTestContext());
  });

  test('POST /api/auth/login devuelve token y perfil con el esquema esperado', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'admin@hospital.com',
      password: 'Password123!',
    });

    expect(response.status).toBe(200);
    const parsed = expectSchema(schemas.loginResponseSchema, response.body);
    expect(parsed.data.user).toEqual({
      id: 1,
      email: 'admin@hospital.com',
      nombre: 'Ana',
      apellido: 'Torres',
      rol: 'Administrator',
    });
    expect(parsed.data.token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/);
  });

  test('POST /api/auth/register crea el usuario con el rol por defecto', async () => {
    const response = await request(app).post('/api/auth/register').send({
      national_id: '1000000099',
      first_name: 'Nuevo',
      last_name: 'Usuario',
      email: 'nuevo@hospital.com',
      password: 'Password123!',
    });

    expect(response.status).toBe(201);
    const parsed = expectSchema(schemas.profileSchema, response.body.data);
    expect(parsed).toMatchObject({
      email: 'nuevo@hospital.com',
      nombre: 'Nuevo',
      apellido: 'Usuario',
      rol: 'Physician',
    });
  });

  test('POST /api/auth/login rechaza credenciales incorrectas', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'admin@hospital.com',
      password: 'incorrecta',
    });

    expect(response.status).toBe(401);
    expectSchema(schemas.apiErrorSchema, response.body);
    expect(response.body.code).toBe('INVALID_CREDENTIALS');
  });

  test('POST /api/auth/forgot-password valida el formato del correo', async () => {
    const response = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'correo-invalido' });

    expect(response.status).toBe(400);
    expectSchema(schemas.apiErrorSchema, response.body);
    expect(response.body.code).toBe('VALIDATION_ERROR');
    expect(mailer.sendMail).not.toHaveBeenCalled();
  });

  test('POST /api/auth/forgot-password informa si el correo no está registrado', async () => {
    const response = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'noexiste@hospital.com' });

    expect(response.status).toBe(404);
    expectSchema(schemas.emailNotFoundSchema, response.body);
    expect(response.body.message).toContain('noexiste@hospital.com');
    expect(mailer.sendMail).not.toHaveBeenCalled();
  });

  test('POST /api/auth/forgot-password envía la nueva clave y permite login', async () => {
    const forgotResponse = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'admin@hospital.com' });

    expect(forgotResponse.status).toBe(200);
    expectSchema(schemas.forgotPasswordResponseSchema, forgotResponse.body);
    expect(mailer.sendMail).toHaveBeenCalledTimes(1);

    const mail = mailer.sendMail.mock.calls[0][0];
    const newPassword = extractPasswordFromEmail(mail.text);

    expect(mail.to).toBe('admin@hospital.com');
    expect(newPassword).toHaveLength(16);
    expect(mail.text).not.toContain('Password123!');

    const loginResponse = await request(app).post('/api/auth/login').send({
      email: 'admin@hospital.com',
      password: newPassword,
    });
    expect(loginResponse.status).toBe(200);
    expectSchema(schemas.loginResponseSchema, loginResponse.body);

    const oldPasswordResponse = await request(app).post('/api/auth/login').send({
      email: 'admin@hospital.com',
      password: 'Password123!',
    });
    expect(oldPasswordResponse.status).toBe(401);
  });
});
