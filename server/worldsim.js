// Server-side open-world monsters. The server runs every monster in the open world (spawning, wandering, chasing,
// attacking, dying, respawning) and tells all players the same thing, so it no longer depends on one player's browser.
// It speaks the same messages the old "host" player used (ed / es / kill / hit), so the game client barely changes.
// Map walls, spawn points and monster stats live in worlddata.json (made by tools/extract-world.js from the game).
const DATA = require("./worlddata.json");
const HW = 64, HH = 32, MAP_W = DATA.W, MAP_H = DATA.H;
// the open world is 2.2x larger than its design (same warp as the game client: towns keep their size, the land between stretches)
const WARP_K = 2.2;
const WARP = (() => {
  const k = WARP_K, DMAX = 4.5;
  const rects = [[0, 29, 2, 48], [32, 41, 33, 37], [43, 53, 35, 45], [44, 68, 3, 13], [49, 71, 18, 31], [73, 89, 10, 22], [92, 100, 26, 34], [104, 113, 15, 23], [114, 122, 32, 40],
    [136, 147, 10, 22], [145, 171, 11, 37], [236, 244, 14, 24], [155, 170, 110, 128], [188, 208, 88, 108], [216, 236, 67, 87], [212, 232, 109, 129], [242, 274, 17, 49], [276, 294, 110, 136]];
  const gap = (A, B) => Math.max(B[0] - A[1], A[0] - B[1], B[2] - A[3], A[2] - B[3], 0);
  const R = rects.map(r => r.slice()); let ch = true;
  while (ch) { ch = false; for (let a = 0; a < R.length && !ch; a++) for (let b = a + 1; b < R.length; b++) if (gap(R[a], R[b]) < 2) { const A = R[a], B = R[b]; R[a] = [Math.min(A[0], B[0]), Math.max(A[1], B[1]), Math.min(A[2], B[2]), Math.max(A[3], B[3])]; R.splice(b, 1); ch = true; break; } }
  const towns = R.map((r, a) => { let g = 1e9; R.forEach((o, b) => { if (a !== b) g = Math.min(g, gap(r, o)); }); const D = Math.max(1, Math.min(DMAX, g / 2 - .01)), ci = (r[0] + r[1]) / 2, cj = (r[2] + r[3]) / 2; return { ci, cj, ai: (r[1] - r[0]) / 2, aj: (r[3] - r[2]) / 2, D, ki: ci * k, kj: cj * k }; });
  const sm = (e, D) => { const t = e <= 0 ? 0 : e >= D ? 1 : e / D; return 1 + (k - 1) * t * t * (3 - 2 * t); };
  const F = (i, j) => { for (const T of towns) { const e = Math.max(Math.abs(i - T.ci) - T.ai, Math.abs(j - T.cj) - T.aj); if (e < T.D) { const s = sm(e, T.D); return [T.ki + (i - T.ci) * s, T.kj + (j - T.cj) * s]; } } return [i * k, j * k]; };
  const Fi = (I, J) => { for (const T of towns) { const oi = I - T.ki, oj = J - T.kj; if (Math.max(Math.abs(oi) / k - T.ai, Math.abs(oj) / k - T.aj) < T.D) { let lo = 1 / k, hi = 1; for (let n = 0; n < 24; n++) { const m = (lo + hi) / 2; if (m * sm(Math.max(Math.abs(m * oi) - T.ai, Math.abs(m * oj) - T.aj), T.D) < 1) lo = m; else hi = m; } const m = (lo + hi) / 2; return [T.ci + m * oi, T.cj + m * oj, 1]; } } return [I / k, J / k, 0]; };
  const det = (i, j) => { const a = F(i, j), b = F(i + 1, j), c = F(i, j + 1); return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); };
  return { k, towns, F, Fi, det };
})();
let warpOn = true;
const rawScreen = (i, j) => ({ x: (i - j) * HW, y: (i + j) * HH });
const rawTile = (x, y) => { const a = x / HW, b = y / HH; return { i: (a + b) / 2, j: (b - a) / 2 }; };
const toScreen = (i, j) => { if (warpOn) { const f = WARP.F(i, j); i = f[0]; j = f[1]; } return { x: (i - j) * HW, y: (i + j) * HH }; };
const toTile = (x, y) => { const a = x / HW, b = y / HH, I = (a + b) / 2, J = (b - a) / 2; if (!warpOn) return { i: I, j: J }; const f = WARP.Fi(I, J); return { i: f[0], j: f[1] }; };
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, (by - ay) * 2);
const rr = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rr(a, b + 1));
function stepv(dx, dy, amt) { const mx = dx, my = dy * 2, l = Math.hypot(mx, my); if (l < 1e-4) return { x: 0, y: 0 }; return { x: mx / l * amt, y: my / l * amt / 2 }; }
function clampToMap(p) { const t = toTile(p.x, p.y); t.i = Math.max(1.2, Math.min(MAP_W - 1.2, t.i)); t.j = Math.max(1.2, Math.min(MAP_H - 1.2, t.j)); const s = toScreen(t.i, t.j); p.x = s.x; p.y = s.y; }
const safeAt = (x, y) => { const t = toTile(x, y); return t.i < 12.6 || (t.i >= 73.5 && t.i <= 87.5 && t.j >= 10.5 && t.j <= 21.5) || (DATA.MARSH_HUBS || []).some(h => Math.hypot(t.i - h.i, t.j - h.j) < h.safe) || (t.i >= DATA.FROST_I0 + 1 && DATA.FROST_HUBS.some(h => Math.hypot(t.i - h.i, t.j - h.j) < h.safe)); };

// props the monsters cannot walk through, bucketed by tile
const blockers = new Map();
for (const [x, y, r] of DATA.bl) { const t = toTile(x, y), k = Math.floor(t.i) + "," + Math.floor(t.j); let l = blockers.get(k); if (!l) blockers.set(k, l = []); l.push({ x, y, r }); }
function resolve(e) {
  const t = toTile(e.x, e.y), ti = Math.floor(t.i), tj = Math.floor(t.j);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = blockers.get((ti + a) + "," + (tj + b)); if (!l) continue;
    for (const o of l) { const d = dist(e.x, e.y, o.x, o.y), m = o.r + e.radius * .8; if (d < m && d > .01) { const p = stepv(e.x - o.x, e.y - o.y, m - d); e.x += p.x; e.y += p.y; } } }
  clampToMap(e);
}

// roads, plazas, snow paths and boardwalks: monsters never spawn or wander onto them (map in worlddata.json as 'pt')
const onPath = p => { if (!DATA.pt) return false; const t = toTile(p.x, p.y), r = DATA.pt[Math.floor(t.i)]; return !!r && r[Math.floor(t.j)] === '1'; };
function create(host) {
  // host: { players(): [{id,x,y,dead}], sendTo(id,topic,data), sendAll(topic,data) }
  const enemies = new Map(); let nid = 1; const timers = [];
  function make(gi, pos, lv) {
    const g = DATA.sp[gi], d = DATA.types[g.type], lvl = lv || ri(g.lv[0], g.lv[1]), a = rr(0, 7), dd = rr(0, g.r);
    let h = pos ? { x: pos.x, y: pos.y } : toScreen(g.tile[0] + Math.cos(a) * dd, g.tile[1] + Math.sin(a) * dd); if (!pos) for (let k = 0; k < 14 && onPath(h); k++) { const a2 = rr(0, 7), d2 = rr(0, g.r + k * .25); h = toScreen(g.tile[0] + Math.cos(a2) * d2, g.tile[1] + Math.sin(a2) * d2); }
    const gr = 1 + .25 * (lvl - 1), hp = d.hp * gr * 1.7875;
    const e = { id: "s" + (nid++), gi, g, type: g.type, d, level: lvl, maxHp: hp, hp, damage: d.damage * (1 + .15 * (lvl - 1)), speed: d.speed, radius: d.radius, boss: d.boss, aggro: d.aggro, leash: 620,
      home: { x: h.x, y: h.y }, x: h.x, y: h.y, state: "idle", wx: h.x, wy: h.y, wt: rr(0, 3), fx: Math.random() < .5 ? -1 : 1, atkT: -1, atkTimer: 0, dead: 0, slam: 6, tele: 0, vic: null };
    enemies.set(e.id, e); return e;
  }
  DATA.sp.forEach((g, gi) => { for (let k = 0; k < g.n; k++) make(gi); });
  const row = e => [e.id, e.gi, e.type, e.level, Math.round(e.x), Math.round(e.y), Math.round(e.maxHp)];
  // send every living monster to one player (or, with no id, to everyone), in chunks
  function sendDefs(id) {
    const rows = [...enemies.values()].filter(e => !e.dead).map(row);
    for (let i = 0; i < Math.max(1, rows.length); i += 60) { const d = { dm: "world", r: i === 0 ? 1 : 0, last: i + 60 >= rows.length ? 1 : 0, e: rows.slice(i, i + 60) }; if (id) host.sendTo(id, "ed", d); else host.sendAll("ed", d); }
  }
  function kill(e) {
    e.dead = .001; e.hp = 0; host.sendAll("kill", { dm: "world", id: e.id }); for (const k in evs) if (evs[k].alive.delete(e.id) && !evs[k].alive.size) evNext(k);
    if (e.g.respawn) timers.push({ t: e.g.respawn, fn: () => { const n = make(e.gi); host.sendAll("ed", { dm: "world", r: 0, last: 0, e: [row(n)] }); } });
  }
  // ---- World events (Bells of Valdren, Hollowbrook well, Ashfield Harvest Raid) and escort ambushes. Definitions live in worlddata.json (EVENTS, AMBUSH).
  const EVS = DATA.EVENTS || {}, AMB = DATA.AMBUSH || {}, evs = {}, cd = {}, autoT = {}, ambCd = new Map();
  for (const k in EVS) { cd[k] = 0; autoT[k] = EVS[k].auto ? EVS[k].auto * .5 : 0; }
  const sitePos = k => toScreen(EVS[k].i, EVS[k].j);
  const nearSite = (v, k, r) => { const b = sitePos(k); return dist(v.x, v.y, b.x, b.y) < r; };
  function spawnAt(type, pos, lvl) { const gi = DATA.sp.findIndex(g => g.evt === type); if (gi < 0) return null; const e = make(gi, pos, lvl); e.state = "chase"; e.leash = 1600; host.sendAll("ed", { dm: "world", r: 0, last: 0, e: [row(e)] }); return e; }
  function evTell(k, o, r) { const b = sitePos(k); for (const v of host.players()) if (dist(v.x, v.y, b.x, b.y) < (r || 2600)) host.sendTo(v.id, "bell", Object.assign({ key: k }, o)); }
  function evSpawn(k, ev, list) { const E = EVS[k], b = sitePos(k);
    for (const [type, n] of list) for (let i = 0; i < n; i++) { const a = rr(0, 6.28), e = spawnAt(type, { x: b.x + Math.cos(a) * rr(190, 300), y: b.y + Math.sin(a) * rr(95, 150) }, ri(E.lv[0], E.lv[1])); if (e) ev.alive.add(e.id); } }
  function evNext(k) {
    const ev = evs[k], E = EVS[k]; if (!ev) return;
    if (ev.wave >= E.waves.length) { const b = sitePos(k); for (const v of host.players().filter(v => !v.dead && dist(v.x, v.y, b.x, b.y) < (E.rewardR || 900))) host.sendTo(v.id, "bell", { k: "win", key: k }); delete evs[k]; return; }
    timers.push({ t: ev.wave ? 5 : 3, fn: () => { if (evs[k] !== ev) return; ev.wave++; evTell(k, { k: "wave", w: ev.wave, n: E.waves.length }); evSpawn(k, ev, E.waves[ev.wave - 1]); } });
  }
  function evStart(k) {
    const E = EVS[k], ev = evs[k] = { wave: 0, alive: new Set() }; cd[k] = E.cd; evTell(k, { k: "start" }); evNext(k);
    timers.push({ t: E.limit || 300, fn: () => { if (evs[k] !== ev) return; for (const id of ev.alive) { const e = enemies.get(id); if (e && !e.dead) { e.dead = .001; e.hp = 0; host.sendAll("kill", { dm: "world", id }); } } delete evs[k]; evTell(k, { k: "fail" }); } });
  }
  function ring(pid, k) {
    const v = host.players().find(q => q.id === pid), E = EVS[k]; if (!E || !v || v.dead) return;
    if (!nearSite(v, k, E.r || 260)) { host.sendTo(pid, "bell", { k: "far", key: k }); return; }
    if (evs[k]) { host.sendTo(pid, "bell", { k: "busy", key: k }); return; }
    if (cd[k] > 0) { host.sendTo(pid, "bell", { k: "cd", s: Math.ceil(cd[k]), key: k }); return; }
    evStart(k);
  }
  function ambush(pid, k) {
    const v = host.players().find(q => q.id === pid), A = AMB[k]; if (!A || !v || v.dead) return;
    const s = toScreen(A.i, A.j); if (dist(v.x, v.y, s.x, s.y) > 500) return;
    const key = pid + ":" + k, now = Date.now(); if (now - (ambCd.get(key) || 0) < 25000) return; ambCd.set(key, now);
    const made = [];
    for (let i = 0; i < A.n; i++) { const a = rr(0, 6.28), e = spawnAt(A.type, { x: v.x + Math.cos(a) * rr(220, 320), y: v.y + Math.sin(a) * rr(110, 160) }, ri(A.lv[0], A.lv[1])); if (e) { e.vic = pid; made.push(e.id); } }
    timers.push({ t: 100, fn: () => { for (const id of made) { const e = enemies.get(id); if (e && !e.dead) { e.dead = .001; e.hp = 0; host.sendAll("kill", { dm: "world", id }); } } } });
  }
  function evTick(dt) {
    for (const k in EVS) { if (cd[k] > 0) cd[k] -= dt; const E = EVS[k]; if (E.auto && !evs[k]) { autoT[k] -= dt; if (autoT[k] <= 0) { autoT[k] = E.auto; if (host.players().some(v => !v.dead && nearSite(v, k, 1400))) evStart(k); } } }
  }
  function hurtPlayer(e, v, a, p) { host.sendTo(v.id, "hit", { to: v.id, a: Math.round(a), p: p ? Math.round(p * 10) / 10 : 0 }); }
  function pick(e, pl) {
    if (e.taunt && e.taunt.t > 0) { const tv = pl.find(q => q.id === e.taunt.id); if (tv) { e.vic = tv.id; return tv; } }
    let best = null, bd = 1e9;
    for (const v of pl) { let d = dist(e.x, e.y, v.x, v.y); if (v.id === e.vic) d *= .75; if (v.tk) d *= .5; if (d < bd) { bd = d; best = v; } }
    e.vic = best ? best.id : null; return best;
  }
  function think(e, dt, all) {
    e.atkTimer -= dt; if (e.taunt && e.taunt.t > 0) e.taunt.t -= dt; if (e.atkT >= 0) { e.atkT += dt / .3; if (e.atkT >= 1) e.atkT = -1; }
    if (e.d.trick === "heal") { e.ht = (e.ht || 0) - dt; if (e.ht <= 0) { e.ht = 3; for (const o of enemies.values()) if (o !== e && !o.dead && o.hp < o.maxHp && dist(e.x, e.y, o.x, o.y) < 260) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * .08); } }
    const pl = all.filter(v => !safeAt(v.x, v.y)), p = pick(e, pl), ok = !!p, d = ok ? dist(e.x, e.y, p.x, p.y) : 1e9;
    const moveTo = (tx, ty, spd) => { const dd = dist(e.x, e.y, tx, ty); if (dd < 2) return; const s = stepv(tx - e.x, ty - e.y, Math.min(dd, spd * dt)); e.x += s.x; e.y += s.y; e.fx = s.x >= 0 ? 1 : -1; };
    if (e.state === "idle") {
      e.wt -= dt; if (e.wt <= 0) { const t = toTile(e.home.x, e.home.y); let s = null; for (let k = 0; k < 5; k++) { s = toScreen(t.i + rr(-1.2, 1.2), t.j + rr(-1.2, 1.2)); if (!onPath(s)) break; } e.wx = s.x; e.wy = s.y; e.wt = rr(2, 5); }
      moveTo(e.wx, e.wy, e.speed * .35); resolve(e);
      if (ok && d < e.aggro) { e.state = "chase"; if (e.d.trick === "bell") for (const o of enemies.values()) if (o !== e && !o.dead && o.state === "idle" && dist(e.x, e.y, o.x, o.y) < 330) o.state = "chase"; }
    } else if (e.state === "chase") {
      if (!ok || dist(e.x, e.y, e.home.x, e.home.y) > e.leash) { e.state = "return"; e.tele = 0; return; }
      if (e.fuse > 0) { e.fuse -= dt; e.tele = e.fuse; e.fx = p.x >= e.x ? 1 : -1; if (e.fuse <= 0) { e.tele = 0; for (const v of pl) if (dist(e.x, e.y, v.x, v.y) < 130) hurtPlayer(e, v, e.damage * 1.8, 0); kill(e); } return; }
      if (e.boss && e.tele > 0) { e.tele -= dt; if (e.tele <= 0) { for (const v of pl) if (dist(e.x, e.y, v.x, v.y) < 140 + 16) hurtPlayer(e, v, e.damage * 2, 0); e.slam = 7; } return; }
      if (e.boss) { e.slam -= dt; if (e.slam <= 0) { e.tele = 1; e.atkT = -1; return; } }
      const reach = e.radius + 16 + 16;
      if (d > reach) { moveTo(p.x, p.y, e.speed); resolve(e); }
      else { e.fx = p.x >= e.x ? 1 : -1;
        if (e.atkTimer <= 0) {
          if (e.d.trick === "fuse") { e.fuse = 1.5; e.tele = 1.5; e.atkTimer = 99; return; }
          e.atkTimer = 1.2; e.atkT = 0; const vid = p.id; const open = e.d.trick === "ambush" && !e.opened; if (open) e.opened = true;
          timers.push({ t: .12, fn: () => { if (e.dead) return; const v = host.players().find(q => q.id === vid); if (v && !safeAt(v.x, v.y) && dist(e.x, e.y, v.x, v.y) < reach + 20) { const a = e.damage * rr(.85, 1.15) * (open ? 2.2 : 1); hurtPlayer(e, v, a, e.d.poison ? Math.max(1, e.damage * (e.d.trick === "curse" ? .35 : .2)) : 0); if (e.d.trick === "leech") e.hp = Math.min(e.maxHp, e.hp + a * .6); } } }); } }
    } else if (e.state === "return") {
      moveTo(e.home.x, e.home.y, e.speed * 1.4); e.hp = Math.min(e.maxHp, e.hp + e.maxHp * .5 * dt);
      if (dist(e.x, e.y, e.home.x, e.home.y) < 10) { e.state = "idle"; e.hp = e.maxHp; e.opened = false; e.fuse = 0; e.tele = 0; }
    }
  }
  let acc = 0, fullT = 8;
  function tick(dt) {
    const all = host.players(); if (!all.length) return; evTick(dt);
    for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) { const f = timers[i].fn; timers.splice(i, 1); try { f(); } catch (e) {} } }
    for (const [id, e] of enemies) { if (e.dead) { e.dead += dt * .8; if (e.dead > 30) enemies.delete(id); continue; } think(e, dt, all); }
    acc += dt; fullT -= dt; if (fullT <= 0) { fullT = 8; for (const v of all) sendDefs(v.id); }
    if (acc < .12) return; acc = 0;
    for (const v of all) {
      const rows = [];
      for (const e of enemies.values()) { if (e.dead) continue; if (dist(e.x, e.y, v.x, v.y) > 1800) continue;
        rows.push([e.id, Math.round(e.x), Math.round(e.y), Math.round(e.hp), (e.state === "chase" ? 2 : 0) | (e.atkT >= 0 && e.atkT < .3 ? 4 : 0) | (e.state === "return" ? 8 : 0) | (e.tele > 0 ? 16 : 0), e.fx >= 0 ? 1 : -1]); }
      for (let i = 0; i < rows.length && i < 270; i += 90) host.sendTo(v.id, "es", { dm: "world", s: rows.slice(i, i + 90) });
    }
  }
  // damage reported by a player's game: checked for distance and size before it is applied
  function damage(playerId, list) {
    const v = host.players().find(q => q.id === playerId); if (!v || !Array.isArray(list)) return;
    for (const a of list.slice(0, 40)) {
      if (!Array.isArray(a)) continue; const e = enemies.get(String(a[0])); if (!e || e.dead || e.state === "return") continue;
      if (dist(e.x, e.y, v.x, v.y) > 2600) continue;
      if (+a[2] > 0) { e.taunt = { id: playerId, t: Math.min(8, +a[2]) }; e.state = "chase"; e.vic = playerId; }
      const amt = Math.max(0, Math.min(5000, +a[1] || 0)); if (!amt) continue;
      e.hp -= amt; e.state = "chase"; e.vic = playerId; if (e.hp <= 0) kill(e);
    }
  }
  return { tick, damage, sendDefs, ring, ambush, count: () => enemies.size };
}
module.exports = { create, toScreen };
