/**
 * Asher-Save — local web server & API endpoint
 * Wraps resolveMedia() from ./Asher-Save.js and serves the static frontend.
 *
 * Run: node server.js
 * Optional env: PORT=3000 HOST=0.0.0.0
 */

const http = require("node:http");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");
const os = require("node:os");

const { resolveMedia } = require("./Asher-Save.js");

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "0.0.0.0";
const MAX_BODY_BYTES = 16 * 1024;
const RESOLVE_TIMEOUT_MS = 30_000;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".map": "application/json; charset=utf-8",
};

const STATIC_ALLOWLIST = new Set([
  "index.html",
  "styles.css",
  "app.js",
  "favicon.svg",
]);
const ASSET_EXTENSIONS = new Set([".svg", ".png", ".jpg", ".jpeg", ".webp", ".ico", ".woff2"]);

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function setSecurityHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooLarge = false;
    const chunks = [];
    req.on("data", (chunk) => {
      if (tooLarge) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        tooLarge = true;
        chunks.length = 0;
        reject(Object.assign(new Error("Request terlalu besar."), { statusCode: 413 }));
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (tooLarge) return;
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(Object.assign(new Error("Format JSON tidak valid."), { statusCode: 400 }));
      }
    });
    req.on("error", reject);
  });
}

function validateUrl(raw) {
  const value = String(raw || "").trim();
  if (!value) {
    throw Object.assign(
      new Error("URL wajib diisi. Tempelkan link dari TikTok, Instagram, Facebook, atau X."),
      { statusCode: 400 }
    );
  }
  if (value.length > 2048) {
    throw Object.assign(new Error("URL terlalu panjang."), { statusCode: 400 });
  }
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw Object.assign(new Error("URL tidak valid. Pastikan dimulai dengan https://"), {
      statusCode: 400,
    });
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw Object.assign(new Error("Hanya URL http/https yang didukung."), { statusCode: 400 });
  }
  if (!parsed.hostname.includes(".")) {
    throw Object.assign(new Error("Domain URL tidak valid."), { statusCode: 400 });
  }
  return parsed.toString();
}

// Lightweight per-IP throttle to protect the upstream scraper.
const hits = new Map();
const WINDOW_MS = 60_000;
const MAX_HITS_PER_WINDOW = 25;

function throttle(ip) {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || now - entry.start > WINDOW_MS) {
    hits.set(ip, { start: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= MAX_HITS_PER_WINDOW;
}

function withTimeout(promise, ms) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(Object.assign(new Error("Permintaan ke endpoint Asher-Save timeout."), { statusCode: 504 })), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

async function handleResolve(req, res, urlParam) {
  const ip = req.socket.remoteAddress || "unknown";
  if (!throttle(ip)) {
    console.error("[Server] Resolve error:", err.message);
    return sendJson(res, 429, {
      status: false,
      error: "Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.",
    });
  }

  let url;
  try {
    url = validateUrl(urlParam);
  } catch (err) {
    return sendJson(res, err.statusCode || 400, { status: false, error: err.message });
  }

  try {
    const result = await withTimeout(resolveMedia(url), RESOLVE_TIMEOUT_MS);

console.log("[Server] Resolve result:", {
  status: result.status,
  formats: result.formats?.length || 0
});

return sendJson(res, 200, result);
  } catch (err) {
    const status = err.statusCode || 502;
    return sendJson(res, status, {
      status: false,
      error: err.message || "Gagal memproses media dari endpoint Asher-Save.",
    });
  }
}

async function serveStatic(req, res, pathname) {
  let requested;
  try {
    requested = pathname === "/" ? "index.html" : decodeURIComponent(pathname).replace(/^\/+/, "");
  } catch {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("400 Bad Request");
  }

  const isAllowed =
    STATIC_ALLOWLIST.has(requested) ||
    (requested.startsWith("assets/") && ASSET_EXTENSIONS.has(path.extname(requested).toLowerCase()));
  if (!isAllowed) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("404 Not Found");
  }

  const filePath = path.resolve(ROOT, requested);
  if (!filePath.startsWith(ROOT + path.sep)) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("404 Not Found");
  }

  try {
    const stat = await fsp.stat(filePath);
    if (!stat.isFile()) throw new Error("not a file");
    const data = await fsp.readFile(filePath);
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[path.extname(filePath)] || "application/octet-stream",
      "Content-Length": data.length,
      "Cache-Control": requested === "index.html" ? "no-cache" : "public, max-age=300",
    });
    res.end(req.method === "HEAD" ? undefined : data);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("404 Not Found — file belum dibuat.");
  }
}

const server = http.createServer(async (req, res) => {
  setSecurityHeaders(res);
  const parsed = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const { pathname } = parsed;

  if (pathname === "/api/health" && req.method === "GET") {
    return sendJson(res, 200, {
      status: true,
      service: "Asher-Save",
      endpoint: "/api/resolve",
      platforms: ["TikTok", "Instagram", "Facebook", "X"],
    });
  }

  if (pathname === "/api/resolve") {
    if (req.method === "POST") {
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        return sendJson(res, err.statusCode || 400, { status: false, error: err.message });
      }
      return handleResolve(req, res, body.url);
    }
    if (req.method === "GET") {
      return handleResolve(req, res, parsed.searchParams.get("url"));
    }
    return sendJson(res, 405, { status: false, error: "Method tidak didukung. Gunakan POST atau GET." });
  }

  if (pathname.startsWith("/api/")) {
    return sendJson(res, 404, { status: false, error: "Endpoint tidak ditemukan." });
  }

  if (req.method === "GET" || req.method === "HEAD") {
    return serveStatic(req, res, pathname);
  }
  res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Method Not Allowed");
});

server.listen(PORT, HOST, () => {
  const lan = Object.values(os.networkInterfaces())
    .flat()
    .filter((i) => i && i.family === "IPv4" && !i.internal)
    .map((i) => i.address);
  console.log(`\n  Asher-Save siap:`);
  console.log(`  Lokal   : http://localhost:${PORT}`);
  for (const ip of lan) console.log(`  Jaringan: http://${ip}:${PORT}`);
  console.log(`  Endpoint: POST /api/resolve  ->  Asher-Save.js resolveMedia()\n`);
});
