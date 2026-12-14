"use strict";

// Autenticación y sesiones de la simulación.
// El backend es la fuente de verdad: valida credenciales y permisos.

const crypto = require("node:crypto");
const express = require("express");
const db = require("./db");
const { verifyPassword } = require("./passwords");

const router = express.Router();

// La sesión dura 7 días.
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function toSessionUser(row) {
  return {
    username: row.username,
    role: row.role,
    desktopRole: row.desktop_role,
  };
}

// Lee el token del header "Authorization: Bearer <token>" y busca la sesión.
async function getValidSession(req) {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  return validateSocketToken(token);
}

/**
 * Valida un token de sesión (viene de HTTP o de Socket.IO).
 * Devuelve { token, user } o null si no es válida.
 */
async function validateSocketToken(token) {
  if (!token) return null;

  const row = await db.queryOne(
    `
      SELECT u.username, u.role, s.desktop_role, s.expires_at
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token = ?
    `,
    [token],
  );
  if (!row) return null;

  if (Number(row.expires_at) <= Date.now()) {
    await db.execute("DELETE FROM sessions WHERE token = ?", [token]);
    return null;
  }

  return { token, user: toSessionUser(row) };
}

// POST /api/auth/login  { username, password, desktopRole }
router.post("/login", async (req, res) => {
  const { username, password, desktopRole } = req.body || {};

  if (typeof username !== "string" || typeof password !== "string" || !username || !password) {
    return res.status(400).json({ error: "Faltan usuario y contraseña" });
  }

  const user = await db.queryOne(
    "SELECT id, username, password, role FROM users WHERE username = ?",
    [username],
  );
  // Mensaje genérico: no revelar si falla el usuario o la contraseña.
  // La contraseña guardada es un hash scrypt; se verifica contra él.
  if (!user || !verifyPassword(password, user.password)) {
    return res.status(401).json({ error: "Usuario o contraseña incorrectos" });
  }

  // Un usuario común siempre entra como víctima; solo el admin elige rol.
  const requestedRole = desktopRole === "attacker" ? "attacker" : "victim";
  const effectiveRole = user.role === "admin" ? requestedRole : "victim";

  await db.execute("DELETE FROM sessions WHERE expires_at <= ?", [Date.now()]);

  const token = crypto.randomBytes(32).toString("hex");
  const now = Date.now();
  await db.execute(
    "INSERT INTO sessions (token, user_id, desktop_role, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
    [token, user.id, effectiveRole, now, now + SESSION_TTL_MS],
  );

  return res.status(201).json({
    token,
    user: { username: user.username, role: user.role, desktopRole: effectiveRole },
  });
});

// Middleware reutilizable: exige sesión válida y deja req.authUser.
async function requireSession(req, res, next) {
  try {
    const session = await getValidSession(req);
    if (!session) {
      return res.status(401).json({ error: "Sesión no válida" });
    }
    req.sessionToken = session.token;
    req.authUser = session.user;
    return next();
  } catch {
    return res.status(500).json({ error: "Error interno de autenticación" });
  }
}

// GET /api/auth/me  -> valida la sesión guardada en el navegador
router.get("/me", requireSession, (req, res) => {
  return res.json({ user: req.authUser });
});

// POST /api/auth/logout  -> invalida el token en el servidor
router.post("/logout", requireSession, async (req, res) => {
  await db.execute("DELETE FROM sessions WHERE token = ?", [req.sessionToken]);
  return res.json({ ok: true });
});

module.exports = { router, requireSession, validateSocketToken };
