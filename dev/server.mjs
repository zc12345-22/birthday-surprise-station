import http from "node:http";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHandler } from "../function/handler.ts";
import { createFakeStorage } from "./fake-storage.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const PORT = Number(process.env.PORT || 4173);
const HOST = "127.0.0.1";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".wasm": "application/wasm",
};

const handler = createHandler({ storage: createFakeStorage() });

async function bodyOf(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks);
}

function toRequest(req, body) {
  const url = `http://${HOST}:${PORT}${req.url}`;
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (Array.isArray(v)) v.forEach((x) => headers.append(k, x));
    else if (v != null) headers.set(k, v);
  }
  const init = { method: req.method, headers };
  if (req.method !== "GET" && req.method !== "HEAD" && body.length) init.body = body;
  return new Request(url, init);
}

async function sendWebResponse(res, webRes) {
  res.writeHead(webRes.status, Object.fromEntries(webRes.headers.entries()));
  const buf = Buffer.from(await webRes.arrayBuffer());
  res.end(buf);
}

const server = http.createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, `http://${HOST}:${PORT}`).pathname);
    if (pathname === "/functions/v1/app" || pathname.startsWith("/functions/v1/app/")) {
      const body = req.method === "POST" ? await bodyOf(req) : Buffer.alloc(0);
      const webRes = await handler(toRequest(req, body));
      return await sendWebResponse(res, webRes);
    }

    let rel = pathname.replace(/^\/+/, "");
    if (!rel) rel = "index.html";
    const file = path.resolve(WEB, rel);
    if (!file.startsWith(WEB + path.sep) && file !== path.join(WEB, "index.html")) {
      res.writeHead(403).end("forbidden");
      return;
    }
    let st = await fsp.stat(file).catch(() => null);
    if (st && st.isDirectory()) {
      const idx = path.join(file, "index.html");
      st = await fsp.stat(idx).catch(() => null);
      if (st) return serveFile(res, idx, st.size);
    }
    if (!st) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("not found");
      return;
    }
    return serveFile(res, file, st.size);

    function serveFile(outres, full, size) {
      const ext = path.extname(full).toLowerCase();
      const headers = {
        "content-type": MIME[ext] || "application/octet-stream",
        "content-length": String(size),
        "cache-control": ext === ".html" ? "no-store" : "public, max-age=60",
        "x-content-type-options": "nosniff",
      };
      if (req.method === "HEAD") {
        outres.writeHead(200, headers).end();
        return;
      }
      outres.writeHead(200, headers);
      fs.createReadStream(full).pipe(outres);
    }
  } catch (e) {
    console.error(e);
    if (!res.headersSent) res.writeHead(500).end("server error");
  }
});

server.listen(PORT, HOST, () => {
  console.log(`dev server: http://${HOST}:${PORT}/  (static: ${WEB})`);
  console.log(`function:   http://${HOST}:${PORT}/functions/v1/app?action=ping`);
});
