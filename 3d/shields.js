// Ashen Realms 3D shields: the 2D game's 25 shields (5 rarities x 5 shapes) as toon meshes, plus 2D-style icons.
// makeShield(rarity, look) -> { g, update(t), name }. Front face points +Z, top is +Y, centred on the boss, ~0.65 tall.
import * as THREE from "./three.module.min.js";
import { GEAR } from "./swords.js?v=179659289123378";
const { toon, flat, OUT, solid, glowTexture } = GEAR;

export const RR = [{ n: "Common", c: "#8b8378", G: 0 }, { n: "Uncommon", c: "#4f9a4a", G: 0 }, { n: "Rare", c: "#3f7fd0", G: 1 }, { n: "Epic", c: "#9a4fd0", G: 2 }, { n: "Legendary", c: "#e8892a", G: 3 }];
// palettes [main, dark trim, accent] per rarity, 5 each (same as 2D)
export const PAL = [
  [["#9a9a9e", "#6a6a70", null], ["#7a5a30", "#4a3322", null], ["#8a7a60", "#5a4a3a", null], ["#8c7a6a", "#5a4a3a", null], ["#6a6a74", "#3a3a44", null]],
  [["#a9b8a2", "#6a7a60", "#c8e8c0"], ["#6f9f94", "#4a6a62", "#a8e8d8"], ["#8d9a62", "#6a7040", "#d0e090"], ["#9aa88a", "#5a6a50", "#e0f0c0"], ["#7fa070", "#5a7a50", "#b8f0a0"]],
  [["#5a6a8a", "#2a3248", "#9fb8dc"], ["#7a9ab8", "#34506a", "#bfe4ff"], ["#4a5a80", "#222a44", "#8fd0ff"], ["#3a6a78", "#1c3a44", "#80e0f0"], ["#4a4a7a", "#24244a", "#a8a8ff"]],
  [["#4a3a62", "#2a1c3c", "#c3aee0"], ["#4c3a5a", "#2c1c3a", "#e0a8ff"], ["#3c2c4c", "#241838", "#b080ff"], ["#4a2c4a", "#2a1428", "#ff80d0"], ["#d8d0b8", "#8a8470", "#a0a0ff"]],
  [["#f0e0b0", "#b08a30", "#ffd060"], ["#6a2a20", "#2a1210", "#ff7a3a"], ["#e8e8f0", "#a09878", "#fff2c8"], ["#4a2028", "#2a1018", "#ff5a4a"], ["#24503a", "#142018", "#7fffa8"]]
];
export const NAMES = [["Round Shield", "Kite Shield", "Heater Shield", "Tower Shield", "Spiked Buckler"], ["Verdant Round", "Teal Kite", "Moss Heater", "Briar Tower", "Jade Buckler"], ["Nightglass Round", "Frostbite Kite", "Stormcaller Heater", "Tidebreaker Tower", "Indigo Buckler"], ["Voidwhisper Round", "Plague Kite", "Crypt Heater", "Wraith Tower", "Bone Choir Buckler"], ["Dawnbreaker", "Emberwake", "Moonreaver", "Gravemother", "Soulsaw"]];

const K = .65 / 34, BEND = 1.1; // 2D units -> 3D, and how much the face bulges
const V = (x, y) => new THREE.Vector2(x * K, -y * K);
const bulge = (X, Y) => -(X * X + Y * Y) * BEND; // z offset of the face at a point (centre is highest)
// outlines as point lists in 2D units (mirrors the 2D SVG paths)
const OUTER = [
  t => { const p = []; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; p.push([Math.cos(a) * 14, Math.sin(a) * 15]); } return p; },
  () => [[-12, -15], [12, -15], [12, 2], [11, 6], [8, 11], [4, 15], [0, 18], [-4, 15], [-8, 11], [-11, 6], [-12, 2]],
  () => { const p = []; for (let i = 0; i <= 8; i++) { const u = i / 8, x = -13 + 26 * u; p.push([x, -14 - 4 * Math.sin(u * Math.PI)]); } p.push([13, 2], [12, 7], [9, 12], [5, 15.5], [0, 18], [-5, 15.5], [-9, 12], [-12, 7], [-13, 2]); return p; },
  () => [[-11, -17], [11, -17], [11, 12], [9, 15.5], [5, 16.8], [0, 17], [-5, 16.8], [-9, 15.5], [-11, 12]],
  () => [[0, -12], [5, -9], [11, -8], [10, -2], [12, 4], [7, 8], [4, 13], [0, 10], [-4, 13], [-7, 8], [-12, 4], [-10, -2], [-11, -8], [-5, -9]]
];
const INNER = [
  () => { const p = []; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; p.push([Math.cos(a) * 10, Math.sin(a) * 11]); } return p; },
  () => [[-8, -12], [8, -12], [8, 2], [7, 5.5], [4, 9.5], [0, 13], [-4, 9.5], [-7, 5.5], [-8, 2]],
  () => { const p = []; for (let i = 0; i <= 6; i++) { const u = i / 6; p.push([-9 + 18 * u, -11 - 3 * Math.sin(u * Math.PI)]); } p.push([9, 2], [8, 6], [4, 11], [0, 14], [-4, 11], [-8, 6], [-9, 2]); return p; },
  null,
  () => [[0, -8], [3, -6], [7, -5], [6, 0], [8, 3], [5, 6], [3, 9], [0, 7], [-3, 9], [-5, 6], [-8, 3], [-6, 0], [-7, -5], [-3, -6]]
];
const toShape = pts => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => { const v = V(x, y); i ? s.lineTo(v.x, v.y) : s.moveTo(v.x, v.y); }); s.closePath(); return s; };
const onFace = (x, y, lift, D) => { const v = V(x, y); return new THREE.Vector3(v.x, v.y, D / 2 + bulge(v.x, v.y) + lift); };
function tubeOnFace(pts, closed, r, mat, D, lift = .004) { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => onFace(x, y, lift, D)), closed, "catmullrom", .1); return new THREE.Mesh(new THREE.TubeGeometry(c, Math.max(8, pts.length * 4), r, 6, closed), mat); }

export function makeShield(r, v) {
  r = Math.max(0, Math.min(4, r | 0)); v = Math.max(0, Math.min(4, v | 0));
  const [m, t, a] = PAL[r][v], G = RR[r].G, ac = a || "#ffffff", ind = G ? a : "#d9b24c";
  const g = new THREE.Group(), fx = [], D = .035;
  // body: extruded and bulged
  const body = new THREE.ExtrudeGeometry(toShape(OUTER[v]()), { depth: D, bevelEnabled: true, bevelThickness: .008, bevelSize: .006, bevelSegments: 2, curveSegments: 6 });
  body.translate(0, 0, -D / 2); const pa = body.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, pa.getZ(i) + bulge(pa.getX(i), pa.getY(i))); body.computeVertexNormals();
  const mc = new THREE.Color(m); if (mc.getHSL({}).l > .8) mc.multiplyScalar(.8); solid(g, body, toon("#" + mc.getHexString(), G ? a : 0, G * .04), .008);
  // back: darker planks and a strap
  // rim + inner trim ring + tower bands
  g.add(tubeOnFace(OUTER[v](), true, .009, toon(t), D, -.002));
  if (INNER[v]) g.add(tubeOnFace(INNER[v](), true, .0075, toon(t), D));
  if (v === 3) for (const y of [-5, 6]) g.add(tubeOnFace([[-10.6, y], [0, y], [10.6, y]], false, .007, toon(t), D));
  // boss
  const boss = solid(g, new THREE.SphereGeometry(4.5 * K, 16, 12), toon(v === 0 ? "#b8b0a0" : t), .006); boss.scale.z = .55; boss.position.copy(onFace(0, 0, 0, D));
  const gem = new THREE.Mesh(new THREE.SphereGeometry(1.8 * K, 10, 8), G ? flat(ind) : toon(ind)); gem.position.copy(onFace(0, 0, 4.5 * K * .55, D)); g.add(gem);
  // spikes on the buckler
  if (v === 4) for (const [x, y] of [[0, -16], [13, -3], [8, 11], [-8, 11], [-13, -3]]) { const s = solid(g, new THREE.ConeGeometry(2.2 * K, 6 * K, 8), toon("#c8c8cc"), .005); const p = V(x * .82, y * .82); s.position.set(p.x, p.y, D / 2 + bulge(p.x, p.y)); s.rotation.z = Math.atan2(p.y, p.x) - Math.PI / 2; }
  // runes (rare+), skull (epic+), flames and halo (legendary)
  if (G >= 1 && a) { const rm = flat(a); for (const seg of [[[-7, -8], [-4, -5], [-7, -2]], [[7, -8], [4, -5], [7, -2]], [[-5, 9], [5, 9]]]) g.add(tubeOnFace(seg, false, .006, rm, D, .006)); }
  if (G >= 2) { const sk = new THREE.Group(); sk.position.copy(onFace(0, -9, .004, D)); g.add(sk); const h = solid(sk, new THREE.SphereGeometry(3.6 * K, 12, 10), toon("#e6dfcc"), .005); h.scale.z = .6; const em = flat(a || "#222"); for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(1 * K, 8, 6), em); e.position.set(sx * 1.45 * K, 0, 3.6 * K * .6); sk.add(e); } }
  if (G >= 1) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: ac, transparent: true, opacity: G >= 3 ? .5 : .15 + G * .08, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.z = -.02; sp.scale.set(.85, .95, 1); g.add(sp); fx.push({ k: "halo", m: sp, b: sp.material.opacity }); }
  if (G >= 3) {
    const fs = new THREE.Shape(); { const q = (x, y) => [x * K, -y * K]; fs.moveTo(...q(0, 0)); fs.quadraticCurveTo(...q(-3.3, -4.4), ...q(0, -9.9)); fs.quadraticCurveTo(...q(1.1, -5.5), ...q(3.3, -5.5)); fs.quadraticCurveTo(...q(4.95, -8.25), ...q(3.3, -11)); fs.quadraticCurveTo(...q(8.25, -6), ...q(3.3, 0)); fs.lineTo(0, 0); }
    const fg = new THREE.ShapeGeometry(fs), m1 = flat(ac, .9, true), m2 = flat(0xffffff, .5, true);
    for (const x of [-8, 0, 8]) { const top = v === 3 ? -17 : v === 4 ? -10 : -15 + (v === 0 ? Math.abs(x) * .08 : 0); const f = new THREE.Group(); f.position.copy(onFace(x, top + 1.5, 0, D)); f.position.z -= .02; for (const ry of [0, Math.PI / 2]) { const a1 = new THREE.Mesh(fg, m1); a1.rotation.y = ry; a1.scale.setScalar(1.05); f.add(a1); const c = new THREE.Mesh(fg, m2); c.rotation.y = ry; c.scale.setScalar(.55); f.add(c); } g.add(f); fx.push({ k: "flame", m: f, ph: x }); }
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { g, name: NAMES[r][v], rar: r, look: v, update(tm) { for (const f of fx) { if (f.k === "flame") { const s = 1 + Math.sin(tm * 11 + f.ph) * .18 + Math.sin(tm * 23 + f.ph * 2) * .08; f.m.scale.set(1, s, 1); f.m.rotation.z = Math.sin(tm * 5 + f.ph) * .12; } else if (f.k === "halo") f.m.material.opacity = f.b * (.85 + .15 * Math.sin(tm * 3)); } } };
}

// ---- 2D icon (same SVG as the 2D game)
const OLC = "#0b0807";
const sk = (x, y, r, ac) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .9}" fill="#e6dfcc" stroke="${OLC}" stroke-width="1"/><circle cx="${x - r * .4}" cy="${y}" r="${r * .26}" fill="${ac || '#222'}"/><circle cx="${x + r * .4}" cy="${y}" r="${r * .26}" fill="${ac || '#222'}"/>`;
const fl = (x, y, dir, ac, k = 1) => `<path d="M${x} ${y}q${-3 * k} ${-4 * dir * k} 0 ${-9 * dir * k} q${1 * k} ${4 * dir * k} ${3 * k} ${4 * dir * k} q${1.5 * k} ${-2.5 * dir * k} 0 ${-5 * dir * k} q${4.5 * k} ${4.5 * dir * k} 0 ${10.5 * dir * k}z" fill="${ac}" opacity=".92" stroke="${OLC}" stroke-width=".5"/>`;
const P = (d, f, w = 1.5) => `<path d="${d}" fill="${f}" stroke="${OLC}" stroke-width="${w}" stroke-linejoin="round"/>`;
const E = (cx, cy, rx, ry, f, w = 1.5) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${OLC}" stroke-width="${w}"/>`;
const SHIELD = [
  (m, t, a) => P('M0-15C9-15 14-9 14 0 14 9 9 15 0 15-9 15-14 9-14 0-14-9-9-15 0-15Z', m, 2),
  (m, t, a) => P('M-12-15H12V2C12 9 6 14 0 18-6 14-12 9-12 2Z', m, 2),
  (m, t, a) => P('M-13-14Q0-18 13-14V2C13 10 6 15 0 18-6 15-13 10-13 2Z', m, 2),
  (m, t, a) => P('M-11-17H11V12Q11 17 0 17-11 17-11 12Z', m, 2) + `<path d="M-11-5H11M-11 6H11" stroke="${t}" stroke-width="1.300"/>`,
  (m, t, a) => P('M0-12L5-9 11-8 10-2 12 4 7 8 4 13 0 10-4 13-7 8-12 4-10-2-11-8-5-9Z', m, 2)
];
function shieldSvg(r, i) {
  const [m, t, a] = PAL[r][i], G = RR[r].G, ac = a || '#fff', ind = G ? a : '#d9b24c';
  let s = '';
  if (G) s += `<ellipse cx="0" cy="0" rx="20" ry="24" fill="${ac}" opacity="${G >= 3 ? .5 : .3}" filter="url(#bl)"/>`;
  s += SHIELD[i](m, t, a);
  if (i !== 3) s += `<path d="${['M0-11C7-11 10-6 10 0 10 7 7 11 0 11-7 11-10 7-10 0-10-6-7-11 0-11Z', 'M-8-12H8V2C8 7 4 10 0 13-4 10-8 7-8 2Z', 'M-9-11Q0-14 9-11V2C9 8 4 11 0 14-4 11-9 8-9 2Z', '', 'M0-8L3-6 7-5 6 0 8 3 5 6 3 9 0 7-3 9-5 6-8 3-6 0-7-5-3-6Z'][i]}" fill="none" stroke="${t}" stroke-width="1.500"/>`;
  s += E(0, 0, i === 3 ? 4 : 4.5, i === 3 ? 4 : 4.5, i === 0 ? '#b8b0a0' : t, 1.4) + `<circle cx="0" cy="0" r="1.800" fill="${ind || '#d9b24c'}"/>`;
  if (i === 4) for (const [x, y] of [[0, -16], [13, -3], [8, 11], [-8, 11], [-13, -3]]) s += `<path d="M${x - 2.5} ${y}L${x * 1.25} ${y * 1.25}L${x + 2.5} ${y}Z" fill="#c8c8cc" stroke="${OLC}" stroke-width="1.100" stroke-linejoin="round"/>`;
  if (G >= 1 && a) s += `<path d="M-7 -8l3 3-3 3M7 -8l-3 3 3 3M-5 9h10" fill="none" stroke="${a}" stroke-width="1.200" stroke-linecap="round" opacity=".95"/>`;
  if (G >= 2) s += sk(0, -9, 3.6, a);
  if (G >= 3) for (const x of [-8, 0, 8]) s += fl(x, -15 - (i === 3 ? 2 : 0), 1, ac, 1.1);
  return s;
}
const iconCache = {};
export function shieldIcon(r, v) { r = Math.max(0, Math.min(4, r | 0)); v = Math.max(0, Math.min(4, v | 0)); const k = r * 5 + v; return iconCache[k] || (iconCache[k] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -28 48 52" width="192" height="208"><defs><filter id="bl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5"/></filter></defs>${shieldSvg(r, v)}</svg>`)); }
export const shieldLook = it => it && it.vis && it.vis.v != null ? Math.max(0, Math.min(4, it.vis.v | 0)) : (([...String(it && it.id || "")].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 13) >>> 0) % 5);
