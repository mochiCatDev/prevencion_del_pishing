"use strict";

// Banca ficticia de NOVA OS.
// Cuentas y saldos son de demostración: solo existen dentro de esta simulación.

const crypto = require("node:crypto");
const express = require("express");
const { requireSession } = require("./auth");
const db = require("./db");
const { emitToUser } = require("./realtime");

const router = express.Router();

const BANK_SESSION_TTL_MS = 2 * 60 * 60 * 1000;

function requireBankSession(req, res, next) {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const row = token
    ? db.prepare("SELECT username, expires_at FROM bank_sessions WHERE token = ?").get(token)
    : undefined;

  if (!row) {
    return res.status(401).json({ error: "Sesión no válida" });
  }

  if (row.expires_at <= Date.now()) {
    db.prepare("DELETE FROM bank_sessions WHERE token = ?").run(token);
    return res.status(401).json({ error: "Sesión no válida" });
  }

  req.bankUsername = row.username;
  return next();
}

// GET /api/banco/saldo  -> saldo de la cuenta bancaria autenticada
router.get("/saldo", requireBankSession, (req, res) => {
  const row = db.prepare("SELECT saldo FROM cuentas WHERE username = ?").get(
    req.bankUsername,
  );
  if (!row) {
    return res.status(404).json({ error: "Cuenta no encontrada" });
  }
  return res.json({ username: req.bankUsername, saldo: row.saldo });
});

// POST /api/banco/transferir  -> transfiere saldo a otra cuenta
// Body: { destino: string, monto: number }
router.post("/transferir", requireBankSession, (req, res) => {
  const { destino, monto } = req.body || {};
  const montoNum = Number(monto);

  if (!destino || !montoNum || montoNum <= 0) {
    return res.status(400).json({ error: "Destino y monto inválidos" });
  }

  const origen = req.bankUsername;

  if (destino === origen) {
    return res.status(400).json({ error: "No puedes transferirte a ti mismo" });
  }

  const origenRow = db
    .prepare("SELECT saldo FROM cuentas WHERE username = ?")
    .get(origen);
  if (!origenRow) {
    return res.status(404).json({ error: "Cuenta de origen no encontrada" });
  }

  if (origenRow.saldo < montoNum) {
    return res.status(400).json({ error: "Saldo insuficiente" });
  }

  const destinoRow = db
    .prepare("SELECT saldo FROM cuentas WHERE username = ?")
    .get(destino);
  if (!destinoRow) {
    return res.status(404).json({ error: "Cuenta de destino no encontrada" });
  }

  const ahora = Date.now();
  const tx = db.transaction(() => {
    db.prepare(
      "UPDATE cuentas SET saldo = saldo - ? WHERE username = ?",
    ).run(montoNum, origen);
    db.prepare(
      "UPDATE cuentas SET saldo = saldo + ? WHERE username = ?",
    ).run(montoNum, destino);
  });

  try {
    tx();
  } catch {
    return res.status(500).json({ error: "Error al procesar la transferencia" });
  }

  // Avisar en tiempo real a la cuenta de origen y a la de destino si están conectadas.
  const transferPayload = {
    event: "bank:transfer",
    from: origen,
    to: destino,
    monto: montoNum,
    message: `Transferencia realizada: $${montoNum.toLocaleString("es-MX")} de ${origen} a ${destino}`,
    at: new Date(ahora).toISOString(),
  };
  emitToUser(origen, "bank:transfer", transferPayload);
  if (destino !== origen) {
    emitToUser(destino, "bank:transfer", transferPayload);
  }

  return res.json({
    ok: true,
    desde: origen,
    hacia: destino,
    monto: montoNum,
    saldoNuevo: origenRow.saldo - montoNum,
    fecha: ahora,
  });
});

// GET /api/banco/cuentas  -> lista todas las cuentas (solo admin/atacante)
router.get("/cuentas", requireSession, (req, res) => {
  if (req.authUser.role !== "admin") {
    return res.status(403).json({ error: "Acceso denegado" });
  }

  const cuentas = db
    .prepare("SELECT username, saldo FROM cuentas ORDER BY username")
    .all();
  return res.json({ cuentas });
});

// POST /api/banco/login  -> valida credenciales de cuenta bancaria
// Body: { username, password }
router.post("/login", (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ error: "Usuario y contraseña requeridos" });
  }

  const row = db
    .prepare("SELECT username, saldo FROM cuentas WHERE username = ? AND password = ?")
    .get(username, password);

  if (!row) {
    return res.status(401).json({ error: "Usuario o contraseña incorrectos" });
  }

  const token = crypto.randomBytes(32).toString("hex");
  const now = Date.now();
  db.prepare(
    "INSERT INTO bank_sessions (token, username, created_at, expires_at) VALUES (?, ?, ?, ?)",
  ).run(token, row.username, now, now + BANK_SESSION_TTL_MS);

  return res.json({
    ok: true,
    token,
    username: row.username,
    saldo: row.saldo,
  });
});

module.exports = router;
