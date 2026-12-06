// Ashen Realms 3D maces and hammers (Paladin): 25 new designs (5 rarities x 5 heads) in the 2D gear style, plus 2D-style icons.
// makeMace(rarity, look) -> { g, update(t), name }. Haft up +Y with the grip on the origin, head centred at y≈0.52.
import * as THREE from "./three.module.min.js";
import { GEAR } from "./swords.js?v=179659609611560";
import { PAL } from "./shields.js?v=179659609611560";
const { toon, flat, OUT, solid, glowTexture } = GEAR;
export const RM = [{ n: "Common", c: "#8b8378", G: 0, sub: "Plain iron heads on ash hafts." }, { n: "Uncommon", c: "#4f9a4a", G: 0, sub: "Tinted heads with a gem in the pommel." }, { n: "Rare", c: "#3f7fd0", G: 1, sub: "Rune-banded hafts and glowing inlays." }, { n: "Epic", c: "#9a4fd0", G: 2, sub: "Skull-capped heads and a burning glow." }, { n: "Legendary", c: "#e8892a", G: 3, sub: "Blazing heads ringed in holy light." }];
export const MNAMES = [["Flanged Mace", "Morningstar", "War Hammer", "Maul", "Crowned Mace"], ["Verdant Flange", "Teal Morningstar", "Moss Hammer", "Briar Maul", "Jade Crown"], ["Nightglass Flange", "Frostbite Star", "Stormcaller Hammer", "Tidebreaker Maul", "Indigo Crown"], ["Voidwhisper", "Plague Star", "Crypt Hammer", "Wraith Maul", "Bone Choir Crown"], ["Dawnbreaker", "Emberwake", "Moonreaver", "Gravemother", "Soulsaw"]];
export const MDESC = ["Six iron flanges.", "Spiked iron ball.", "Flat face and a back spike.", "Huge banded block.", "Ball ringed with a crown."];
const GRIP = ["#5a4026", "#3a3020", "#1c1822", "#17121f", "#2a1c10"];
const HY = .52;
const cols = (r, v) => { const [m, t, a] = PAL[r][v]; const mc = new THREE.Color(m); if (mc.getHSL({}).l > .8) mc.multiplyScalar(.8); return ["#" + mc.getHexString(), t, a]; };
let FLG = null;
const flameGeo = () => { if (FLG) return FLG; const s = new THREE.Shape(), k = .009, q = (x, y) => [x * k, -y * k]; s.moveTo(...q(0, 0)); s.quadraticCurveTo(...q(-4, -5), ...q(0, -12)); s.quadraticCurveTo(...q(1, -7), ...q(4, -7)); s.quadraticCurveTo(...q(6, -10), ...q(4, -14)); s.quadraticCurveTo(...q(10, -8), ...q(4, 0)); s.lineTo(0, 0); return (FLG = new THREE.ShapeGeometry(s)); };

export function makeMace(r, v) {
  r = Math.max(0, Math.min(4, r | 0)); v = Math.max(0, Math.min(4, v | 0));
  const [m, t, a] = cols(r, v), G = RM[r].G, ac = a || "#ffd060", g = new THREE.Group(), fx = [];
  const Hm = toon(m, G && a ? a : 0, G * .06), Tm = toon(t), Gm = toon(GRIP[r]);
  // haft, wraps, bands, pommel, collar
  const hf = solid(g, new THREE.CylinderGeometry(.026, .03, .66, 10), Gm); hf.position.y = .1;
  const wm = toon(new THREE.Color(GRIP[r]).multiplyScalar(.55).getStyle()); for (let y = -.16; y < .06; y += .045) { const w = new THREE.Mesh(new THREE.TorusGeometry(.03, .006, 5, 12), wm); w.position.y = y; w.rotation.x = Math.PI / 2 + .35; g.add(w); }
  if (G) for (const y of [.18, .28]) { const b = solid(g, new THREE.CylinderGeometry(.036, .036, .03, 10), Tm, .004); b.position.y = y; const rn = new THREE.Mesh(new THREE.TorusGeometry(.037, .004, 5, 16), flat(ac)); rn.position.y = y; rn.rotation.x = Math.PI / 2; g.add(rn); }
  const pm = r === 0 ? solid(g, new THREE.SphereGeometry(.04, 12, 10), Tm) : r === 3 ? null : new THREE.Mesh(new THREE.OctahedronGeometry(.045), G ? flat(ac) : toon(a || "#d9b24c", a || "#d9b24c", .3));
  if (pm) { pm.position.y = -.22; if (!pm.parent) { pm.scale.set(.8, 1.2, .8); g.add(pm); } }
  if (r === 3) { const k = new THREE.Group(); k.position.y = -.23; g.add(k); solid(k, new THREE.SphereGeometry(.042, 12, 10), toon("#e6dfcc"), .004); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.011, 8, 6), flat(ac)); e.position.set(sx * .016, .004, sz * .036); k.add(e); } }
  const co = solid(g, new THREE.CylinderGeometry(.05, .042, .07, 10), Tm); co.position.y = HY - .12;
  // heads
  const H = new THREE.Group(); H.position.y = HY; g.add(H);
  if (v === 0) { solid(H, new THREE.SphereGeometry(.07, 14, 10), Hm); for (let k = 0; k < 6; k++) { const s = new THREE.Shape(); s.moveTo(0, -.12); s.lineTo(.13, -.02); s.lineTo(.1, .08); s.lineTo(0, .12); s.closePath(); const fg = new THREE.ExtrudeGeometry(s, { depth: .022, bevelEnabled: true, bevelThickness: .004, bevelSize: .003, bevelSegments: 1 }); fg.translate(0, 0, -.011); const p = new THREE.Group(); p.rotation.y = k * Math.PI / 3; H.add(p); solid(p, fg, Hm, .005); }
    const kn = solid(H, new THREE.ConeGeometry(.035, .07, 6), Tm, .004); kn.position.y = .15; }
  if (v === 1) { solid(H, new THREE.SphereGeometry(.105, 16, 12), Hm); const ico = new THREE.IcosahedronGeometry(1, 0), pa = ico.attributes.position, seen = new Set(); for (let i = 0; i < pa.count; i++) { const d = new THREE.Vector3().fromBufferAttribute(pa, i).normalize(), key = d.toArray().map(x => x.toFixed(2)).join(); if (seen.has(key) || d.y < -.8) continue; seen.add(key); const c = solid(H, new THREE.ConeGeometry(.028, .09, 6), Tm, .003); c.position.copy(d.clone().multiplyScalar(.13)); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); } }
  if (v === 2) { const b = solid(H, new THREE.BoxGeometry(.16, .1, .1), Hm); b.position.x = .02; const f = solid(H, new THREE.CylinderGeometry(.065, .065, .03, 8), Tm, .004); f.position.x = .11; f.rotation.z = Math.PI / 2; const sp = solid(H, new THREE.ConeGeometry(.045, .16, 6), Hm, .004); sp.position.x = -.13; sp.rotation.z = Math.PI / 2; const tp = solid(H, new THREE.ConeGeometry(.03, .1, 6), Tm, .004); tp.position.y = .1; }
  if (v === 3) { solid(H, new THREE.BoxGeometry(.2, .22, .2), Hm); for (const y of [-.07, .07]) { const b = solid(H, new THREE.BoxGeometry(.215, .035, .215), Tm, .004); b.position.y = y; } for (const sx of [-1, 1]) { const s = solid(H, new THREE.CylinderGeometry(.04, .04, .02, 8), Tm, .004); s.position.x = sx * .108; s.rotation.z = Math.PI / 2; } }
  if (v === 4) { solid(H, new THREE.SphereGeometry(.09, 16, 12), Hm); const ring = new THREE.Mesh(new THREE.TorusGeometry(.1, .016, 8, 24), Tm); ring.rotation.x = Math.PI / 2; ring.position.y = .03; H.add(ring); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, c = solid(H, new THREE.ConeGeometry(.022, .08, 5), Tm, .003); c.position.set(Math.cos(a) * .1, .08, Math.sin(a) * .1); } const o = new THREE.Mesh(new THREE.SphereGeometry(.035, 12, 10), a ? flat(ac) : toon("#d9b24c")); o.position.y = .14; H.add(o); }
  // glowing inlay round the head (rare+), skull cap (epic), flames and halo (legendary)
  if (G) { const inl = new THREE.Mesh(new THREE.TorusGeometry(v === 3 ? .118 : v === 2 ? .08 : .095, .007, 6, 28), flat(ac)); inl.rotation.x = Math.PI / 2; if (v === 2) { inl.rotation.set(0, Math.PI / 2, 0); inl.position.x = .02; } H.add(inl); }
  if (G >= 2 && v !== 4) { const k = new THREE.Group(); k.position.y = v === 3 ? .14 : v === 1 ? .15 : .2; H.add(k); solid(k, new THREE.SphereGeometry(.04, 12, 10), toon("#e6dfcc"), .004); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.01, 8, 6), flat(ac)); e.position.set(sx * .015, .004, sz * .034); k.add(e); } }
  if (G >= 1) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: ac, transparent: true, opacity: G >= 3 ? .55 : .18 + G * .1, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.y = HY; sp.scale.setScalar(G >= 3 ? .6 : .35 + G * .05); g.add(sp); fx.push({ k: "halo", m: sp, b: sp.material.opacity }); }
  if (G >= 3) { const m1 = flat(ac, .9, true), m2 = flat(0xffffff, .5, true); for (let k = 0; k < 3; k++) { const f = new THREE.Group(); f.position.set(Math.cos(k * 2.09) * .07, HY + .08, Math.sin(k * 2.09) * .07); f.rotation.z = Math.PI; g.add(f); for (const ry of [0, Math.PI / 2]) { const a1 = new THREE.Mesh(flameGeo(), m1); a1.rotation.y = ry; a1.scale.setScalar(1.6); f.add(a1); const c = new THREE.Mesh(flameGeo(), m2); c.rotation.y = ry; c.scale.setScalar(.8); f.add(c); } fx.push({ k: "flame", m: f, ph: k * 2 }); }
    const rg = new THREE.Mesh(new THREE.TorusGeometry(.2, .005, 6, 40), flat(ac, .8, true)); rg.position.y = HY; g.add(rg); fx.push({ k: "ring", m: rg }); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { g, name: MNAMES[r][v], rar: r, look: v, update(tm) { for (const f of fx) { if (f.k === "flame") { const s = 1 + Math.sin(tm * 11 + f.ph) * .18 + Math.sin(tm * 23 + f.ph * 2) * .08; f.m.scale.set(1, -s, 1); } else if (f.k === "ring") { f.m.rotation.x = tm * .8; f.m.rotation.y = tm * .5; } else f.m.material.opacity = f.b * (.85 + .15 * Math.sin(tm * 3)); } } };
}

// ---- 2D icon, drawn in the same vector style as the 2D game's weapon sprites (haft along x, head at the right)
const OLC = "#0b0807";
function maceSvg(r, v) {
  const [m, t, a] = PAL[r][v], G = RM[r].G, ac = a || "#ffd060", grip = GRIP[r];
  const P = (d, f, w = 1.8) => `<path d="${d}" fill="${f}" stroke="${OLC}" stroke-width="${w}" stroke-linejoin="round"/>`;
  let s = "";
  if (G) s += `<ellipse cx="90" cy="30" rx="22" ry="24" fill="${ac}" opacity="${G >= 3 ? .55 : .35}" filter="url(#bl)"/>`;
  s += `<rect x="2" y="27" width="72" height="6" rx="3" fill="${grip}" stroke="${OLC}" stroke-width="2"/>`;
  for (let x = 8; x < 30; x += 5) s += `<path d="M${x} 27l3 6" stroke="#000" stroke-width="1.200" opacity=".5"/>`;
  if (G) for (const x of [40, 54]) s += `<rect x="${x}" y="25.500" width="4" height="9" rx="1" fill="${t}" stroke="${OLC}" stroke-width="1.200"/><path d="M${x + 2} 25.500v9" stroke="${ac}" stroke-width="1.200"/>`;
  if (r === 0) s += `<circle cx="2" cy="30" r="5" fill="${t}" stroke="${OLC}" stroke-width="1.800"/>`;
  else if (r === 3) s += `<ellipse cx="1" cy="30" rx="5.500" ry="5" fill="#e6dfcc" stroke="${OLC}" stroke-width="1.500"/><circle cx="-1" cy="29.500" r="1.300" fill="${ac}"/><circle cx="3" cy="29.500" r="1.300" fill="${ac}"/>`;
  else s += `<path d="M-4 30l5-6 6 6-6 6z" fill="${a || '#d9b24c'}" stroke="${OLC}" stroke-width="1.600"/>`;
  s += P("M72 24h8v12h-8z", t, 1.6);
  if (v === 0) s += P("M84 30L90 6 98 30Z", m) + P("M84 30L90 54 98 30Z", m) + `<ellipse cx="90" cy="30" rx="9" ry="10" fill="${m}" stroke="${OLC}" stroke-width="1.800"/>` + P("M86 24L110 30 86 36Z", m) + P("M108 27l6 3-6 3z", t, 1.4);
  if (v === 1) { for (let k = 0; k < 10; k++) { const an = k / 10 * Math.PI * 2, c = Math.cos(an), si = Math.sin(an); s += P(`M${(90 + c * 11 - si * 3.5).toFixed(1)} ${(30 + si * 11 + c * 3.5).toFixed(1)}L${(90 + c * 20).toFixed(1)} ${(30 + si * 20).toFixed(1)}L${(90 + c * 11 + si * 3.5).toFixed(1)} ${(30 + si * 11 - c * 3.5).toFixed(1)}Z`, t, 1.3); } s += `<circle cx="90" cy="30" r="12" fill="${m}" stroke="${OLC}" stroke-width="2"/>`; }
  if (v === 2) s += P("M80 10h18v24H80z", m) + P("M80 34h18l-9 18z", m) + P("M79 6h20v6H79z", t, 1.5) + P("M98 26l10 4-10 4z", t, 1.4);
  if (v === 3) s += P("M78 8h28v44H78z", m) + `<path d="M78 18h28M78 42h28" stroke="${t}" stroke-width="3"/><path d="M78 18h28M78 42h28" stroke="${OLC}" stroke-width=".8" opacity=".6"/>`;
  if (v === 4) s += `<circle cx="88" cy="30" r="11" fill="${m}" stroke="${OLC}" stroke-width="2"/>` + P("M96 18l8-6-2 10z", t, 1.3) + P("M99 26l10-2-6 7z", t, 1.3) + P("M99 34l10 2-6-7z", t, 1.3) + P("M96 42l8 6-2-10z", t, 1.3) + `<rect x="94" y="17" width="5" height="26" rx="2" fill="${t}" stroke="${OLC}" stroke-width="1.400"/><circle cx="110" cy="30" r="4" fill="${a || '#d9b24c'}" stroke="${OLC}" stroke-width="1.300"/>`;
  if (G) s += `<path d="M84 30h12" stroke="${ac}" stroke-width="1.600" stroke-linecap="round"/><path d="M86 26l3 4-3 4M93 26l3 4-3 4" fill="none" stroke="${ac}" stroke-width="1.200" stroke-linecap="round"/>`;
  if (G >= 2 && v !== 4) s += `<ellipse cx="${v === 3 ? 92 : v === 2 ? 89 : 104}" cy="${v === 3 ? 30 : v === 2 ? 22 : 30}" rx="4.500" ry="4.200" fill="#e6dfcc" stroke="${OLC}" stroke-width="1.300"/><circle cx="${(v === 3 ? 92 : v === 2 ? 89 : 104) - 1.6}" cy="${(v === 3 ? 30 : v === 2 ? 22 : 30) - .5}" r="1.100" fill="${ac}"/><circle cx="${(v === 3 ? 92 : v === 2 ? 89 : 104) + 1.6}" cy="${(v === 3 ? 30 : v === 2 ? 22 : 30) - .5}" r="1.100" fill="${ac}"/>`;
  if (G >= 3) { const fl = (x, y) => `<path d="M${x} ${y}q-4-5 0-12 q1 5 4 5 q2-3 0-7 q6 6 0 14z" fill="${ac}" opacity=".9" stroke="${OLC}" stroke-width=".6"/>`; s += fl(80, 8) + fl(90, 4) + fl(100, 8); }
  return s;
}
const iconCache = {};
export function maceIcon(r, v, sq) { r = Math.max(0, Math.min(4, r | 0)); v = Math.max(0, Math.min(4, v | 0)); const k = r * 5 + v + (sq ? "s" : ""); if (iconCache[k]) return iconCache[k];
  const defs = `<defs><filter id="bl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5"/></filter></defs>`, body = maceSvg(r, v);
  const svg = sq ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="128" height="128">${defs}<g transform="translate(60 60) rotate(-45) scale(.82) translate(-58 -30)">${body}</g></svg>` : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -4 130 68" width="260" height="136">${defs}${body}</svg>`;
  return (iconCache[k] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)); }
export const maceLook = it => it && it.vis && it.vis.v != null ? Math.max(0, Math.min(4, it.vis.v | 0)) : (([...String(it && it.id || "")].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 29) >>> 0) % 5);
