// Ashen Realms 3D swords: the 2D game's 25 swords (5 rarities x 5 looks) rebuilt as toon-shaded meshes.
// makeSword(rarity 0-4, look 0-4) -> { g, update(t), name, rar }. Sword points up +Y, grip centred on the origin, ~1 unit long.
import * as THREE from "./three.module.min.js";

export const RS = [
  { n: "Common", c: "#8b8378", glow: 0, rune: 0, sub: "Plain training and farm blades. Different shapes and metals, no decoration." },
  { n: "Uncommon", c: "#4f9a4a", glow: 0, rune: 0, sub: "Tinted steel, a groove down the blade and a small gem in the pommel." },
  { n: "Rare", c: "#3f7fd0", glow: 1, rune: 1, sub: "Rune-etched blades with a faint glow and swept guards." },
  { n: "Epic", c: "#9a4fd0", glow: 2, rune: 1, sub: "Cruel ornate steel: horned guards, skulls and eye-gems, with a glowing edge." },
  { n: "Legendary", c: "#e8892a", glow: 3, rune: 1, sub: "Burning, crowned, golden blades with huge guards and a halo of light." }
];
// [name, description, shape, w, guard, pommel, blade, edge, guardCol, gripCol, fuller, flames]  (same table as the 2D game)
export const SV = [
  [["Recruit's Blade", "Straight and plain.", "straight", 6, "bar", "ball", "#aab0b6", null, "#6a6a70", "#4a3322", 0, 0], ["Dockside Falchion", "Curved single edge.", "curve", 7, "disc", "ball", "#9a9aa0", null, "#5a5a60", "#3a2a1c", 0, 0], ["Old Gladius", "Leaf blade, bronze guard.", "leaf", 6, "bar", "ball", "#a0968a", null, "#9a7a3c", "#4a3322", 0, 0], ["Iron Longsword", "Broad, with a fuller.", "broad", 8, "cross", "ball", "#8f959c", null, "#5a5a62", "#3a2a1c", 1, 0], ["Rusty Cutlass", "Basket hilt, pitted blade.", "curve", 8, "basket", "ball", "#8c7a6a", null, "#6a5a4a", "#3a2a1c", 0, 0]],
  [["Verdant Edge", "Green steel, grooved.", "straight", 7, "bar", "gem", "#a9b8a2", "#c8e8c0", "#6a7a60", "#3a3020", 1, 0], ["Teal Scimitar", "Wide teal curve.", "curve", 8, "disc", "gem", "#6f9f94", "#a8e8d8", "#4a6a62", "#2e2a22", 1, 0], ["Ranger's Blade", "Olive leaf blade.", "leaf", 7, "cross", "gem", "#8d9a62", "#d0e090", "#6a7040", "#3a3320", 1, 0], ["Briar Saber", "Toothed back edge.", "serrated", 7, "bar", "gem", "#9aa88a", "#e0f0c0", "#5a6a50", "#33281c", 1, 0], ["Mossrapier", "Slim blade, basket hilt.", "rapier", 3.5, "basket", "gem", "#7fa070", "#b8f0a0", "#5a7a50", "#2a3020", 0, 0]],
  [["Nightglass", "Dark steel, blue runes.", "straight", 8, "wing", "gem", "#5a6a8a", "#9fb8dc", "#2a3248", "#1c1822", 1, 0], ["Frostbite", "Icy jagged edge.", "jag", 8, "wing", "gem", "#7a9ab8", "#bfe4ff", "#34506a", "#1c2430", 1, 0], ["Stormcaller", "Wavy blade, horned guard.", "wave", 8, "horn", "gem", "#4a5a80", "#8fd0ff", "#222a44", "#1a1e2a", 1, 0], ["Tidebreaker", "Leaf blade, teal glow.", "leaf", 9, "wing", "ring", "#3a6a78", "#80e0f0", "#1c3a44", "#14202a", 1, 0], ["Indigo Fang", "Curved indigo blade.", "curve", 8, "horn", "gem", "#4a4a7a", "#a8a8ff", "#24244a", "#1a1a30", 1, 0]],
  [["Voidwhisper", "Broad blade, skull pommel.", "broad", 9, "horn", "skull", "#4a3a62", "#c3aee0", "#2a1c3c", "#17121f", 1, 0], ["Plague Fang", "Serrated, glaring gem.", "serrated", 9, "wing", "gem", "#4c3a5a", "#e0a8ff", "#2c1c3a", "#1a1428", 1, 0], ["Crypt Reaver", "Jagged, horned, skull.", "jag", 9, "horn", "skull", "#3c2c4c", "#b080ff", "#241838", "#161020", 1, 0], ["Wraith Edge", "Wavy blade, pink fire.", "wave", 9, "wing", "gem", "#4a2c4a", "#ff80d0", "#2a1428", "#1a1020", 1, 0], ["Bone Choir", "Leaf blade, basket hilt.", "leaf", 10, "basket", "gem", "#3a3454", "#a0a0ff", "#222038", "#140e1c", 1, 0]],
  [["Dawnbreaker", "Gold-lit broad blade, burning.", "broad", 10, "wing", "gem", "#f0e0b0", "#ffd060", "#b08a30", "#2a1c10", 1, 1], ["Emberwake", "Red wavy flamberge.", "wave", 10, "horn", "skull", "#6a2a20", "#ff7a3a", "#2a1210", "#1a0c0c", 1, 1], ["Moonreaver", "White-gold leaf blade.", "leaf", 10, "wing", "gem", "#e8e8f0", "#fff2c8", "#a09878", "#14121a", 1, 0], ["Gravemother", "Jagged, horned, red fire.", "jag", 10, "horn", "skull", "#4a2028", "#ff5a4a", "#2a1018", "#180c10", 1, 1], ["Soulsaw", "Emerald serrated blade.", "serrated", 10, "wing", "gem", "#24503a", "#7fffa8", "#142018", "#0e1612", 1, 1]]
];
export const names = SV.map(r => r.map(x => x[0]));

// 2D sprite space: x runs pommel (0) -> tip (~124), y=40 is the blade's centre line. Map to 3D: X across, Y along the blade.
const K = 1 / 118, GX = 21;
const P = (x, y) => new THREE.Vector2((y - 40) * K, (x - GX) * K);
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 165, 165, 165, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const mc = {};
const toon = (c, glow, ei = 1) => { const k = c + "|" + glow + "|" + ei; return mc[k] || (mc[k] = new THREE.MeshToonMaterial({ color: c, gradientMap: grad, emissive: glow || 0, emissiveIntensity: glow ? ei : 0 })); };
const flat = (c, o = 1, add = false) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1 || add, opacity: o, side: THREE.DoubleSide, depthWrite: !add, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false });
const OUT = new THREE.MeshBasicMaterial({ color: 0x0b0807, side: THREE.BackSide });

// a mesh plus an inverted-hull outline of constant thickness
function solid(parent, geo, mat, ow = .0055) {
  geo.computeBoundingBox(); const bb = geo.boundingBox, c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3());
  geo.translate(-c.x, -c.y, -c.z); const m = new THREE.Mesh(geo, mat); m.position.copy(c); parent.add(m);
  if (ow) { const h = new THREE.Mesh(geo, OUT); h.scale.set(1 + 2 * ow / Math.max(s.x, 1e-3), 1 + 2 * ow / Math.max(s.y, 1e-3), 1 + 2 * ow / Math.max(s.z, 1e-3)); m.add(h); }
  return m;
}
const extrude = (shape, depth, bevel = 0) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * .7, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -depth / 2); return g; };
// thin flat strip between two 2D points, laid on both faces of the blade at depth z
function strip(parent, a, b, w, mat, z) {
  const A = P(a[0], a[1]), B = P(b[0], b[1]), len = A.distanceTo(B); if (len < 1e-5) return;
  const g = new THREE.PlaneGeometry(len, w * K);
  for (const s of [1, -1]) { const m = new THREE.Mesh(g, mat); m.position.set((A.x + B.x) / 2, (A.y + B.y) / 2, z * s); m.rotation.z = Math.atan2(B.y - A.y, B.x - A.x); if (s < 0) m.rotation.y = Math.PI; parent.add(m); }
}

function bladeOutline(shape, w, tipX) {
  const x0 = 34, top = [], bot = [];
  for (let x = x0; x <= tipX; x += 2) {
    const u = (x - x0) / (tipX - x0), tp = Math.min(1, (tipX - x) / 16); let ht = w, hb = w, c = 0;
    if (shape === "leaf") { ht = hb = w * (.62 + .75 * Math.sin(Math.PI * Math.min(1, u * 1.05))) * (1 - Math.pow(u, 7)); }
    else if (shape === "curve") { c = 13 * u * u; ht = w * .75; hb = w * 1.05 * (1 - .6 * u); }
    else if (shape === "wave") { const a = 2.4 * Math.sin(u * 22) * Math.min(1, u * 5); ht = w + a; hb = w - a; }
    else if (shape === "serrated") { ht = w * .8; hb = w * .8 + (u > .12 && u < .9 ? ((x / 6) % 1) * 4.6 : 0); }
    else if (shape === "jag") { const k = Math.floor((x - x0) / 6) % 2, f = ((x - x0) % 6) / 6, z = k ? f : 1 - f; ht = w - 1.2 + z * 4.2; hb = w + 3 - z * 4.2; }
    else if (shape === "rapier") { ht = hb = w * (1 - .15 * u); }
    top.push([x, 40 + c - ht * tp]); bot.push([x, 40 + c + hb * tp]);
  }
  return { top, bot, tip: [tipX + 6, 40 + (shape === "curve" ? 13 : 0)] };
}
const midY = (shape, x, tipX) => 40 + (shape === "curve" ? 13 * Math.pow(Math.max(0, x - 34) / (tipX - 34), 2) : 0);

let glowTex = null;
function glowTexture() {
  if (glowTex) return glowTex; const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.35, "rgba(255,255,255,.45)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return (glowTex = new THREE.CanvasTexture(c));
}

// spec/tipX let other blade families (daggers) reuse this builder with their own table and a shorter blade
export function makeSword(r, v, spec, tipX0) {
  r = Math.max(0, Math.min(4, r | 0)); v = Math.max(0, Math.min(4, v | 0));
  const [name, , shape, w, guard, pommel, bladeC, edge, gc, grip, fuller, flames] = spec || SV[r][v], G = RS[r].glow, ac = edge || "#ffffff";
  const g = new THREE.Group(), fx = [], tipX = tipX0 || (shape === "rapier" ? 118 : 112), B = bladeOutline(shape, w, tipX);
  const D = .012, BV = .0045, FZ = D / 2 + BV + .0004;

  // blade: extruded outline with a bevelled edge
  const sh = new THREE.Shape(); const pts = [...B.top, B.tip, ...B.bot.slice().reverse()];
  pts.forEach((p, i) => { const q = P(p[0], p[1]); i ? sh.lineTo(q.x, q.y) : sh.moveTo(q.x, q.y); });
  const bl = new THREE.Color(bladeC); if (bl.getHSL({}).l > .8) bl.multiplyScalar(.78); solid(g, extrude(sh, D, BV), toon("#" + bl.getHexString(), G ? edge : 0, G * .05));
  // fuller groove or a single highlight line, on both faces
  const fm = flat(0x000000, .3), hm = flat(0xffffff, .38);
  for (let x = 40; x < tipX - 14; x += 3) {
    const a = [x, midY(shape, x, tipX)], b = [Math.min(x + 3, tipX - 14), midY(shape, Math.min(x + 3, tipX - 14), tipX)];
    if (fuller) { strip(g, a, b, 2.2, fm, FZ); strip(g, [a[0], a[1] - 1], [b[0], b[1] - 1], .9, hm, FZ + .0002); } else if (x >= 38) strip(g, [a[0], a[1] - .5], [b[0], b[1] - .5], .9, hm, FZ);
  }
  // glowing edge along the top, rune chevrons, and a soft blade aura
  if (edge && G) {
    const curve = new THREE.CatmullRomCurve3([...B.top, B.tip].map(p => { const q = P(p[0], p[1]); return new THREE.Vector3(q.x, q.y, 0); }));
    const em = flat(edge, 1); g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 80, (G >= 3 ? 1.3 : .9) * K, 5, false), em));
    const lum = new THREE.Color(bladeC).getHSL({}).l, ab = (.05 + G * .05) * (lum > .7 ? .35 : 1); const au = new THREE.Mesh(new THREE.ShapeGeometry(sh), flat(edge, ab, true)); au.scale.set(1.3, 1.01, 1); au.position.x = -0.0; g.add(au); fx.push({ k: "aura", m: au, b: ab });
  }
  if (RS[r].rune) { const rm = flat(edge, 1); for (let x = 48; x < tipX - 18; x += 9) { const yy = midY(shape, x, tipX); strip(g, [x, yy - 3], [x + 2, yy], 1.3, rm, FZ + .0004); strip(g, [x + 2, yy], [x, yy + 3], 1.3, rm, FZ + .0004); } }
  if (G >= 3 && flames) {
    const fs = new THREE.Shape(); { const o = P(0, 0); const q = (x, y) => { const p = P(x, y); return [p.x - o.x, p.y - o.y]; }; fs.moveTo(...q(0, 0)); fs.quadraticCurveTo(...q(-4, -5), ...q(0, -12)); fs.quadraticCurveTo(...q(1, -7), ...q(4, -7)); fs.quadraticCurveTo(...q(6, -10), ...q(4, -14)); fs.quadraticCurveTo(...q(10, -8), ...q(4, 0)); fs.lineTo(...q(0, 0)); }
    const fg = new THREE.ShapeGeometry(fs), m1 = flat(ac, .9, true), m2 = flat(0xffffff, .5, true);
    for (let i = 0; i < 6; i++) { const x = 46 + i * 11; if (x > tipX - 10) break; const tp = B.top[Math.round((x - 34) / 2)], p = P(tp[0], tp[1]); const f = new THREE.Group(); f.position.set(p.x, p.y, 0); for (const ry of [0, Math.PI / 2]) { const a = new THREE.Mesh(fg, m1); a.rotation.y = ry; f.add(a); const c = new THREE.Mesh(fg, m2); c.rotation.y = ry; c.scale.setScalar(.5); f.add(c); } g.add(f); fx.push({ k: "flame", m: f, ph: i * 1.7 }); }
  }

  // grip with leather wraps
  solid(g, new THREE.CylinderGeometry(3 * K, 3 * K, 22 * K, 10), toon(grip));
  const wm = toon(new THREE.Color(grip).multiplyScalar(.6).getStyle());
  for (let x = 12; x < 31; x += 4) { const t = new THREE.Mesh(new THREE.TorusGeometry(3.1 * K, .7 * K, 5, 12), wm); const p = P(x, 40); t.position.set(0, p.y, 0); t.rotation.x = Math.PI / 2 + .35; g.add(t); }

  // pommel
  const gem = toon(edge || "#d9b24c", edge || "#d9b24c", G ? .6 : .25), gcm = toon(gc);
  if (pommel === "ball") { const m = solid(g, new THREE.SphereGeometry(5 * K, 14, 10), gcm); m.position.copy(new THREE.Vector3(P(7, 40).x, P(7, 40).y, 0)); }
  else if (pommel === "ring") { const m = solid(g, new THREE.TorusGeometry(4.5 * K, 1.6 * K, 8, 20), gcm); m.position.set(0, P(6, 40).y, 0); }
  else if (pommel === "gem") { const m = solid(g, new THREE.OctahedronGeometry(6.2 * K), gem); m.scale.set(.85, 1, .6); m.position.set(0, P(6.5, 40).y, 0); }
  else if (pommel === "skull") {
    const sk = new THREE.Group(); sk.position.set(0, P(6, 40).y, 0); g.add(sk); solid(sk, new THREE.SphereGeometry(5.5 * K, 14, 10), toon("#e6dfcc"));
    const em = flat(edge || "#222", 1); for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(1.4 * K, 8, 6), em); e.position.set(sx * 2.1 * K, .3 * K, 4.6 * K); sk.add(e); const e2 = e.clone(); e2.position.z *= -1; sk.add(e2); }
  }

  // guard
  const gz = .05;
  const shapeOf = cmds => { const s = new THREE.Shape(); for (const [op, ...a] of cmds) { const v = []; for (let i = 0; i < a.length; i += 2) { const p = P(a[i], a[i + 1]); v.push(p.x, p.y); } s[op](...v); } return s; };
  const box = (x0, y0, x1, y1, d = gz) => { const m = solid(g, new THREE.BoxGeometry((y1 - y0) * K, (x1 - x0) * K, d), gcm); m.position.add(new THREE.Vector3(P((x0 + x1) / 2, (y0 + y1) / 2).x, P((x0 + x1) / 2, (y0 + y1) / 2).y, 0)); return m; };
  const rod = (a, b, rad) => { const A = P(a[0], a[1]), Bp = P(b[0], b[1]), len = A.distanceTo(Bp), m = solid(g, new THREE.CylinderGeometry(rad * K, rad * K, len, 8), gcm); m.position.set((A.x + Bp.x) / 2, (A.y + Bp.y) / 2, 0); m.rotation.z = Math.atan2(Bp.y - A.y, Bp.x - A.x) - Math.PI / 2; return m; };
  if (guard === "bar") box(27, 25, 34, 55);
  else if (guard === "cross") { box(27, 26, 33, 54, gz * .8); for (const y of [25, 55]) { const m = solid(g, new THREE.SphereGeometry(3.2 * K, 10, 8), gcm); const p = P(30, y); m.position.set(p.x, p.y, 0); } }
  else if (guard === "disc") { const m = solid(g, new THREE.CylinderGeometry(15 * K, 15 * K, 4.5 * K, 22), gcm); m.position.set(0, P(30, 40).y, 0); }
  else if (guard === "wing") {
    for (const s of [1, -1]) { const y = yy => 40 + (yy - 40) * s; solid(g, extrude(shapeOf([["moveTo", 27, y(38)], ["bezierCurveTo", 20, y(32), 22, y(22), 36, y(14)], ["bezierCurveTo", 32, y(24), 37, y(30), 35, y(38)], ["lineTo", 27, y(38)]]), gz * .7, .006), gcm); }
    box(27, 36, 35, 44, gz * 1.1);
  }
  else if (guard === "horn") {
    for (const s of [1, -1]) { const y = yy => 40 + (yy - 40) * s; solid(g, extrude(shapeOf([["moveTo", 28, y(37)], ["bezierCurveTo", 22, y(28), 16, y(24), 8, y(28)], ["bezierCurveTo", 18, y(29), 22, y(36), 30, y(40)], ["lineTo", 28, y(37)]]), gz * .7, .006), gcm); rod([34, y(34)], [40, y(26)], 1.6); }
    box(27, 34, 34, 46, gz * 1.1);
  }
  else if (guard === "basket") {
    const c = new THREE.QuadraticBezierCurve3(...[[34, 28], [8, 40], [34, 52]].map(([x, y]) => { const p = P(x, y); return new THREE.Vector3(p.x, p.y, 0); }));
    const bow = new THREE.Mesh(new THREE.TubeGeometry(c, 24, 1.6 * K, 6), gcm); g.add(bow); const bo = new THREE.Mesh(new THREE.TubeGeometry(c, 24, 2.4 * K, 6), OUT); g.add(bo);
    for (const a of [-.9, .9]) { const b2 = bow.clone(); b2.rotation.y = a; b2.scale.set(.85, 1, .85); g.add(b2); }
    rod([20, 30], [20, 50], .8); rod([14, 33], [14, 47], .8); box(29, 25, 35, 55, gz * .7);
  }
  if (guard === "wing" || guard === "horn") { const m = solid(g, new THREE.SphereGeometry(2.8 * K, 10, 8), gem); const p = P(31, 40); m.position.set(p.x, p.y, 0); m.scale.z = 1.25; }

  // legendary halo of light around the hilt, and a soft point glow on rare+ gems
  if (G >= 1) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: ac, transparent: true, opacity: G >= 3 ? .55 : .2 + G * .1, depthWrite: false, blending: THREE.AdditiveBlending })); const p = P(31, 40); sp.position.set(p.x, p.y, 0); sp.scale.setScalar(G >= 3 ? .45 : .16 + G * .04); g.add(sp); fx.push({ k: "halo", m: sp, b: sp.material.opacity }); }
  if (G >= 3) { const ring = new THREE.Mesh(new THREE.TorusGeometry(.2, .006, 6, 48), flat(ac, .8, true)); const p = P(31, 40); ring.position.set(p.x, p.y, 0); g.add(ring); fx.push({ k: "ring", m: ring }); }

  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return {
    g, name, rar: r, look: v,
    update(t) {
      for (const f of fx) {
        if (f.k === "flame") { const s = 1 + Math.sin(t * 11 + f.ph) * .18 + Math.sin(t * 23 + f.ph * 2) * .08; f.m.scale.set(1, s, 1); f.m.rotation.z = Math.sin(t * 5 + f.ph) * .12; }
        else if (f.k === "aura") f.m.material.opacity = f.b * (.8 + .2 * Math.sin(t * 2.4));
        else if (f.k === "halo") f.m.material.opacity = f.b * (.85 + .15 * Math.sin(t * 3));
        else if (f.k === "ring") { f.m.rotation.x = t * .8; f.m.rotation.y = t * .5; }
      }
    }
  };
}

// ---- 2D-style icon (same vector drawing as the 2D game's sword sprites), for bags and tooltips
const OLC = "#0b0807";
export function drawSword(r, v, tipX0) {
  const [, , shape, w, guard, pommel, bladeC, edge, gc, grip, fuller, flames] = v, G = RS[r].glow;
  const tipX = tipX0 || (shape === 'rapier' ? 118 : 112), B = bladeOutline(shape, w, tipX);
  const pts = B.top.concat([B.tip], B.bot.slice().reverse()), poly = pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
  const ac = edge || '#fff';
  let s = '';
  if (G) s += `<path d="M${poly}Z" fill="${ac}" opacity="${G >= 3 ? .6 : .4}" filter="url(#bl)"/>`;
  // grip
  s += `<rect x="10" y="37" width="22" height="6" rx="2" fill="${grip}" stroke="${OLC}" stroke-width="1.800"/>`;
  for (let x = 13; x < 31; x += 4) s += `<path d="M${x} 37l2.500 6" stroke="#000" stroke-width="1" opacity=".5"/>`;
  // pommel
  const P = { ball: `<circle cx="7" cy="40" r="5" fill="${gc}" stroke="${OLC}" stroke-width="1.800"/>`, ring: `<circle cx="7" cy="40" r="5" fill="none" stroke="${gc}" stroke-width="3"/><circle cx="7" cy="40" r="5" fill="none" stroke="${OLC}" stroke-width=".8"/>`,
    gem: `<path d="M1 40l5-6 6 6-6 6z" fill="${edge || '#d9b24c'}" stroke="${OLC}" stroke-width="1.600"/><path d="M4 39l2-3 2 3" stroke="#fff" stroke-width="1" opacity=".7" fill="none"/>`,
    skull: `<ellipse cx="6" cy="40" rx="5.500" ry="5" fill="#e6dfcc" stroke="${OLC}" stroke-width="1.500"/><circle cx="4" cy="39.500" r="1.300" fill="${edge || '#222'}"/><circle cx="8.500" cy="39.500" r="1.300" fill="${edge || '#222'}"/>` };
  s += P[pommel];
  // blade
  s += `<path d="M${poly}Z" fill="${bladeC}" stroke="${OLC}" stroke-width="2.200" stroke-linejoin="round"/>`;
  if (fuller) s += `<path d="M40 ${40 + (shape === 'curve' ? 1 : 0)}L${tipX - 14} ${40 + (shape === 'curve' ? 9 : 0)}" stroke="#000" stroke-width="2.200" opacity=".28" stroke-linecap="round"/><path d="M40 ${39 + (shape === 'curve' ? 1 : 0)}L${tipX - 14} ${39 + (shape === 'curve' ? 9 : 0)}" stroke="#fff" stroke-width=".9" opacity=".3"/>`;
  else s += `<path d="M38 40L${tipX - 10} ${40 + (shape === 'curve' ? 8 : 0)}" stroke="#fff" stroke-width=".9" opacity=".35"/>`;
  if (edge && G) s += `<path d="M${B.top.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}L${B.tip[0]} ${B.tip[1]}" fill="none" stroke="${edge}" stroke-width="${G >= 3 ? 2.200 : 1.500}" stroke-linejoin="round" opacity=".95"/>`;
  if (RS[r].rune) for (let x = 48; x < tipX - 18; x += 9) { const yy = 40 + (shape === 'curve' ? 13 * Math.pow((x - 34) / (tipX - 34), 2) : 0); s += `<path d="M${x} ${yy - 3}l2 3-2 3" fill="none" stroke="${edge}" stroke-width="1.300" opacity=".95" stroke-linecap="round"/>`; }
  if (G >= 3 && flames) for (let i = 0; i < 6; i++) { const x = 46 + i * 11; if (x > tipX - 10) break; const y = B.top[Math.round((x - 34) / 2)][1]; s += `<path d="M${x} ${y}q-4-5 0-12 q1 5 4 5 q2-3 0-7 q6 6 0 14z" fill="${ac}" opacity=".9" stroke="${OLC}" stroke-width=".6"/>`; }
  // guard
  const gd = { bar: `<rect x="27" y="25" width="7" height="30" rx="2" fill="${gc}" stroke="${OLC}" stroke-width="1.800"/>`,
    cross: `<rect x="27" y="26" width="6" height="28" rx="2" fill="${gc}" stroke="${OLC}" stroke-width="1.800"/><circle cx="30" cy="25" r="3" fill="${gc}" stroke="${OLC}" stroke-width="1.400"/><circle cx="30" cy="55" r="3" fill="${gc}" stroke="${OLC}" stroke-width="1.400"/>`,
    disc: `<ellipse cx="30" cy="40" rx="4.500" ry="16" fill="${gc}" stroke="${OLC}" stroke-width="1.800"/>`,
    wing: `<path d="M27 38C20 32 22 22 36 14 32 24 37 30 35 38Z" fill="${gc}" stroke="${OLC}" stroke-width="1.700" stroke-linejoin="round"/><path d="M27 42C20 48 22 58 36 66 32 56 37 50 35 42Z" fill="${gc}" stroke="${OLC}" stroke-width="1.700" stroke-linejoin="round"/><rect x="27" y="36" width="8" height="8" rx="2" fill="${gc}" stroke="${OLC}" stroke-width="1.700"/>`,
    horn: `<path d="M28 37C22 28 16 24 8 28 18 29 22 36 30 40Z" fill="${gc}" stroke="${OLC}" stroke-width="1.700" stroke-linejoin="round"/><path d="M28 43C22 52 16 56 8 52 18 51 22 44 30 40Z" fill="${gc}" stroke="${OLC}" stroke-width="1.700" stroke-linejoin="round"/><rect x="27" y="34" width="7" height="12" rx="2" fill="${gc}" stroke="${OLC}" stroke-width="1.700"/><path d="M34 34l6-8M34 46l6 8" stroke="${gc}" stroke-width="3.500" stroke-linecap="round"/>`,
    basket: `<path d="M34 28Q10 28 8 40Q10 52 34 52" fill="none" stroke="${OLC}" stroke-width="5.500" stroke-linecap="round"/><path d="M34 28Q10 28 8 40Q10 52 34 52" fill="none" stroke="${gc}" stroke-width="3" stroke-linecap="round"/><path d="M20 30v20M14 33v14" stroke="${gc}" stroke-width="1.500"/><rect x="29" y="25" width="6" height="30" rx="2" fill="${gc}" stroke="${OLC}" stroke-width="1.700"/>` };
  s += gd[guard];
  if (guard === 'wing' || guard === 'horn') s += `<circle cx="31" cy="40" r="2.600" fill="${edge || '#d9b24c'}" stroke="${OLC}" stroke-width="1.200"/>`;
  return s;
}


const iconCache = {};
// sq=true: square icon with the sword on the diagonal (bag cells); otherwise the wide side view (tooltips)
export function swordIcon(r, v, sq) { r = Math.max(0, Math.min(4, r | 0)); v = Math.max(0, Math.min(4, v | 0)); const k = r * 5 + v + (sq ? "s" : ""); if (iconCache[k]) return iconCache[k];
  const defs = `<defs><filter id="bl" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="2.5"/></filter></defs>`, body = drawSword(r, SV[r][v]);
  const svg = sq ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">${defs}<g transform="translate(64 64) rotate(-45) scale(.98) translate(-58 -40)">${body}</g></svg>` : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 12 132 56" width="264" height="112">${defs}${body}</svg>`;
  return (iconCache[k] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)); }
// which of the 5 looks an item uses: stored on new items, derived from the id for older ones (same as 2D)
export const swordLook = it => it && it.vis && it.vis.v != null ? Math.max(0, Math.min(4, it.vis.v | 0)) : (([...String(it && it.id || "")].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 11) >>> 0) % 5);
// shared helpers for the other gear modules (shields.js ...)
export const GEAR = { toon, flat, OUT, solid, extrude, glowTexture };
