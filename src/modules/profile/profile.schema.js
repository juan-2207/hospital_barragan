'use strict';

const { z } = require('zod');
const { emailSchema } = require('../auth/auth.schema');

const profileUpdateSchema = z
  .object({
    first_name: z.string().trim().min(1).max(50).optional(),
    middle_name: z.string().trim().max(50).optional(),
    last_name: z.string().trim().min(1).max(50).optional(),
    second_last_name: z.string().trim().max(50).optional(),
    // Alias legacy opcionales, mapeados a first_name/last_name.
    nombre: z.string().trim().min(1).max(50).optional(),
    apellido: z.string().trim().min(1).max(50).optional(),
    email: emailSchema.optional(),
    password: z
      .string()
      .min(8, 'La contraseña debe tener al menos 8 caracteres')
      .max(128)
      .optional(),
  })
  .strict('No se permite modificar el rol ni campos privados')
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar',
  });

module.exports = { profileUpdateSchema };
