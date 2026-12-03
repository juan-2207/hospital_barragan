'use strict';

const { z } = require('zod');

const emailSchema = z
  .string({ required_error: 'El email es obligatorio' })
  .trim()
  .min(1, 'El email es obligatorio')
  .max(100, 'El email es demasiado largo')
  .email('El formato del email no es válido');

const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1, 'La contraseña es obligatoria').max(128),
  })
  .strict();

const forgotPasswordSchema = z.object({ email: emailSchema }).strict();

const registerSchema = z
  .object({
    national_id: z.string().trim().min(1).max(20),
    first_name: z.string().trim().min(1).max(50),
    middle_name: z.string().trim().max(50).optional(),
    last_name: z.string().trim().min(1).max(50),
    second_last_name: z.string().trim().max(50).optional(),
    email: emailSchema,
    password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').max(128),
  })
  .strict();

module.exports = { emailSchema, loginSchema, forgotPasswordSchema, registerSchema };
