// Levels 1-10 zone: terrain, trees, camps and hubs built from the 2D game's biome map.
import * as THREE from "./three.module.min.js";
import { T, add, G } from "./chibi.js?v=179658864616962";
import { createGrass } from "./grass.js?v=179658864616962";
// world scale: the map is 5x wider than the old one (S metres per tile). The fort band (tile rows below I0) keeps the old scale.
export const S = 12, S0 = 2.4, IC = 6.0, JC = 16.6, I0 = 12.6, ZB = (I0 - IC) * S0;
export const toW = (i, j) => ({ x: (j - JC) * S, z: i < I0 ? (i - IC) * S0 : ZB + (i - I0) * S });
export const toT = (x, z) => ({ i: z < ZB ? z / S0 + IC : I0 + (z - ZB) / S, j: x / S + JC });
// old saved maps: halve the monster counts and trim the spread by a quarter (done once)
export function migrate(D) { if (D.ver >= 2) return D; D.ver = 2; for (const g of D.spawns) { g.n = Math.max(1, Math.floor(g.n * .5 + .5)); g.r = +(g.r * .75).toFixed(2); } return D; }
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
// gentle rolling hills; flattened around the fort, hubs and roads (the mask is installed by buildZone)
const hh2 = (a, b) => { let q = (a * 374761393 + b * 668265263) | 0; q = (q ^ (q >>> 13)) * 1274126177 | 0; return ((q ^ (q >>> 16)) >>> 0) / 4294967295; };
const vn2 = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return hh2(xi, yi) * (1 - u) * (1 - v) + hh2(xi + 1, yi) * u * (1 - v) + hh2(xi, yi + 1) * (1 - u) * v + hh2(xi + 1, yi + 1) * u * v; };
let HMASK = () => 1;
const rawH = (x, z) => (vn2(x / 120 + 3, z / 120 + 7) - .5) * 2.8 + (vn2(x / 50, z / 50 + 19) - .5) * 1.6 + (vn2(x / 19 + 5, z / 19) - .5) * .5;
export const heightAt = (x, z) => (x > 2500 || x < -1000) ? 0 : rawH(x, z) * HMASK(x, z);
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function buildZone(scene, data, H) {
  const grid = data.grid, GW = 73, GH = 57, code = (i, j) => { i = Math.floor(i); j = Math.floor(j); if (i < 0 || j < 0 || i >= GW || j >= GH) return -1; return parseInt(grid[j][i], 16); };
  // ---- ground: one quad per tile, flat, colour by biome with a little variation
  const tr = (i, j) => { let q = (((i + 1) * 73856093) ^ ((j + 1) * 19349663)) >>> 0; q = q % 2147483646 + 1; return () => (q = q * 16807 % 2147483647) / 2147483647; };
  // painted ground: a colour map by biome with wobbly organic edges, plus a fine repeating detail texture laid on by world position
  const PX = H.fast ? 10 : 24, cvs = document.createElement("canvas"); cvs.width = GH * PX; cvs.height = GW * PX; const cx = cvs.getContext("2d", { willReadFrequently: true }), c = new THREE.Color();
  for (let i = 0; i < GW; i++) for (let j = 0; j < GH; j++) { const k = code(i, j); c.setHex(COL[k] ?? COL[0]); const v = .95 + tr(i, j)() * .1; c.multiplyScalar(v); cx.fillStyle = "#" + c.getHexString(); cx.fillRect(j * PX, i * PX, PX, PX); }
  let cmap = cvs;
  if (!H.fast) { const W = cvs.width, Hh = cvs.height, src = cx.getImageData(0, 0, W, Hh), out = cx.createImageData(W, Hh), sd = src.data, od = out.data;
    const hh = (a, b) => { let q = (a * 374761393 + b * 668265263) | 0; q = (q ^ (q >>> 13)) * 1274126177 | 0; return ((q ^ (q >>> 16)) >>> 0) / 4294967295; };
    const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return hh(xi, yi) * (1 - u) * (1 - v) + hh(xi + 1, yi) * u * (1 - v) + hh(xi, yi + 1) * (1 - u) * v + hh(xi + 1, yi + 1) * u * v; };
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const dx = (vn(x / 46, y / 46) - .5) * PX * .9 + (vn(x / 15 + 40, y / 15) - .5) * PX * .35, dy = (vn(x / 46 + 90, y / 46) - .5) * PX * .9 + (vn(x / 15, y / 15 + 70) - .5) * PX * .35;
      const sx = Math.max(0, Math.min(W - 1, Math.round(x + dx))), sy = Math.max(0, Math.min(Hh - 1, Math.round(y + dy))), a = (sy * W + sx) * 4, o = (y * W + x) * 4; od[o] = sd[a]; od[o + 1] = sd[a + 1]; od[o + 2] = sd[a + 2]; od[o + 3] = 255; }
    cx.putImageData(out, 0, 0); }
  const c2 = document.createElement("canvas"); c2.width = cvs.width; c2.height = cvs.height; const x2 = c2.getContext("2d"); x2.filter = H.fast ? "blur(2px)" : "blur(2.5px)"; x2.drawImage(cmap, 0, 0); x2.filter = "none";
  const tex = new THREE.CanvasTexture(c2); tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  // tileable detail: grass blades, pebbles and soft blotches
  const DS = 512, dc = document.createElement("canvas"); dc.width = dc.height = DS; const dx = dc.getContext("2d"); dx.fillStyle = "#b4b4b4"; dx.fillRect(0, 0, DS, DS);
  { let q = 17; const r = () => (q = q * 16807 % 2147483647) / 2147483647; const wrap = f => { for (const ox of [-DS, 0, DS]) for (const oy of [-DS, 0, DS]) f(ox, oy); };
    for (let n = 0; n < 60; n++) { const x = r() * DS, y = r() * DS, rad = 30 + r() * 70, dark = r() < .5; wrap((ox, oy) => { const g = dx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad); g.addColorStop(0, dark ? "rgba(0,0,0,.16)" : "rgba(255,255,255,.16)"); g.addColorStop(1, "rgba(0,0,0,0)"); dx.fillStyle = g; dx.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2); }); }
    dx.lineCap = "round"; for (let n = 0; n < 5200; n++) { const x = r() * DS, y = r() * DS, a = -Math.PI / 2 + (r() - .5) * 1.6, l = 5 + r() * 9, dark = r() < .55; dx.strokeStyle = dark ? "rgba(0,0,0," + (.12 + r() * .14) + ")" : "rgba(255,255,230," + (.1 + r() * .16) + ")"; dx.lineWidth = 1 + r() * 1.2; wrap((ox, oy) => { dx.beginPath(); dx.moveTo(x + ox, y + oy); dx.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); dx.stroke(); }); }
    for (let n = 0; n < 500; n++) { const x = r() * DS, y = r() * DS, rr = 1 + r() * 2.6, dark = r() < .5; dx.fillStyle = dark ? "rgba(0,0,0,.2)" : "rgba(255,255,255,.2)"; wrap((ox, oy) => { dx.beginPath(); dx.arc(x + ox, y + oy, rr, 0, 6.3); dx.fill(); }); } }
  const dtex = new THREE.CanvasTexture(dc); dtex.wrapS = dtex.wrapT = THREE.RepeatWrapping; dtex.anisotropy = 8;
  const clearAt = [[0, 0, 27]]; for (const n of data.npcs) { const w = toW(n.tile[0], n.tile[1]); clearAt.push([w.x, w.z, 8]); }
  { const mw = toW(data.maren.tile[0], data.maren.tile[1]); clearAt.push([mw.x, mw.z, 8]); }
  const kc = toW(55, 8.5), th = toW(60, 24.5); clearAt.push([kc.x, kc.z, 22], [th.x, th.z, 30]);
  for (const c of data.noTree || []) { const w = toW(c[0], c[1]); clearAt.push([w.x, w.z, c[2] * S]); }
  const FLATK = k => (k === 2 || k === 3 || k === 7 || k === 10) ? .3 : k === 1 ? .5 : 1;
  HMASK = (x, z) => { let m = sstep(30, 62, Math.hypot(x, z)); for (let q = 1; q < clearAt.length; q++) { const [cx0, cz0, r] = clearAt[q]; m = Math.min(m, sstep(r * .7, r * .7 + 16, Math.hypot(x - cx0, z - cz0))); }
    const t = toT(x, z), fi = t.i - .5, fj = t.j - .5, i0 = Math.floor(fi), j0 = Math.floor(fj), u = fi - i0, v = fj - j0, f = (i, j) => FLATK(code(i, j));
    return m * ((f(i0, j0) * (1 - v) + f(i0, j0 + 1) * v) * (1 - u) + (f(i0 + 1, j0) * (1 - v) + f(i0 + 1, j0 + 1) * v) * u); };
  const wmin = toW(0, 0), wmax = toW(GW, GH);
  const SUB = 4, NI = GW * SUB, NJ = GH * SUB, pos = [], uv = [], idx = [], vcol = [];
  for (let ii = 0; ii <= NI; ii++) for (let jj = 0; jj <= NJ; jj++) { const i = ii / SUB, j = jj / SUB, w = toW(i, j), y = heightAt(w.x, w.z); pos.push(w.x, y, w.z); uv.push(j / GH, i / GW); const sh = .8 + .34 * sstep(-1.6, 1.6, y); vcol.push(sh, sh, sh); }
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) { const a = i * (NJ + 1) + j, b = a + 1, d = a + NJ + 1, e = d + 1; idx.push(a, d, b, b, d, e); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute("color", new THREE.Float32BufferAttribute(vcol, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const gmat = new THREE.MeshToonMaterial({ map: tex, gradientMap: T(1).gradientMap, vertexColors: true });
  gmat.onBeforeCompile = sh => { sh.uniforms.detail = { value: dtex };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vWP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWP = position.xz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vWP; uniform sampler2D detail;").replace("#include <map_fragment>", "#include <map_fragment>\n{ vec3 d1 = texture2D(detail, vWP / 7.0).rgb, d2 = texture2D(detail, vWP / 31.0 + vec2(.37, .61)).rgb; diffuseColor.rgb *= d1 * d2 * 1.9; }"); };
  const ground = new THREE.Mesh(geo, gmat); ground.receiveShadow = true; scene.add(ground);
  // field furrows
  const furrowM = new THREE.MeshBasicMaterial({ color: 0x6a5a2a }); const furrow = [];
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (code(i, j) === 1 && (i % 1 === 0)) { const a = toW(i, j); for (let r = 0; r < 10; r++) furrow.push([a.x + (r + .5) * S / 10, a.z + S / 2]); }
  if (furrow.length) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.18, .05, S * .9), furrowM, furrow.length), m4 = new THREE.Matrix4(); furrow.forEach(([x, z], k) => { m4.makeTranslation(x, heightAt(x, z) + .03, z); im.setMatrixAt(k, m4); }); scene.add(im); }
  // ---- trees (instanced)
  const trees = [], LAT = 6;
  for (let gx = Math.floor(wmin.x / LAT); gx * LAT < wmax.x; gx++) for (let gz = Math.floor(-30 / LAT); gz * LAT < wmax.z; gz++) {
    const r2 = tr(gx + 4000, gz + 4000), x = (gx + .5 + (r2() - .5) * .7) * LAT, z = (gz + .5 + (r2() - .5) * .7) * LAT, t = toT(x, z), k = code(t.i, t.j);
    const dens = k === 4 ? .8 : k === 0 ? .05 : k === 5 ? .14 : k === 11 ? .22 : k === 6 ? .06 : 0; const pick = r2(), sz = r2(), rot = r2(); if (pick > dens) continue;
    if (clearAt.some(([cx0, cz0, r]) => Math.hypot(x - cx0, z - cz0) < r)) continue; trees.push({ x, z, s: .8 + sz * .9, dead: k === 5 || k === 11, r: rot }); }
  for (const o of data.objects || []) if (o.t === "tree" || o.t === "dead") { const w = toW(o.i, o.j); trees.push({ x: w.x, z: w.z, s: o.s || 1, dead: o.t === "dead", r: (o.r || 0) / 6 }); }
  const N = trees.length, white = T(0xffffff);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.25, .36, 2, 6), T(0x5a3a22), N);
  const f1 = new THREE.InstancedMesh(new THREE.ConeGeometry(2.2, 2.6, 7), white, N), f2 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.7, 2.3, 7), white, N), f3 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.15, 2.0, 7), white, N);
  const m4 = new THREE.Matrix4(), sc = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Vector3();
  trees.forEach((t, k) => {
    const s = t.s; q.setFromEuler(new THREE.Euler(0, t.r * 6, 0));
    const gy = heightAt(t.x, t.z), put = (im, y, ss = 1) => { p.set(t.x, gy + y * s, t.z); sc.set(s * ss, s * (t.dead ? .55 : 1), s * ss); m4.compose(p, q, sc); im.setMatrixAt(k, m4); };
    put(trunk, 1, 1); put(f1, 2.4); put(f2, 3.7); put(f3, 4.8);
    const g = t.dead ? new THREE.Color(0x4a4036) : new THREE.Color().setHSL(.3 + t.r * .05, .4 + t.r * .1, .13 + t.r * .09);
    f1.setColorAt(k, g); f2.setColorAt(k, g.clone().offsetHSL(0, 0, .04)); f3.setColorAt(k, g.clone().offsetHSL(0, 0, .08)); H.circ(t.x, t.z, .55 * s);
  });
  for (const im of [trunk, f1, f2, f3]) { im.castShadow = true; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; scene.add(im); }
  // ---- broadleaf trees, bushes and boulders scattered over the open land
  { const LA = 5, oaks = [], bushes = [], boul = [];
    for (let gx = Math.floor(wmin.x / LA); gx * LA < wmax.x; gx++) for (let gz = Math.floor(-30 / LA); gz * LA < wmax.z; gz++) {
      const r2 = tr(gx + 9000, gz + 9000), x = (gx + .5 + (r2() - .5) * .8) * LA, z = (gz + .5 + (r2() - .5) * .8) * LA, t = toT(x, z), k = code(t.i, t.j), a = r2(), b = r2(), c = r2(), d = r2();
      if (k < 0 || k === 9 || k === 8 || k === 14 || clearAt.some(([cx0, cz0, r]) => Math.hypot(x - cx0, z - cz0) < r)) continue;
      const od = k === 0 ? .06 : k === 4 ? .16 : k === 1 ? .008 : k === 11 ? .05 : 0, bd = k === 0 ? .2 : k === 4 ? .32 : k === 5 ? .08 : k === 11 ? .2 : k === 1 ? .03 : k === 6 ? .05 : 0;
      if (a < od) oaks.push({ x, z, s: .85 + b * .8, h: c, r: d * 6.28 }); else if (b < bd) bushes.push({ x, z, s: .6 + c * .9, h: d, r: a * 6.28 });
      if (d < (k === 0 || k === 6 || k === 5 ? .05 : k === 4 ? .04 : 0) && !clearAt.some(([cx0, cz0, r]) => Math.hypot(x - cx0, z - cz0) < r + 4)) boul.push({ x: x + 1.3, z: z - 1.1, s: .7 + c * 1.6, r: a * 6.28, n: Math.floor(b * 3) });
    }
    const white2 = T(0xffffff), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3(), col = new THREE.Color();
    const mkI = (geo, mat, n) => { const im = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); im.count = n; im.castShadow = true; im.receiveShadow = true; scene.add(im); return im; };
    { const n = oaks.length, tk = mkI(new THREE.CylinderGeometry(.3, .45, 2.8, 6), T(0x5a3a22), n), bA = mkI(new THREE.IcosahedronGeometry(1.9, 1), white2, n), bB = mkI(new THREE.IcosahedronGeometry(1.35, 1), white2, n), bC = mkI(new THREE.IcosahedronGeometry(1.2, 1), white2, n);
      oaks.forEach((o, i) => { const gy = heightAt(o.x, o.z), s = o.s, ca = Math.cos(o.r), sa = Math.sin(o.r); Q.setFromEuler(new THREE.Euler(0, o.r, 0));
        const put = (im, dx, y, dz, ss, sy = 1) => { V.set(o.x + dx * ca - dz * sa, gy + y * s, o.z + dx * sa + dz * ca); SC.set(s * ss, s * ss * sy, s * ss); M4.compose(V, Q, SC); im.setMatrixAt(i, M4); };
        put(tk, 0, 1.4, 0, 1); put(bA, 0, 4.1, 0, 1, .85); put(bB, 1.5, 3.3, .6, 1, .85); put(bC, -1.0, 4.9, .9, 1, .85);
        const base = o.h < .18 ? new THREE.Color().setHSL(.07 + o.h * .05, .6, .36) : o.h < .3 ? new THREE.Color().setHSL(.15, .55, .38) : new THREE.Color().setHSL(.26 + o.h * .06, .42, .24 + o.h * .09);
        bA.setColorAt(i, base); bB.setColorAt(i, base.clone().offsetHSL(.01, 0, .04)); bC.setColorAt(i, base.clone().offsetHSL(-.01, 0, .07)); H.circ(o.x, o.z, .7 * s); });
      for (const im of [tk, bA, bB, bC]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } }
    { const n = bushes.length, bm = mkI(new THREE.IcosahedronGeometry(.8, 1), white2, n), bm2 = mkI(new THREE.IcosahedronGeometry(.55, 1), white2, n);
      bushes.forEach((o, i) => { const gy = heightAt(o.x, o.z), s = o.s; Q.setFromEuler(new THREE.Euler(0, o.r, 0)); V.set(o.x, gy + .4 * s, o.z); SC.set(s * 1.2, s * .8, s * 1.1); M4.compose(V, Q, SC); bm.setMatrixAt(i, M4); V.set(o.x + .6 * s, gy + .3 * s, o.z + .3 * s); SC.set(s * .9, s * .7, s * .9); M4.compose(V, Q, SC); bm2.setMatrixAt(i, M4);
        col.setHSL(.22 + o.h * .1, .45, .2 + o.h * .1); bm.setColorAt(i, col); bm2.setColorAt(i, col.clone().offsetHSL(.01, 0, .05)); });
      for (const im of [bm, bm2]) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; } }
    { let n = 0; for (const o of boul) n += 1 + o.n; const bi = mkI(new THREE.DodecahedronGeometry(1, 0), white2, n); let i = 0;
      for (const o of boul) for (let q = 0; q <= o.n; q++) { const s = o.s * (q ? .55 : 1), ox = q ? Math.cos(o.r + q * 2.1) * o.s * 1.2 : 0, oz = q ? Math.sin(o.r + q * 2.1) * o.s * 1.2 : 0, x = o.x + ox, z = o.z + oz; Q.setFromEuler(new THREE.Euler(o.r, o.r * 2 + q, 0)); V.set(x, heightAt(x, z) + s * .35, z); SC.set(s * 1.15, s * .72, s); M4.compose(V, Q, SC); bi.setMatrixAt(i, M4);
        col.setHSL(.09 + (q * .02), .06 + (o.r % 1) * .06, .38 + (o.r % .5) * .2); bi.setColorAt(i, col); if (s > .9) H.circ(x, z, s * .85); i++; }
      bi.instanceMatrix.needsUpdate = true; if (bi.instanceColor) bi.instanceColor.needsUpdate = true; } }
  // ---- grass and flowers: a vegetation mask and a height map feed the GPU scatter
  let grass;
  { const VEG = { 0: 1, 1: .65, 2: 0, 3: 0, 4: .85, 5: .2, 6: .1, 7: 0, 9: 0, 10: 0, 11: .55, 14: .05 }, VP = 8, vc = document.createElement("canvas"); vc.width = GH * VP; vc.height = GW * VP; const vx = vc.getContext("2d");
    for (let i = 0; i < GW; i++) for (let j = 0; j < GH; j++) { const v = Math.round((VEG[code(i, j)] ?? 0) * 255); vx.fillStyle = `rgb(${v},${v},${v})`; vx.fillRect(j * VP, i * VP, VP, VP); }
    const vc2 = document.createElement("canvas"); vc2.width = vc.width; vc2.height = vc.height; const vx2 = vc2.getContext("2d"); vx2.filter = "blur(5px)"; vx2.drawImage(vc, 0, 0); vx2.filter = "none";
    const vegTex = new THREE.CanvasTexture(vc2); vegTex.flipY = false; vegTex.colorSpace = THREE.NoColorSpace;
    const RES = 2, HWd = Math.ceil((wmax.x - wmin.x) / RES), HHd = Math.ceil((wmax.z - wmin.z) / RES), hd = new Uint8Array(HWd * HHd);
    for (let y = 0; y < HHd; y++) for (let x = 0; x < HWd; x++) hd[y * HWd + x] = Math.max(0, Math.min(255, Math.round((heightAt(wmin.x + (x + .5) * RES, wmin.z + (y + .5) * RES) + 3) / 6 * 255)));
    const hTex = new THREE.DataTexture(hd, HWd, HHd, THREE.RedFormat, THREE.UnsignedByteType); hTex.minFilter = hTex.magFilter = THREE.LinearFilter; hTex.unpackAlignment = 1; hTex.needsUpdate = true;
    grass = createGrass(scene, { gradientMap: T(1).gradientMap, mapTex: tex, vegTex, hTex, box: [wmin.x, wmin.z, HWd * RES, HHd * RES], ZB, S0, IC, I0, S, JC, GW, GH, fortR: 26 }); }
  // ---- rocks on the ROCK biome and scattered boulders
  const rocks = []; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (code(i, j) === 14) { const a = toW(i + .5, j + .5); rocks.push([a.x, a.z, 1 + tr(i, j + 900)() * .9]); }
  for (const [x, z, s] of rocks) { const r = add(scene, new THREE.DodecahedronGeometry(s, 0), T(0x7a766c), x, s * .45 + heightAt(x, z), z); r.scale.y = .75; r.rotation.y = x * 7 % 6; H.circ(x, z, s * .9); }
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
  // quest NPCs stand on their own (no camp props)
  // farm fences along field edges every few tiles
  // Kindled Camp: tents around a sigil fire
  { const c0 = toW(54, 8); campfire(c0.x, c0.z, 1.6); const sg = add(scene, new THREE.RingGeometry(3.2, 3.6, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xc03018 }), c0.x, .04, c0.z, { out: false }); add(scene, new THREE.CircleGeometry(3.2, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3a1a12, transparent: true, opacity: .8 }), c0.x, .035, c0.z, { out: false });
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28, r = 9 + (k % 2) * 3; tent(c0.x + Math.cos(a) * r, c0.z + Math.sin(a) * r, k % 2 ? 0x8a2a1a : 0x5a2a1a, a, 1.2); }
    for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28 + .4; const pl = add(scene, new THREE.CylinderGeometry(.08, .1, 4, 6), T(0x3a2418), c0.x + Math.cos(a) * 5.5, 2, c0.z + Math.sin(a) * 5.5); add(scene, new THREE.BoxGeometry(.05, 1.4, .9), T(0xa83418), c0.x + Math.cos(a) * 5.5, 3.2, c0.z + Math.sin(a) * 5.5); } }
  // Thorne's Hold: stone-walled fort with a western gate and four towers
  { const hc = toW(60, 24.5), a = { x: hc.x - 13.2, z: hc.z - 24 }, b = { x: hc.x + 13.2, z: hc.z + 24 }; const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), z0 = Math.min(a.z, b.z), z1 = Math.max(a.z, b.z), mid = (x0 + x1) / 2, wh = 5, thk = 1.4, st = T(0x82796c), gap = 4;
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
  return { walkable, code, h: heightAt, update(t, cam) { if (grass && cam) grass.update(t, cam);  for (let k = 0; k < flames.length; k++) { const f = flames[k]; f.scale.set(1 + Math.sin(t * 9 + k) * .1, 1 + Math.sin(t * 13 + k * 2) * .18, 1 + Math.cos(t * 8 + k) * .1); } }, toW, toT };
}
