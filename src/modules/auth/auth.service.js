'use strict';

const env = require('../../config/env');
const AppError = require('../../utils/AppError');
const { generateSecurePassword } = require('../../utils/passwordGenerator');
const { hashPassword, comparePassword } = require('../../utils/hash');
const { signToken } = require('../../utils/jwt');
const { toPublicProfile } = require('../../utils/serializers');

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

class AuthService {
  constructor({ prisma, mailer, cache }) {
    this.prisma = prisma;
    this.mailer = mailer;
    this.cache = cache;
  }

  findUserByEmail(email) {
    return this.prisma.user.findUnique({
      where: { email: String(email).toLowerCase() },
      include: { role: true },
    });
  }

  async register(data) {
    const normalizedEmail = data.email.toLowerCase();
    const existing = await this.findUserByEmail(normalizedEmail);
    if (existing) {
      throw AppError.conflict('El email ya está registrado', 'EMAIL_IN_USE');
    }

    const role = await this.prisma.role.findUnique({
      where: { name: env.security.defaultRoleName },
    });
    if (!role) {
      throw new AppError(
        500,
        'DEFAULT_ROLE_NOT_FOUND',
        `No existe el rol por defecto "${env.security.defaultRoleName}"`,
      );
    }

    const passwordHash = await hashPassword(data.password);
    const user = await this.prisma.user.create({
      data: {
        national_id: data.national_id,
        first_name: data.first_name,
        middle_name: data.middle_name ?? null,
        last_name: data.last_name,
        second_last_name: data.second_last_name ?? null,
        email: normalizedEmail,
        password_hash: passwordHash,
        role_id: role.id,
        active: true,
      },
      include: { role: true },
    });
    if (this.cache) {
      await Promise.all([
        this.cache.bumpVersion('staff/users'),
        this.cache.bumpVersion('doctors'),
      ]);
    }

    return toPublicProfile(user);
  }

  async login({ email, password }) {
    const user = await this.findUserByEmail(email);
    if (!user) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Credenciales inválidas');
    }
    if (user.active === false) {
      throw new AppError(403, 'ACCOUNT_INACTIVE', 'La cuenta está inactiva');
    }

    const passwordMatches = await comparePassword(password, user.password_hash);
    if (!passwordMatches) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Credenciales inválidas');
    }

    const profile = toPublicProfile(user);
    return { token: signToken(profile), user: profile };
  }

  async forgotPassword(email) {
    const normalizedEmail = email.toLowerCase();
    const user = await this.findUserByEmail(normalizedEmail);

    if (!user) {
      // Requisito funcional: informar explícitamente que el correo no existe.
      // En un entorno público conviene valorar no revelar esta información.
      throw new AppError(
        404,
        'EMAIL_NOT_FOUND',
        `El correo "${normalizedEmail}" no está registrado`,
      );
    }

    const newPassword = generateSecurePassword(16);
    const newPasswordHash = await hashPassword(newPassword);
    const previousHash = user.password_hash;
    let passwordUpdated = false;

    try {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { password_hash: newPasswordHash },
      });
      passwordUpdated = true;

      const safeName = escapeHtml(user.first_name || 'usuario');
      await this.mailer.sendMail({
        from: env.mail.from,
        to: user.email,
        subject: 'Nueva contraseña temporal - Hospital Registro',
        text: [
          `Hola ${user.first_name || ''},`,
          '',
          'Se solicitó el restablecimiento de tu contraseña.',
          `Contraseña temporal: ${newPassword}`,
          '',
          'Inicia sesión con esta contraseña y cámbiala lo antes posible.',
        ].join('\n'),
        html: `
          <p>Hola ${safeName},</p>
          <p>Se solicitó el restablecimiento de tu contraseña.</p>
          <p><strong>Contraseña temporal:</strong> ${escapeHtml(newPassword)}</p>
          <p>Inicia sesión con esta contraseña y cámbiala lo antes posible.</p>
        `,
      });
    } catch (error) {
      // Si falla el envío, restauramos el hash anterior para no dejar al usuario
      // bloqueado con una contraseña que nunca recibió.
      if (passwordUpdated) {
        await this.prisma.user
          .update({
            where: { id: user.id },
            data: { password_hash: previousHash },
          })
          .catch(() => {});
      }
      if (error instanceof AppError) throw error;
      throw new AppError(
        502,
        'MAIL_SEND_FAILED',
        'No fue posible enviar el correo con la nueva contraseña',
      );
    }

    return { email: user.email };
  }
}

function createAuthService(deps) {
  return new AuthService(deps);
}

module.exports = { AuthService, createAuthService };
