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

module.exports = db;
