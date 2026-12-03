'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'integration-test-secret-with-enough-length';
process.env.BCRYPT_ROUNDS = '4';
process.env.MAIL_TRANSPORT = 'test';
process.env.DEFAULT_ROLE_NAME = 'Physician';

async function createTestContext() {
  const { createApp } = require('../src/app');
  const { createInMemoryModels } = require('./helpers/inMemoryModels');

  const models = await createInMemoryModels();
  const mailer = { sendMail: jest.fn().mockResolvedValue({ messageId: 'test-message' }) };
  const app = createApp({ models, mailer });

  const loginResponse = await require('supertest')(app).post('/api/auth/login').send({
    email: 'admin@hospital.com',
    password: 'Password123!',
  });

  return {
    app,
    models,
    mailer,
    token: loginResponse.body.data.token,
  };
}

function expectSchema(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new Error(
      `Esquema de respuesta inválido:\n${JSON.stringify(result.error.issues, null, 2)}`,
    );
  }
  return result.data;
}

module.exports = { createTestContext, expectSchema };
