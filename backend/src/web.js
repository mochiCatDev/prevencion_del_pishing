"use strict";

// Búsqueda web real para el navegador ficticio.
// El servidor solo llama a dominios fijos (DuckDuckGo y, de respaldo,
// la API de Wikipedia) con el texto del usuario como parámetro:
// nunca descarga URLs arbitrarias escritas por el cliente.

const express = require("express");

const router = express.Router();

const SEARCH_TIMEOUT_MS = 8000;
const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_RESULTS = 10;
const USER_AGENT =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

// Caché en memoria: evita repetir la misma búsqueda en la demo.
const cache = new Map();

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

module.exports = router;
