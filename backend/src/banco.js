"use strict";

// Banca ficticia de NOVA OS.
// Cuentas y saldos son de demostración: solo existen dentro de esta simulación.

const crypto = require("node:crypto");
const express = require("express");
const { requireSession } = require("./auth");
const db = require("./db");
const { verifyPassword } = require("./passwords");
const { emitToUser } = require("./realtime");

const router = express.Router();

const BANK_SESSION_TTL_MS = 2 * 60 * 60 * 1000;

async function requireBankSession(req, res, next) {
  try {
    const header = req.get("authorization") || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    const row = token
      ? await db.queryOne(
          "SELECT username, expires_at FROM bank_sessions WHERE token = ?",
          [token],
        )
      : undefined;

    if (!row) {
      return res.status(401).json({ error: "Sesión no válida" });
    }

    if (Number(row.expires_at) <= Date.now()) {
      await db.execute("DELETE FROM bank_sessions WHERE token = ?", [token]);
      return res.status(401).json({ error: "Sesión no válida" });
    }

    req.bankUsername = row.username;
    return next();
  } catch {
    return res.status(500).json({ error: "Error interno de sesión bancaria" });
  }
}

// GET /api/banco/saldo  -> saldo de la cuenta bancaria autenticada
router.get("/saldo", requireBankSession, async (req, res) => {
  const row = await db.queryOne("SELECT saldo FROM cuentas WHERE username = ?", [
    req.bankUsername,
  ]);
  if (!row) {
    return res.status(404).json({ error: "Cuenta no encontrada" });
  }
  return res.json({ username: req.bankUsername, saldo: Number(row.saldo) });
});

// POST /api/banco/transferir  -> transfiere saldo a otra cuenta
// Body: { destino: string, monto: number }
router.post("/transferir", requireBankSession, async (req, res) => {
  const { destino, monto } = req.body || {};
  const montoNum = Number(monto);

  if (!destino || !montoNum || montoNum <= 0) {
    return res.status(400).json({ error: "Destino y monto inválidos" });
  }

  const origen = req.bankUsername;

  if (destino === origen) {
    return res.status(400).json({ error: "No puedes transferirte a ti mismo" });
  }

  const origenRow = await db.queryOne(
    "SELECT saldo FROM cuentas WHERE username = ?",
    [origen],
  );
  if (!origenRow) {
    return res.status(404).json({ error: "Cuenta de origen no encontrada" });
  }

  if (Number(origenRow.saldo) < montoNum) {
    return res.status(400).json({ error: "Saldo insuficiente" });
  }

  const destinoRow = await db.queryOne(
    "SELECT saldo FROM cuentas WHERE username = ?",
    [destino],
  );
  if (!destinoRow) {
    return res.status(404).json({ error: "Cuenta de destino no encontrada" });
  }

  const ahora = Date.now();
  try {
    await db.withTransaction(async (tx) => {
      await tx.execute("UPDATE cuentas SET saldo = saldo - ? WHERE username = ?", [
        montoNum,
        origen,
      ]);
      await tx.execute("UPDATE cuentas SET saldo = saldo + ? WHERE username = ?", [
        montoNum,
        destino,
      ]);
    });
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
    saldoNuevo: Number(origenRow.saldo) - montoNum,
    fecha: ahora,
  });
});

// GET /api/banco/cuentas  -> lista todas las cuentas (solo admin/atacante)
router.get("/cuentas", requireSession, async (req, res) => {
  if (req.authUser.role !== "admin") {
    return res.status(403).json({ error: "Acceso denegado" });
  }

  const cuentas = await db
    .queryAll("SELECT username, saldo FROM cuentas ORDER BY username")
    .then((rows) => rows.map((c) => ({ username: c.username, saldo: Number(c.saldo) })));
  return res.json({ cuentas });
});

// POST /api/banco/login  -> valida credenciales de cuenta bancaria
// Body: { username, password }
router.post("/login", async (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ error: "Usuario y contraseña requeridos" });
  }

  // La contraseña guardada es un hash scrypt: se busca por usuario
  // y se verifica contra el hash (antes se comparaba en claro en SQL).
  const row = await db.queryOne(
    "SELECT username, password, saldo FROM cuentas WHERE username = ?",
    [username],
  );

  if (!row || !verifyPassword(password, row.password)) {
    return res.status(401).json({ error: "Usuario o contraseña incorrectos" });
  }

  const token = crypto.randomBytes(32).toString("hex");
  const now = Date.now();
  await db.execute(
    "INSERT INTO bank_sessions (token, username, created_at, expires_at) VALUES (?, ?, ?, ?)",
    [token, row.username, now, now + BANK_SESSION_TTL_MS],
  );

  return res.json({
    ok: true,
    token,
    username: row.username,
    saldo: Number(row.saldo),
  });
});

module.exports = router;
