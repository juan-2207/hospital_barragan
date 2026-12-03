'use strict';

const crypto = require('crypto');

const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sin I/O ambiguas
const LOWER = 'abcdefghijkmnopqrstuvwxyz'; // sin l ambigua
const DIGITS = '23456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{}';

function randomChar(alphabet) {
  return alphabet[crypto.randomInt(0, alphabet.length)];
}

function shuffle(values) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Genera una contraseña aleatoria criptográficamente segura.
 * Garantiza al menos una mayúscula, minúscula, dígito y símbolo.
 */
function generateSecurePassword(length = 16) {
  if (length < 8) throw new RangeError('La contraseña debe tener al menos 8 caracteres');

  const all = UPPER + LOWER + DIGITS + SYMBOLS;
  const chars = [randomChar(UPPER), randomChar(LOWER), randomChar(DIGITS), randomChar(SYMBOLS)];
  while (chars.length < length) chars.push(randomChar(all));

  return shuffle(chars).join('');
}

function extractPasswordFromEmail(text = '') {
  const match = String(text).match(/Contraseña temporal:\s*(\S+)/i);
  return match ? match[1] : null;
}

module.exports = { generateSecurePassword, extractPasswordFromEmail };
