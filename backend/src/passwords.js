"use strict";

// Hash de contraseñas en reposo con scrypt (integrado en Node, sin
// dependencias nuevas). Formato guardado: "scrypt:<sal hex>:<hash hex>".
// verifyPassword acepta también el formato legado en claro de las
// contraseñas de demostración sembradas antes de este cambio, para que
// las bases de datos existentes sigan funcionando mientras se migran.

const crypto = require("node:crypto");

const PREFIX = "scrypt:";
const KEY_LENGTH = 64;
const SALT_BYTES = 16;

function hashPassword(password) {
  const salt = crypto.randomBytes(SALT_BYTES);
  const derived = crypto.scryptSync(String(password), salt, KEY_LENGTH);
  return `${PREFIX}${salt.toString("hex")}:${derived.toString("hex")}`;
}

function isHashed(stored) {
  return typeof stored === "string" && stored.startsWith(PREFIX);
}

function verifyPassword(password, stored) {
  if (typeof stored !== "string" || !stored) return false;
  const candidate = String(password ?? "");

  if (!isHashed(stored)) {
    // Legado (demo): filas antiguas sembradas en claro.
    return candidate === stored;
  }

  const parts = stored.split(":");
  if (parts.length !== 3) return false;
  const salt = Buffer.from(parts[1], "hex");
  const expected = Buffer.from(parts[2], "hex");
  if (salt.length === 0 || expected.length === 0) return false;

  const derived = crypto.scryptSync(candidate, salt, expected.length);
  return (
    derived.length === expected.length &&
    crypto.timingSafeEqual(derived, expected)
  );
}

module.exports = { hashPassword, isHashed, verifyPassword };
