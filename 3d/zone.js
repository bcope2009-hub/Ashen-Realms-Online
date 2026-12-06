// Levels 1-10 zone: terrain, trees, camps and hubs built from the 2D game's biome map.
import * as THREE from "./three.module.min.js";
import { T, add, G } from "./chibi.js?v=1796569789";
export const S = 2.4, IC = 6.0, JC = 16.6;
export const toW = (i, j) => ({ x: (j - JC) * S, z: (i - IC) * S });
export const toT = (x, z) => ({ i: z / S + IC, j: x / S + JC });
const COL = { 0: 0x5f7a38, 1: 0x9a8444, 2: 0x8a6a44, 3: 0x9a8a6a, 4: 0x3f5f2e, 5: 0x4a3a32, 6: 0x7a6248, 7: 0x625a52, 8: 0x1a1410, 9: 0x2f6a86, 10: 0x7a5a38, 11: 0x4a5a40, 14: 0x6a665e };
export const ZONE_NAMES = (i, j) => {
  if (i < 12.6) return ["Emberwatch Stronghold", "Safe haven"];
  if (j > 33) { if (i < 31) return ["Hollowbrook", "Level 4 – 6"]; if (i < 44) return ["Brookside Thicket", "Level 5 – 7"]; return ["Ashen Fen", "Level 7 – 9"]; }
  if (j > 30 && i < 44) return ["Southfields", "Level 1 – 4"];
  if (i < 28) return ["Ashfield Farms", "Level 1 – 3"];
  if (i < 44) return ["Thornwood", "Level 3 – 6"];
  if (j < 15) return ["Kindled Camp", "Level 6 – 9"];
  return ["Thorne's Hold", "Level 8 – 10"];
};
export function buildZone(scene, data, H) {
  const grid = data.grid, GW = 73, GH = 57, code = (i, j) => { i = Math.floor(i); j = Math.floor(j); if (i < 0 || j < 0 || i >= GW || j >= GH) return -1; return parseInt(grid[j][i], 16); };
  // ---- ground: one quad per tile, flat, colour by biome with a little variation
  const tr = (i, j) => { let q = (((i + 1) * 73856093) ^ ((j + 1) * 19349663)) >>> 0; q = q % 2147483646 + 1; return () => (q = q * 16807 % 2147483647) / 2147483647; };
  const pos = [], cols = [], c = new THREE.Color(); let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const k = code(i, j), base = COL[k] ?? COL[0], a = toW(i, j), b = toW(i + 1, j + 1); c.setHex(base); const v = .92 + tr(i, j)() * .16; c.multiplyScalar(v);
    const x0 = a.x, x1 = b.x, z0 = a.z, z1 = b.z, y = k === 9 ? -.05 : 0;
    for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z0], [x0, z1], [x1, z1]]) { pos.push(x, y, z); cols.push(c.r, c.g, c.b); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: T(1).gradientMap })); ground.receiveShadow = true; ground.position.y = .0; scene.add(ground);
  // field furrows
  const furrowM = new THREE.MeshBasicMaterial({ color: 0x6a5a2a }); const furrow = [];
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (code(i, j) === 1 && (i % 1 === 0)) { const a = toW(i, j); for (let r = 0; r < 3; r++) furrow.push([a.x + (r + .5) * S / 3, a.z + S / 2]); }
  if (furrow.length) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.18, .05, S * .9), furrowM, furrow.length), m4 = new THREE.Matrix4(); furrow.forEach(([x, z], k) => { m4.makeTranslation(x, .03, z); im.setMatrixAt(k, m4); }); scene.add(im); }
  // ---- trees (instanced)
  const clearAt = [[0, 0, 27]]; for (const n of data.npcs) { const w = toW(n.tile[0], n.tile[1]); clearAt.push([w.x, w.z, 5]); }
  const camp = toW(8, 8), kc = toW(55, 8.5), th = toW(60, 24.5); clearAt.push([kc.x, kc.z, 20], [th.x, th.z, 28]);
  for (const c of data.noTree || []) { const w = toW(c[0], c[1]); clearAt.push([w.x, w.z, c[2] * S]); }
  const trees = [];
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const k = code(i, j), dens = k === 4 ? 1.25 : k === 0 ? .05 : k === 5 ? .18 : k === 11 ? .25 : k === 6 ? .08 : 0; if (!dens) continue;
    const r2 = tr(i + 500, j + 500);
    let n = Math.floor(dens) + (r2() < dens % 1 ? 1 : 0);
    while (n--) { const a = toW(i + r2(), j + r2()); if (clearAt.some(([x, z, r]) => Math.hypot(a.x - x, a.z - z) < r)) continue; trees.push({ x: a.x, z: a.z, s: .8 + r2() * .9, dead: k === 5 || k === 11, r: r2() }); }
  }
  for (const o of data.objects || []) if (o.t === "tree" || o.t === "dead") { const w = toW(o.i, o.j); trees.push({ x: w.x, z: w.z, s: o.s || 1, dead: o.t === "dead", r: (o.r || 0) / 6 }); }
  const N = trees.length, white = T(0xffffff);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.25, .36, 2, 6), T(0x5a3a22), N);
  const f1 = new THREE.InstancedMesh(new THREE.ConeGeometry(2.2, 2.6, 7), white, N), f2 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.7, 2.3, 7), white, N), f3 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.15, 2.0, 7), white, N);
  const m4 = new THREE.Matrix4(), sc = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Vector3();
  trees.forEach((t, k) => {
    const s = t.s; q.setFromEuler(new THREE.Euler(0, t.r * 6, 0));
    const put = (im, y, ss = 1) => { p.set(t.x, y * s, t.z); sc.set(s * ss, s * (t.dead ? .55 : 1), s * ss); m4.compose(p, q, sc); im.setMatrixAt(k, m4); };
    put(trunk, 1, 1); put(f1, 2.4); put(f2, 3.7); put(f3, 4.8);
    const g = t.dead ? new THREE.Color(0x4a4036) : new THREE.Color().setHSL(.3 + t.r * .04, .38 + t.r * .1, .2 + t.r * .1);
    f1.setColorAt(k, g); f2.setColorAt(k, g.clone().offsetHSL(0, 0, .04)); f3.setColorAt(k, g.clone().offsetHSL(0, 0, .08)); H.circ(t.x, t.z, .55 * s);
  });
  for (const im of [trunk, f1, f2, f3]) { im.castShadow = true; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; scene.add(im); }
  // ---- rocks on the ROCK biome and scattered boulders
  const rocks = []; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (code(i, j) === 14) { const a = toW(i + .5, j + .5); rocks.push([a.x, a.z, 1 + tr(i, j + 900)() * .9]); }
  for (const [x, z, s] of rocks) { const r = add(scene, new THREE.DodecahedronGeometry(s, 0), T(0x7a766c), x, s * .45, z); r.scale.y = .75; r.rotation.y = x * 7 % 6; H.circ(x, z, s * .9); }
  // ---- hubs: a camp fire, tent and crates beside every NPC
  const flames = [];
  function campfire(x, z, big = 1) {
    const g = G(scene, x, 0, z); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; add(g, new THREE.DodecahedronGeometry(.2 * big, 0), T(0x7a766c), Math.cos(a) * .7 * big, .15, Math.sin(a) * .7 * big); }
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28; const l = add(g, new THREE.CylinderGeometry(.07, .08, 1.2 * big, 6), T(0x4a3020), Math.cos(a) * .2, .3, Math.sin(a) * .2); l.rotation.z = Math.cos(a) * .9; l.rotation.x = Math.sin(a) * .9; }
    const f = add(g, new THREE.ConeGeometry(.42 * big, 1.2 * big, 7), new THREE.MeshBasicMaterial({ color: 0xff8a22 }), 0, .8 * big, 0, { out: false }); const f2 = add(g, new THREE.ConeGeometry(.24 * big, .8 * big, 7), new THREE.MeshBasicMaterial({ color: 0xffe080 }), 0, .6 * big, 0, { out: false }); flames.push(f, f2); H.circ(x, z, .9 * big);
  }
  function tent(x, z, col, ry = 0, s = 1) { const g = G(scene, x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); add(g, new THREE.ConeGeometry(1.9, 2.6, 4), T(col), 0, 1.3, 0).rotation.y = Math.PI / 4; add(g, new THREE.BoxGeometry(.7, 1.2, .08), T(0x2a1c12), 0, .6, 1.34).rotation.y = 0; H.circ(x, z, 1.7 * s); }
  function crate(x, z) { add(scene, new THREE.BoxGeometry(.8, .8, .8), T(0x8a6a40), x, .4, z).rotation.y = rnd() * 3; H.circ(x, z, .6); }
  function hay(x, z) { add(scene, new THREE.CylinderGeometry(.8, .8, 1, 10), T(0xd6b45a), x, .5, z); H.circ(x, z, .9); }
  for (const n of data.npcs) { const w = toW(n.tile[0], n.tile[1]); if (n.id === "hessa") continue; campfire(w.x + 1.8, w.z + 1.2); tent(w.x - 3, w.z - 1.5, 0x8a5a34, rnd() * 3, 1); crate(w.x + 2.5, w.z - 1.5); if (["odo", "tilda", "wen", "harn"].includes(n.id)) { hay(w.x - 1.8, w.z + 2.4); hay(w.x + 3, w.z + 2.6); } }
  // farm fences along field edges every few tiles
  // Kindled Camp: tents around a sigil fire
  { const c0 = toW(54, 8); campfire(c0.x, c0.z, 1.6); const sg = add(scene, new THREE.RingGeometry(3.2, 3.6, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xc03018 }), c0.x, .04, c0.z, { out: false }); add(scene, new THREE.CircleGeometry(3.2, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3a1a12, transparent: true, opacity: .8 }), c0.x, .035, c0.z, { out: false });
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28, r = 9 + (k % 2) * 3; tent(c0.x + Math.cos(a) * r, c0.z + Math.sin(a) * r, k % 2 ? 0x8a2a1a : 0x5a2a1a, a, 1.2); }
    for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28 + .4; const pl = add(scene, new THREE.CylinderGeometry(.08, .1, 4, 6), T(0x3a2418), c0.x + Math.cos(a) * 5.5, 2, c0.z + Math.sin(a) * 5.5); add(scene, new THREE.BoxGeometry(.05, 1.4, .9), T(0xa83418), c0.x + Math.cos(a) * 5.5, 3.2, c0.z + Math.sin(a) * 5.5); } }
  // Thorne's Hold: stone-walled fort with a western gate and four towers
  { const a = toW(50, 19), b = toW(70, 30); const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), z0 = Math.min(a.z, b.z), z1 = Math.max(a.z, b.z), mid = (x0 + x1) / 2, wh = 5, thk = 1.4, st = T(0x82796c), gap = 4;
    const wall = (xa, xb, za, zb) => { const w = Math.abs(xb - xa) || thk, d = Math.abs(zb - za) || thk; add(scene, new THREE.BoxGeometry(w, wh, d), st, (xa + xb) / 2, wh / 2, (za + zb) / 2); for (let t = 0; t <= Math.max(w, d); t += 1.4) { const px = w > d ? xa + Math.sign(xb - xa) * t : xa, pz = d > w ? za + Math.sign(zb - za) * t : za; if (w > d ? px < Math.min(xa, xb) || px > Math.max(xa, xb) : pz < Math.min(za, zb) || pz > Math.max(za, zb)) continue; add(scene, new THREE.BoxGeometry(.8, .7, .8), st, px, wh + .35, pz, { out: false }); H.circ(px, pz, 1.1); } };
    wall(x0, x1, z1, z1); wall(x0, x0, z0, z1); wall(x1, x1, z0, z1); wall(x0, mid - gap, z0, z0); wall(mid + gap, x1, z0, z0);
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { add(scene, new THREE.CylinderGeometry(2.2, 2.4, 8, 12), st, x, 4, z); add(scene, new THREE.ConeGeometry(3, 3.4, 12), T(0x8a3a28), x, 9.6, z); H.circ(x, z, 2.6); }
    for (const sx of [-gap, gap]) { add(scene, new THREE.CylinderGeometry(.9, 1, 7, 8), T(0x6a5a46), mid + sx, 3.5, z0); H.circ(mid + sx, z0, 1.2); } add(scene, new THREE.BoxGeometry(gap * 2 + 2, .8, 1), T(0x4a3a28), mid, 6.6, z0);
    for (const sx of [-gap - 1.5, gap + 1.5]) campfire(mid + sx, z0 - 2.5, .8);
    for (let k = 0; k < 3; k++) { add(scene, new THREE.BoxGeometry(8, 3, 5), T(0x8a7a62), mid + (k - 1) * 11, 1.5, z1 - 5); add(scene, new THREE.ConeGeometry(5.2, 2.6, 4), T(0x7a3a28), mid + (k - 1) * 11, 4.3, z1 - 5).rotation.y = Math.PI / 4; H.circ(mid + (k - 1) * 11, z1 - 5, 4.4); }
    campfire((x0 + x1) / 2, (z0 + z1) / 2, 1.2); }
  // road signs
  function sign(x, z, text) { const g = G(scene, x, 0, z); add(g, new THREE.CylinderGeometry(.07, .08, 2.2, 6), T(0x4a3020), 0, 1.1, 0); add(g, new THREE.BoxGeometry(1.4, .5, .08), T(0xb08a50), 0, 2, 0); H.circ(x, z, .4); }
  { const w = toW(15, 16); sign(w.x - 3.2, w.z, ""); const w2 = toW(30, 16); sign(w2.x - 3.2, w2.z, ""); }
  // ---- objects placed in the map editor
  function house(x, z, ry, sc) { const g = G(scene, x, 0, z); g.rotation.y = ry; g.scale.setScalar(sc); add(g, new THREE.BoxGeometry(7, 2.8, 4.6), T(0x8c6c46), 0, 1.4, 0); const rf = add(g, new THREE.ConeGeometry(4.6, 2.6, 4), T(0xb48e40), 0, 4.1, 0); rf.rotation.y = Math.PI / 4; rf.scale.set(1.15, 1, .75); add(g, new THREE.BoxGeometry(1, 1.8, .1), T(0x3a2616), 0, .9, 2.32); add(g, new THREE.BoxGeometry(.7, .6, .1), T(0xe8c060), 2, 1.7, 2.32);
    for (let u = -3; u <= 3.01; u += 1.5) for (const v of [-2.2, 0, 2.2]) H.circ(x + (u * Math.cos(ry) + v * Math.sin(ry)) * sc, z + (-u * Math.sin(ry) + v * Math.cos(ry)) * sc, 1.5 * sc); }
  function tower(x, z, sc) { const g = G(scene, x, 0, z); g.scale.setScalar(sc); add(g, new THREE.CylinderGeometry(1.7, 1.9, 8, 12), T(0x82796c), 0, 4, 0); add(g, new THREE.CylinderGeometry(2.4, 2.4, .5, 12), T(0x6a5a46), 0, 8.2, 0); add(g, new THREE.ConeGeometry(2.8, 3.2, 12), T(0x8a3a28), 0, 10, 0); H.circ(x, z, 2.3 * sc); }
  function wallSeg(x, z, ry, sc, stone) { const g = G(scene, x, 0, z); g.rotation.y = ry; g.scale.setScalar(sc); if (stone) add(g, new THREE.BoxGeometry(4, 2.6, 1.1), T(0x82796c), 0, 1.3, 0); else { add(g, new THREE.BoxGeometry(4, .15, .15), T(0x7a5a38), 0, 1.0, 0); add(g, new THREE.BoxGeometry(4, .15, .15), T(0x7a5a38), 0, .55, 0); for (let u = -1.8; u <= 1.81; u += .9) add(g, new THREE.BoxGeometry(.18, 1.3, .18), T(0x5a4028), u, .65, 0); }
    for (let u = -1.8; u <= 1.81; u += 1.2) H.circ(x + u * Math.cos(ry) * sc, z - u * Math.sin(ry) * sc, (stone ? .8 : .45) * sc); }
  for (const o of data.objects || []) { const w = toW(o.i, o.j), ry = o.r || 0, sc = o.s || 1;
    switch (o.t) {
      case "house": house(w.x, w.z, ry, sc); break;
      case "tower": tower(w.x, w.z, sc); break;
      case "stonewall": wallSeg(w.x, w.z, ry, sc, true); break;
      case "fence": wallSeg(w.x, w.z, ry, sc, false); break;
      case "rock": { const r = add(scene, new THREE.DodecahedronGeometry(sc, 0), T(0x7a766c), w.x, sc * .45, w.z); r.scale.y = .75; r.rotation.y = ry; H.circ(w.x, w.z, sc * .9); break; }
      case "tent": tent(w.x, w.z, o.c || 0x8a5a34, ry, sc); break;
      case "campfire": campfire(w.x, w.z, sc); break;
      case "crate": crate(w.x, w.z); break;
      case "hay": hay(w.x, w.z); break;
      case "sign": sign(w.x, w.z, ""); break;
    } }
  const walkable = (x, z) => { const t = toT(x, z), k = code(t.i, t.j); if (t.i < -2.5 || t.i < 0 && Math.hypot(x, z) > 24) return false; if (t.i < 0) return true; if (k < 0) return false; return k !== 9 && k !== 8 && k !== 14; };
  return { walkable, code, update(t) { for (let k = 0; k < flames.length; k++) { const f = flames[k]; f.scale.set(1 + Math.sin(t * 9 + k) * .1, 1 + Math.sin(t * 13 + k * 2) * .18, 1 + Math.cos(t * 8 + k) * .1); } }, toW, toT };
}
