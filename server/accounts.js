// Ashen Realms accounts: sign up, log in, and keep each player's heroes on the server.
// No dependencies. Heroes are stored in Supabase (a free hosted database) when SUPABASE_URL and SUPABASE_KEY are set,
// and otherwise in a JSON file on this server (fine for testing, but Render wipes it on every redeploy).
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

// Only the site address matters: drop quotes, spaces, and anything after the host such as /rest/v1.
const SB_URL = (() => { let u = (process.env.SUPABASE_URL || "").trim().replace(/^["']|["']$/g, ""); if (!u) return ""; if (!/^https?:\/\//.test(u)) u = "https://" + u; try { return new URL(u).origin; } catch (e) { return ""; } })();
const SB_KEY = (process.env.SUPABASE_KEY || "").trim().replace(/^["']|["']$/g, "");
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const TOKEN_DAYS = 30, MAX_BODY = 600 * 1024, MAX_SLOTS = 5;

// ---------- the signing secret (set TOKEN_SECRET on the host so logins survive restarts) ----------
let SECRET = process.env.TOKEN_SECRET || "";
if (!SECRET) { SECRET = crypto.randomBytes(32).toString("hex"); console.log("TOKEN_SECRET is not set: logins will end whenever this server restarts."); }

// ---------- storage ----------
const file = path.join(DATA_DIR, "accounts.json");
let mem = null;
function load() { if (mem) return mem; try { mem = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { mem = {}; } return mem; }
function flush() { try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(file + ".tmp", JSON.stringify(mem)); fs.renameSync(file + ".tmp", file); } catch (e) { console.log("could not save accounts file:", e.message); } }
async function sb(method, q, body, extra) {
  const r = await fetch(SB_URL + "/rest/v1/accounts" + q, { method, headers: Object.assign({ apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "content-type": "application/json" }, extra || {}), body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) { const t = await r.text().catch(() => ""); const err = new Error("database " + r.status + " " + t.slice(0, 200)); err.status = r.status; throw err; }
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const store = {
  async get(u) { if (SB_URL && SB_KEY) { const a = await sb("GET", "?username=eq." + encodeURIComponent(u) + "&select=username,pw,slots"); return a && a[0] || null; } return load()[u] || null; },
  async create(u, pw, slots) { if (SB_URL && SB_KEY) { try { await sb("POST", "", { username: u, pw, slots }, { Prefer: "return=minimal" }); return true; } catch (e) { if (e.status === 409) return false; throw e; } } const m = load(); if (m[u]) return false; m[u] = { username: u, pw, slots }; flush(); return true; },
  async setSlots(u, slots) { if (SB_URL && SB_KEY) { await sb("PATCH", "?username=eq." + encodeURIComponent(u), { slots, updated: new Date().toISOString() }, { Prefer: "return=minimal" }); return; } const m = load(); if (m[u]) { m[u].slots = slots; flush(); } },
};

// ---------- passwords and tokens ----------
const hashPw = (pw, salt) => new Promise((ok, no) => crypto.scrypt(pw, salt, 32, { N: 16384 }, (e, k) => e ? no(e) : ok(k.toString("hex"))));
async function makePw(pw) { const salt = crypto.randomBytes(16).toString("hex"); return salt + ":" + await hashPw(pw, salt); }
async function checkPw(pw, stored) { const [salt, h] = String(stored).split(":"); if (!salt || !h) return false; const a = Buffer.from(await hashPw(pw, salt), "hex"), b = Buffer.from(h, "hex"); return a.length === b.length && crypto.timingSafeEqual(a, b); }
const sign = s => crypto.createHmac("sha256", SECRET).update(s).digest("base64url");
function makeToken(u) { const p = u + "." + (Date.now() + TOKEN_DAYS * 864e5); return p + "." + sign(p); }
function readToken(t) { const parts = String(t || "").split("."); if (parts.length !== 3) return null; const p = parts[0] + "." + parts[1], s = sign(p); const a = Buffer.from(s), b = Buffer.from(parts[2]); if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null; return +parts[1] > Date.now() ? parts[0] : null; }

// ---------- checks ----------
const okUser = u => /^[a-z0-9_]{3,16}$/.test(u) && !u.startsWith("__");
const okPass = p => typeof p === "string" && p.length >= 6 && p.length <= 100;
function cleanSlots(s) {
  if (!Array.isArray(s)) return null; const out = [];
  for (let i = 0; i < MAX_SLOTS; i++) { const h = s[i]; out.push(h && typeof h === "object" && typeof h.cls === "string" && h.cls.length < 20 ? h : null); }
  const w = s[5] && typeof s[5] === "object" && s[5].ward; // account-wide wardrobe: { "family:slot": bitmask }
  if (w && typeof w === "object") { const o = {}; for (const k of Object.keys(w).slice(0, 40)) if (/^[a-z]{3,6}(:[a-z]{3,6})?$/.test(k)) o[k] = Math.max(0, Math.min(33554431, +w[k] | 0)); if (Object.keys(o).length) out.push({ ward: o }); }
  return out;
}
// ---------- 3D heroes: kept as one extra { d3: {Paladin:{...}, Mage:{...}, Rogue:{...}} } entry that the 2D endpoints never return ----------
const D3_CLASSES = ["Paladin", "Warrior", "Mage", "Priest", "Rogue", "Ranger", "Necromancer"];
// 3D heroes, up to 5, keyed by hero id: { name, cls, app, lv, xp, rpg, ts }. A null value deletes that hero.
function getD3(slots) { const e = Array.isArray(slots) && slots.find(x => x && typeof x === "object" && x.d3 && typeof x.d3 === "object"); return e ? e.d3 : null; }
function cleanD3(d) { if (!d || typeof d !== "object") return null; const o = {}; let n = 0;
  for (const k of Object.keys(d).slice(0, 12)) { if (!/^[A-Za-z0-9_]{1,24}$/.test(k)) continue; const h = d[k]; if (h === null) { o[k] = null; continue; } if (!h || typeof h !== "object" || !D3_CLASSES.includes(h.cls) || JSON.stringify(h).length > 60000 || ++n > 5) continue;
    const app = {}; if (h.app && typeof h.app === "object") for (const q of ["skin", "hair", "hairColor", "beard", "mark", "eyes", "outfit", "helm"]) app[q] = Math.max(0, Math.min(9, +h.app[q] | 0));
    o[k] = { name: String(h.name || "Hero").replace(/[^\p{L}\p{N} '\-]/gu, "").slice(0, 14) || "Hero", cls: h.cls, app, lv: Math.max(1, Math.min(10, +h.lv | 0 || 1)), xp: Math.max(0, +h.xp || 0), rpg: h.rpg && typeof h.rpg === "object" ? h.rpg : {}, ts: Math.max(0, +h.ts || 0) }; }
  return o; }
const tries = new Map(); // ip -> [count, resetAt]
function limited(ip) { const now = Date.now(); let t = tries.get(ip); if (!t || t[1] < now) { t = [0, now + 60000]; tries.set(ip, t); } return ++t[0] > 12; }
setInterval(() => { const now = Date.now(); for (const [k, v] of tries) if (v[1] < now) tries.delete(k); }, 60000).unref();

function json(res, code, obj) { res.writeHead(code, { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": "no-store" }); res.end(JSON.stringify(obj)); }
function body(req) { return new Promise((ok, no) => { let n = 0; const ch = []; req.on("data", d => { n += d.length; if (n > MAX_BODY) { no(new Error("too big")); req.destroy(); } else ch.push(d); }); req.on("end", () => { try { ok(JSON.parse(Buffer.concat(ch).toString() || "{}")); } catch (e) { no(new Error("bad json")); } }); req.on("error", no); }); }

// Returns true when the request was an /api request and has been answered.
function handleApi(req, res) {
  const url = new URL(req.url, "http://x"); if (!url.pathname.startsWith("/api/")) return false;
  if (req.method === "OPTIONS") { res.writeHead(204, { "access-control-allow-origin": "*", "access-control-allow-methods": "GET,POST,PUT,OPTIONS", "access-control-allow-headers": "content-type,authorization", "access-control-max-age": "86400" }); res.end(); return true; }
  (async () => {
    const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
    try {
      if (url.pathname === "/api/ping") return json(res, 200, { ok: true, accounts: true, db: SB_URL && SB_KEY ? "supabase" : "file" });
      if (req.method === "POST" && (url.pathname === "/api/register" || url.pathname === "/api/login")) {
        if (limited(ip)) return json(res, 429, { error: "Too many attempts. Wait a minute and try again." });
        const b = await body(req), u = String(b.user || "").trim().toLowerCase(), p = b.pass;
        if (url.pathname === "/api/register") {
          if (!okUser(u)) return json(res, 400, { error: "Usernames are 3 to 16 letters, numbers or underscores." });
          if (!okPass(p)) return json(res, 400, { error: "Passwords need at least 6 characters." });
          const slots = cleanSlots(b.slots) || [null, null, null, null, null];
          if (!await store.create(u, await makePw(p), slots)) return json(res, 409, { error: "That username is taken." });
          return json(res, 200, { token: makeToken(u), user: u, slots });
        }
        const a = u && typeof p === "string" ? await store.get(u) : null;
        if (!a || !await checkPw(p, a.pw)) return json(res, 401, { error: "Wrong username or password." });
        return json(res, 200, { token: makeToken(u), user: u, slots: cleanSlots(a.slots) || [null, null, null, null, null] });
      }
      const u = readToken((req.headers.authorization || "").replace(/^Bearer /, ""));
      if (!u) return json(res, 401, { error: "Please log in again." });
      if (url.pathname === "/api/slots" && req.method === "GET") { const a = await store.get(u); if (!a) return json(res, 401, { error: "Please log in again." }); return json(res, 200, { user: u, slots: cleanSlots(a.slots) || [null, null, null, null, null] }); }
      if (url.pathname === "/api/save3d" && req.method === "GET") { const a = await store.get(u); if (!a) return json(res, 401, { error: "Please log in again." }); return json(res, 200, { d3: getD3(a.slots) || {} }); }
      if (url.pathname === "/api/save3d" && req.method === "PUT") { const b = await body(req), n = cleanD3(b.d3); if (!n) return json(res, 400, { error: "Bad data." });
        const cur = await store.get(u); if (!cur) return json(res, 401, { error: "Please log in again." }); const old = Array.isArray(cur.slots) ? cur.slots : [], od = getD3(old) || {}, out = Object.assign({}, od);
        for (const k of Object.keys(n)) { if (n[k] === null) { delete out[k]; continue; } if (!od[k] || (n[k].ts || 0) >= (od[k].ts || 0)) out[k] = n[k]; } // the newer copy of each hero wins; null deletes
        if (Object.keys(out).length > 5) for (const k of Object.keys(out).slice(5)) delete out[k];
        await store.setSlots(u, old.filter(x => !(x && x.d3)).concat({ d3: out })); return json(res, 200, { ok: true, d3: out }); }
      if (url.pathname === "/api/slots" && req.method === "PUT") { const b = await body(req), s = cleanSlots(b.slots); if (!s) return json(res, 400, { error: "Bad data." });
        // never let an older copy of a hero (a stale tab or device) overwrite a newer one already saved
        let kept = 0; const cur = await store.get(u), old = cur && Array.isArray(cur.slots) ? cur.slots : [];
        const od3 = getD3(old); if (od3) s.push({ d3: od3 }); // 3D heroes live beside the 2D ones; the 2D game never sees them
        for (let i = 0; i < MAX_SLOTS; i++) { const a = old[i], n = s[i]; if (a && n && a.cls === n.cls && (a.ts || 0) > (n.ts || 0) + 500) { s[i] = a; kept++; } }
        await store.setSlots(u, s); return json(res, 200, { ok: true, kept }); }
      return json(res, 404, { error: "Not found." });
    } catch (e) { console.log("api error:", e.message); return json(res, e.message === "too big" ? 413 : 500, { error: e.message === "too big" ? "Too much data." : "Server problem. Try again in a moment." }); }
  })();
  return true;
}
module.exports = { handleApi, store };
