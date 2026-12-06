// Ashen Realms 3D bows: the 2D game's 25 bows (5 rarities x 5 looks) as toon meshes, plus 2D-style icons.
// makeBow(rarity, look) -> { g, update(t), name }. Grip at the origin, limbs along +-Y, belly toward +X, string on the -X side.
import * as THREE from "./three.module.min.js";
import { GEAR } from "./swords.js?v=179659351319489";
const { toon, flat, OUT, solid, glowTexture } = GEAR;
// ---- data copied from the 2D game
export const RB = [
  { n: 'Common', c: '#8b8378', glow: 0, sub: 'Plain hunting bows. Different woods and limb shapes, no decoration.' },
  { n: 'Uncommon', c: '#4f9a4a', glow: 0, sub: 'Tinted limbs with a small gem set into the grip.' },
  { n: 'Rare', c: '#3f7fd0', glow: 1, sub: 'Dark limbs with glowing runes and a faint halo.' },
  { n: 'Epic', c: '#9a4fd0', glow: 2, sub: 'Spiked tips, bone ribs and skull grips, with a burning edge.' },
  { n: 'Legendary', c: '#e8892a', glow: 3, sub: 'Huge crowned bows wreathed in flame and light.' }
];
// [name, desc, shape, body, accent, metal, grip, deco]
export const BV = [
  [['Hunter\'s Longbow','Gentle long arc.','long','#8a6a3a',null,'#6a6a70','#4a3322','-'],['Short Bow','Tight and quick.','short','#7a5a30',null,'#6a6a70','#3a2a1c','-'],['Yew Recurve','Tips curl forward.','recurve','#6a4a2a',null,'#6a6a70','#4a3322','-'],['Horn Bow','Pale horn limbs.','horn','#a89870',null,'#6a5a4a','#3a2a1c','-'],['Twin Limb','Double-limbed training bow.','twin','#7a6040',null,'#6a6a70','#4a3322','-']],
  [['Verdant Longbow','Green wood, vine wrap.','long','#5a7a4a','#c8e8c0','#6a7a60','#3a3020','gem'],['Teal Recurve','Teal limbs.','recurve','#4a7a74','#a8e8d8','#4a6a62','#2e2a22','gem'],['Briar Short','Thorny short bow.','short','#6a7a3a','#d0e090','#6a7040','#3a3320','gem'],['Ashen Horn','Grey horn composite.','horn','#8a9a82','#e0f0c0','#5a6a50','#33281c','gem'],['Mossy Twin','Twin limbs, mossy.','twin','#4a6a40','#b8f0a0','#5a7a50','#2a3020','gem']],
  [['Nightglass Bow','Dark limbs, blue runes.','long','#2a3248','#9fb8dc','#222a44','#1c1822','gem'],['Frostbite','Icy recurve.','recurve','#4a6a88','#bfe4ff','#34506a','#1c2430','gem'],['Stormcaller','Short and storm-lit.','short','#2a3a60','#8fd0ff','#222a44','#1a1e2a','gem'],['Tidebreaker','Teal horn bow.','horn','#2a5a68','#80e0f0','#1c3a44','#14202a','gem'],['Indigo Twin','Twin indigo limbs.','twin','#34346a','#a8a8ff','#24244a','#1a1a30','gem']],
  [['Voidwhisper','Skull grip, violet glow.','long','#3a2a52','#c3aee0','#2a1c3c','#17121f','skull'],['Plague Recurve','Spiked curling tips.','recurve','#3c2a4a','#e0a8ff','#2c1c3a','#1a1428','skull'],['Crypt Horn','Bone-ribbed horn bow.','horn','#2a1c3a','#b080ff','#241838','#161020','bone'],['Wraith Short','Short bow, pink fire.','short','#3a1c3a','#ff80d0','#2a1428','#1a1020','skull'],['Bone Choir','Twin bone limbs.','twin','#d8d0b8','#a0a0ff','#222038','#140e1c','bone']],
  [['Dawnbreaker','Gold longbow, burning.','long','#f0e0b0','#ffd060','#b08a30','#2a1c10','flame'],['Emberwake','Flaming recurve.','recurve','#6a2a20','#ff7a3a','#2a1210','#1a0c0c','flame'],['Moonreaver','White-gold horn bow.','horn','#e8e8f0','#fff2c8','#a09878','#14121a','gem'],['Gravemother','Short, red fire.','short','#4a2028','#ff5a4a','#2a1018','#180c10','flame'],['Soulsaw','Emerald twin limbs.','twin','#24503a','#7fffa8','#142018','#0e1612','flame']]
];
const BOW_PATH = { long: 'M17 3C44 12 44 68 17 77', short: 'M17 3C62 8 62 72 17 77', recurve: 'M17 3C22 12 20 14 28 18C52 28 52 52 28 62C20 66 22 68 17 77', horn: 'M17 3C46 12 46 68 17 77', twin: 'M17 3C44 12 44 68 17 77' };
const OLC = "#0b0807";
export const names = BV.map(r => r.map(x => x[0]));
const K = .55 / 37;
// path "M x y C ... " -> list of cubic segments
const segsOf = d => { const n = d.replace(/[MC]/g, " ").trim().split(/[\s,]+/).map(Number); const out = []; let p = [n[0], n[1]]; for (let i = 2; i + 5 < n.length + 1; i += 6) { const s = [p, [n[i], n[i + 1]], [n[i + 2], n[i + 3]], [n[i + 4], n[i + 5]]]; out.push(s); p = s[3]; } return out; };
const bz = (P, t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; return [a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0], a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1]]; };

export function makeBow(r, v) {
  r = Math.max(0, Math.min(4, r | 0)); v = Math.max(0, Math.min(4, v | 0));
  const [name, , shape, body, acc, metal, grip, deco] = BV[r][v], G = RB[r].glow, ac = acc || "#ffffff", d = BOW_PATH[shape];
  const bx = shape === "short" ? 51 : shape === "recurve" ? 41 : 37, w = shape === "horn" ? 8 : shape === "short" ? 5.5 : 5;
  const P3 = (x, y, z = 0) => new THREE.Vector3((x - bx) * K, (40 - y) * K, z);
  const g = new THREE.Group(), fx = [], Bm = toon(body, G ? ac : 0, G * .06), Mm = toon(metal);
  const pathPts = dd => { const o = []; for (const s of segsOf(dd)) for (let i = 0; i < 16; i++) o.push(bz(s, i / 16)); const sg = segsOf(dd); const l = sg[sg.length - 1][3]; o.push(l); return o.map(([x, y]) => P3(x, y)); };
  const limb = (dd, ww, mat) => { const c = new THREE.CatmullRomCurve3(pathPts(dd)); const ws = shape === "horn" ? .8 : 1; const m = new THREE.Mesh(new THREE.TubeGeometry(c, 60, ww / 2 * K, 8), mat); m.scale.z = ws; g.add(m); const o = new THREE.Mesh(new THREE.TubeGeometry(c, 60, (ww / 2 + 1.4) * K, 8), OUT); g.add(o); return c; };
  // limbs
  if (shape === "twin") { limb("M17 16C36 24 36 56 17 64", 3.5, Bm); for (const [a, b] of [[[25, 24], [31, 21]], [[25, 56], [31, 59]]]) { const A = P3(...a), Bp = P3(...b), m = solid(g, new THREE.CylinderGeometry(1 * K, 1 * K, A.distanceTo(Bp) + 2 * K, 6), Mm, .003); m.position.copy(A).add(Bp).multiplyScalar(.5); m.rotation.z = Math.atan2(Bp.y - A.y, Bp.x - A.x) - Math.PI / 2; } }
  const main = limb(d, w, Bm);
  // string
  { const A = P3(17, 3), Bp = P3(17, 77), s = new THREE.Mesh(new THREE.CylinderGeometry(.0045, .0045, A.distanceTo(Bp), 5), toon("#ece4cc")); s.position.copy(A).add(Bp).multiplyScalar(.5); g.add(s); }
  // bone ribs
  if (deco === "bone") for (let i = 0; i < 5; i++) { const t = (i + 1) / 6, y = 3 + t * 74, x = bx - 3 - 6 * Math.sin(Math.PI * t); const m = solid(g, new THREE.CylinderGeometry(1.4 * K, 1.4 * K, 8 * K, 6), toon("#e6dfcc"), .003); m.position.copy(P3(x + .5, y)); m.rotation.z = Math.PI / 2; }
  // glow: aura round the limb, a bright edge line and rune chevrons
  if (G) {
    const au = new THREE.Mesh(new THREE.TubeGeometry(main, 60, (w + 6) / 2 * K, 8), flat(ac, (G >= 3 ? .3 : .16) * (new THREE.Color(body).getHSL({}).l > .8 ? .5 : 1), true)); g.add(au); fx.push({ k: "aura", m: au, b: au.material.opacity });
    const ed = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pathPts(d).map(p => p.clone().add(new THREE.Vector3(2 * K + w / 2 * K * .6, 0, 0)))), 60, .7 * K, 5), flat(ac)); g.add(ed);
    const rm = flat(ac); for (const y of [20, 32, 48, 60]) { const x = bx - 3 + (y < 40 ? -(40 - y) * .12 : -(y - 40) * .12); for (const z of [1, -1]) { const ch = new THREE.Group(); ch.position.copy(P3(x, y, z * (w / 2 + .3) * K)); g.add(ch); for (const [a, b] of [[[-2, 0], [2, 2]], [[2, 2], [-2, 4]]]) { const A = new THREE.Vector3(a[0] * K, -a[1] * K, 0), Bp = new THREE.Vector3(b[0] * K, -b[1] * K, 0), m = new THREE.Mesh(new THREE.CylinderGeometry(.6 * K, .6 * K, A.distanceTo(Bp), 4), rm); m.position.copy(A).add(Bp).multiplyScalar(.5); m.rotation.z = Math.atan2(Bp.y - A.y, Bp.x - A.x) - Math.PI / 2; ch.add(m); } } }
  }
  // tips
  for (const y of [3, 77]) { const k = y < 40 ? 1 : -1; if (G >= 2) { const c = solid(g, new THREE.ConeGeometry(3 * K, 10 * K, 6), Mm, .004); c.position.copy(P3(17, y - k * 3)); c.rotation.z = k > 0 ? 0 : Math.PI; } else { const b = solid(g, new THREE.SphereGeometry(3 * K, 10, 8), Mm, .004); b.position.copy(P3(17, y)); } }
  // grip, wraps and decoration
  const gp = solid(g, new THREE.CylinderGeometry(4.6 * K, 4.6 * K, 18 * K, 10), toon(grip)); gp.position.copy(P3(bx + .5, 40)); gp.scale.z = .8;
  const wm = toon(new THREE.Color(grip).multiplyScalar(.55).getStyle()); for (let y = 34; y < 48; y += 4) { const t = new THREE.Mesh(new THREE.TorusGeometry(4.7 * K, .6 * K, 5, 12), wm); t.position.copy(P3(bx + .5, y + 1)); t.rotation.x = Math.PI / 2 + .25; g.add(t); }
  if (deco === "gem" || deco === "flame") for (const z of [1, -1]) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(3.4 * K), G ? flat(acc || "#d9b24c") : toon(acc || "#d9b24c", acc || "#d9b24c", .3)); m.scale.set(.8, 1.5, .5); m.position.copy(P3(bx + .5, 40, z * 3.8 * K)); g.add(m); }
  if (deco === "skull") for (const z of [1, -1]) { const k = new THREE.Group(); k.position.copy(P3(bx + .5, 40, z * 3.6 * K)); g.add(k); const h = solid(k, new THREE.SphereGeometry(5 * K, 12, 10), toon("#e6dfcc"), .004); h.scale.z = .55; for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(1.3 * K, 8, 6), flat(ac)); e.position.set(sx * 1.7 * K, .6 * K, z * 2.6 * K); k.add(e); } }
  if (deco === "flame") { const s = new THREE.Shape(), q = (x, y) => [x * K, -y * K]; s.moveTo(...q(0, 0)); s.quadraticCurveTo(...q(-4, -5), ...q(0, -12)); s.quadraticCurveTo(...q(1, -7), ...q(4, -7)); s.quadraticCurveTo(...q(6, -10), ...q(4, -14)); s.quadraticCurveTo(...q(10, -8), ...q(4, 0)); s.lineTo(0, 0);
    const fg = new THREE.ShapeGeometry(s), m1 = flat(ac, .9, true), m2 = flat(0xffffff, .5, true);
    for (const [x, y, dir] of [[bx + 8, 24, 1], [bx + 8, 56, -1], [22, 8, 1], [22, 72, -1]]) { const f = new THREE.Group(); f.position.copy(P3(x, y)); f.scale.y = dir; g.add(f); for (const ry of [0, Math.PI / 2]) { const a = new THREE.Mesh(fg, m1); a.rotation.y = ry; f.add(a); const c = new THREE.Mesh(fg, m2); c.rotation.y = ry; c.scale.setScalar(.5); f.add(c); } fx.push({ k: "flame", m: f, d: dir, ph: x + y }); } }
  if (G >= 1) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: ac, transparent: true, opacity: G >= 3 ? .45 : .14 + G * .08, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.copy(P3(bx - 6, 40)); sp.scale.set(.7, 1.25, 1); g.add(sp); fx.push({ k: "halo", m: sp, b: sp.material.opacity }); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { g, name, rar: r, look: v, update(t) { for (const f of fx) { if (f.k === "flame") { const s = 1 + Math.sin(t * 11 + f.ph) * .18 + Math.sin(t * 23 + f.ph * 2) * .08; f.m.scale.set(1, s * f.d, 1); } else f.m.material.opacity = f.b * (.8 + .2 * Math.sin(t * (f.k === "aura" ? 2.4 : 3))); } } };
}

// ---- 2D icon (same SVG as the 2D game)
function drawBow(r, v) {
  const [, , shape, body, acc, metal, grip, deco] = v, G = RB[r].glow, d = BOW_PATH[shape], ac = acc || '#fff';
  const bx = shape === 'short' ? 51 : shape === 'recurve' ? 41 : 37, w = shape === 'horn' ? 8 : shape === 'short' ? 5.500 : 5;
  let s = '';
  if (G) s += `<path d="${d}" fill="none" stroke="${ac}" stroke-width="${w + 6}" opacity="${G >= 3 ? .6 : .4}" filter="url(#bl)"/>`;
  const limb = (dd, ww, col) => `<path d="${dd}" fill="none" stroke="${OLC}" stroke-width="${ww + 3}" stroke-linecap="round"/><path d="${dd}" fill="none" stroke="${col}" stroke-width="${ww}" stroke-linecap="round"/><path d="${dd}" fill="none" stroke="#fff" stroke-width="1" opacity=".25" transform="translate(-1 0)"/>`;
  if (shape === 'twin') s += limb('M17 16C36 24 36 56 17 64', 3.500, body) + `<path d="M25 24L31 21M25 56L31 59" stroke="${metal}" stroke-width="2"/>`;
  s += limb(d, w, body);
  if (deco === 'bone') for (let i = 0; i < 5; i++) { const t = (i + 1) / 6, y = 3 + t * 74, x = bx - 3 - 6 * Math.sin(Math.PI * t); s += `<path d="M${(x - 3).toFixed(1)} ${y.toFixed(1)}l7 0" stroke="${OLC}" stroke-width="2.600"/><path d="M${(x - 3).toFixed(1)} ${y.toFixed(1)}l7 0" stroke="#e6dfcc" stroke-width="1.300"/>`; }
  if (G) s += `<path d="${d}" fill="none" stroke="${ac}" stroke-width="1.400" opacity=".95" transform="translate(2 0)"/>`;
  if (G) for (const y of [20, 32, 48, 60]) { const x = bx - 3 + (y < 40 ? -(40 - y) * .12 : -(y - 40) * .12); s += `<path d="M${x - 2} ${y}l4 2-4 2" fill="none" stroke="${ac}" stroke-width="1.200" opacity=".95"/>`; }
  // tips
  const tip = y => { const k = y < 40 ? -1 : 1; if (G >= 2) return `<path d="M13 ${y}L17 ${y + k * 9}L21 ${y}Z" fill="${metal}" stroke="${OLC}" stroke-width="1.600" stroke-linejoin="round"/>`; return `<circle cx="17" cy="${y}" r="3" fill="${metal}" stroke="${OLC}" stroke-width="1.400"/>`; };
  s += tip(3) + tip(77);
  // grip
  s += `<rect x="${bx - 4}" y="31" width="9" height="18" rx="3" fill="${grip}" stroke="${OLC}" stroke-width="1.800"/>`;
  for (let y = 34; y < 48; y += 4) s += `<path d="M${bx - 4} ${y}l9 2" stroke="#000" stroke-width="1" opacity=".5"/>`;
  if (deco === 'gem' || deco === 'flame') s += `<path d="M${bx + .5} 34l3 6-3 6-3-6z" fill="${acc || '#d9b24c'}" stroke="${OLC}" stroke-width="1.200"/>`;
  if (deco === 'skull') s += `<ellipse cx="${bx + .5}" cy="40" rx="5" ry="5.500" fill="#e6dfcc" stroke="${OLC}" stroke-width="1.400"/><circle cx="${bx - 1.200}" cy="39" r="1.300" fill="${ac}"/><circle cx="${bx + 2.200}" cy="39" r="1.300" fill="${ac}"/>`;
  if (deco === 'flame') { const fl = (x, y, dir) => `<path d="M${x} ${y}q-4 ${-5 * dir} 0 ${-12 * dir} q1 ${5 * dir} 4 ${5 * dir} q2 ${-3 * dir} 0 ${-7 * dir} q6 ${6 * dir} 0 ${14 * dir}z" fill="${ac}" opacity=".9" stroke="${OLC}" stroke-width=".6"/>`; s += fl(bx + 8, 24, 1) + fl(bx + 8, 56, -1) + fl(22, 8, 1) + fl(22, 72, -1); }
  return s;
}


const iconCache = {};
export function bowIcon(r, v) { r = Math.max(0, Math.min(4, r | 0)); v = Math.max(0, Math.min(4, v | 0)); const k = r * 5 + v; return iconCache[k] || (iconCache[k] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -8 88 96" width="176" height="192"><defs><filter id="bl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5"/></filter></defs>${drawBow(r, BV[r][v])}</svg>`)); }
export const bowLook = it => it && it.vis && it.vis.v != null ? Math.max(0, Math.min(4, it.vis.v | 0)) : (([...String(it && it.id || "")].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 17) >>> 0) % 5);
