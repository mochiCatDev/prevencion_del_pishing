"use strict";

// Capa de acceso a datos de la simulación (solo datos ficticios de demo).
//
// Dos modos, según las variables de entorno:
// - Sin DB_HOST: SQLite local en backend/data/phishing-lab.db (desarrollo).
//   Es el comportamiento original: no cambia nada de lo que ya funcionaba.
// - Con DB_HOST: MySQL/TiDB Cloud en la nube (Render). Requiere además
//   DB_PORT, DB_USER, DB_PASSWORD y DB_NAME (por defecto "sys", la base
//   que TiDB Cloud trae por defecto). DB_SSL=false solo para pruebas
//   locales contra un MySQL sin TLS; en TiDB Cloud se deja activo.
//
// En ambos modos las tablas se crean automáticamente al arrancar
// (CREATE TABLE IF NOT EXISTS) y se siembran las cuentas de demostración
// si no existen. No hace falta ejecutar ningún schema.sql a mano.

const fs = require("node:fs");
const path = require("node:path");
const { hashPassword, isHashed } = require("./passwords");

// Carga backend/.env si existe (desarrollo local); en Render las variables
// vienen del dashboard. No pisa variables ya definidas en el entorno.
try {
  process.loadEnvFile(path.join(__dirname, "..", ".env"));
} catch {
  // Sin archivo .env: se usan las variables del entorno (o SQLite local).
}

const useMysql = Boolean(process.env.DB_HOST);

let sqlite = null;
let pool = null;

if (useMysql) {
  const mysql = require("mysql2/promise");
  pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 4000),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "sys",
    waitForConnections: true,
    connectionLimit: 5,
    ssl:
      process.env.DB_SSL === "false"
        ? false
        : { minVersion: "TLSv1.2", rejectUnauthorized: true },
  });
} else {
  const Database = require("better-sqlite3");
  const DATA_DIR = path.join(__dirname, "..", "data");
  const DB_PATH = path.join(DATA_DIR, "phishing-lab.db");
  fs.mkdirSync(DATA_DIR, { recursive: true });
  sqlite = new Database(DB_PATH);
  sqlite.pragma("foreign_keys = ON");
}

// --- Helpers comunes (SQLite responde al instante; MySQL devuelve promesas.
// Los llamadores usan await, que funciona igual en ambos modos). ---

async function queryAll(sql, params = [], executor = pool || sqlite) {
  if (executor === sqlite) {
    return sqlite.prepare(sql).all(...params);
  }
  const [rows] = await executor.query(sql, params);
  return rows;
}

async function queryOne(sql, params = [], executor = pool || sqlite) {
  const rows = await queryAll(sql, params, executor);
  return rows[0];
}

async function execute(sql, params = [], executor = pool || sqlite) {
  if (executor === sqlite) {
    const result = sqlite.prepare(sql).run(...params);
    return { changes: result.changes, lastInsertRowid: result.lastInsertRowid };
  }
  const [result] = await executor.query(sql, params);
  return { changes: result.affectedRows, lastInsertRowid: result.insertId };
}

// Ejecuta fn dentro de una transacción. fn recibe { queryAll, queryOne, execute }.
async function withTransaction(fn) {
  if (pool) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const tx = {
        queryAll: (sql, params) => queryAll(sql, params, conn),
        queryOne: (sql, params) => queryOne(sql, params, conn),
        execute: (sql, params) => execute(sql, params, conn),
      };
      const result = await fn(tx);
      await conn.commit();
      return result;
    } catch (err) {
      await conn.rollback().catch(() => {});
      throw err;
    } finally {
      conn.release();
    }
  }

  // SQLite local: una sola conexión síncrona; BEGIN/COMMIT manual.
  sqlite.exec("BEGIN");
  try {
    const tx = {
      queryAll: (sql, params) => queryAll(sql, params, sqlite),
      queryOne: (sql, params) => queryOne(sql, params, sqlite),
      execute: (sql, params) => execute(sql, params, sqlite),
    };
    const result = await fn(tx);
    sqlite.exec("COMMIT");
    return result;
  } catch (err) {
    try {
      sqlite.exec("ROLLBACK");
    } catch {
      // No había transacción activa.
    }
    throw err;
  }
}

// --- Esquema y semillas (idénticas en ambos motores) ---

const SQLITE_DDL = `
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
`;

// MySQL/TiDB: VARCHAR en columnas con UNIQUE/PRIMARY KEY (TEXT no admite
// índice sin longitud), BIGINT para marcas de tiempo en milisegundos.
const MYSQL_DDL = [
  `CREATE TABLE IF NOT EXISTS users (
     id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
     username VARCHAR(191) NOT NULL UNIQUE,
     password VARCHAR(255) NOT NULL,
     role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'user')),
     created_at BIGINT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS sessions (
     token VARCHAR(191) PRIMARY KEY,
     user_id INT UNSIGNED NOT NULL,
     desktop_role VARCHAR(20) NOT NULL CHECK (desktop_role IN ('attacker', 'victim')),
     created_at BIGINT NOT NULL,
     expires_at BIGINT NOT NULL,
     CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
   )`,
  `CREATE TABLE IF NOT EXISTS wallpapers (
     id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
     name VARCHAR(255) NOT NULL,
     mime VARCHAR(100) NOT NULL,
     data LONGBLOB NOT NULL,
     created_by VARCHAR(191) NOT NULL,
     created_at BIGINT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS cuentas (
     id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
     username VARCHAR(191) NOT NULL UNIQUE,
     password VARCHAR(255) NOT NULL,
     saldo BIGINT NOT NULL DEFAULT 0,
     created_at BIGINT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS phishing_credentials (
     id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
     victim_username VARCHAR(191) NOT NULL,
     original_password VARCHAR(255) NOT NULL,
     new_password VARCHAR(255) NOT NULL,
     attacker_username VARCHAR(191) NOT NULL,
     captured_at BIGINT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS emails (
     id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
     from_username VARCHAR(191) NOT NULL,
     to_username VARCHAR(191) NOT NULL,
     subject TEXT NOT NULL,
     body TEXT NOT NULL,
     is_read TINYINT NOT NULL DEFAULT 0,
     is_new TINYINT NOT NULL DEFAULT 1,
     created_at BIGINT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS bank_sessions (
     token VARCHAR(191) PRIMARY KEY,
     username VARCHAR(191) NOT NULL,
     created_at BIGINT NOT NULL,
     expires_at BIGINT NOT NULL
   )`,
];

// Usuarios de demostración (cuentas ficticias de la simulación).
// Las contraseñas de esta lista son la semilla en claro SOLO para poder
// generar su hash scrypt al sembrar/migrar la BD (ver passwords.js);
// en la base de datos únicamente se guarda el hash.
// NUNCA reutilizar estas contraseñas fuera de esta demo.
const DEMO_USERS = [
  { username: "mochicatdev", password: "mochicatdev428", role: "admin" },
  { username: "david_perez", password: "david_perez_pro", role: "user" },
  // Invitado: acceso limitado a NOVA OS (solo navegador y diapositivas).
  { username: "invitado", password: "123456", role: "user" },
];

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

async function initDatabase() {
  if (pool) {
    for (const ddl of MYSQL_DDL) {
      await pool.query(ddl);
    }
    for (const user of DEMO_USERS) {
      await pool.query(
        "INSERT IGNORE INTO users (username, password, role, created_at) VALUES (?, ?, ?, ?)",
        [user.username, hashPassword(user.password), user.role, Date.now()],
      );
    }
    for (const cuenta of DEMO_CUENTAS) {
      await pool.query(
        "INSERT IGNORE INTO cuentas (username, password, saldo, created_at) VALUES (?, ?, ?, ?)",
        [cuenta.username, hashPassword(cuenta.password), cuenta.saldo, Date.now()],
      );
    }
    await migratePlainPasswords();
    return;
  }

  sqlite.exec(SQLITE_DDL);

  const insertDemoUser = sqlite.prepare(
    "INSERT OR IGNORE INTO users (username, password, role, created_at) VALUES (?, ?, ?, ?)",
  );
  for (const user of DEMO_USERS) {
    insertDemoUser.run(user.username, hashPassword(user.password), user.role, Date.now());
  }

  const insertDemoCuenta = sqlite.prepare(
    "INSERT OR IGNORE INTO cuentas (username, password, saldo, created_at) VALUES (?, ?, ?, ?)",
  );
  for (const cuenta of DEMO_CUENTAS) {
    insertDemoCuenta.run(cuenta.username, hashPassword(cuenta.password), cuenta.saldo, Date.now());
  }

  await migratePlainPasswords();
}

// Migra a hash scrypt las contraseñas de demostración que ya existían
// guardadas en claro en una BD anterior (local o TiDB). Las filas que
// ya tienen hash no se tocan, así que es seguro ejecutarla en cada arranque.
async function migratePlainPasswords() {
  for (const user of DEMO_USERS) {
    const row = await queryOne(
      "SELECT password FROM users WHERE username = ?",
      [user.username],
    );
    if (row && !isHashed(row.password)) {
      await execute("UPDATE users SET password = ? WHERE username = ?", [
        hashPassword(user.password),
        user.username,
      ]);
    }
  }
  for (const cuenta of DEMO_CUENTAS) {
    const row = await queryOne(
      "SELECT password FROM cuentas WHERE username = ?",
      [cuenta.username],
    );
    if (row && !isHashed(row.password)) {
      await execute("UPDATE cuentas SET password = ? WHERE username = ?", [
        hashPassword(cuenta.password),
        cuenta.username,
      ]);
    }
  }
}

// server.js espera a esta promesa antes de empezar a escuchar.
const ready = initDatabase();

module.exports = {
  ready,
  queryAll,
  queryOne,
  execute,
  withTransaction,
  // Solo para pruebas/cierre ordenado; la app no lo usa en runtime.
  close: async () => {
    if (pool) await pool.end();
    if (sqlite) sqlite.close();
  },
};
