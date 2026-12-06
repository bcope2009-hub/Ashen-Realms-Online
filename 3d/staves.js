// Ashen Realms 3D staves (Mage) and scepters (Priest): the 2D game's 50 looks (5 rarities x 5 heads per family) as toon meshes.
// makeStaff(rarity, look 0-9, 0-4 mage / 5-9 priest) -> { g, update(t), name, orbCol, top }. Upright: base at origin, head up +Y (~2.3 tall).
import * as THREE from "./three.module.min.js";
import { GEAR } from "./swords.js?v=179659609611560";
const { toon, flat, OUT, solid, glowTexture } = GEAR;
const RT = [{ n: "Common", c: "#8b8378", glow: 0 }, { n: "Uncommon", c: "#4f9a4a", glow: 0 }, { n: "Rare", c: "#3f7fd0", glow: 1 }, { n: "Epic", c: "#9a4fd0", glow: 2 }, { n: "Legendary", c: "#e8892a", glow: 3 }];
export { RT };
// [name, desc, head, body, accent, metal, wood]  (same table as the 2D game)
export const TV = {
  mage: [
    [['Apprentice Staff','Plain wood, iron claw.','claw','#9a9a9e',null,'#6a6a70','#6a4a2a'],['Crooked Branch','A twisting branch.','branch','#6a4a2a',null,'#5a4026','#6a4a2a'],['Wanderer\'s Staff','Moon cradle.','crescent','#8f959c',null,'#6a6a70','#7a6040'],['Iron Cage Staff','Ring cage.','cage','#8f959c',null,'#5a5a62','#4a3322'],['Shard Staff','A raw crystal shard.','spire','#a0a0a4',null,'#5a5a60','#5a4026']],
    [['Verdant Staff','Green claw.','claw','#a9b8a2','#c8e8c0','#6a7a60','#3a3020'],['Teal Crescent','Teal moon cradle.','crescent','#6f9f94','#a8e8d8','#4a6a62','#2e2a22'],['Briar Staff','Thorny branch.','branch','#8d9a62','#d0e090','#6a7040','#3a3320'],['Moss Cage','Mossy ring cage.','cage','#9aa88a','#e0f0c0','#5a6a50','#33281c'],['Jade Spire','Jade shards.','spire','#7fa070','#b8f0a0','#5a7a50','#2a3020']],
    [['Nightglass Staff','Dark claw, blue runes.','claw','#5a6a8a','#9fb8dc','#2a3248','#1c1822'],['Frostbite','Icy crescent.','crescent','#7a9ab8','#bfe4ff','#34506a','#1c2430'],['Stormcaller','Storm-lit branch.','branch','#4a5a80','#8fd0ff','#222a44','#1a1e2a'],['Tidebreaker','Teal ring cage.','cage','#3a6a78','#80e0f0','#1c3a44','#14202a'],['Indigo Spire','Indigo shards.','spire','#4a4a7a','#a8a8ff','#24244a','#1a1a30']],
    [['Voidwhisper','Skull-clawed staff.','claw','#4a3a62','#c3aee0','#2a1c3c','#17121f'],['Plague Branch','Thorned branch.','branch','#4c3a5a','#e0a8ff','#2c1c3a','#1a1428'],['Crypt Cage','Bone cage.','cage','#3c2c4c','#b080ff','#241838','#161020'],['Wraith Crescent','Pink-fire cradle.','crescent','#4a2c4a','#ff80d0','#2a1428','#1a1020'],['Bone Choir','Bone spire.','spire','#d8d0b8','#a0a0ff','#222038','#140e1c']],
    [['Dawnbreaker','Gold claw, burning.','claw','#f0e0b0','#ffd060','#b08a30','#2a1c10'],['Emberwake','Flaming branch.','branch','#6a2a20','#ff7a3a','#2a1210','#1a0c0c'],['Moonreaver','White-gold crescent.','crescent','#e8e8f0','#fff2c8','#a09878','#14121a'],['Gravemother','Red-fire cage.','cage','#4a2028','#ff5a4a','#2a1018','#180c10'],['Soulsaw','Emerald spire.','spire','#24503a','#7fffa8','#142018','#0e1612']]
  ],
  priest: [
    [['Pilgrim\'s Rod','A simple sun rod.','sun','#b0a070',null,'#8a7a50','#6a4a2a'],['Chapel Scepter','Plain cross.','cross','#9a9a9e',null,'#6a6a70','#5a4026'],['Altar Mace','Flanged mace head.','mace','#8f959c',null,'#5a5a62','#4a3322'],['Votive Staff','Winged holy staff.','wing','#a8a8a0',null,'#6a6a70','#7a6040'],['Humble Halo','A ring of iron.','halo','#9a9a9e',null,'#5a5a60','#6a4a2a']],
    [['Verdant Scepter','Green sun.','sun','#a9b8a2','#c8e8c0','#6a7a60','#3a3020'],['Teal Mace','Teal flanges.','mace','#6f9f94','#a8e8d8','#4a6a62','#2e2a22'],['Briar Rod','Thorny wings.','wing','#8d9a62','#d0e090','#6a7040','#3a3320'],['Moss Halo','Mossy ring.','halo','#9aa88a','#e0f0c0','#5a6a50','#33281c'],['Jade Cross','Jade cross.','cross','#7fa070','#b8f0a0','#5a7a50','#2a3020']],
    [['Dawnlight','Blue-lit sun.','sun','#5a6a8a','#9fb8dc','#2a3248','#1c1822'],['Frostgrace','Icy cross.','cross','#7a9ab8','#bfe4ff','#34506a','#1c2430'],['Stormward','Storm mace.','mace','#4a5a80','#8fd0ff','#222a44','#1a1e2a'],['Tidewarden','Teal wings.','wing','#3a6a78','#80e0f0','#1c3a44','#14202a'],['Indigo Vigil','Indigo halo.','halo','#4a4a7a','#a8a8ff','#24244a','#1a1a30']],
    [['Voidward','Dark sun, skull.','sun','#4a3a62','#c3aee0','#2a1c3c','#17121f'],['Plague Saint','Violet cross.','cross','#4c3a5a','#e0a8ff','#2c1c3a','#1a1428'],['Crypt Warden','Heavy flanged mace.','mace','#3c2c4c','#b080ff','#241838','#161020'],['Wraith Choir','Pink-fire wings.','wing','#4a2c4a','#ff80d0','#2a1428','#1a1020'],['Bone Hymn','Bone halo.','halo','#d8d0b8','#a0a0ff','#222038','#140e1c']],
    [['Sunbreaker','Golden sun, burning.','sun','#f0e0b0','#ffd060','#b08a30','#2a1c10'],['Emberhalo','Flaming halo.','halo','#6a2a20','#ff7a3a','#2a1210','#1a0c0c'],['Moonhalo','White-gold wings.','wing','#e8e8f0','#fff2c8','#a09878','#14121a'],['Gravewarden','Red-fire mace.','mace','#4a2028','#ff5a4a','#2a1018','#180c10'],['Soulwarden','Emerald cross.','cross','#24503a','#7fffa8','#142018','#0e1612']]
  ]
};
const clamp = (x, n) => Math.max(0, Math.min(n, (+x | 0) || 0));
export const row = (r, v) => (v >= 5 ? TV.priest : TV.mage)[clamp(r, 4)][clamp(v, 9) % 5];

// 2D sprite space: x runs butt (2) -> head (~150), y=40 is the shaft line. 3D: Y up the shaft, X across.
const K = 1.8 / 118, P = (x, y) => new THREE.Vector3((y - 40) * K, (x - 2) * K, 0);
const HY = (126 - 2) * K; // head centre height
function tube(parent, pts, w, mat, closed = false, ow = 1.4) {
  const c = pts.length === 4 && !closed ? new THREE.CubicBezierCurve3(...pts) : new THREE.CatmullRomCurve3(pts, closed);
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, 24, w / 2 * K, 7, closed), mat); parent.add(m);
  if (ow) { const o = new THREE.Mesh(new THREE.TubeGeometry(c, 24, (w / 2 + ow) * K, 7, closed), OUT); parent.add(o); }
  // round caps
  if (!closed) for (const t of [0, 1]) { const s = new THREE.Mesh(new THREE.SphereGeometry(w / 2 * K, 8, 6), mat); s.position.copy(c.getPoint(t)); parent.add(s); }
  return m;
}
const cub = (x0, y0, x1, y1, x2, y2, x3, y3) => [P(x0, y0), P(x1, y1), P(x2, y2), P(x3, y3)];
// spin a group of parts round the shaft so flat 2D heads read as 3D
function around(parent, n, fn, off = 0) { for (let i = 0; i < n; i++) { const g = new THREE.Group(); g.position.y = 0; g.rotation.y = off + i * Math.PI * 2 / n; parent.add(g); fn(g, i); } }
function flatShape(parent, pts, mat, depth = .03) { const s = new THREE.Shape(); pts.forEach(([x, y], i) => { const p = P(x, y); i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y); }); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: .006, bevelSize: .004, bevelSegments: 1 }); g.translate(0, 0, -depth / 2); return solid(parent, g, mat, .006); }
const bez = (p0, p1, p2, p3, n = 10) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); } return o; };
let FLG = null;
const flameGeo = () => { if (FLG) return FLG; const s = new THREE.Shape(), q = (x, y) => [x * K, -y * K]; s.moveTo(...q(0, 0)); s.quadraticCurveTo(...q(-4, -5), ...q(0, -12)); s.quadraticCurveTo(...q(1, -7), ...q(4, -7)); s.quadraticCurveTo(...q(6, -10), ...q(4, -14)); s.quadraticCurveTo(...q(10, -8), ...q(4, 0)); s.lineTo(0, 0); return (FLG = new THREE.ShapeGeometry(s)); };

export function makeStaff(r, v) {
  r = clamp(r, 4); v = clamp(v, 9);
  const [name, , head, body, acc, metal, wood] = row(r, v), G = RT[r].glow, ac = acc || "#ffb060";
  const g = new THREE.Group(), fx = [], M = toon(metal), W = toon(wood), B = toon(body, G ? ac : 0, G * .08), HG = new THREE.Group(); g.add(HG);
  // shaft, grip wraps, butt cap, bands and runes
  const sh = solid(g, new THREE.CylinderGeometry(2.6 * K, 2.9 * K, 118 * K, 10), W); sh.position.y = (61 - 2) * K;
  const wm = toon(new THREE.Color(wood).multiplyScalar(.55).getStyle());
  for (let x = 14; x < 46; x += 7) { const t = new THREE.Mesh(new THREE.TorusGeometry(2.9 * K, .8 * K, 5, 12), wm); t.position.y = (x - 2) * K; t.rotation.x = Math.PI / 2 + .35; g.add(t); }
  const bt = solid(g, new THREE.SphereGeometry(4.5 * K, 12, 10), M); bt.position.y = 1 * K;
  if (G) { for (const x of [58, 78, 98]) { const b = solid(g, new THREE.CylinderGeometry(3.6 * K, 3.6 * K, 4 * K, 10), M, .004); b.position.y = (x - 2) * K; }
    const rm = flat(ac); for (const x of [66, 86]) for (const sd of [1, -1]) { const ch = new THREE.Group(); ch.position.set(0, (x - 2) * K, 0); ch.rotation.y = sd > 0 ? 0 : Math.PI; g.add(ch); tube(ch, [new THREE.Vector3(-2 * K, -2 * K, 3 * K), new THREE.Vector3(0, 0, 3.1 * K), new THREE.Vector3(2 * K, -2 * K, 3 * K)], 1.2, rm, false, 0); } }
  const col = solid(g, new THREE.CylinderGeometry(5.5 * K, 5.5 * K, 10 * K, 10), M); col.position.y = (113 - 2) * K;
  // heads
  const hx = 126, at = (x, y) => P(x, y);
  switch (head) {
    case "claw": around(HG, 3, gg => { tube(gg, cub(110, 38, 116, 22, 124, 14, 138, 20), 4, M); }, .3); tube(HG, cub(112, 40, 122, 37, 130, 38, 142, 40), 3, M); break;
    case "crescent": tube(HG, cub(116, 20, 144, 26, 144, 54, 116, 60), 6, B); for (const [x, y] of [[116, 19], [116, 61]]) { const c = solid(HG, new THREE.ConeGeometry(2.6 * K, 8 * K, 6), M, .004); c.position.copy(at(x, y)); c.rotation.z = y < 40 ? Math.PI / 2 : -Math.PI / 2; } { const c2 = new THREE.Group(); c2.rotation.y = Math.PI / 2; HG.add(c2); tube(c2, cub(120, 28, 136, 31, 136, 49, 120, 52), 3, M); } break;
    case "cage": { const c = new THREE.Vector3(0, HY, 0); for (const [rx, ry] of [[0, 0], [0, Math.PI / 2], [Math.PI / 2, 0]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(17 * K, 1.8 * K, 8, 32), M); t.position.copy(c); t.rotation.set(rx, ry, 0); if (rx) t.scale.set(.42, .42, 1); HG.add(t); const o = new THREE.Mesh(new THREE.TorusGeometry(17 * K, 3.1 * K, 8, 32), OUT); o.position.copy(c); o.rotation.copy(t.rotation); o.scale.copy(t.scale); HG.add(o); } break; }
    case "branch": around(HG, 3, gg => { tube(gg, cub(110, 40, 118, 30, 112, 22, 120, 12), 3.5, W); tube(gg, cub(112, 40, 124, 34, 130, 26, 140, 30), 3, W); const lf = solid(gg, new THREE.OctahedronGeometry(4.5 * K), B, .004); lf.scale.set(1, 1.8, .45); lf.position.copy(at(118, 9)); lf.rotation.z = -.7; }, .5); break;
    case "spire": { const mk = (len, rad, rotZ, rotY) => { const s = new THREE.Group(); s.position.y = HY - 6 * K; s.rotation.y = rotY; HG.add(s); const q = new THREE.Group(); q.rotation.z = rotZ; s.add(q); const m = solid(q, new THREE.OctahedronGeometry(1, 0), B, .005); m.scale.set(rad, len, rad); m.position.y = len * .9; };
      mk(14 * K, 5 * K, 0, 0); around(HG, 3, () => {}); for (let i = 0; i < 3; i++) mk(11 * K, 4 * K, .55, i * 2.094 + .4); for (let i = 0; i < 3; i++) mk(8 * K, 3 * K, 1.0, i * 2.094 + 1.45); break; }
    case "sun": { const c = solid(HG, new THREE.CylinderGeometry(14 * K, 14 * K, 6 * K, 20), M); c.position.y = HY; c.rotation.x = Math.PI / 2; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, L = i % 2 ? 9 : 16, ray = solid(HG, new THREE.ConeGeometry(4 * K, L * K, 4), B, .004); ray.scale.z = .5; const rr = 13 + L / 2; ray.position.set(Math.sin(a) * rr * K, HY + Math.cos(a) * rr * K, 0); ray.rotation.z = -a; } break; }
    case "cross": flatShape(HG, [[122, 8], [131, 8], [131, 32], [147, 32], [147, 41], [131, 41], [131, 65], [122, 65], [122, 41], [106, 41], [106, 32], [122, 32]].map(([x, y]) => [x, y]), B, .05); break;
    case "mace": { const prof = [[0, 110], [17, 120], [17, 136], [0, 146]].map(([rd, x]) => new THREE.Vector2(rd * K, (x - 2) * K)); const m = solid(HG, new THREE.LatheGeometry(prof, 6), B); m.rotation.y = Math.PI / 6;
      around(HG, 6, gg => { const f = solid(gg, new THREE.BoxGeometry(2.4 * K, 14 * K, 8 * K), M, .004); f.position.set(0, HY, 19 * K); }); const tp = solid(HG, new THREE.ConeGeometry(4 * K, 10 * K, 6), M, .004); tp.position.y = (151 - 2) * K; break; }
    case "wing": for (const sd of [1, -1]) { const pts = [...bez([114, 36], [100, 22], [106, 6], [134, 2]), ...bez([134, 2], [126, 14], [134, 26], [132, 36])].map(([x, y]) => [x, 40 + (y - 40) * sd]); const w = flatShape(HG, pts, B, .035); w.rotation.y = sd * .35; } break;
    case "halo": { const t1 = new THREE.Mesh(new THREE.TorusGeometry(24 * K, 2 * K, 8, 40), B); t1.position.y = HY; t1.rotation.y = Math.PI / 2; HG.add(t1); const o1 = new THREE.Mesh(new THREE.TorusGeometry(24 * K, 3.4 * K, 8, 40), OUT); o1.position.copy(t1.position); o1.rotation.copy(t1.rotation); HG.add(o1);
      const t2 = new THREE.Mesh(new THREE.TorusGeometry(15 * K, 1.5 * K, 8, 32), M); t2.position.y = HY; HG.add(t2); const o2 = new THREE.Mesh(new THREE.TorusGeometry(15 * K, 2.8 * K, 8, 32), OUT); o2.position.y = HY; HG.add(o2); fx.push({ k: "spin", m: t1, s: .6 }); break; }
  }
  // glowing orb at the head (every staff has one, as in the 2D game's held staff)
  const orb = new THREE.Mesh(new THREE.SphereGeometry(6.5 * K, 16, 12), flat(ac)); orb.position.y = HY; g.add(orb);
  const og = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: ac, transparent: true, opacity: .55 + G * .12, depthWrite: false, blending: THREE.AdditiveBlending })); og.position.y = HY; og.scale.setScalar(G >= 3 ? .9 : .45 + G * .12); g.add(og); fx.push({ k: "pulse", m: og, b: og.material.opacity, s0: og.scale.x });
  if (G >= 2) { const sk = new THREE.Group(); sk.position.set(-.0, (112 - 2) * K, 7 * K); g.add(sk); const h = solid(sk, new THREE.SphereGeometry(4.4 * K, 12, 10), toon("#e6dfcc"), .004); h.scale.z = .8; const em = flat(ac); for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(1.2 * K, 8, 6), em); e.position.set(sx * 1.6 * K, .3 * K, 3.4 * K); sk.add(e); } }
  if (G >= 3) { const m1 = flat(ac, .9, true), m2 = flat(0xffffff, .5, true); for (const [x, y] of [[120, 20], [132, 14], [144, 22]]) { const f = new THREE.Group(); const p = P(x, 40); f.position.set(p.x + (y - 40) * K * .4, p.y + 4 * K, 0); f.rotation.y = (y - 20) * .1; for (const ry of [0, Math.PI / 2]) { const a = new THREE.Mesh(flameGeo(), m1); a.rotation.y = ry; a.rotation.z = Math.PI; a.scale.setScalar(1.2); f.add(a); const b = new THREE.Mesh(flameGeo(), m2); b.rotation.y = ry; b.rotation.z = Math.PI; b.scale.setScalar(.6); f.add(b); } g.add(f); fx.push({ k: "flame", m: f, ph: x * .3 }); } }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { g, name, rar: r, look: v, orbCol: ac, top: HY, update(t) { for (const f of fx) { if (f.k === "flame") { const s = 1 + Math.sin(t * 11 + f.ph) * .18 + Math.sin(t * 23 + f.ph * 2) * .08; f.m.scale.set(1, s, 1); } else if (f.k === "pulse") { const k = 1 + Math.sin(t * 3) * .08; f.m.scale.setScalar(f.s0 * k); f.m.material.opacity = f.b * (.85 + .15 * Math.sin(t * 3)); } else if (f.k === "spin") f.m.rotation.x = t * f.s; } } };
}

// ---- 2D icon (same SVG as the 2D game)
const OLC = "#0b0807";
function drawStaff(r, v, orb) {
  const [, , head, body, acc, metal, wood] = v, G = RT[r].glow, ac = acc || '#ffb060', cx = 126, cy = 40;
  const st = (d, w, col) => `<path d="${d}" fill="none" stroke="${OLC}" stroke-width="${w + 3}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const fp = (d, col) => `<path d="${d}" fill="${col}" stroke="${OLC}" stroke-width="2" stroke-linejoin="round"/>`;
  let s = '', H = '';
  switch (head) {
    case 'claw': H = st('M110 38C116 22 124 14 138 20', 4, metal) + st('M110 42C116 58 124 66 138 60', 4, metal) + st('M112 40C122 36 130 34 142 40', 3, metal); break;
    case 'crescent': H = st('M116 20C144 26 144 54 116 60', 6, body) + fp('M114 17l8 6-9 3z', metal) + fp('M114 63l8-6-9-3z', metal); break;
    case 'cage': H = `<circle cx="${cx}" cy="${cy}" r="17" fill="none" stroke="${OLC}" stroke-width="6.500"/><circle cx="${cx}" cy="${cy}" r="17" fill="none" stroke="${metal}" stroke-width="3.500"/><ellipse cx="${cx}" cy="${cy}" rx="7" ry="17" fill="none" stroke="${OLC}" stroke-width="5"/><ellipse cx="${cx}" cy="${cy}" rx="7" ry="17" fill="none" stroke="${metal}" stroke-width="2.200"/>`; break;
    case 'branch': H = st('M110 40C118 30 112 22 120 12', 3.500, wood) + st('M110 40C118 50 112 58 120 68', 3.500, wood) + st('M112 40C124 34 130 26 140 30', 3, wood) + st('M112 40C124 46 130 54 140 50', 3, wood) + fp('M118 12l-6-8 10 4z', body) + fp('M118 68l-6 8 10-4z', body); break;
    case 'spire': H = fp('M116 34L128 6L138 32Z', body) + fp('M116 46L128 74L138 48Z', body) + fp('M122 36L150 40 122 44Z', body) + `<path d="M128 10L132 30M128 70L132 50" stroke="#fff" stroke-width="1" opacity=".4"/>`; break;
    case 'sun': { let rays = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c = Math.cos(a), si = Math.sin(a), x1 = cx + c * 13, y1 = cy + si * 13, x2 = cx + c * (i % 2 ? 21 : 29), y2 = cy + si * (i % 2 ? 21 : 29), px = -si * 4, py = c * 4; rays += `<path d="M${(x1 + px).toFixed(1)} ${(y1 + py).toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}L${(x1 - px).toFixed(1)} ${(y1 - py).toFixed(1)}Z" fill="${body}" stroke="${OLC}" stroke-width="1.700" stroke-linejoin="round"/>`; } H = rays + `<circle cx="${cx}" cy="${cy}" r="14" fill="${metal}" stroke="${OLC}" stroke-width="2"/>`; break; }
    case 'cross': H = fp(`M122 8h9v24h16v9h-16v24h-9V41h-16v-9h16z`, body) + `<path d="M124 12v50M108 36h38" stroke="#fff" stroke-width="1" opacity=".3"/>`; break;
    case 'mace': H = fp('M112 40L120 22L136 22L144 40L136 58L120 58Z', body) + fp('M126 14l-6 10h12z', metal) + fp('M126 66l-6-10h12z', metal) + fp('M148 40l-8-6v12z', metal); break;
    case 'wing': H = fp('M114 36C100 22 106 6 134 2C126 14 134 26 132 36Z', body) + fp('M114 44C100 58 106 74 134 78C126 66 134 54 132 44Z', body) + `<path d="M118 28C118 18 124 12 130 8M118 52C118 62 124 68 130 72" stroke="#fff" stroke-width="1" opacity=".35" fill="none"/>`; break;
    case 'halo': H = `<ellipse cx="${cx + 2}" cy="${cy}" rx="10" ry="26" fill="none" stroke="${OLC}" stroke-width="7"/><ellipse cx="${cx + 2}" cy="${cy}" rx="10" ry="26" fill="none" stroke="${body}" stroke-width="4"/><circle cx="${cx}" cy="${cy}" r="15" fill="none" stroke="${OLC}" stroke-width="5.500"/><circle cx="${cx}" cy="${cy}" r="15" fill="none" stroke="${metal}" stroke-width="3"/>`; break;
  }
  if (G) s += `<ellipse cx="${cx + 4}" cy="${cy}" rx="24" ry="${head === 'sun' || head === 'halo' || head === 'wing' || head === 'cross' ? 34 : 24}" fill="${ac}" opacity="${G >= 3 ? .45 : .28}" filter="url(#bl)"/>`;
  // shaft
  s += `<rect x="2" y="37.500" width="118" height="5" rx="2.500" fill="${wood}" stroke="${OLC}" stroke-width="2"/>`;
  for (let x = 14; x < 46; x += 7) s += `<path d="M${x} 37.500l3 5" stroke="#000" stroke-width="1.200" opacity=".45"/>`;
  if (G) for (const x of [58, 78, 98]) s += `<rect x="${x}" y="36" width="4" height="8" rx="1" fill="${metal}" stroke="${OLC}" stroke-width="1.200"/>`;
  if (G) for (const x of [66, 86]) s += `<path d="M${x} 36l2 4-2 4" fill="none" stroke="${ac}" stroke-width="1.300" stroke-linecap="round"/>`;
  s += `<circle cx="3" cy="40" r="4.500" fill="${metal}" stroke="${OLC}" stroke-width="1.700"/>`;
  s += H;
  s += `<rect x="108" y="35" width="10" height="10" rx="2.500" fill="${metal}" stroke="${OLC}" stroke-width="1.800"/>`;
  if (G >= 2) s += `<ellipse cx="112" cy="50" rx="4.500" ry="4.200" fill="#e6dfcc" stroke="${OLC}" stroke-width="1.300"/><circle cx="110.500" cy="49.500" r="1.100" fill="${ac}"/><circle cx="113.500" cy="49.500" r="1.100" fill="${ac}"/>`;
  if (G >= 3) { const fl = (x, y) => `<path d="M${x} ${y}q-4-5 0-12 q1 5 4 5 q2-3 0-7 q6 6 0 14z" fill="${ac}" opacity=".9" stroke="${OLC}" stroke-width=".6"/>`; s += fl(120, 20) + fl(132, 14) + fl(144, 22); }
  if (orb) s += `<circle cx="${cx}" cy="${cy}" r="12" fill="${ac}" opacity=".5" filter="url(#bl)"/><circle cx="${cx}" cy="${cy}" r="8" fill="${ac}" stroke="${OLC}" stroke-width="1.600"/><circle cx="${cx - 2}" cy="${cy - 2}" r="3" fill="#fff" opacity=".85"/>`;
  return s;
}


const iconCache = {};
export function staffIcon(r, v, sq) { r = clamp(r, 4); v = clamp(v, 9); const k = r * 10 + v + (sq ? "s" : ""); if (iconCache[k]) return iconCache[k];
  const defs = `<defs><filter id="bl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5"/></filter></defs>`, body = drawStaff(r, row(r, v), true);
  const svg = sq ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160">${defs}<g transform="translate(80 80) rotate(-45) scale(1.12) translate(-84 -40)">${body}</g></svg>` : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 2 164 76" width="328" height="152">${defs}${body}</svg>`;
  return (iconCache[k] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)); }
// look 0-4 within the family; priest items add 5
export const staffLook = it => (it && it.vis && it.vis.v != null ? clamp(it.vis.v, 4) : (([...String(it && it.id || "")].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 19) >>> 0) % 5)) + (it && it.cls === "Priest" ? 5 : 0);
