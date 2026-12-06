// Ashen Realms 3D axes: the 2D game's 25 axes (5 rarities x 5 looks) as toon meshes, plus 2D-style icons.
// makeAxe(rarity, look) -> { g, update(t), name }. Haft up +Y with the grip on the origin, head at the top, blade toward -X (2D "up").
import * as THREE from "./three.module.min.js";
import { GEAR } from "./swords.js?v=179659351319489";
const { toon, flat, OUT, solid, glowTexture } = GEAR;
// ---- data copied from the 2D game
export const RA = [
  { n: 'Common', c: '#8b8378', glow: 0, sub: 'Chopping tools from the village. Different heads and woods, no decoration.' },
  { n: 'Uncommon', c: '#4f9a4a', glow: 0, sub: 'Tinted steel heads with a small gem set into the socket.' },
  { n: 'Rare', c: '#3f7fd0', glow: 1, sub: 'Blackened heads with a glowing edge, rune marks and a metal-banded haft.' },
  { n: 'Epic', c: '#9a4fd0', glow: 2, sub: 'Spiked, horned and skull-topped, with a burning rim of light.' },
  { n: 'Legendary', c: '#e8892a', glow: 3, sub: 'Huge, flaming war-axes with a halo of light.' }
];
// [name, desc, shape, head, edge, metal, haft, pommel, flames]
export const AV = [
  [['Woodcutter\'s Axe','Plain single bit.','felling','#9a9a9e',null,'#5a5a60','#6a4a2a','none',0],['Bearded Axe','Long beard, sweeping edge.','bearded','#8f959c',null,'#5a5a62','#7a6040','ball',0],['Butcher\'s Cleaver','Heavy square blade.','cleaver','#a0a0a4',null,'#5a5a60','#4a3322','none',0],['Twin Bit Axe','Two cutting edges.','double','#8c7a6a',null,'#6a5a4a','#5a4026','ball',0],['Pike Axe','Spike on the end and a hook.','halberd','#9a9a98',null,'#5a5a5e','#6a4a2a','none',0]],
  [['Verdant Hewer','Green steel felling axe.','felling','#a9b8a2','#c8e8c0','#6a7a60','#3a3020','gem',0],['Teal Splitter','Teal twin bit.','double','#6f9f94','#a8e8d8','#4a6a62','#2e2a22','gem',0],['Ranger\'s Beard','Olive bearded blade.','bearded','#8d9a62','#d0e090','#6a7040','#3a3320','gem',0],['Briar Cleaver','Mossy heavy cleaver.','cleaver','#9aa88a','#e0f0c0','#5a6a50','#33281c','gem',0],['Moss Pike','Sage pike axe.','halberd','#7fa070','#b8f0a0','#5a7a50','#2a3020','gem',0]],
  [['Nightglass','Dark steel, blue edge.','felling','#5a6a8a','#9fb8dc','#2a3248','#1c1822','ball',0],['Frostbite','Icy bearded blade.','bearded','#7a9ab8','#bfe4ff','#34506a','#1c2430','ball',0],['Stormcaller','Twin bit, storm-lit.','double','#4a5a80','#8fd0ff','#222a44','#1a1e2a','ball',0],['Tidebreaker','Heavy teal cleaver.','cleaver','#3a6a78','#80e0f0','#1c3a44','#14202a','ball',0],['Indigo Fang','Halberd blade.','halberd','#4a4a7a','#a8a8ff','#24244a','#1a1a30','ball',0]],
  [['Voidwhisper','Heavy cleaver, skull pommel.','cleaver','#4a3a62','#c3aee0','#2a1c3c','#17121f','skull',0],['Plague Fang','Wide twin bit, gem.','double','#4c3a5a','#e0a8ff','#2c1c3a','#1a1428','skull',0],['Crypt Reaver','Bearded, skull pommel.','bearded','#3c2c4c','#b080ff','#241838','#161020','skull',0],['Wraith Edge','Halberd, pink fire.','halberd','#4a2c4a','#ff80d0','#2a1428','#1a1020','skull',0],['Bone Choir','Felling axe, bone haft.','felling','#3a3454','#a0a0ff','#222038','#d8d0b8','skull',0]],
  [['Dawnbreaker','Gold war-axe, burning.','double','#f0e0b0','#ffd060','#b08a30','#2a1c10','gem',1],['Emberwake','Flaming halberd.','halberd','#6a2a20','#ff7a3a','#2a1210','#1a0c0c','skull',1],['Moonreaver','White-gold felling axe.','felling','#e8e8f0','#fff2c8','#a09878','#14121a','gem',0],['Gravemother','Heavy cleaver, red fire.','cleaver','#4a2028','#ff5a4a','#2a1018','#180c10','skull',1],['Soulsaw','Emerald bearded axe.','bearded','#24503a','#7fffa8','#142018','#0e1612','gem',1]]
];
const AX_PATH = {
  felling: 'M88 36L76 22Q70 12 72 6Q96 -4 122 6Q124 14 118 22L102 36Z',
  bearded: 'M88 36L78 26Q64 22 60 8Q90 -6 114 4L118 20L102 36Z',
  double: 'M88 36L76 22Q70 12 72 6Q96 -4 122 6Q124 14 118 22L102 36Z',
  cleaver: 'M84 36L80 6L120 4L122 36Z',
  halberd: 'M90 36L80 24Q76 14 80 8Q96 0 112 10Q114 18 106 26L102 36Z'
};
const AX_EDGE = { felling: 'M72 6Q96 -4 122 6', bearded: 'M60 8Q90 -6 114 4', double: 'M72 6Q96 -4 122 6', cleaver: 'M80 6L120 4', halberd: 'M80 8Q96 0 112 10' };
const AX_TOP = { felling: 2, bearded: 0, double: 2, cleaver: 4, halberd: 5 };
const OLC = "#0b0807";
export const names = AV.map(r => r.map(x => x[0]));
const K = 1 / 118, GX = 20;
const P = (x, y) => new THREE.Vector2((y - 40) * K, (x - GX) * K);
const P3 = (x, y, z = 0) => { const p = P(x, y); return new THREE.Vector3(p.x, p.y, z); };
// tiny SVG path reader for M/L/Q/Z with absolute coordinates -> polyline in 2D units
function pathPts(d, mirror) { const tk = d.match(/[MLQZ]|-?[\d.]+/g); const out = []; let i = 0, cmd = "", cur = [0, 0]; const my = y => mirror ? 80 - y : y;
  while (i < tk.length) { if (/[MLQZ]/.test(tk[i])) cmd = tk[i++]; if (cmd === "Z") break;
    if (cmd === "M" || cmd === "L") { cur = [+tk[i], my(+tk[i + 1])]; i += 2; out.push(cur); }
    else if (cmd === "Q") { const c = [+tk[i], my(+tk[i + 1])], e = [+tk[i + 2], my(+tk[i + 3])]; i += 4; for (let k = 1; k <= 8; k++) { const t = k / 8, u = 1 - t; out.push([u * u * cur[0] + 2 * u * t * c[0] + t * t * e[0], u * u * cur[1] + 2 * u * t * c[1] + t * t * e[1]]); } cur = e; } }
  return out; }
function slab(parent, pts, mat, depth = .03, ow = .0055) { const s = new THREE.Shape(); pts.forEach(([x, y], i) => { const p = P(x, y); i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y); }); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: .006, bevelSize: .004, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -depth / 2); return solid(parent, g, mat, ow); }
const line = (pts, r, mat) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => P3(x, y))), Math.max(8, pts.length * 3), r * K, 5), mat);
let FLG = null;
const flameGeo = () => { if (FLG) return FLG; const s = new THREE.Shape(), q = (x, y) => [x * K, -y * K]; s.moveTo(...q(0, 0)); s.quadraticCurveTo(...q(-4, -5), ...q(0, -12)); s.quadraticCurveTo(...q(1, -7), ...q(4, -7)); s.quadraticCurveTo(...q(6, -10), ...q(4, -14)); s.quadraticCurveTo(...q(10, -8), ...q(4, 0)); s.lineTo(0, 0); return (FLG = new THREE.ShapeGeometry(s)); };

export function makeAxe(r, v) {
  r = Math.max(0, Math.min(4, r | 0)); v = Math.max(0, Math.min(4, v | 0));
  const [name, , shape, head, edge, metal, haft, pommel, flames] = AV[r][v], G = RA[r].glow, ac = edge || "#ffffff", dbl = shape === "double";
  const hc = new THREE.Color(head); if (hc.getHSL({}).l > .8) hc.multiplyScalar(.78); const g = new THREE.Group(), fx = [], Hm = toon("#" + hc.getHexString(), G && edge ? edge : 0, G * .05), Mm = toon(metal), D = .03;
  // haft with grip wraps, bands and pommel
  const hf = solid(g, new THREE.CylinderGeometry(2.6 * K, 2.6 * K, 102 * K, 10), toon(haft)); hf.position.y = (53 - GX) * K;
  const wm = toon(new THREE.Color(haft).multiplyScalar(.5).getStyle()); for (let x = 8; x < 36; x += 6) { const t = new THREE.Mesh(new THREE.TorusGeometry(2.7 * K, .7 * K, 5, 12), wm); t.position.y = (x + 1.5 - GX) * K; t.rotation.x = Math.PI / 2 + .35; g.add(t); }
  if (G) for (const x of [46, 62]) { const b = solid(g, new THREE.CylinderGeometry(3.5 * K, 3.5 * K, 4 * K, 10), Mm, .004); b.position.y = (x + 2 - GX) * K; }
  if (pommel === "ball") { const m = solid(g, new THREE.SphereGeometry(5 * K, 12, 10), Mm); m.position.y = (3 - GX) * K; }
  else if (pommel === "gem") { const m = new THREE.Mesh(new THREE.OctahedronGeometry(6 * K), G ? flat(edge || "#d9b24c") : toon(edge || "#d9b24c", edge || "#d9b24c", .3)); m.scale.set(.8, 1, .6); m.position.y = (2 - GX) * K; g.add(m); }
  else if (pommel === "skull") { const k = new THREE.Group(); k.position.y = (2 - GX) * K; g.add(k); solid(k, new THREE.SphereGeometry(5.5 * K, 12, 10), toon("#e6dfcc"), .004); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(1.3 * K, 8, 6), flat(edge || "#222")); e.position.set(sx * 2 * K, .3 * K, sz * 4.6 * K); k.add(e); } }
  // head: blade(s), extra spikes, socket
  const blade = mir => { slab(g, pathPts(AX_PATH[shape], mir), Hm, D);
    const ep = pathPts(AX_EDGE[shape], mir); g.add(line(ep, G >= 3 ? 1.3 : G ? 1 : .7, G && edge ? flat(edge) : flat(0xffffff, .6)));
    if (shape === "cleaver") { const h = new THREE.Mesh(new THREE.CylinderGeometry(5 * K, 5 * K, D + .016, 16), toon("#120c0a")); h.position.copy(P3(102, mir ? 60 : 20)); h.rotation.x = Math.PI / 2; g.add(h); }
    if (G) { const rm = flat(edge); for (const y0 of [14, 22]) for (const z of [1, -1]) { const yy = mir ? 80 - y0 : y0, s = mir ? -1 : 1; const pts = [[96, yy], [100, yy + 4 * s], [96, yy + 8 * s]]; const m = line(pts, .65, rm); m.position.z = z * (D / 2 + .007); g.add(m); } }
    if (G && edge) { const s = new THREE.Shape(); pathPts(AX_PATH[shape], mir).forEach(([x, y], i) => { const p = P(x, y); i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y); }); const au = new THREE.Mesh(new THREE.ShapeGeometry(s), flat(edge, (G >= 3 ? .3 : .16) * (new THREE.Color(head).getHSL({}).l > .8 ? .4 : 1), true)); const c0 = P3(100, mir ? 62 : 18); au.geometry.translate(-c0.x, -c0.y, 0); au.position.copy(c0); au.scale.setScalar(1.22); g.add(au); fx.push({ k: "aura", m: au, b: au.material.opacity }); } };
  blade(false); if (dbl) blade(true);
  if (shape === "halberd") { slab(g, [[104, 37], [138, 40], [104, 43]], Hm, D * .8); slab(g, [[90, 44], [72, 60], [92, 54]], Hm, D * .8); }
  if (shape === "felling") slab(g, [[90, 44], [102, 44], [102, 52], [90, 52]], Hm, D * 1.6);
  const so = solid(g, new THREE.BoxGeometry(12 * K, 18 * K, .062), Mm); so.position.copy(P3(95, 40));
  for (const z of [1, -1]) { const gm = new THREE.Mesh(new THREE.CylinderGeometry(2.8 * K, 2.8 * K, .01, 12), G ? flat(edge || "#d9b24c") : toon(edge || "#d9b24c")); gm.rotation.x = Math.PI / 2; gm.position.copy(P3(95, 40, z * .034)); g.add(gm); }
  if (flames) { const m1 = flat(ac, .9, true), m2 = flat(0xffffff, .5, true), y = AX_TOP[shape]; for (const x of [84, 96, 108]) for (const dir of dbl ? [1, -1] : [1]) { const f = new THREE.Group(); f.position.copy(P3(x, dir > 0 ? y : 80 - y)); f.rotation.z = -Math.PI / 2 * dir; g.add(f); for (const ry of [0, Math.PI / 2]) { const a = new THREE.Mesh(flameGeo(), m1); a.rotation.x = ry; a.scale.setScalar(1.6); f.add(a); const c = new THREE.Mesh(flameGeo(), m2); c.rotation.x = ry; c.scale.setScalar(.8); f.add(c); } fx.push({ k: "flame", m: f, ph: x + dir }); } }
  if (G >= 2) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: ac, transparent: true, opacity: G >= 3 ? .5 : .28, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.copy(P3(100, dbl ? 40 : 22)); sp.scale.setScalar(G >= 3 ? .55 : .4); g.add(sp); fx.push({ k: "halo", m: sp, b: sp.material.opacity }); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { g, name, rar: r, look: v, update(t) { for (const f of fx) { if (f.k === "flame") { const s = 1 + Math.sin(t * 11 + f.ph) * .18 + Math.sin(t * 23 + f.ph * 2) * .08; f.m.scale.set(1, s, 1); } else f.m.material.opacity = f.b * (.8 + .2 * Math.sin(t * (f.k === "aura" ? 2.4 : 3))); } } };
}

// ---- 2D icon (same SVG as the 2D game)
function drawAxe(r, v) {
  const [, , shape, head, edge, metal, haft, pommel, flames] = v, G = RA[r].glow, ac = edge || '#fff', d = AX_PATH[shape], ed = AX_EDGE[shape], dbl = shape === 'double';
  const mir = x => dbl ? `<g transform="translate(0 80) scale(1 -1)">${x}</g>` : '';
  let s = '';
  const blade = () => { let t = `<path d="${d}" fill="${head}" stroke="${OLC}" stroke-width="2.300" stroke-linejoin="round"/>`;
    if (shape === 'cleaver') t += `<circle cx="102" cy="20" r="5" fill="${OLC}"/>`;
    t += `<path d="M90 34L80 22Q76 14 78 10" fill="none" stroke="#000" stroke-width="1.200" opacity=".25"/>`;
    if (G && edge) t += `<path d="${ed}" fill="none" stroke="${edge}" stroke-width="${G >= 3 ? 2.400 : 1.700}" stroke-linecap="round"/>`; else t += `<path d="${ed}" fill="none" stroke="#fff" stroke-width="1.300" opacity=".55" stroke-linecap="round"/>`;
    if (G) t += `<path d="M96 14l4 4-4 4M96 22l4 4-4 4" fill="none" stroke="${edge}" stroke-width="1.300" stroke-linecap="round" opacity=".95"/>`;
    return t; };
  if (G) { s += `<path d="${d}" fill="${ac}" opacity="${G >= 3 ? .6 : .4}" filter="url(#bl)"/>`; if (dbl) s += mir(`<path d="${d}" fill="${ac}" opacity="${G >= 3 ? .6 : .4}" filter="url(#bl)"/>`); }
  s += `<rect x="2" y="37.500" width="102" height="5" rx="2.500" fill="${haft}" stroke="${OLC}" stroke-width="2"/>`;
  for (let x = 8; x < 36; x += 6) s += `<path d="M${x} 37.500l3 5" stroke="#000" stroke-width="1.200" opacity=".5"/>`;
  if (G) for (const x of [46, 62]) s += `<rect x="${x}" y="36.500" width="4" height="7" rx="1" fill="${metal}" stroke="${OLC}" stroke-width="1.200"/>`;
  const P = { ball: `<circle cx="3" cy="40" r="5" fill="${metal}" stroke="${OLC}" stroke-width="1.800"/>`, none: '', gem: `<path d="M-3 40l5-6 6 6-6 6z" fill="${edge || '#d9b24c'}" stroke="${OLC}" stroke-width="1.600"/>`,
    skull: `<ellipse cx="3" cy="40" rx="5.500" ry="5" fill="#e6dfcc" stroke="${OLC}" stroke-width="1.500"/><circle cx="1" cy="39.500" r="1.300" fill="${edge || '#222'}"/><circle cx="5.500" cy="39.500" r="1.300" fill="${edge || '#222'}"/>` };
  s += P[pommel];
  if (shape === 'halberd') s += `<path d="M104 37L138 40 104 43Z" fill="${head}" stroke="${OLC}" stroke-width="1.900" stroke-linejoin="round"/><path d="M90 44L72 60 92 54Z" fill="${head}" stroke="${OLC}" stroke-width="1.800" stroke-linejoin="round"/>`;
  if (shape === 'felling') s += `<path d="M90 44h12v8H90z" fill="${head}" stroke="${OLC}" stroke-width="1.800" stroke-linejoin="round"/>`;
  s += blade() + mir(blade());
  s += `<rect x="86" y="34" width="18" height="12" rx="2.500" fill="${metal}" stroke="${OLC}" stroke-width="1.800"/><circle cx="95" cy="40" r="2.800" fill="${edge || '#d9b24c'}" stroke="${OLC}" stroke-width="1.200"/>`;
  if (flames) { const fl = (x, y, dir) => `<path d="M${x} ${y}q-4 ${-5 * dir} 0 ${-12 * dir} q1 ${5 * dir} 4 ${5 * dir} q2 ${-3 * dir} 0 ${-7 * dir} q6 ${6 * dir} 0 ${14 * dir}z" fill="${ac}" opacity=".9" stroke="${OLC}" stroke-width=".6"/>`;
    const y = AX_TOP[shape]; for (const x of [84, 96, 108]) { s += fl(x, y, 1); if (dbl) s += fl(x, 80 - y, -1); } }
  return s;
}


const iconCache = {};
export function axeIcon(r, v, sq) { r = Math.max(0, Math.min(4, r | 0)); v = Math.max(0, Math.min(4, v | 0)); const k = r * 5 + v + (sq ? "s" : ""); if (iconCache[k]) return iconCache[k];
  const defs = `<defs><filter id="bl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5"/></filter></defs>`, body = drawAxe(r, AV[r][v]);
  const svg = sq ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 150" width="150" height="150">${defs}<g transform="translate(75 75) rotate(-45) scale(.9) translate(-68 -40)">${body}</g></svg>` : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -12 148 104" width="296" height="208">${defs}${body}</svg>`;
  return (iconCache[k] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)); }
export const axeLook = it => it && it.vis && it.vis.v != null ? Math.max(0, Math.min(4, it.vis.v | 0)) : (([...String(it && it.id || "")].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 13) >>> 0) % 5);
