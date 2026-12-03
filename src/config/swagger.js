'use strict';

const path = require('path');
const swaggerJsdoc = require('swagger-jsdoc');
const env = require('./env');

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Hospital Registry API',
      version: '1.0.0',
      description:
        'API de registro hospitalario sobre el modelo de roles, usuarios, médicos, pacientes, historias médicas, atenciones, diagnósticos, evoluciones, defunciones, áreas y camas.',
    },
    servers: [{ url: env.apiBaseUrl, description: env.nodeEnv }],
    tags: [
      { name: 'Auth', description: 'Autenticación y recuperación de contraseña' },
      { name: 'Profile', description: 'Perfil del usuario autenticado' },
      { name: 'Patients', description: 'Pacientes, historias médicas y patologías clínicas' },
      { name: 'Clinical', description: 'Atenciones, diagnósticos, evoluciones y defunciones' },
      { name: 'Facilities', description: 'Áreas hospitalarias, camas y asignaciones' },
      { name: 'Staff', description: 'Roles, usuarios del personal y médicos' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        Profile: {
          type: 'object',
          additionalProperties: false,
          required: ['id', 'email', 'nombre', 'apellido', 'rol'],
          properties: {
            id: { type: 'integer', example: 1 },
            email: { type: 'string', format: 'email', example: 'user@hospital.com' },
            nombre: { type: 'string', example: 'Ana' },
            apellido: { type: 'string', example: 'Torres' },
            rol: { type: 'string', example: 'Physician' },
          },
        },
        ProfileUpdateRequest: {
          type: 'object',
          additionalProperties: false,
          minProperties: 1,
          properties: {
            first_name: { type: 'string', minLength: 1, maxLength: 50, example: 'Ana' },
            middle_name: { type: 'string', maxLength: 50 },
            last_name: { type: 'string', minLength: 1, maxLength: 50, example: 'Torres' },
            second_last_name: { type: 'string', maxLength: 50 },
            nombre: { type: 'string', minLength: 1, maxLength: 50, example: 'Ana' },
            apellido: { type: 'string', minLength: 1, maxLength: 50, example: 'Torres' },
            email: { type: 'string', format: 'email', example: 'nuevo@hospital.com' },
            password: { type: 'string', minLength: 8, maxLength: 128, example: 'NuevaClave123!' },
          },
          description: 'No se permite enviar rol, id ni otros campos privados.',
        },
        ApiError: {
          type: 'object',
          required: ['success', 'message'],
          properties: {
            success: { type: 'boolean', example: false },
            code: { type: 'string', example: 'VALIDATION_ERROR' },
            message: { type: 'string', example: 'Mensaje de error' },
            details: { type: 'array', items: { type: 'object' } },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['email', 'password'],
          additionalProperties: false,
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 1 },
          },
        },
        LoginResponse: {
          type: 'object',
          required: ['success', 'data'],
          properties: {
            success: { type: 'boolean', example: true },
            data: {
              type: 'object',
              required: ['token', 'user'],
              properties: {
                token: { type: 'string' },
                user: { $ref: '#/components/schemas/Profile' },
              },
            },
          },
        },
        ForgotPasswordRequest: {
          type: 'object',
          required: ['email'],
          additionalProperties: false,
          properties: {
            email: { type: 'string', format: 'email' },
          },
        },
        ForgotPasswordResponse: {
          type: 'object',
          required: ['success', 'message', 'data'],
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string' },
            data: {
              type: 'object',
              required: ['email'],
              properties: { email: { type: 'string', format: 'email' } },
            },
          },
        },
      },
    },
  },
  // Glob absoluto con separadores POSIX para compatibilidad con Windows.
  apis: [path.resolve(process.cwd(), 'src/modules/**/*.js').replaceAll('\\', '/')],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = { swaggerSpec };
