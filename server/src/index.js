/* Servidor de los espacios compartidos de Peso a Peso.
 *
 * Es un buzón: cada teléfono deja sus cambios cifrados y busca los de los demás.
 * La llave para leerlos viaja solo en el link de invitación y nunca llega acá.
 *
 *   POST   /v1/s/:id            deja cambios     { ops: ["base64", ...] } -> { last }
 *   GET    /v1/s/:id?after=N    trae cambios     -> { ops: [{ s, d }], last, more }
 *   DELETE /v1/s/:id            borra el espacio (dejar de compartir)
 *
 * Permiso: "Authorization: Bearer <token>". El token sale de la llave del espacio;
 * el primer teléfono que escribe en un espacio nuevo fija cuál es.
 */
const ORIGINS = [/^https:\/\/peso-a-peso\.github\.io$/, /^https?:\/\/localhost(:\d+)?$/, /^capacitor:\/\/localhost$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/];
const ID = /^[A-Za-z0-9_-]{16,43}$/;
const TOKEN = /^[0-9a-f]{64}$/;
const MAX_OPS = 100;            // cambios por envío
const MAX_OP = 300 * 1024;      // tamaño de un cambio cifrado
const MAX_BODY = 4 * 1024 * 1024;
const MAX_SPACE = 50 * 1024 * 1024;
const PAGE = 300;               // cambios por respuesta
const PAGE_BYTES = 3 * 1024 * 1024;

function cors(req) {
  const o = req.headers.get("Origin") || "";
  const h = { "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Max-Age": "86400", Vary: "Origin" };
  if (ORIGINS.some(r => r.test(o))) h["Access-Control-Allow-Origin"] = o;
  return h;
}
const json = (req, body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...cors(req) } });
const fail = (req, status, error) => json(req, { error }, status);

async function sha256(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}
function sameHex(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
    const url = new URL(req.url);
    if (url.pathname === "/v1/health") return json(req, { ok: true });
    const m = /^\/v1\/s\/([^/]+)$/.exec(url.pathname);
    if (!m || !ID.test(m[1])) return fail(req, 404, "not_found");
    const id = m[1];
    const tok = (/^Bearer (.+)$/.exec(req.headers.get("Authorization") || "") || [])[1] || "";
    if (!TOKEN.test(tok)) return fail(req, 401, "no_token");
    const hash = await sha256(tok);
    const now = Date.now();
    const space = await env.DB.prepare("SELECT token, bytes FROM spaces WHERE id = ?").bind(id).first();
    if (space && !sameHex(space.token, hash)) return fail(req, 403, "bad_token");

    if (req.method === "GET") {
      if (!space) return fail(req, 404, "no_space");
      const after = Math.max(0, parseInt(url.searchParams.get("after") || "0", 10) || 0);
      const { results } = await env.DB.prepare("SELECT seq, data FROM ops WHERE space = ? AND seq > ? ORDER BY seq LIMIT ?").bind(id, after, PAGE + 1).all();
      const ops = []; let size = 0;
      for (const r of results.slice(0, PAGE)) { if (ops.length && size + r.data.length > PAGE_BYTES) break; ops.push({ s: r.seq, d: r.data }); size += r.data.length; }
      const more = ops.length < results.length;
      const last = ops.length ? ops[ops.length - 1].s : after;
      await env.DB.prepare("UPDATE spaces SET seen = ? WHERE id = ?").bind(now, id).run();
      return json(req, { ops, last, more });
    }

    if (req.method === "POST") {
      const len = +(req.headers.get("Content-Length") || 0);
      if (len > MAX_BODY) return fail(req, 413, "too_big");
      let body;
      try { const txt = await req.text(); if (txt.length > MAX_BODY) return fail(req, 413, "too_big"); body = JSON.parse(txt); } catch { return fail(req, 400, "bad_json"); }
      const ops = body && Array.isArray(body.ops) ? body.ops : null;
      if (!ops || !ops.length || ops.length > MAX_OPS || !ops.every(o => typeof o === "string" && o.length > 0 && o.length <= MAX_OP && /^[A-Za-z0-9+/=]+$/.test(o))) return fail(req, 400, "bad_ops");
      const bytes = ops.reduce((n, o) => n + o.length, 0);
      if ((space ? space.bytes : 0) + bytes > MAX_SPACE) return fail(req, 507, "space_full");
      const st = [];
      if (!space) st.push(env.DB.prepare("INSERT INTO spaces (id, token, bytes, created, seen) VALUES (?, ?, 0, ?, ?) ON CONFLICT(id) DO NOTHING").bind(id, hash, now, now));
      for (const o of ops) st.push(env.DB.prepare("INSERT INTO ops (space, data, at) SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM spaces WHERE id = ? AND token = ?)").bind(id, o, now, id, hash));
      st.push(env.DB.prepare("UPDATE spaces SET bytes = bytes + ?, seen = ? WHERE id = ? AND token = ?").bind(bytes, now, id, hash));
      st.push(env.DB.prepare("SELECT max(seq) AS last FROM ops WHERE space = ?").bind(id));
      const res = await env.DB.batch(st);
      // Si otro teléfono creó el mismo espacio con otro permiso justo antes, no se guardó nada
      if (!res[res.length - 2].meta.changes) return fail(req, 403, "bad_token");
      return json(req, { last: res[res.length - 1].results[0].last || 0 });
    }

    if (req.method === "DELETE") {
      if (!space) return json(req, { ok: true });
      await env.DB.batch([env.DB.prepare("DELETE FROM ops WHERE space = ?").bind(id), env.DB.prepare("DELETE FROM spaces WHERE id = ?").bind(id)]);
      return json(req, { ok: true });
    }
    return fail(req, 405, "method");
  },
};
