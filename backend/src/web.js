"use strict";

// Búsqueda web real para el navegador ficticio.
// El servidor solo llama a dominios fijos (DuckDuckGo y, de respaldo,
// la API de Wikipedia) con el texto del usuario como parámetro:
// nunca descarga URLs arbitrarias escritas por el cliente.

const express = require("express");
const { requireSession } = require("./auth");
const db = require("./db");
const { hashPassword } = require("./passwords");

const router = express.Router();

const SEARCH_TIMEOUT_MS = 8000;
const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_RESULTS = 10;
const USER_AGENT =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

// Caché en memoria: evita repetir la misma búsqueda en la demo.
const cache = new Map();

// Caché del proxy: recargar una página ya visitada no vuelve a descargarla.
const proxyCache = new Map();
const PROXY_CACHE_MAX_ENTRIES = 20;

function sendProxyHtml(res, html) {
  res.set({
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  return res.status(200).send(html);
}

async function fetchText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, "Accept-Language": "es-ES,es;q=0.9" },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} al buscar`);
    }
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

function decodeEntities(text) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function cleanText(html) {
  return decodeEntities(html.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function resolveResultUrl(href) {
  const cleanHref = decodeEntities(href).trim();
  try {
    const url = cleanHref.startsWith("//")
      ? new URL(`https:${cleanHref}`)
      : new URL(cleanHref, "https://duckduckgo.com");
    // DuckDuckGo envuelve el destino real en el parámetro "uddg".
    const target = url.searchParams.get("uddg");
    return target || url.href;
  } catch {
    return null;
  }
}

function parseDuckDuckGoHtml(html) {
  const linkPattern =
    /<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  const snippetPattern =
    /class="result__snippet"[^>]*>([\s\S]*?)<\/a>/gi;

  const links = [...html.matchAll(linkPattern)];
  const snippets = [...html.matchAll(snippetPattern)];

  const results = [];
  for (const [index, match] of links.entries()) {
    const url = resolveResultUrl(match[1]);
    const title = cleanText(match[2]);
    if (!url || !title) continue;
    if (!url.startsWith("http://") && !url.startsWith("https://")) continue;

    results.push({
      title,
      url,
      snippet: snippets[index] ? cleanText(snippets[index][1]) : "",
    });
    if (results.length >= MAX_RESULTS) break;
  }
  return results;
}

async function searchDuckDuckGo(query) {
  const html = await fetchText(
    `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`,
  );
  return parseDuckDuckGoHtml(html);
}

// Bing envuelve cada destino en un enlace de redirección (ck/a) cuyo
// parámetro "u" lleva la URL real en base64 (prefijo "a1").
function decodeBingUrl(href) {
  const cleanHref = decodeEntities(href).trim();
  try {
    const url = new URL(cleanHref, "https://www.bing.com");
    const encoded = url.searchParams.get("u");
    if (encoded) {
      const base64 = encoded.startsWith("a1") ? encoded.slice(2) : encoded;
      const target = Buffer.from(base64, "base64url").toString("utf8");
      if (target.startsWith("http://") || target.startsWith("https://")) {
        return target;
      }
    }
    return url.href;
  } catch {
    return null;
  }
}

function parseBingHtml(html) {
  const blocks = html.split('<li class="b_algo"').slice(1);
  const results = [];

  for (const block of blocks) {
    const titleMatch = block.match(
      /<h2[^>]*>\s*<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i,
    );
    if (!titleMatch) continue;

    const url = decodeBingUrl(titleMatch[1]);
    const title = cleanText(titleMatch[2]);
    if (!url || !title) continue;

    const snippetMatch = block.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    results.push({
      title,
      url,
      snippet: snippetMatch ? cleanText(snippetMatch[1]) : "",
    });
    if (results.length >= MAX_RESULTS) break;
  }
  return results;
}

async function searchBing(query) {
  const html = await fetchText(
    `https://www.bing.com/search?q=${encodeURIComponent(query)}&setlang=es`,
  );
  return parseBingHtml(html);
}

// Respaldo oficial y sin clave: la API de OpenSearch de Wikipedia.
async function searchWikipedia(query) {
  const apiUrl =
    "https://en.wikipedia.org/w/api.php" +
    `?action=opensearch&search=${encodeURIComponent(query)}` +
    "&limit=10&namespace=0&format=json";
  const data = JSON.parse(await fetchText(apiUrl));
  const titles = Array.isArray(data[1]) ? data[1] : [];
  const descriptions = Array.isArray(data[2]) ? data[2] : [];
  const urls = Array.isArray(data[3]) ? data[3] : [];

  return titles.map((title, index) => ({
    title,
    url: urls[index] || "",
    snippet: descriptions[index] || "",
  }));
}

// GET /api/web/search?q=...
router.get("/search", async (req, res) => {
  const query = typeof req.query.q === "string" ? req.query.q.trim() : "";
  if (!query) {
    return res.status(400).json({ error: "Falta el texto de búsqueda" });
  }

  const cacheKey = query.toLowerCase();
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.json(cached.payload);
  }

  let results = [];
  let source = "duckduckgo";
  try {
    results = await searchDuckDuckGo(query);
  } catch {
    results = [];
  }

  if (results.length === 0) {
    source = "bing";
    try {
      results = await searchBing(query);
    } catch {
      results = [];
    }
  }

  if (results.length === 0) {
    source = "wikipedia";
    try {
      results = await searchWikipedia(query);
    } catch {
      return res.status(502).json({ error: "No se pudo realizar la búsqueda" });
    }
  }

  const payload = { query, source, results };
  cache.set(cacheKey, { payload, expiresAt: Date.now() + CACHE_TTL_MS });
  return res.json(payload);
});

// ---------------------------------------------------------------------------
// Vista compatible (proxy): descarga el HTML de una web pública y lo sirve
// sin las cabeceras que bloquean el iframe (X-Frame-Options/CSP del origen).
// Salvaguardas: solo http/https en puertos estándar, nada de hosts locales
// ni rangos privados, redirecciones revalidadas, tamaño y tiempo límites.
// Sigue sin poder con logins, captchas o apps JS pesadas: mejor esfuerzo.
// ---------------------------------------------------------------------------

const PROXY_TIMEOUT_MS = 10000;
const PROXY_MAX_BYTES = 3_000_000;
const PROXY_MAX_REDIRECTS = 5;

function isPrivateHostname(hostname) {
  const host = hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".local")) return true;

  const ipv4 = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    );
  }

  if (host.includes(":")) {
    return host === "::1" || /^f[cd]/i.test(host) || /^fe[89ab]/i.test(host);
  }
  return false;
}

/** Valida que la URL sea pública y utilizable por el proxy, o devuelve null. */
function validatePublicUrl(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  const defaultPort = url.protocol === "https:" ? "443" : "80";
  if (url.port && url.port !== defaultPort) return null;
  if (isPrivateHostname(url.hostname)) return null;
  url.hash = "";
  return url;
}

async function fetchPublicHtml(startUrl) {
  let current = startUrl;

  for (let redirect = 0; redirect <= PROXY_MAX_REDIRECTS; redirect++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PROXY_TIMEOUT_MS);
    let response;
    try {
      response = await fetch(current, {
        redirect: "manual",
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "es-ES,es;q=0.9",
        },
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new Error("Redirección sin destino");
      const next = validatePublicUrl(new URL(location, current).href);
      if (!next) throw new Error("Redirección a una dirección no permitida");
      current = next;
      continue;
    }

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) {
      throw new Error("El recurso no es una página HTML");
    }

    const html = await response.text();
    if (html.length > PROXY_MAX_BYTES) {
      throw new Error("La página es demasiado grande para la vista compatible");
    }
    return { html, finalUrl: current };
  }

  throw new Error("Demasiadas redirecciones");
}

function makeHtmlRenderable(html, finalUrl) {
  const baseHref = `${finalUrl.origin}${finalUrl.pathname}`.replace(/&/g, "&amp;");
  const baseTag = `<base href="${baseHref}">`;
  const withoutCspMeta = html.replace(
    /<meta[^>]+http-equiv=["']content-security-policy["'][^>]*>/gi,
    "",
  );
  if (/<head[^>]*>/i.test(withoutCspMeta)) {
    return withoutCspMeta.replace(/<head[^>]*>/i, (match) => `${match}${baseTag}`);
  }
  return `${baseTag}${withoutCspMeta}`;
}

// GET /api/web/proxy?url=https://...
router.get("/proxy", async (req, res) => {
  const target = validatePublicUrl(
    typeof req.query.url === "string" ? req.query.url : "",
  );
  if (!target) {
    return res
      .status(400)
      .json({ error: "URL no válida o no permitida en la vista compatible" });
  }

  const cacheKey = target.href;
  const cached = proxyCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return sendProxyHtml(res, cached.html);
  }

  try {
    const { html, finalUrl } = await fetchPublicHtml(target);
    const rendered = makeHtmlRenderable(html, finalUrl);

    if (proxyCache.size >= PROXY_CACHE_MAX_ENTRIES) {
      const oldestKey = proxyCache.keys().next().value;
      if (oldestKey) proxyCache.delete(oldestKey);
    }
    proxyCache.set(cacheKey, {
      html: rendered,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return sendProxyHtml(res, rendered);
  } catch {
    return res
      .status(502)
      .json({ error: "No se pudo cargar la página en vista compatible" });
  }
});

// ---------------------------------------------------------------------------
// Fondos subidos por el atacante: se guardan como BLOB en SQLite y se
// sirven en /api/web/wallpapers/:id/image. Solo la sesión atacante sube;
// la víctima solo puede listar/seleccionar los ya guardados.
// ---------------------------------------------------------------------------

const ALLOWED_WALLPAPER_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);
const WALLPAPER_MAX_BYTES = 5 * 1024 * 1024;

function toUploadedWallpaper(row) {
  return {
    id: `uploaded-${row.id}`,
    label: row.name,
    url: `/api/web/wallpapers/${row.id}/image`,
    mime: row.mime,
  };
}

// GET /api/web/wallpapers  -> lista los fondos guardados
router.get("/wallpapers", requireSession, async (req, res) => {
  const rows = await db.queryAll(
    "SELECT id, name, mime, created_at FROM wallpapers ORDER BY id ASC",
  );
  return res.json({ wallpapers: rows.map(toUploadedWallpaper) });
});

// POST /api/web/wallpapers  -> sube un fondo (solo atacante)
// Cuerpo: binario de la imagen. Cabeceras: Authorization, Content-Type y
// X-File-Name con el nombre original del archivo.
router.post(
  "/wallpapers",
  requireSession,
  express.raw({ type: () => true, limit: "5mb" }),
  async (req, res) => {
    if (req.authUser.desktopRole !== "attacker") {
      return res
        .status(403)
        .json({ error: "Solo el atacante puede subir fondos" });
    }

    const data = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const mime = (req.get("content-type") || "").split(";")[0].trim().toLowerCase();

    if (data.length === 0) {
      return res.status(400).json({ error: "No llegó ninguna imagen" });
    }
    if (!ALLOWED_WALLPAPER_MIMES.has(mime)) {
      return res
        .status(400)
        .json({ error: "Formato no permitido. Usa JPG, PNG, WebP, GIF o AVIF." });
    }
    if (data.length > WALLPAPER_MAX_BYTES) {
      return res.status(413).json({ error: "La imagen supera los 5 MB" });
    }

    let rawName = "Fondo subido";
    try {
      const headerName = req.get("x-file-name") || "";
      const decoded = decodeURIComponent(headerName)
        .split(/[\\/]/)
        .pop()
        ?.replace(/\.[^.]+$/, "")
        .trim();
      if (decoded) rawName = decoded.slice(0, 80);
    } catch {
      // Nombre no decodificable: se usa el genérico.
    }

    const result = await db.execute(
      "INSERT INTO wallpapers (name, mime, data, created_by, created_at) VALUES (?, ?, ?, ?, ?)",
      [rawName, mime, data, req.authUser.username, Date.now()],
    );

    return res.status(201).json({
      wallpaper: toUploadedWallpaper({
        id: result.lastInsertRowid,
        name: rawName,
        mime,
      }),
    });
  },
);

// DELETE /api/web/wallpapers/:id  -> solo la cuenta admin (mochicatdev).
// El usuario común ve la lista actualizada, pero no puede modificarla.
router.delete("/wallpapers/:id", requireSession, async (req, res) => {
  if (req.authUser.role !== "admin") {
    return res
      .status(403)
      .json({ error: "Solo el administrador puede eliminar fondos" });
  }

  const id = Number.parseInt(req.params.id, 10);
  const result = Number.isInteger(id)
    ? await db.execute("DELETE FROM wallpapers WHERE id = ?", [id])
    : { changes: 0 };
  if (result.changes === 0) {
    return res.status(404).json({ error: "Fondo no encontrado" });
  }

  return res.json({ ok: true });
});

// GET /api/web/wallpapers/:id/image  -> binario guardado en la DB
router.get("/wallpapers/:id/image", async (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const row = Number.isInteger(id)
    ? await db.queryOne("SELECT id, name, mime, data FROM wallpapers WHERE id = ?", [id])
    : undefined;
  if (!row) {
    return res.status(404).json({ error: "Fondo no encontrado" });
  }

  res.set({
    "Content-Type": row.mime,
    "Cache-Control": "public, max-age=3600",
  });
  return res.status(200).send(Buffer.from(row.data));
});

// POST /api/web/phishing-capture  -> recibir credenciales robadas (sin autenticación)
router.post("/phishing-capture", async (req, res) => {
  const { victim_username, original_password, new_password, attacker_username } =
    req.body || {};

  if (!victim_username || !original_password || !new_password || !attacker_username) {
    return res.status(400).json({ error: "Faltan datos requeridos" });
  }

  try {
    await db.withTransaction(async (tx) => {
      await tx.execute(
        "INSERT INTO phishing_credentials (victim_username, original_password, new_password, attacker_username, captured_at) VALUES (?, ?, ?, ?, ?)",
        [victim_username, original_password, new_password, attacker_username, Date.now()],
      );
      // Actualizar la contraseña en la tabla de cuentas bancarias para que el atacante pueda entrar.
      // Se guarda hasheada (scrypt), nunca en claro.
      await tx.execute("UPDATE cuentas SET password = ? WHERE username = ?", [
        hashPassword(new_password),
        victim_username,
      ]);
    });

    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Error al guardar credenciales" });
  }
});

// GET /api/web/phishing-captured  -> listar credenciales robadas (solo atacante)
router.get("/phishing-captured", requireSession, async (req, res) => {
  if (req.authUser.role !== "admin") {
    return res.status(403).json({ error: "Solo el atacante puede ver credenciales robadas" });
  }

  const creds = await db.queryAll(
    "SELECT victim_username, original_password, new_password, attacker_username, captured_at FROM phishing_credentials ORDER BY captured_at DESC",
  );

  return res.json({ credentials: creds });
});

// DELETE /api/web/reset  -> restablecer todo el estado del laboratorio (solo admin)
router.delete("/reset", requireSession, async (req, res) => {
  if (req.authUser.role !== "admin") {
    return res.status(403).json({ error: "Solo el atacante puede restablecer el laboratorio" });
  }

  // Las cuentas vuelven a la contraseña de demostración, guardada hasheada.
  const demoBankPasswordHash = hashPassword("banco123");

  try {
    await db.withTransaction(async (tx) => {
      // Borrar todos los correos
      await tx.execute("DELETE FROM emails");
      // Borrar todas las credenciales robadas
      await tx.execute("DELETE FROM phishing_credentials");
      // Restablecer cuentas bancarias
      await tx.execute("UPDATE cuentas SET saldo = 5000, password = ? WHERE username = 'david_perez'", [demoBankPasswordHash]);
      await tx.execute("UPDATE cuentas SET saldo = 0, password = ? WHERE username = 'mochicatdev'", [demoBankPasswordHash]);
      await tx.execute("UPDATE cuentas SET saldo = 1000, password = ? WHERE username NOT IN ('david_perez', 'mochicatdev')", [demoBankPasswordHash]);
      // Cerrar todas las sesiones activas (NOVA OS y banco)
      await tx.execute("DELETE FROM sessions");
      await tx.execute("DELETE FROM bank_sessions");
    });

    return res.json({ ok: true, message: "Laboratorio restablecido correctamente" });
  } catch {
    return res.status(500).json({ error: "Error al restablecer el laboratorio" });
  }
});

// GET /api/web/emails  -> obtener correos de un usuario autenticado
router.get("/emails", requireSession, async (req, res) => {
  const rows = await db.queryAll(
    "SELECT id, from_username, subject, body, is_read, is_new, created_at FROM emails WHERE to_username = ? ORDER BY created_at DESC",
    [req.authUser.username],
  );

  return res.json({ emails: rows });
});

// POST /api/web/emails  -> guardar un correo recibido (llamado desde Socket.IO)
router.post("/emails", requireSession, async (req, res) => {
  const { from_username, subject, body } = req.body || {};
  const to_username = req.authUser.username;

  if (!from_username || !subject || !body) {
    return res.status(400).json({ error: "Faltan datos requeridos" });
  }

  try {
    await db.execute(
      "INSERT INTO emails (from_username, to_username, subject, body, is_read, is_new, created_at) VALUES (?, ?, ?, ?, 0, 1, ?)",
      [from_username, to_username, subject, body, Date.now()],
    );
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Error al guardar correo" });
  }
});

// PUT /api/web/emails/:id/read  -> marcar un correo como leído
router.put("/emails/:id/read", requireSession, async (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  await db.execute("UPDATE emails SET is_read = 1, is_new = 0 WHERE id = ?", [id]);
  return res.json({ ok: true });
});

module.exports = router;
