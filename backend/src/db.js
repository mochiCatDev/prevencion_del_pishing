"use strict";

// Base de datos SQLite local del backend (archivo ignorado por Git).
// Solo contiene cuentas y sesiones de la simulación: ningún dato real.

const fs = require("node:fs");
const path = require("node:path");
const Database = require("better-sqlite3");

const DATA_DIR = path.join(__dirname, "..", "data");
const DB_PATH = path.join(DATA_DIR, "phishing-lab.db");

fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(DB_PATH);
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'user')),
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    desktop_role TEXT NOT NULL CHECK (desktop_role IN ('attacker', 'victim')),
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS wallpapers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    mime TEXT NOT NULL,
    data BLOB NOT NULL,
    created_by TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS cuentas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    saldo INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS phishing_credentials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    victim_username TEXT NOT NULL,
    original_password TEXT NOT NULL,
    new_password TEXT NOT NULL,
    attacker_username TEXT NOT NULL,
    captured_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS emails (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    from_username TEXT NOT NULL,
    to_username TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    is_new INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bank_sessions (
    token TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );
`);

// Usuarios de demostración (cuentas ficticias de la simulación, sin bcrypt
// por decisión del proyecto: no protegen ningún dato real).
// NUNCA reutilizar estas contraseñas fuera de esta demo.
const DEMO_USERS = [
  { username: "mochicatdev", password: "mochicatdev428", role: "admin" },
  { username: "david_perez", password: "david_perez_pro", role: "user" },
];

const insertDemoUser = db.prepare(
  "INSERT OR IGNORE INTO users (username, password, role, created_at) VALUES (?, ?, ?, ?)",
);

for (const user of DEMO_USERS) {
  insertDemoUser.run(user.username, user.password, user.role, Date.now());
}

// Cuentas bancarias de demostración (saldo ficticio, solo para la simulación).
// El atacante tiene su cuenta fantasma (saldo inicial 0) para recibir lo robado.
// La víctima tiene saldo predeterminado para que el robo tenga impacto visual.
// NUNCA reutilizar estas contraseñas fuera de esta demo.
const DEMO_CUENTAS = [
  { username: "mochicatdev", password: "banco123", saldo: 0 },
  { username: "david_perez", password: "banco123", saldo: 5000 },
  // Otros clientes ficticios del banco (para que la lista del atacante parezca real).
  { username: "ana_garcia", password: "banco123", saldo: 1850 },
  { username: "juan_perez", password: "banco123", saldo: 2400 },
  { username: "maria_lopez", password: "banco123", saldo: 920 },
  { username: "carlos_ruiz", password: "banco123", saldo: 3100 },
  { username: "laura_mendez", password: "banco123", saldo: 1750 },
  { username: "diego_torres", password: "banco123", saldo: 640 },
  { username: "sofia_castillo", password: "banco123", saldo: 2750 },
  { username: "miguel_hernandez", password: "banco123", saldo: 1330 },
  { username: "valeria_rios", password: "banco123", saldo: 4200 },
  { username: "alejandro_vargas", password: "banco123", saldo: 860 },
  { username: "fernanda_orozco", password: "banco123", saldo: 2050 },
  { username: "ricardo_mendoza", password: "banco123", saldo: 1470 },
  { username: "patricia_solis", password: "banco123", saldo: 3880 },
  { username: "hugo_ramirez", password: "banco123", saldo: 720 },
  { username: "isabel_cruz", password: "banco123", saldo: 2260 },
  { username: "roberto_nava", password: "banco123", saldo: 1940 },
  { username: "camila_rios", password: "banco123", saldo: 1080 },
  { username: "eduardo_luna", password: "banco123", saldo: 3320 },
];

const insertDemoCuenta = db.prepare(
  "INSERT OR IGNORE INTO cuentas (username, password, saldo, created_at) VALUES (?, ?, ?, ?)",
);

for (const cuenta of DEMO_CUENTAS) {
  insertDemoCuenta.run(cuenta.username, cuenta.password, cuenta.saldo, Date.now());
}

module.exports = db;
