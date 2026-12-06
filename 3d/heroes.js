// Ashen Realms 3D: hero roster, character creator, live 3D preview, local + cloud storage of up to 5 heroes
import * as THREE from "./three.module.min.js";
import { makeChar, AP, defaultApp } from "./chibi.js?v=179659289123378";
import { avgIlvl } from "./rpg.js?v=179659289123378";
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export { defaultApp };
export { thumb };
export const MAXH = 5, HK = "ashen3d_heroes_v1", DELK = "ashen3d_deleted_v1", CLASSES3 = ["Paladin", "Warrior", "Mage", "Priest", "Rogue", "Ranger", "Necromancer"];
// ---------------- class information (text from the 2D game)
export const CINFO = {
  Warrior: { col: "#f0b070", role: "Tank · Melee", lines: ["Guardian of the Emberwatch", "Sword, shield and plate"], specs: [["Bulwark", "Tank", "#6aa0e8"], ["Berserker", "Damage", "#e8643a"]], abil: ["Slash", "Whirlwind", "Charge", "Battle Shout"], hp: 120 },
  Mage: { col: "#9fc4ff", role: "Caster · Ranged", lines: ["Outlawed blood magic of the south", "Fire bolts from range", "Frost Nova slows everything near you", "Blink across the battlefield"], specs: [["Bloodmage", "Healer", "#d9344a"], ["Pyromancer", "Damage", "#ff9a3c"]], abil: ["Fire Bolt", "Frost Nova", "Blink"], hp: 80 },
  Priest: { col: "#fff0b0", role: "Healer · Caster", lines: ["Keeper of the dying Beacon", "Holy light or shadow, cloth only"], specs: [["Holy", "Healer", "#ffe27a"], ["Shadoweave", "Damage", "#a56bff"]], abil: ["Smite", "Holy Light", "Radiance", "Mending Shield"], hp: 85 },
  Ranger: { col: "#9fe08f", role: "Ranged damage", lines: ["Scout of the borderlands", "Fast arrows, quick feet"], specs: [["Deadeye", "Marksman", "#9ad06a"], ["Windrunner", "Skirmisher", "#5ad0c8"]], abil: ["Quick Shot", "Volley", "Disengage", "Rapid Fire"], hp: 90 },
  Necromancer: { col: "#b6f0a0", role: "Summoner · Caster", lines: ["Heretic of the Ashen Crypts", "Scythe, cloth and a grave-bound army"], specs: [["Summoner", "Summoner", "#8fe0a8"], ["Decay", "Damage", "#a8e04a"]], abil: ["Reap", "Raise Skeleton", "Bone Spike", "Bone Armor"], hp: 85 },
  Paladin: { col: "#ffd770", role: "Hybrid · Melee", lines: ["Sworn knight of the Last Flame", "Mace, shield and plate", "Consecrate hallows the ground: it burns foes and heals you"], specs: [["Protection", "Tank", "#e8c860"], ["Crusader", "Damage", "#ff9a3a"]], abil: ["Strike", "Consecrate", "Holy Light"], hp: 110 },
  Rogue: { col: "#c9d3c0", role: "Melee · Burst", lines: ["Blade of the back alleys", "Leather and twin daggers", "Shadow Step closes on any target", "Fan of Knives cuts down a crowd"], specs: [], abil: ["Stab", "Shadow Step", "Fan of Knives"], hp: 90 }
};
const ORDER = ["Warrior", "Mage", "Priest", "Ranger", "Necromancer", "Paladin", "Rogue"];
export const cleanName = n => String(n || "").replace(/[^\p{L}\p{N} '\-]/gu, "").trim().slice(0, 14) || "Hero";
// ---------------- storage
const LEG = { Paladin: ["Corwin", "ashen3d_char_v1"], Mage: ["Merrin", "ashen3d_char_v1_Mage"], Rogue: ["Sable", "ashen3d_char_v1_Rogue"] };
const rd = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
export const progKey = h => h.key || "ashen3d_hero_" + h.id;
export const readProg = h => rd(progKey(h)) || null;
export function loadHeroes() {
  let st = rd(HK);
  if (!st || !Array.isArray(st.heroes)) {
    st = { heroes: [], active: null }; let act = null; try { act = localStorage.getItem("ashen3d_class"); } catch (e) {}
    for (const c of CLASSES3) { if (!LEG[c]) continue; const [name, key] = LEG[c], pr = rd(key); if (pr) st.heroes.push({ id: "legacy_" + c, name, cls: c, app: defaultApp(c), key }); }
    const a = st.heroes.find(h => h.cls === act) || st.heroes[0]; st.active = a ? a.id : null; wr(HK, st);
  }
  return st;
}
export const saveHeroes = st => wr(HK, st);
export function activeHero() { const st = loadHeroes(); return st.heroes.find(h => h.id === st.active) || null; }
export function setActive(id) { const st = loadHeroes(); st.active = id; saveHeroes(st); }
export function createHero(name, cls, app) { const st = loadHeroes(); if (st.heroes.length >= MAXH) return null; const h = { id: "h" + Date.now().toString(36) + Math.floor(Math.random() * 99), name: cleanName(name), cls, app }; st.heroes.push(h); st.active = h.id; saveHeroes(st); return h; }
export function deleteHero(id) { const st = loadHeroes(), h = st.heroes.find(x => x.id === id); if (!h) return; st.heroes = st.heroes.filter(x => x.id !== id); if (st.active === id) st.active = st.heroes[0] ? st.heroes[0].id : null; saveHeroes(st); try { localStorage.removeItem(progKey(h)); } catch (e) {} const d = rd(DELK) || []; if (!d.includes(h.id)) d.push(h.id); wr(DELK, d); }
// ---------------- cloud (account): every hero as { name, cls, app, lv, xp, rpg, ts } under its id
export async function cloudPull(API, AUTH) {
  if (!AUTH) return; const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 3500);
  try { const r = await fetch(API + "/api/save3d", { headers: { authorization: "Bearer " + AUTH.token }, signal: ctl.signal }); if (r.status === 401) return false; const j = await r.json(), d3 = j.d3 || {}, st = loadHeroes(), del = rd(DELK) || [];
    for (const id of Object.keys(d3)) { const c = d3[id]; if (!c || !CINFO[c.cls] || CINFO[c.cls].soon || !c.name || del.includes(id)) continue; let h = st.heroes.find(x => x.id === id);
      if (!h) { if (st.heroes.length >= MAXH) continue; h = { id, name: cleanName(c.name), cls: c.cls, app: Object.assign(defaultApp(c.cls), c.app || {}) }; st.heroes.push(h); }
      const loc = readProg(h); if (!loc || (c.ts || 0) > (loc.ts || 0)) wr(progKey(h), { lv: c.lv, xp: c.xp, rpg: c.rpg, ts: c.ts }); }
    if (!st.active && st.heroes[0]) st.active = st.heroes[0].id; saveHeroes(st); } catch (e) {} clearTimeout(to);
}
let pushT = 0;
export function cloudPush(API, AUTH, now) {
  if (!AUTH) return; clearTimeout(pushT);
  const go = () => { const st = loadHeroes(), d3 = {}; for (const h of st.heroes) { const p = readProg(h) || { lv: 1, xp: 0, rpg: {}, ts: 1 }; d3[h.id] = { name: h.name, cls: h.cls, app: h.app, lv: p.lv, xp: p.xp, rpg: p.rpg, ts: p.ts || 1 }; } const del = rd(DELK) || []; for (const id of del) d3[id] = null; if (!Object.keys(d3).length) return;
    fetch(API + "/api/save3d", { method: "PUT", keepalive: true, headers: { "content-type": "application/json", authorization: "Bearer " + AUTH.token }, body: JSON.stringify({ d3 }) }).then(r => { if (r.ok && del.length) wr(DELK, []); }).catch(() => {}); };
  if (now) go(); else pushT = setTimeout(go, 4000);
}
// ---------------- 3D preview
let R = null, pv = null, rafOn = false;
function stage(fov = 32) { const sc = new THREE.Scene(); sc.add(new THREE.AmbientLight(0xffffff, 1.5)); const d = new THREE.DirectionalLight(0xfff0dc, 2.4); d.position.set(3, 5, 4); sc.add(d); const rim = new THREE.DirectionalLight(0xff8a44, 1.8); rim.position.set(-3, 2, -3); sc.add(rim); const cam = new THREE.PerspectiveCamera(fov, 560 / 400, .1, 50); return { sc, cam }; }
function gl() { if (R) return R; R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false }); R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.setSize(560, 400, false); R.setClearColor(0x000000, 0); R.domElement.id = "pv"; return R; }
function lookGear(B, equip) { const sm = B.slotMats; if (!sm || !equip) return; for (const s of ["head", "chest", "legs", "boots", "cloak", "weapon", "offhand"]) { const it = equip[s], m = sm[s]; if (!m) continue; if (it) m.color.set(it.col); else m.color.copy(m.userData.def); m.emissive.setHex(it && it.rar === 4 ? 0x553300 : it && it.rar === 3 ? 0x1c0a30 : 0); } }
const PV = { st: null, hero: null, yaw: 0, tyaw: 0, spin: true, t: 0, last: 0 };
function initPV() {
  if (PV.st) return; PV.st = stage(); const { sc, cam } = PV.st; cam.position.set(0, 1.4, 6.3); cam.lookAt(0, 1.0, 0);
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.5, .16, 48), new THREE.MeshToonMaterial({ color: 0x3a2618 })); dais.position.y = -.08; sc.add(dais);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, .03, 8, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffa050 })); ring.position.y = .01; sc.add(ring); PV.ring = ring;
  const glow = new THREE.Mesh(new THREE.CircleGeometry(1.7, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff8a3c, transparent: true, opacity: .1 })); glow.position.y = -.14; sc.add(glow);
}
function setPreview(cls, app, equip, spin) { initPV(); if (PV.hero) { PV.st.sc.remove(PV.hero.root); } const B = makeChar(cls, app); lookGear(B, equip); B.root.scale.setScalar(1.15); PV.st.sc.add(B.root); PV.hero = B; PV.spin = !!spin; }
function frame(ts) {
  if (!rafOn) return; requestAnimationFrame(frame); const sel = $("select"); if (!sel || sel.hidden || !PV.hero || !gl().domElement.isConnected) return;
  const dt = Math.min(.05, (ts - (PV.last || ts)) / 1000); PV.last = ts; PV.t += dt; const B = PV.hero;
  if (PV.spin) PV.yaw += dt * .6; else PV.yaw += (PV.tyaw - PV.yaw) * Math.min(1, dt * 8);
  B.root.rotation.y = PV.yaw + (PV.spin ? 0 : Math.sin(PV.t * .8) * .06); B.chest.rotation.x = Math.sin(PV.t * 1.7) * .02; B.shL.rotation.z = .15 + Math.sin(PV.t * 1.7) * .02; B.shR.rotation.z = -.15 - Math.sin(PV.t * 1.7) * .02; PV.ring.rotation.y = PV.t * .5;
  R.render(PV.st.sc, PV.st.cam);
}
function startRaf() { if (rafOn) return; rafOn = true; requestAnimationFrame(frame); }
const thumbCache = new Map(); let TH = null;
function thumb(cls, app, equip, kind, w, h) {
  const key = cls + JSON.stringify(app) + kind + w + (equip && equip.chest ? equip.chest.col : ""); if (thumbCache.has(key)) return thumbCache.get(key);
  if (!TH) TH = stage(30); const { sc, cam } = TH; const B = makeChar(cls, app); lookGear(B, equip); sc.add(B.root); B.root.rotation.y = kind === "bust" ? .25 : .45;
  if (kind === "bust") { cam.position.set(0, 1.55, 2.6); cam.lookAt(0, 1.45, 0); } else { cam.position.set(0, 1.0, 5.6); cam.lookAt(0, .95, 0); }
  const r = gl(), pw = r.domElement.width, ph = r.domElement.height; r.render(sc, cam); const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), a = w / h, sw = Math.min(pw, ph * a), sh = sw / a; g.drawImage(r.domElement, (pw - sw) / 2, (ph - sh) / 2, sw, sh, 0, 0, w, h); sc.remove(B.root);
  const url = c.toDataURL(); thumbCache.set(key, url); return url;
}
// ---------------- screens
let selId = null, cc = null, ccStep = 1, built = false;
const call = fn => { try { fn(); } catch (e) { console.error(e); } };
function build() {
  if (built) return; built = true; const wrap = document.querySelector("#select .wrap"); if (!wrap) return;
  const rs = document.createElement("div"); rs.id = "roster"; rs.hidden = true; rs.innerHTML = `<div class="ro-grid"><section class="ro-left"><div class="ro-h">Your heroes <span id="roCount"></span></div><div id="roList"></div></section><section class="ro-stage"><div id="roStage"></div><div id="roName"></div><div id="roSpec"></div></section><section class="ro-info" id="roInfo"></section></div><div class="ro-play"><button id="roEnter" class="lg-btn" disabled>Loading the world…</button><div class="ro-hint">Click a hero to preview · Enter to play · ↑ ↓ to switch</div></div>`;
  const cr = document.createElement("div"); cr.id = "creator"; cr.hidden = true; cr.dataset.step = "1"; cr.innerHTML = `<div class="cc-top"><button id="ccBack" class="cc-btn" hidden>← Back to your heroes</button><div class="cc-stepper" id="ccStepper"></div></div>
  <div class="cc-s1"><div class="cc-title">Choose your calling</div><div class="cc-sub">Pick a class. You can raise up to five heroes.</div><div id="ccClasses"></div><div id="ccInfo"></div></div>
  <div class="cc-s23"><section class="cc-panel" id="ccOptPanel"><div class="cc-h">Appearance</div><div id="ccOpts"></div><button class="cc-btn" id="ccRand">Randomize</button></section><section class="cc-mid"><div id="ccStage"></div><div class="cc-turn"><button id="ccL">‹ Turn</button><button id="ccR">Turn ›</button></div><div class="cc-name" id="ccNameBox"><label for="ccName">Name your hero</label><input id="ccName" maxlength="14" autocomplete="off" spellcheck="false"></div></section><section class="cc-panel" id="ccSum"></section></div>
  <div class="cc-nav"><button id="ccPrev" class="cc-btn">‹ Back</button><button id="ccNext" class="lg-btn">Next: Appearance →</button><button id="ccEnter" class="lg-btn">Create hero</button></div>`;
  wrap.appendChild(rs); wrap.appendChild(cr); wire();
}
function stageTo(id) { const el = $(id), c = gl().domElement; if (c.parentNode !== el) el.appendChild(c); startRaf(); }
export function showRoster() {
  build(); const st = loadHeroes(); const sel = $("select"); sel.hidden = false; $("login").hidden = true;
  if (!st.heroes.length) { showCreator(false); return; }
  sel.className = "sel-roster"; $("creator").hidden = true; $("roster").hidden = false; $("roCount").textContent = `${st.heroes.length} / ${MAXH}`;
  if (!st.heroes.some(h => h.id === selId)) selId = st.active && st.heroes.some(h => h.id === st.active) ? st.active : st.heroes[0].id;
  renderRoster();
}
function renderRoster() {
  const st = loadHeroes(), h = st.heroes.find(x => x.id === selId); if (!h) return; const ci = CINFO[h.cls], p = readProg(h) || { lv: 1, xp: 0, rpg: {} };
  let html = ""; for (const x of st.heroes) { const pr = readProg(x) || { lv: 1 }, c = CINFO[x.cls]; html += `<button class="hcard${x.id === selId ? " sel" : ""}" data-sel="${esc(x.id)}" style="--c:${c.col}"><img width="64" height="64" src="${thumb(x.cls, x.app, (readProg(x) || {}).rpg && readProg(x).rpg.equip, "bust", 96, 96)}"><span class="hi"><b>${esc(x.name)}</b><span class="cl">${x.cls}</span><span>${c.role}</span></span><span class="lv">${pr.lv || 1}</span></button>`; }
  if (st.heroes.length < MAXH) html += `<button class="hcard empty" data-new="1"><b>+ Create a new hero</b><span>${MAXH - st.heroes.length} slot${MAXH - st.heroes.length > 1 ? "s" : ""} free</span></button>`;
  $("roList").innerHTML = html;
  setPreview(h.cls, h.app, p.rpg && p.rpg.equip, true); stageTo("roStage");
  $("roName").textContent = h.name; $("roSpec").textContent = h.cls; $("roSpec").style.setProperty("--c", ci.col);
  const lv = p.lv || 1, need = 90 + lv * 55, pct = lv >= 10 ? 100 : Math.min(100, Math.round((p.xp || 0) / need * 100)), rp = p.rpg || {}, pts = Math.max(0, lv - 1) - Object.values(rp.talents || {}).reduce((a, b) => a + b, 0);
  $("roInfo").innerHTML = `<div class="rl"><b>Level ${lv}</b><span>${ci.role}</span></div><div><div class="xpb"><i style="width:${pct}%"></i></div><div class="xpl"><span>Experience</span><span>${pct}% to level ${Math.min(10, lv + 1)}</span></div></div><div class="ro-stats"><div><b>${rp.gold || 0}</b><span>Gold</span></div><div><b>${rp.potions ?? 1}</b><span>Potions</span></div><div><b>${avgIlvl({ equip: rp.equip || {} })}</b><span>Gear</span></div></div><div class="ro-rows"><div><span>Unspent talent points</span><em>${pts}</em></div><div><span>Last played</span><em>${p.ts ? ago(p.ts) : "Never"}</em></div></div><button class="ro-del" data-del="${esc(h.id)}">Delete hero</button>`;
  const eb = $("roEnter"); if (window.__ashenReady) { eb.disabled = false; eb.textContent = "Enter Emberwatch"; } else { eb.disabled = true; eb.textContent = "Loading the world…"; }
}
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "Just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " days ago"; };
function play() { const st = loadHeroes(), h = st.heroes.find(x => x.id === selId); if (!h) return; if (st.active === h.id) { window.__enter && window.__enter(); } else { setActive(h.id); const b = $("roEnter"); b.disabled = true; b.textContent = "Loading hero…"; location.reload(); } }
export function showCreator(back) {
  build(); const sel = $("select"); sel.hidden = false; sel.className = "sel-roster"; $("login").hidden = true; $("roster").hidden = true; $("creator").hidden = false; $("ccBack").hidden = !back;
  const first = CLASSES3[0]; cc = { cls: "Paladin", face: 0, app: defaultApp("Paladin"), name: "" }; ccStep = 1; setStep(1); renderCreator();
}
function setStep(n) { ccStep = n; $("creator").dataset.step = n; $("ccPrev").hidden = n === 1; $("ccNext").hidden = n === 3; $("ccEnter").hidden = n !== 3; $("ccNext").textContent = n === 1 ? "Next: Appearance →" : "Next: Name →";
  $("ccStepper").innerHTML = ["Class", "Appearance", "Name"].map((t, i) => `<span class="st${i + 1 === n ? " on" : i + 1 < n ? " done" : ""}"><i>${i + 1}</i>${t}</span>`).join('<span class="ln"></span>');
  if (n > 1) { setPreview(cc.cls, cc.app, null, false); stageTo("ccStage"); } if (n === 3) setTimeout(() => { try { $("ccName").focus(); } catch (e) {} }, 30); }
const OPTS = [["skin", "Skin", "swatch", "SKIN"], ["hair", "Hair style", "pick", "HAIRS"], ["hairColor", "Hair colour", "swatch", "HAIRC"], ["beard", "Beard", "pick", "BEARDS"], ["mark", "Marking", "pick", "MARKS"], ["eyes", "Eyes", "swatch", "EYEC"], ["outfit", "Outfit colour", "swatch", "OUTFIT"], ["helm", "Headgear", "pick", "HELMS"]];
function renderCreator() {
  const a = cc.app;
  $("ccOpts").innerHTML = OPTS.map(([k, label, kind, tab]) => kind === "swatch" ? `<div class="cc-row"><label>${label}</label><div class="sw">${AP[tab].map((c, i) => `<button data-k="${k}" data-i="${i}" class="${a[k] === i ? "on" : ""}" style="background:${c}" aria-label="${label} ${i + 1}"></button>`).join("")}</div></div>` : `<div class="cc-row"><label>${label}</label><div class="pk"><button data-k="${k}" data-d="-1" aria-label="Previous ${label}">‹</button><span>${AP[tab][a[k]]}</span><button data-k="${k}" data-d="1" aria-label="Next ${label}">›</button></div></div>`).join("");
  $("ccClasses").innerHTML = ORDER.map(c => { const ci = CINFO[c]; return `<button class="cls${cc.cls === c ? " on" : ""}${ci.soon ? " soon" : ""}" data-c="${c}" style="--cc:${ci.col}">${ci.soon ? '<div class="ph">Coming soon</div>' : `<img src="${thumb(c, defaultApp(c), null, "full", 210, 220)}" width="210" height="220">`}<span class="cn"><b>${c}</b><span>${ci.role}</span></span></button>`; }).join("");
  const ci = CINFO[cc.cls];
  $("ccInfo").innerHTML = `<div><span class="ci-l">${cc.cls} abilities</span><div class="chips">${(ci.abil || ["Coming soon"]).map(x => `<span>${x}</span>`).join("")}</div>${ci.hp ? `<div class="stat"><span>Health <b>${ci.hp}</b></span></div>` : ""}</div><div><span class="ci-l">Specializations</span><div class="ci-specs">${ci.specs.length ? ci.specs.map(s => `<div class="spec" style="--c:${s[2]}"><b>${s[0]}</b> <em>${s[1]}</em></div>`).join("") : `<div class="spec"><b>Specializations</b> <em>arrive with the talent trees</em></div>`}</div></div>`;
  $("ccSum").innerHTML = `<div class="cc-h" style="color:${ci.col}">${cc.cls}</div><div class="sr">${ci.role}</div><ul>${ci.lines.map(l => `<li>${l}</li>`).join("")}</ul>`;
  $("ccNext").disabled = !!ci.soon; $("ccNext").style.opacity = ci.soon ? .5 : 1;
}
function refreshPV() { setPreview(cc.cls, cc.app, null, false); }
function randomize() { const r = n => Math.floor(Math.random() * n), a = cc.app; a.skin = r(AP.SKIN.length); a.hair = r(AP.HAIRS.length); a.hairColor = r(AP.HAIRC.length); a.beard = Math.random() < .45 ? 1 + r(3) : 0; a.mark = Math.random() < .35 ? 1 + r(3) : 0; a.eyes = r(AP.EYEC.length); a.outfit = r(AP.OUTFIT.length); }
function wire() {
  $("roList").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.sel) { selId = b.dataset.sel; renderRoster(); } else if (b.dataset.new) showCreator(true); });
  $("roInfo").addEventListener("click", e => { const b = e.target.closest("[data-del]"); if (!b) return; if (b.dataset.conf) { const was = loadHeroes().active === b.dataset.del; deleteHero(b.dataset.del); if (was) { location.reload(); return; } showRoster(); window.__cloudPush && window.__cloudPush(true); } else { b.dataset.conf = "1"; b.textContent = "Really delete?"; b.classList.add("danger"); setTimeout(() => { if (b.isConnected) { delete b.dataset.conf; b.textContent = "Delete hero"; b.classList.remove("danger"); } }, 3500); } });
  $("roEnter").addEventListener("click", play); $("ccBack").addEventListener("click", showRoster);
  $("ccClasses").addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (!b) return; cc.cls = b.dataset.c; if (!CINFO[cc.cls].soon) cc.app = defaultApp(cc.cls); renderCreator(); });
  $("ccOpts").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const k = b.dataset.k, a = cc.app, tab = OPTS.find(o => o[0] === k)[3]; if (b.dataset.i != null) a[k] = +b.dataset.i; else { const n = AP[tab].length; a[k] = (a[k] + +b.dataset.d + n) % n; } renderCreator(); refreshPV(); });
  $("ccRand").addEventListener("click", () => { randomize(); renderCreator(); refreshPV(); });
  $("ccL").addEventListener("click", () => { PV.tyaw += Math.PI / 4; }); $("ccR").addEventListener("click", () => { PV.tyaw -= Math.PI / 4; });
  $("ccNext").addEventListener("click", () => { if (CINFO[cc.cls].soon) return; setStep(ccStep + 1); }); $("ccPrev").addEventListener("click", () => setStep(ccStep - 1));
  $("ccEnter").addEventListener("click", () => { const h = createHero($("ccName").value, cc.cls, cc.app); if (!h) return; window.__cloudPush && window.__cloudPush(true); $("ccEnter").disabled = true; $("ccEnter").textContent = "Creating…"; location.reload(); });
  $("ccName").addEventListener("keydown", e => { if (e.code === "Enter") { e.preventDefault(); $("ccEnter").click(); } e.stopPropagation(); });
  addEventListener("keydown", e => { const s = $("select"); if (!s || s.hidden || $("roster").hidden || (e.target && e.target.tagName === "INPUT")) return; if (e.code === "Enter") { play(); e.preventDefault(); } else if (e.code === "ArrowDown" || e.code === "ArrowUp") { const ids = loadHeroes().heroes.map(h => h.id), k = ids.indexOf(selId); selId = ids[(k + (e.code === "ArrowDown" ? 1 : ids.length - 1)) % ids.length]; renderRoster(); e.preventDefault(); } });
  addEventListener("ashen-ready", () => { if (!$("roster").hidden) renderRoster(); });
}
window.__roster = () => call(showRoster); window.__rosterRefresh = () => { if (built && !$("roster").hidden) call(renderRoster); };
dispatchEvent(new Event("ashen-heroes-ready"));
