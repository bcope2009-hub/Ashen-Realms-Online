// Ashen Realms relay server. No dependencies: only Node's built-in modules (Node 18 or newer).
// It does not run the game. It only passes players' positions and chat messages between browsers.
const http = require("http");
const crypto = require("crypto");

const PORT = process.env.PORT || 8787;
const MAX_PER_ROOM = 100;
const MAX_MSG = 8192;
const GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
const rooms = new Map(); // room name -> Map(id -> client)
const parties = new Map(); let nextParty = 1;
// Each "domain" (the open world, or one party's dungeon run) has a host: the player whose browser runs its monsters.
let nextId = 1;

const server = http.createServer((req, res) => {
  res.writeHead(200, { "content-type": "text/plain", "access-control-allow-origin": "*" });
  let n = 0; for (const r of rooms.values()) n += r.size;
  res.end("Ashen Realms server is running. Players online: " + n + "\n");
});

// ---------- minimal WebSocket (RFC 6455) ----------
function frame(opcode, payload) {
  const len = payload.length; let head;
  if (len < 126) head = Buffer.from([0x80 | opcode, len]);
  else if (len < 65536) { head = Buffer.alloc(4); head[0] = 0x80 | opcode; head[1] = 126; head.writeUInt16BE(len, 2); }
  else { head = Buffer.alloc(10); head[0] = 0x80 | opcode; head[1] = 127; head.writeBigUInt64BE(BigInt(len), 2); }
  return Buffer.concat([head, payload]);
}
function send(c, obj) { if (c.open) { try { c.sock.write(frame(1, Buffer.from(JSON.stringify(obj)))); } catch (e) {} } }
function closeClient(c, code) {
  if (!c.open) return; c.open = false; c.gf = null; { const rm = rooms.get(c.room); if (rm) { leaveParty(c, rm); endTrade(c, rm, "The other player left."); } }
  try { const b = Buffer.alloc(2); b.writeUInt16BE(code || 1000); c.sock.write(frame(8, b)); c.sock.end(); } catch (e) {}
  const room = rooms.get(c.room); if (room) { room.delete(c.id); for (const o of room.values()) send(o, { t: "left", id: c.id }); if (!room.size) rooms.delete(c.room); else elect(c.room); }
}

server.on("upgrade", (req, sock) => {
  const key = req.headers["sec-websocket-key"];
  if (!key || (req.headers.upgrade || "").toLowerCase() !== "websocket") { sock.destroy(); return; }
  const url = new URL(req.url, "http://x"); const name = (url.searchParams.get("room") || "main").replace(/[^a-z0-9_-]/gi, "").slice(0, 32) || "main";
  let room = rooms.get(name); if (!room) { room = new Map(); rooms.set(name, room); }
  if (room.size >= MAX_PER_ROOM) { sock.write("HTTP/1.1 503 Full\r\n\r\n"); sock.destroy(); return; }
  const accept = crypto.createHash("sha1").update(key + GUID).digest("base64");
  sock.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + accept + "\r\n\r\n");
  sock.setNoDelay(true);
  const n = nextId++; const c = { n, id: "p" + n, sock, room: name, open: true, pres: {}, buf: Buffer.alloc(0), frag: [], tokens: 150, alive: true, chatT: 0, party: null, inv: new Map(), host: null, gf: null, trade: null, treq: new Map() };
  room.set(c.id, c);
  send(c, { t: "hello", id: c.id, host: null, peers: [...room.values()].filter(o => o !== c && o.pres.a).map(o => ({ id: o.id, p: o.pres })) });
  sock.on("data", d => { c.buf = Buffer.concat([c.buf, d]); if (c.buf.length > MAX_MSG * 4) return closeClient(c, 1009); parse(c); });
  sock.on("close", () => closeClient(c)); sock.on("error", () => closeClient(c));
});

// The host is the lowest-numbered player who is out in the world (not in a dungeon). If they leave, the next takes over.
// ---------- parties (up to 5 players; the leader invites and removes) ----------
const note = (c, m) => send(c, { t: "note", m });
function partyState(room, p) { return { t: "party", leader: p.leader, members: [...p.members].map(id => { const o = room.get(id); return { id, n: o ? o.pres.n || "Player" : "Player", c: o ? o.pres.c || "" : "", l: o ? o.pres.l || 1 : 1 }; }) }; }
function sendParty(room, p) { const st = partyState(room, p); for (const id of p.members) { const o = room.get(id); if (o) send(o, st); } }
function leaveParty(c, room) {
  const p = parties.get(c.party); if (!p) { c.party = null; return; }
  p.members.delete(c.id); c.party = null; send(c, { t: "party", members: null });
  if (p.members.size < 2) { for (const id of p.members) { const o = room.get(id); if (o) { o.party = null; send(o, { t: "party", members: null }); note(o, "Your party has disbanded."); } } parties.delete(p.id); }
  else { if (p.leader === c.id) p.leader = [...p.members][0]; sendParty(room, p); }
}
function partyOp(c, room, m) {
  const op = m.op, me = c.pres.n || "Someone";
  if (op === "invite") {
    const o = room.get(String(m.to)); if (!o || o === c || !o.open) return;
    const p = parties.get(c.party);
    if (o.party) return note(c, (o.pres.n || "That player") + " is already in a party.");
    if (p && p.leader !== c.id) return note(c, "Only the party leader can invite players.");
    if (p && p.members.size >= 5) return note(c, "Your party is full.");
    o.inv.set(c.id, Date.now() + 60000); send(o, { t: "pinv", from: c.id, n: me }); note(c, "Invite sent to " + (o.pres.n || "player") + ".");
  } else if (op === "accept") {
    const key = String(m.to), exp = c.inv.get(key); c.inv.delete(key); const l = room.get(key);
    if (!exp || exp < Date.now() || !l || !l.open) return note(c, "That invite has expired.");
    if (c.party) return;
    let p = parties.get(l.party);
    if (!p) { p = { id: nextParty++, leader: l.id, members: new Set([l.id]) }; parties.set(p.id, p); l.party = p.id; }
    if (p.members.size >= 5) return note(c, "That party is full.");
    p.members.add(c.id); c.party = p.id; sendParty(room, p);
  } else if (op === "decline") {
    const key = String(m.to); c.inv.delete(key); const l = room.get(key); if (l) note(l, me + " declined your invite.");
  } else if (op === "enter") {
    const p = parties.get(c.party); if (!p || p.leader !== c.id) return;
    const dg = m.dg === "library" ? "library" : "cellars", diff = ["normal", "heroic", "mythic"].includes(m.diff) ? m.diff : "normal", z = str(m.z, 24).replace(/[^a-z0-9-]/gi, ""); if (!z) return;
    for (const id of p.members) { if (id === c.id) continue; const o = room.get(id); if (o) send(o, { t: "pdg", from: c.id, n: me, dg, diff, z }); }
  } else if (op === "leave") { leaveParty(c, room); }
  else if (op === "kick") {
    const p = parties.get(c.party); if (!p || p.leader !== c.id) return; const o = room.get(String(m.to)); if (!o || o === c || o.party !== p.id) return;
    leaveParty(o, room); note(o, "You were removed from the party.");
  }
}

// ---------- player trading (two players offer items and gold; both must accept the same offer) ----------
const cleanOffer = m => {
  const g = Math.max(0, Math.min(1e9, Math.floor(+m.g) || 0)); const items = [];
  if (Array.isArray(m.items)) for (const it of m.items.slice(0, 6)) { if (it && typeof it === "object") { const j = JSON.stringify(it); if (j.length <= 1600) items.push(JSON.parse(j)); } }
  return { g, items };
};
function endTrade(c, room, why) {
  const t = c.trade; if (!t) return; c.trade = null;
  const o = room.get(t.a === c.id ? t.b : t.a); if (o && o.trade === t) { o.trade = null; send(o, { t: "tend", why: why || "Trade cancelled." }); }
}
function tradeSend(room, t) {
  for (const id of [t.a, t.b]) { const o = room.get(id); if (!o) continue; const oth = id === t.a ? t.b : t.a; send(o, { t: "tstate", g: t.off[oth].g, items: t.off[oth].items, me: !!t.ok[id], them: !!t.ok[oth] }); }
}
function tradeOp(c, room, m) {
  const op = m.op, me = c.pres.n || "Someone";
  if (op === "req") {
    const o = room.get(String(m.to)); if (!o || o === c || !o.open) return;
    if (c.trade || o.trade) return note(c, c.trade ? "Finish your current trade first." : (o.pres.n || "That player") + " is busy trading.");
    o.treq.set(c.id, Date.now() + 60000); send(o, { t: "treq", from: c.id, n: me }); note(c, "Trade request sent to " + (o.pres.n || "player") + ".");
  } else if (op === "accept") {
    const key = String(m.to), exp = c.treq.get(key); c.treq.delete(key); const o = room.get(key);
    if (!exp || exp < Date.now() || !o || !o.open || c.trade || o.trade) return note(c, "That trade request has expired.");
    const t = { a: o.id, b: c.id, off: { [o.id]: { g: 0, items: [] }, [c.id]: { g: 0, items: [] } }, ok: {} }; o.trade = t; c.trade = t;
    send(o, { t: "tstart", with: c.id, n: c.pres.n || "Player" }); send(c, { t: "tstart", with: o.id, n: o.pres.n || "Player" });
  } else if (op === "decline") {
    const o = room.get(String(m.to)); c.treq.delete(String(m.to)); if (o) note(o, me + " declined your trade.");
  } else if (op === "offer") {
    const t = c.trade; if (!t) return; t.off[c.id] = cleanOffer(m); t.ok = {}; tradeSend(room, t);
  } else if (op === "ok") {
    const t = c.trade; if (!t) return; t.ok[c.id] = m.v === false ? false : true;
    if (t.ok[t.a] && t.ok[t.b]) {
      const A = room.get(t.a), B = room.get(t.b); c.trade = null; const o = t.a === c.id ? B : A; if (o) o.trade = null;
      if (A) send(A, { t: "tdone", g: t.off[t.b].g, items: t.off[t.b].items }); if (B) send(B, { t: "tdone", g: t.off[t.a].g, items: t.off[t.a].items });
    } else tradeSend(room, t);
  } else if (op === "cancel") { endTrade(c, room, me + " cancelled the trade."); send(c, { t: "tend", why: "Trade cancelled." }); }
}

// ---------- group finder (queue for a dungeon; players are matched into a party) ----------
const GF_WAIT = +process.env.GF_WAIT || 30000;
function gfOp(c, room, m) {
  if (m.op === "leave") { c.gf = null; send(c, { t: "gfs", q: 0 }); return; }
  if (m.op !== "join") return;
  if (c.party) return note(c, "Leave your party before using the Group Finder.");
  const role = ["tank", "healer", "dps"].includes(m.role) ? m.role : "dps";
  const dg = m.dg === "library" ? "library" : "cellars", diff = ["normal", "heroic", "mythic"].includes(m.diff) ? m.diff : "normal";
  c.gf = { role, dg, diff, since: Date.now() }; send(c, { t: "gfs", q: 1, n: 1, w: 0 });
}
function gfTick() {
  const now = Date.now();
  for (const [name, room] of rooms) {
    const buckets = new Map();
    for (const c of room.values()) { if (!c.gf) continue; if (c.party || !c.open) { c.gf = null; send(c, { t: "gfs", q: 0 }); continue; } const k = c.gf.dg + "|" + c.gf.diff; if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(c); }
    for (const list of buckets.values()) {
      list.sort((x, y) => x.gf.since - y.gf.since);
      while (list.length >= 2 && (list.length >= 5 || now - list[0].gf.since >= GF_WAIT)) {
        const pick = []; const take = c => { if (c && !pick.includes(c) && pick.length < 5) pick.push(c); };
        take(list.find(c => c.gf.role === "tank")); take(list.find(c => c.gf.role === "healer")); for (const c of list) take(c);
        for (const c of pick) list.splice(list.indexOf(c), 1);
        const lead = pick.find(c => c.gf.role === "tank") || pick[0];
        const p = { id: nextParty++, leader: lead.id, members: new Set(pick.map(c => c.id)) }; parties.set(p.id, p);
        for (const c of pick) c.party = p.id; sendParty(room, p);
        for (const c of pick) { send(c, { t: "gfound", dg: c.gf.dg, diff: c.gf.diff, role: c.gf.role, lead: c === lead }); c.gf = null; send(c, { t: "gfs", q: 0 }); }
      }
      for (const c of list) send(c, { t: "gfs", q: 1, n: list.length, w: Math.floor((now - c.gf.since) / 1000) });
    }
  }
}
setInterval(gfTick, 2000);
// The domain a player is in: the open world, or one party's dungeon run (dungeons you enter alone have no host).
const dom = c => c.pres.a === "world" ? "world" : (c.pres.a === "dg" && c.pres.z ? "dg:" + c.pres.z : null);
// The host of a domain is the run's owner if present, otherwise the lowest-numbered player there. If they leave, the next takes over.
function elect(name) {
  const room = rooms.get(name); if (!room) return;
  const best = new Map();
  for (const c of room.values()) { if (!c.open) continue; const d = dom(c); if (!d) continue; const b = best.get(d); const better = !b || (c.pres.o === 1 && b.pres.o !== 1) || ((c.pres.o === 1) === (b.pres.o === 1) && c.n < b.n); if (better) best.set(d, c); }
  for (const c of room.values()) { const d = c.open ? dom(c) : null, h = d ? best.get(d).id : null; if (c.host !== h) { c.host = h; send(c, { t: "host", id: h }); } }
}
function parse(c) {
  for (;;) {
    const b = c.buf; if (b.length < 2) return;
    const fin = !!(b[0] & 0x80), op = b[0] & 15, masked = !!(b[1] & 0x80); let len = b[1] & 127, off = 2;
    if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4; }
    else if (len === 127) { if (b.length < 10) return; const l = b.readBigUInt64BE(2); if (l > BigInt(MAX_MSG)) return closeClient(c, 1009); len = Number(l); off = 10; }
    if (len > MAX_MSG) return closeClient(c, 1009);
    if (!masked) return closeClient(c, 1002);
    if (b.length < off + 4 + len) return;
    const mask = b.subarray(off, off + 4), data = Buffer.from(b.subarray(off + 4, off + 4 + len));
    for (let i = 0; i < len; i++) data[i] ^= mask[i & 3];
    c.buf = b.subarray(off + 4 + len);
    if (op === 8) return closeClient(c);
    if (op === 9) { try { c.sock.write(frame(10, data)); } catch (e) {} continue; }
    if (op === 10) { c.alive = true; continue; }
    if (op === 0 || op === 1) { c.frag.push(data); if (!fin) continue; const msg = Buffer.concat(c.frag).toString("utf8"); c.frag = []; if (msg.length <= MAX_MSG) handle(c, msg); }
  }
}

// ---------- game messages ----------
const num = (v, lo, hi) => { v = +v; return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0; };
const str = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, "").slice(0, n);
const APP_KEYS = ["skin", "hair", "hairColor", "beard", "mark", "eyes", "outfit", "helm"];
function cleanPresence(p) {
  const o = {};
  if (p.a === null) o.a = null;
  else if (p.a === "world" || p.a === "inn" || p.a === "dg") o.a = p.a;
  if ("n" in p) o.n = str(p.n, 16);
  if ("c" in p) o.c = str(p.c, 12);
  if ("l" in p) o.l = num(p.l, 1, 60) | 0;
  if ("i" in p) o.i = num(p.i, 0, 400);
  if ("j" in p) o.j = num(p.j, 0, 200);
  if ("f" in p) o.f = p.f === -1 ? -1 : 1;
  if ("d" in p) o.d = p.d ? 1 : 0;
  if ("z" in p) o.z = p.z === null ? null : str(p.z, 24).replace(/[^a-z0-9-]/gi, "");
  if ("o" in p) o.o = p.o ? 1 : 0;
  if ("h" in p) o.h = num(p.h, 0, 100) | 0;
  if (p.app && typeof p.app === "object") { o.app = {}; for (const k of APP_KEYS) o.app[k] = num(p.app[k], 0, 9) | 0; }
  return o;
}
function handle(c, text) {
  c.tokens -= 1; if (c.tokens < 0) return; // too fast: drop
  let m; try { m = JSON.parse(text); } catch (e) { return; }
  if (!m || typeof m !== "object") return;
  const room = rooms.get(c.room); if (!room) return;
  if (m.t === "party") { partyOp(c, room, m); return; }
  if (m.t === "trade") { tradeOp(c, room, m); return; }
  if (m.t === "gf") { gfOp(c, room, m); return; }
  if (m.t === "pres" && m.p && typeof m.p === "object") {
    const clean = cleanPresence(m.p);
    const before = c.pres.a + "|" + c.pres.z + "|" + c.pres.o;
    for (const k in clean) { if (clean[k] === null) delete c.pres[k]; else c.pres[k] = clean[k]; }
    for (const o of room.values()) if (o !== c) send(o, { t: "pres", id: c.id, p: c.pres });
    if (before !== c.pres.a + "|" + c.pres.z + "|" + c.pres.o) elect(c.room);
  } else if (m.t === "ev" && m.topic === "chat" && m.d && typeof m.d === "object") {
    const now = Date.now(); if (now - c.chatT < 400) return; c.chatT = now;
    const t = str(m.d.t, 120).trim(); if (!t) return;
    const d = { n: str(m.d.n, 16), t };
    for (const o of room.values()) send(o, { t: "ev", id: c.id, topic: "chat", d });
  } else if (m.t === "ev" && m.d && typeof m.d === "object") {
    if (m.topic === "pchat") {
      const p = parties.get(c.party), now = Date.now(); if (!p || now - c.chatT < 400) return; c.chatT = now;
      const t = str(m.d.t, 120).trim(); if (!t) return;
      for (const id of p.members) { const o = room.get(id); if (o) send(o, { t: "ev", id: c.id, topic: "pchat", d: { n: str(m.d.n, 16), t } }); }
      return;
    }
    const isHost = !!c.host && c.host === c.id, d = dom(c);
    if ((m.topic === "es" || m.topic === "ed" || m.topic === "kill" || m.topic === "bfx") && isHost) { for (const o of room.values()) if (o !== c && dom(o) === d) send(o, { t: "ev", id: c.id, topic: m.topic, d: m.d }); }
    else if (m.topic === "dmg" && c.host && !isHost) { const h = room.get(c.host); if (h) send(h, { t: "ev", id: c.id, topic: "dmg", d: m.d }); }
    else if (m.topic === "hit" && isHost) { const o = room.get(String(m.d.to)); if (o && dom(o) === d) send(o, { t: "ev", id: c.id, topic: "hit", d: m.d }); }
  }
}

setInterval(() => { for (const room of rooms.values()) for (const c of room.values()) c.tokens = Math.min(150, c.tokens + 100); }, 1000);
setInterval(() => { for (const room of rooms.values()) for (const c of [...room.values()]) { if (!c.alive) { try { c.sock.destroy(); } catch (e) {} closeClient(c); continue; } c.alive = false; try { c.sock.write(frame(9, Buffer.alloc(0))); } catch (e) {} } }, 30000);

server.listen(PORT, () => console.log("Ashen Realms server listening on port " + PORT));
