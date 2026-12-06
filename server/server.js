// Ashen Realms relay server. No dependencies: only Node's built-in modules (Node 18 or newer).
// It does not run the game. It only passes players' positions and chat messages between browsers.
const http = require("http");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 8787;
const MAX_PER_ROOM = 100;
const MAX_MSG = 8192;
const GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
const rooms = new Map(); // room name -> Map(id -> client)
const parties = new Map(); let nextParty = 1;
// Each "domain" (the open world, or one party's dungeon run) has a host: the player whose browser runs its monsters.
let nextId = 1;

const { handleApi, store: acctStore } = require("./accounts");
// The server runs the open-world monsters itself (set WORLD_SIM=0 to go back to a player acting as host).
const WORLD_SIM = process.env.WORLD_SIM !== "0";
const worldsim = require("./worldsim");
const sims = new Map(); // room name -> world simulation
function simFor(name) {
  let s = sims.get(name); if (s) return s;
  const R = () => rooms.get(name) || new Map(), inWorld = () => [...R().values()].filter(c => c.open && c.pres.a === "world");
  const out = (c, topic, d) => send(c, { t: "ev", id: "srv", topic, d });
  s = worldsim.create({
    players: () => inWorld().filter(c => isFinite(+c.pres.i) && isFinite(+c.pres.j)).map(c => { const p = worldsim.toScreen(+c.pres.i, +c.pres.j); return { id: c.id, x: p.x, y: p.y, dead: !!c.pres.d, tk: !!c.pres.tk }; }).filter(v => !v.dead),
    sendTo: (id, topic, d) => { const c = R().get(id); if (c) out(c, topic, d); },
    sendAll: (topic, d) => { for (const c of inWorld()) out(c, topic, d); }
  });
  sims.set(name, s); return s;
}
let lastSim = Date.now();
setInterval(() => { const now = Date.now(), dt = Math.min(.25, (now - lastSim) / 1000); lastSim = now; for (const [name, s] of sims) { if (!rooms.has(name)) { sims.delete(name); continue; } try { s.tick(dt); } catch (e) { console.error("world sim", e); } } }, 50);
const server = http.createServer((req, res) => {
  if (handleApi(req, res)) return;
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
  if (!c.open) return; c.open = false; c.gf = null; { const gk = c.gk; c.gk = null; if (gk) setImmediate(() => gPush(gk)); } { const rm = rooms.get(c.room); if (rm) { leaveParty(c, rm); endTrade(c, rm, "The other player left."); endDuel(c, rm, null, (c.pres.n || "Your opponent") + " disconnected."); } }
  try { const b = Buffer.alloc(2); b.writeUInt16BE(code || 1000); c.sock.write(frame(8, b)); c.sock.end(); } catch (e) {}
  const room = rooms.get(c.room); if (room) { room.delete(c.id); for (const o of room.values()) send(o, { t: "left", id: c.id }); if (!room.size) { rooms.delete(c.room); sims.delete(c.room); } else elect(c.room); }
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
  const n = nextId++; const c = { n, id: "p" + n, sock, room: name, open: true, pres: {}, buf: Buffer.alloc(0), frag: [], tokens: 150, alive: true, chatT: 0, party: null, inv: new Map(), host: null, gf: null, trade: null, treq: new Map(), gk: null, gm: null, gpk: null, ginv: new Map() };
  room.set(c.id, c); c.dreq = new Map(); c.duel = null; c.dw = null;
  send(c, { t: "hello", id: c.id, host: null, peers: [...room.values()].filter(o => o !== c && o.pres.a).map(o => ({ id: o.id, p: o.pres })) });
  sock.on("data", d => { c.buf = Buffer.concat([c.buf, d]); if (c.buf.length > MAX_MSG * 4) return closeClient(c, 1009); parse(c); });
  sock.on("close", () => closeClient(c)); sock.on("error", () => closeClient(c));
});

// (Room "3d" is the 3D client: its monsters run on a player's machine, so it never gets the server-side 2D world sim.)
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
    if (p && p.members.size >= 10) return note(c, "Your party is full.");
    o.inv.set(c.id, Date.now() + 60000); send(o, { t: "pinv", from: c.id, n: me }); note(c, "Invite sent to " + (o.pres.n || "player") + ".");
  } else if (op === "accept") {
    const key = String(m.to), exp = c.inv.get(key); c.inv.delete(key); const l = room.get(key);
    if (!exp || exp < Date.now() || !l || !l.open) return note(c, "That invite has expired.");
    if (c.party) return;
    let p = parties.get(l.party);
    if (!p) { p = { id: nextParty++, leader: l.id, members: new Set([l.id]) }; parties.set(p.id, p); l.party = p.id; }
    if (p.members.size >= 10) return note(c, "That party is full.");
    p.members.add(c.id); c.party = p.id; sendParty(room, p);
  } else if (op === "decline") {
    const key = String(m.to); c.inv.delete(key); const l = room.get(key); if (l) note(l, me + " declined your invite.");
  } else if (op === "enter") {
    const p = parties.get(c.party); if (!p || p.leader !== c.id) return;
    const dg = (["library", "oath", "granary", "undercroft", "cathedral", "maw"].includes(m.dg) ? m.dg : "cellars"), diff = ["normal", "heroic", "mythic"].includes(m.diff) ? m.diff : "normal", z = str(m.z, 24).replace(/[^a-z0-9-]/gi, ""); if (!z) return;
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

// ---------- inspecting another player's gear, and duels ----------
function inspOp(c, room, m) {
  const o = room.get(String(m.to)); if (!o || o === c || !o.open) return;
  if (m.op === "q") send(o, { t: "insp", op: "q", from: c.id });
  else if (m.op === "r" && m.d && typeof m.d === "object") { let j = ""; try { j = JSON.stringify(m.d); } catch (e) { return; } if (j.length > 7000) return; send(o, { t: "insp", op: "r", from: c.id, d: m.d }); }
}
// ---- duel board: wins and losses kept on the server (saved to the accounts database under a reserved name)
const BOARD_KEY = "__duelboard"; let board = {}, boardDirty = false;
(async () => { try { const r = await acctStore.get(BOARD_KEY); if (r && r.slots && typeof r.slots === "object" && !Array.isArray(r.slots)) board = r.slots; else if (!r) await acctStore.create(BOARD_KEY, "-", {}); } catch (e) { console.log("duel board load:", e.message); } })();
setInterval(async () => { if (!boardDirty) return; boardDirty = false; try { await acctStore.setSlots(BOARD_KEY, board); } catch (e) { boardDirty = true; console.log("duel board save:", e.message); } }, 8000).unref();
const dRank = w => w >= 100 ? 3 : w >= 25 ? 2 : w >= 5 ? 1 : 0;
function bEnt(n, cl) { const k = (String(n).toLowerCase().slice(0, 16)) + "|" + String(cl || "").slice(0, 12); let e = board[k]; if (!e) { if (Object.keys(board).length > 3000) return null; e = board[k] = { n: String(n).slice(0, 16), c: String(cl || "").slice(0, 12), w: 0, l: 0, s: 0, b: 0 }; } return e; }
function endDuel(c, room, win, why) {
  const d = c.duel; if (!d) return; const a = room.get(d.a), b = room.get(d.b); if (a) a.duel = null; if (b) b.duel = null;
  const W = win && (a && a.id === win ? a : b && b.id === win ? b : null), L = W && (W === a ? b : a); let gold = 0;
  if (W && L && W.pres.n && L.pres.n && Date.now() >= d.go - 500) {
    const we = bEnt(W.pres.n, W.pres.c), le = bEnt(L.pres.n, L.pres.c);
    if (we && le) {
      we.w++; we.s++; we.b = Math.max(we.b, we.s); le.l++; le.s = 0; boardDirty = true;
      const now = Date.now(); W.dwin = (W.dwin || []).filter(x => now - x.t < 3600000); const same = W.dwin.filter(x => x.o === L.pres.n).length;
      if (W.dwin.length < 6 && same < 2 && W.pres.n !== L.pres.n) { gold = Math.round(30 + 4 * (W.pres.l | 0) + 10 * Math.min(we.s, 5)); W.dwin.push({ t: now, o: L.pres.n }); }
      send(W, { t: "dres", w: we.w, l: we.l, s: we.s, r: dRank(we.w), gold }); send(L, { t: "dres", w: le.w, l: le.l, s: 0, r: dRank(le.w), gold: 0 });
    }
  }
  for (const o of [a, b]) if (o) send(o, { t: "dend", win: win || null, why: why || "" });
}
function boardRows() { return Object.values(board).sort((x, y) => y.w - x.w || x.l - y.l || y.b - x.b).slice(0, 15).map(e => ({ n: e.n, c: e.c, w: e.w, l: e.l, b: e.b })); }
function duelOp(c, room, m) {
  const op = m.op, me = c.pres.n || "Someone";
  if (op === "req") {
    const o = room.get(String(m.to)); if (!o || o === c || !o.open) return;
    if (dom(c) !== "world" || dom(o) !== "world") return note(c, "Duels are fought in the open world.");
    if (c.duel || o.duel) return note(c, c.duel ? "Finish your current duel first." : (o.pres.n || "That player") + " is already dueling.");
    o.dreq.set(c.id, Date.now() + 60000); send(o, { t: "dreq", from: c.id, n: me }); note(c, "Duel challenge sent to " + (o.pres.n || "player") + ".");
  } else if (op === "accept") {
    const key = String(m.to), exp = c.dreq.get(key); c.dreq.delete(key); const o = room.get(key);
    if (!exp || exp < Date.now() || !o || !o.open || c.duel || o.duel || dom(c) !== "world" || dom(o) !== "world") return note(c, "That duel challenge has expired.");
    const d = { a: o.id, b: c.id, go: Date.now() + 3200 }; o.duel = d; c.duel = d;
    send(o, { t: "dstart", with: c.id, n: c.pres.n || "Player", go: 3200 }); send(c, { t: "dstart", with: o.id, n: o.pres.n || "Player", go: 3200 });
  } else if (op === "decline") {
    const o = room.get(String(m.to)); c.dreq.delete(String(m.to)); if (o) note(o, me + " declined your duel.");
  } else if (op === "hit") {
    const d = c.duel; if (!d || Date.now() < d.go) return; const o = room.get(d.a === c.id ? d.b : d.a); if (!o) return;
    const now = Date.now(); if (!c.dw || now - c.dw.t > 1000) c.dw = { t: now, s: 0 }; const a = num(m.a, 0, 1500); c.dw.s += a; if (c.dw.s > 2500) return;
    send(o, { t: "dhit", a });
  } else if (op === "lose") {
    const d = c.duel; if (d && Date.now() >= d.go - 500) endDuel(c, room, d.a === c.id ? d.b : d.a);
  } else if (op === "board") { const mine = c.pres.n ? board[(String(c.pres.n).toLowerCase().slice(0, 16)) + "|" + String(c.pres.c || "").slice(0, 12)] : null; send(c, { t: "dboard", rows: boardRows(), me: mine ? { w: mine.w, l: mine.l, s: mine.s, b: mine.b } : null });
  } else if (op === "cancel") endDuel(c, room, null, me + " left the duel.");
}

// ---------- group finder (queue for a dungeon; players are matched into a party) ----------
const GF_WAIT = +process.env.GF_WAIT || 30000;
function gfOp(c, room, m) {
  if (m.op === "leave") { c.gf = null; send(c, { t: "gfs", q: 0 }); return; }
  if (m.op !== "join") return;
  if (c.party) return note(c, "Leave your party before using the Group Finder.");
  const role = ["tank", "healer", "dps"].includes(m.role) ? m.role : "dps";
  const dg = (["library", "oath", "granary", "undercroft", "cathedral", "maw"].includes(m.dg) ? m.dg : "cellars"), diff = ["normal", "heroic", "mythic"].includes(m.diff) ? m.diff : "normal";
  c.gf = { role, dg, diff, since: Date.now() }; send(c, { t: "gfs", q: 1, n: 1, w: 0 });
}
function gfTick() {
  const now = Date.now();
  for (const [name, room] of rooms) {
    const buckets = new Map();
    for (const c of room.values()) { if (!c.gf) continue; if (c.party || !c.open) { c.gf = null; send(c, { t: "gfs", q: 0 }); continue; } const k = c.gf.dg + "|" + c.gf.diff; if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(c); }
    for (const list of buckets.values()) {
      list.sort((x, y) => x.gf.since - y.gf.since);
      const SZ = (list[0].gf.dg === "oath" || list[0].gf.dg === "maw") ? 10 : list[0].gf.dg === "granary" ? 3 : 5;
      while (list.length >= 2 && (list.length >= SZ || now - list[0].gf.since >= GF_WAIT)) {
        const pick = []; const take = c => { if (c && !pick.includes(c) && pick.length < SZ) pick.push(c); };
        for (const role of SZ === 10 ? ["tank", "tank", "healer", "healer"] : ["tank", "healer"]) take(list.find(c => c.gf.role === role && !pick.includes(c))); for (const c of list) take(c);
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

// ---------- guilds (ranks, roster, message of the day, guild chat) ----------
// A guild is kept in memory and saved to guilds.json. Members are recognised by a private key their browser stores with the character.
const GFILE = process.env.GUILD_FILE || path.join(__dirname, "guilds.json");
const guilds = new Map(); // lowercase name -> { name, motd, nextMid, members: Map(pk -> { mid, n, c, l, r }) }
try { for (const g of JSON.parse(fs.readFileSync(GFILE, "utf8"))) guilds.set(g.name.toLowerCase(), { name: g.name, motd: g.motd || "", nextMid: g.nextMid || 1, members: new Map(g.members.map(m => [m.pk, { mid: m.mid, n: m.n, c: m.c, l: m.l, r: m.r }])) }); } catch (e) {}
function gSave() {
  clearTimeout(gSave.t); gSave.t = setTimeout(() => { try { fs.writeFileSync(GFILE + ".tmp", JSON.stringify([...guilds.values()].map(g => ({ name: g.name, motd: g.motd, nextMid: g.nextMid, members: [...g.members].map(([pk, m]) => Object.assign({ pk }, m)) })))); fs.renameSync(GFILE + ".tmp", GFILE); } catch (e) {} }, 1500);
}
const gName = v => str(v, 24).replace(/[^A-Za-z0-9 '\-]/g, "").replace(/\s+/g, " ").trim().slice(0, 20);
const G_RANKS = ["Guild Master", "Officer", "Member", "Initiate"];
function gOnline(key) { const out = []; for (const room of rooms.values()) for (const o of room.values()) if (o.open && o.gk === key && o.gm) out.push(o); return out; }
function gPush(key) {
  const g = guilds.get(key); if (!g) return; const on = gOnline(key), onm = new Set(on.map(o => o.gm.mid));
  const roster = [...g.members.values()].map(m => ({ m: m.mid, n: m.n, c: m.c, l: m.l, r: m.r, on: onm.has(m.mid) ? 1 : 0 }));
  for (const o of on) send(o, { t: "guild", g: { name: g.name, motd: g.motd, me: o.gm.mid, rank: o.gm.r, roster } });
}
function gTag(c, name) { if (name) c.pres.gd = name; else delete c.pres.gd; const room = rooms.get(c.room); if (room) for (const o of room.values()) if (o !== c) send(o, { t: "pres", id: c.id, p: c.pres }); }
function gSync(c) { if (!c.gm) return; if (c.pres.n) c.gm.n = str(c.pres.n, 16); if (c.pres.c) c.gm.c = str(c.pres.c, 12); if (c.pres.l) c.gm.l = c.pres.l | 0; }
function gBind(c, key) { const g = guilds.get(key); c.gk = key; c.gm = g.members.get(c.gpk); gSync(c); gTag(c, g.name); gPush(key); gSave(); }
function gUnbind(c, kicked) { c.gk = null; c.gm = null; gTag(c, null); send(c, { t: "guild", g: null, kicked: kicked ? 1 : 0 }); }
function gNote(key, m) { for (const o of gOnline(key)) note(o, m); }
function gOp(c, room, m) {
  const op = m.op, me = c.pres.n || "Someone";
  if (op === "hello") {
    const pk = str(m.pk, 40); if (pk.length < 8) return; c.gpk = pk; const gn = gName(m.gn); if (!gn || c.gk) return;
    const rk = Math.max(0, Math.min(3, m.rk | 0)), key = gn.toLowerCase(); let g = guilds.get(key);
    if (!g) { g = { name: gn, motd: "", nextMid: 2, members: new Map() }; g.members.set(pk, { mid: 1, n: me, c: c.pres.c || "", l: c.pres.l || 1, r: rk }); guilds.set(key, g); gBind(c, key); }
    else if (g.members.has(pk)) gBind(c, key);
    else if (rk === 0 && ![...g.members.values()].some(x => x.r === 0)) { g.members.set(pk, { mid: g.nextMid++, n: me, c: c.pres.c || "", l: c.pres.l || 1, r: 0 }); gBind(c, key); }
    else send(c, { t: "guild", g: null, kicked: 1 });
    return;
  }
  if (op === "create") {
    if (c.gk || !c.gpk) return note(c, c.gk ? "You are already in a guild." : "Try again in a moment."); const gn = gName(m.name), key = gn.toLowerCase();
    if (gn.length < 3) return note(c, "A guild name needs at least 3 letters."); if (guilds.has(key)) return note(c, "That guild name is taken.");
    const g = { name: gn, motd: "", nextMid: 2, members: new Map() }; g.members.set(c.gpk, { mid: 1, n: me, c: c.pres.c || "", l: c.pres.l || 1, r: 0 }); guilds.set(key, g);
    send(c, { t: "gcreated" }); gBind(c, key); note(c, "You founded <" + gn + ">."); return;
  }
  if (op === "accept" || op === "decline") {
    const key = String(m.to), inv = c.ginv.get(key); c.ginv.delete(key); if (op === "decline") return;
    const g = inv && inv.exp > Date.now() ? guilds.get(inv.gk) : null; if (!g || c.gk || !c.gpk) return note(c, "That guild invite has expired.");
    if (g.members.size >= 100) return note(c, "That guild is full.");
    g.members.set(c.gpk, { mid: g.nextMid++, n: me, c: c.pres.c || "", l: c.pres.l || 1, r: 3 }); gBind(c, inv.gk); gNote(inv.gk, me + " joined the guild."); return;
  }
  if (op === "sync") { if (c.gk) { gSync(c); gPush(c.gk); } return; }
  const g = c.gk ? guilds.get(c.gk) : null; if (!g || !c.gm) return; const my = c.gm.r; gSync(c);
  const find = mid => { for (const [pk, x] of g.members) if (x.mid === (m.mid | 0)) return [pk, x]; return null; };
  const online = x => gOnline(c.gk).find(o => o.gm === x);
  if (op === "invite") {
    if (my > 1) return note(c, "Only officers can invite."); const o = room.get(String(m.to)); if (!o || o === c || !o.open) return;
    if (o.gk) return note(c, (o.pres.n || "That player") + " is already in a guild."); if (g.members.size >= 100) return note(c, "Your guild is full.");
    o.ginv.set(c.id, { gk: c.gk, exp: Date.now() + 60000 }); send(o, { t: "ginv", from: c.id, n: me, gn: g.name }); note(c, "Guild invite sent to " + (o.pres.n || "player") + ".");
  } else if (op === "leave") {
    if (my === 0 && g.members.size > 1) return note(c, "Make another member Guild Master first, or disband the guild.");
    const key = c.gk; g.members.delete(c.gpk); gUnbind(c, false); if (!g.members.size) { guilds.delete(key); gSave(); } else { gNote(key, me + " left the guild."); gPush(key); gSave(); }
  } else if (op === "kick") {
    const f = find(); if (!f || my > 1 || f[1].r <= my) return; const o = online(f[1]); g.members.delete(f[0]); if (o) { gUnbind(o, true); note(o, "You were removed from the guild."); } gNote(c.gk, f[1].n + " was removed from the guild."); gPush(c.gk); gSave();
  } else if (op === "promote" || op === "demote") {
    const f = find(); if (!f || my > 1 || f[1].r <= my) return; const nr = op === "promote" ? f[1].r - 1 : f[1].r + 1; if (nr <= my || nr > 3) return;
    f[1].r = nr; gNote(c.gk, f[1].n + " is now " + G_RANKS[nr] + "."); gPush(c.gk); gSave();
  } else if (op === "gm") {
    const f = find(); if (!f || my !== 0 || f[1] === c.gm) return; f[1].r = 0; c.gm.r = 1; gNote(c.gk, f[1].n + " is the new Guild Master."); gPush(c.gk); gSave();
  } else if (op === "motd") {
    if (my > 1) return; g.motd = str(m.text != null ? m.text : m.t, 120); gNote(c.gk, "Guild message of the day: " + g.motd); gPush(c.gk); gSave();
  } else if (op === "disband") {
    if (my !== 0) return; const key = c.gk; for (const o of gOnline(key)) { gUnbind(o, true); note(o, "The guild has been disbanded."); } guilds.delete(key); gSave();
  }
}
// The domain a player is in: the open world, or one party's dungeon run (dungeons you enter alone have no host).
const dom = c => c.pres.a === "world" ? "world" : (c.pres.a === "dg" && c.pres.z ? "dg:" + c.pres.z : null);
// The host of a domain is the run's owner if present, otherwise the lowest-numbered player there. If they leave, the next takes over.
function elect(name) {
  const room = rooms.get(name); if (!room) return;
  const best = new Map();
  for (const c of room.values()) { if (!c.open) continue; const d = dom(c); if (!d) continue; const b = best.get(d); const better = !b || (c.pres.o === 1 && b.pres.o !== 1) || ((c.pres.o === 1) === (b.pres.o === 1) && c.n < b.n); if (better) best.set(d, c); }
  for (const c of room.values()) { const d = c.open ? dom(c) : null, h = d === "world" && WORLD_SIM && name !== "3d" ? "srv" : d ? best.get(d).id : null; if (c.host !== h) { c.host = h; send(c, { t: "host", id: h }); if (h === "srv") simFor(name).sendDefs(c.id); } }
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
const GEAR_KEYS = ["helm", "hood", "bandana", "helmCol", "tunic", "trim", "armor", "pants", "boots", "cape", "weapon", "wood", "wcol", "wcol2", "wglow", "scr", "scv", "shield", "shieldCol", "shieldTrim", "hf", "hr", "hv", "shr", "shv", "cr", "cv", "chf", "chr", "chv", "lgf", "lgr", "lgv", "bof", "bor", "bov"];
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
  if ("px" in p) o.px = num(p.px, -3000, 3000); // 3D game: position, facing and moving flag
  if ("pz" in p) o.pz = num(p.pz, -3000, 3000);
  if ("pf" in p) o.pf = num(p.pf, -7, 7);
  if ("pm" in p) o.pm = p.pm ? 1 : 0;
  if ("pa" in p) o.pa = String(p.pa).replace(/[^0-9]/g, "").slice(0, 8); // 3D game: look of the hero, one digit per option
  if ("h" in p) o.h = num(p.h, 0, 100) | 0;
  if ("s" in p) o.s = num(p.s, 0, 4095) | 0;
  if ("tk" in p) o.tk = p.tk ? 1 : 0;
  if ("pt" in p) o.pt = str(p.pt, 8).replace(/[^a-z]/g, "");
  if ("mt" in p) o.mt = str(p.mt, 8).replace(/[^a-z]/g, "");
  if ("tt" in p) o.tt = num(p.tt, 0, 3) | 0;
  if ("ti" in p) o.ti = num(p.ti, 0, 40) | 0;
  if ("dr" in p) o.dr = num(p.dr, 0, 3) | 0;
  if (p.app && typeof p.app === "object") { o.app = {}; for (const k of APP_KEYS) o.app[k] = num(p.app[k], 0, 9) | 0; }
  if (p.gl && typeof p.gl === "object") {
    // worn gear (colours and shapes): short text values only
    const ok = v => typeof v === "boolean" || (typeof v === "string" && v.length <= 32 && /^[#\w(),.% -]*$/.test(v));
    o.gl = {}; for (const k of GEAR_KEYS) if (ok(p.gl[k])) o.gl[k] = p.gl[k];
    if (p.gl.off && typeof p.gl.off === "object") { const f = p.gl.off; o.gl.off = { type: ok(f.type) ? f.type : "", col: ok(f.col) ? f.col : "", col2: ok(f.col2) ? f.col2 : "", glow: ok(f.glow) ? f.glow : null }; }
  }
  return o;
}
function handle(c, text) {
  c.tokens -= 1; if (c.tokens < 0) return; // too fast: drop
  let m; try { m = JSON.parse(text); } catch (e) { return; }
  if (!m || typeof m !== "object") return;
  const room = rooms.get(c.room); if (!room) return;
  if (m.t === "party") { partyOp(c, room, m); return; }
  if (m.t === "trade") { tradeOp(c, room, m); return; }
  if (m.t === "insp") { inspOp(c, room, m); return; }
  if (m.t === "duel") { duelOp(c, room, m); return; }
  if (m.t === "gf") { gfOp(c, room, m); return; }
  if (m.t === "guild") { gOp(c, room, m); return; }
  if (m.t === "pres" && m.p && typeof m.p === "object") {
    const clean = cleanPresence(m.p);
    const before = c.pres.a + "|" + c.pres.z + "|" + c.pres.o;
    for (const k in clean) { if (clean[k] === null) delete c.pres[k]; else c.pres[k] = clean[k]; }
    for (const o of room.values()) if (o !== c) send(o, { t: "pres", id: c.id, p: c.pres });
    if (c.duel && dom(c) !== "world") endDuel(c, room, null, (c.pres.n || "Your opponent") + " left the area.");
    if (c.gm) gSync(c);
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
    if (m.topic === "gchat") {
      const now = Date.now(); if (!c.gk || now - c.chatT < 400) return; c.chatT = now; const t = str(m.d.t, 120).trim(); if (!t) return;
      for (const o of gOnline(c.gk)) send(o, { t: "ev", id: c.id, topic: "gchat", d: { n: str(m.d.n, 16), t } }); return;
    }
    const isHost = !!c.host && c.host === c.id, d = dom(c);
    if ((m.topic === "es" || m.topic === "ed" || m.topic === "kill" || m.topic === "bfx") && isHost) { for (const o of room.values()) if (o !== c && dom(o) === d) send(o, { t: "ev", id: c.id, topic: m.topic, d: m.d }); }
    else if (m.topic === "fx" && d && JSON.stringify(m.d).length < 3500) { for (const o of room.values()) if (o !== c && dom(o) === d) send(o, { t: "ev", id: c.id, topic: "fx", d: m.d }); }
    else if (m.topic === "heal" && d && typeof m.d.to === "string" && JSON.stringify(m.d).length < 200) { const o = room.get(String(m.d.to)); if (o && o !== c && dom(o) === d) send(o, { t: "ev", id: c.id, topic: "heal", d: Object.assign({ to: String(m.d.to), k: str(m.d.k, 2), a: num(m.d.a, 0, 1), u: num(m.d.u, 0, 12) }, "x" in m.d ? { x: num(m.d.x, -1e7, 1e7), y: num(m.d.y, -1e7, 1e7), r: num(m.d.r, 0, 400), s: str(m.d.s, 2) } : {}) }); }
    else if (m.topic === "bell" && c.host === "srv") { if (d === "world" && m.d && typeof m.d.key === "string") simFor(c.room).ring(c.id, m.d.key.slice(0, 20)); }
    else if (m.topic === "amb" && c.host === "srv") { if (d === "world" && m.d && typeof m.d.key === "string") simFor(c.room).ambush(c.id, m.d.key.slice(0, 20)); }
    else if (m.topic === "dmg" && c.host === "srv") { if (d === "world" && m.d && Array.isArray(m.d.e)) simFor(c.room).damage(c.id, m.d.e); }
    else if (m.topic === "dmg" && c.host && !isHost) { const h = room.get(c.host); if (h) send(h, { t: "ev", id: c.id, topic: "dmg", d: m.d }); }
    else if (m.topic === "hit" && isHost) { const o = room.get(String(m.d.to)); if (o && dom(o) === d) send(o, { t: "ev", id: c.id, topic: "hit", d: m.d }); }
  }
}

setInterval(() => { for (const room of rooms.values()) for (const c of room.values()) c.tokens = Math.min(150, c.tokens + 100); }, 1000);
setInterval(() => { for (const room of rooms.values()) for (const c of [...room.values()]) { if (!c.alive) { try { c.sock.destroy(); } catch (e) {} closeClient(c); continue; } c.alive = false; try { c.sock.write(frame(9, Buffer.alloc(0))); } catch (e) {} } }, 30000);

server.listen(PORT, () => console.log("Ashen Realms server listening on port " + PORT));
