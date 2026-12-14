"use strict";

// Autenticación y sesiones de la simulación.
// El backend es la fuente de verdad: valida credenciales y permisos.

const crypto = require("node:crypto");
const express = require("express");
const db = require("./db");

const router = express.Router();

// La sesión dura 7 días.
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const findUserByUsername = db.prepare(
  "SELECT id, username, password, role FROM users WHERE username = ?",
);
const insertSession = db.prepare(
  "INSERT INTO sessions (token, user_id, desktop_role, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
);
const findSession = db.prepare(`
  SELECT u.username, u.role, s.desktop_role, s.expires_at
  FROM sessions s
  JOIN users u ON u.id = s.user_id
  WHERE s.token = ?
`);
const deleteSession = db.prepare("DELETE FROM sessions WHERE token = ?");
const deleteExpiredSessions = db.prepare(
  "DELETE FROM sessions WHERE expires_at <= ?",
);

function toSessionUser(row) {
  return {
    username: row.username,
    role: row.role,
    desktopRole: row.desktop_role,
  };
}

// Lee el token del header "Authorization: Bearer <token>" y busca la sesión.
function getValidSession(req) {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  return validateSocketToken(token);
}

/**
 * Valida un token de sesión (viene de HTTP o de Socket.IO).
 * Devuelve { token, user } o null si no es válida.
 */
function validateSocketToken(token) {
  if (!token) return null;

  const row = findSession.get(token);
  if (!row) return null;

  if (row.expires_at <= Date.now()) {
    deleteSession.run(token);
    return null;
  }

  return { token, user: toSessionUser(row) };
}

// POST /api/auth/login  { username, password, desktopRole }
router.post("/login", (req, res) => {
  const { username, password, desktopRole } = req.body || {};

  if (typeof username !== "string" || typeof password !== "string" || !username || !password) {
    return res.status(400).json({ error: "Faltan usuario y contraseña" });
  }

  const user = findUserByUsername.get(username);
  // Mensaje genérico: no revelar si falla el usuario o la contraseña.
  if (!user || user.password !== password) {
    return res.status(401).json({ error: "Usuario o contraseña incorrectos" });
  }

  // Un usuario común siempre entra como víctima; solo el admin elige rol.
  const requestedRole = desktopRole === "attacker" ? "attacker" : "victim";
  const effectiveRole = user.role === "admin" ? requestedRole : "victim";

  deleteExpiredSessions.run(Date.now());

  const token = crypto.randomBytes(32).toString("hex");
  const now = Date.now();
  insertSession.run(token, user.id, effectiveRole, now, now + SESSION_TTL_MS);

  return res.status(201).json({
    token,
    user: { username: user.username, role: user.role, desktopRole: effectiveRole },
  });
});

// Middleware reutilizable: exige sesión válida y deja req.authUser.
function requireSession(req, res, next) {
  const session = getValidSession(req);
  if (!session) {
    return res.status(401).json({ error: "Sesión no válida" });
  }
  req.sessionToken = session.token;
  req.authUser = session.user;
  return next();
}

// GET /api/auth/me  -> valida la sesión guardada en el navegador
router.get("/me", requireSession, (req, res) => {
  return res.json({ user: req.authUser });
});

// POST /api/auth/logout  -> invalida el token en el servidor
router.post("/logout", requireSession, (req, res) => {
  deleteSession.run(req.sessionToken);
  return res.json({ ok: true });
});

module.exports = { router, requireSession, validateSocketToken };
