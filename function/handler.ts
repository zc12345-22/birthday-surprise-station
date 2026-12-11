const SHARE_DAYS = 30;
const MAX_BODY = 8 * 1024 * 1024;
const ID_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
const SEG_IDS = new Set(["open", "pola", "film", "trip", "wish", "coupon", "kids", "cake", "gift"]);
const SEG_FILES = new Set([
  "s_open.html", "s_ideas.html", "s_film.html", "s_trip.html",
  "s_rail.html", "s_luck.html", "s_cake.html",
]);

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

function newId() {
  const buf = new Uint8Array(10);
  crypto.getRandomValues(buf);
  let s = "";
  for (const b of buf) s += ID_ALPHABET[b % ID_ALPHABET.length];
  return s;
}

async function readBody(request, max) {
  if (!request.body) return new Uint8Array(0);
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let off = 0;
  for (const c of chunks) { out.set(c, off); off += c.byteLength; }
  return out;
}

function validPayload(p) {
  if (!p || typeof p !== "object" || Array.isArray(p)) return false;
  if (p.v !== 1 || !Array.isArray(p.segs)) return false;
  if (p.segs.length < 1 || p.segs.length > 9) return false;
  return p.segs.every((s) => {
    if (!s || typeof s !== "object" || Array.isArray(s)) return false;
    if (!SEG_IDS.has(s.id) || !SEG_FILES.has(s.file)) return false;
    for (const k of ["tab", "name", "h", "en", "wp"]) {
      if (typeof s[k] !== "string" || s[k].length > 400) return false;
    }
    if (s.cfg !== undefined && (typeof s.cfg !== "object" || s.cfg === null || Array.isArray(s.cfg))) return false;
    return true;
  });
}

function routeOf(url) {
  const action = url.searchParams.get("action");
  if (action) return { name: action, id: url.searchParams.get("id") || "" };
  const path = url.pathname.replace(/\/+$/, "");
  const m = /\/sites\/([A-Za-z0-9]{6,16})$/.exec(path);
  if (m) return { name: "get", id: m[1] };
  if (/\/sites$/.test(path)) return { name: "create" };
  if (/\/ping$/.test(path)) return { name: "ping" };
  return { name: "" };
}

export function createHandler({ storage }) {
  return async function handler(request) {
    try {
      const url = new URL(request.url);
      const route = routeOf(url);

      if (route.name === "ping") {
        if (request.method !== "GET") return json(405, { error: "method" });
        return json(200, { ok: true });
      }

      if (route.name === "create") {
        if (request.method !== "POST") return json(405, { error: "method" });
        const ct = request.headers.get("content-type") || "";
        if (!/^application\/json\b/i.test(ct)) return json(415, { error: "type" });
        const bytes = await readBody(request, MAX_BODY);
        if (!bytes) return json(413, { error: "too_big" });
        let payload;
        try { payload = JSON.parse(new TextDecoder().decode(bytes)); }
        catch { return json(400, { error: "bad" }); }
        if (!validPayload(payload)) return json(400, { error: "bad" });

        const now = Date.now();
        const envelope = {
          v: 1,
          c: new Date(now).toISOString(),
          e: new Date(now + SHARE_DAYS * 864e5).toISOString(),
          d: { v: 1, segs: payload.segs },
        };
        const body = new TextEncoder().encode(JSON.stringify(envelope));
        for (let i = 0; i < 3; i++) {
          const id = newId();
          try {
            await storage.upload("shares/" + id + ".json", body, {
              contentType: "application/json; charset=utf-8",
              upsert: false,
            });
            return json(200, { id });
          } catch (e) {
            if (i === 2) throw e;
          }
        }
      }

      if (route.name === "get") {
        if (request.method !== "GET" && request.method !== "HEAD") return json(405, { error: "method" });
        const id = String(route.id || "");
        if (!/^[A-Za-z0-9]{6,16}$/.test(id)) return json(404, { error: "gone" });
        let res;
        try { res = await storage.download("shares/" + id + ".json"); }
        catch { return json(404, { error: "gone" }); }
        let envelope;
        try { envelope = JSON.parse(await res.text()); }
        catch { return json(404, { error: "gone" }); }
        const expires = Date.parse(envelope && envelope.e);
        if (!Number.isFinite(expires) || expires < Date.now()) return json(404, { error: "gone" });
        if (!envelope.d || envelope.d.v !== 1 || !Array.isArray(envelope.d.segs)) return json(404, { error: "gone" });
        if (request.method === "HEAD") {
          return new Response(null, { status: 200, headers: { "cache-control": "no-store" } });
        }
        return json(200, { segs: envelope.d.segs });
      }

      return json(404, { error: "not_found" });
    } catch {
      return json(500, { error: "server" });
    }
  };
}

export { SHARE_DAYS, MAX_BODY };
