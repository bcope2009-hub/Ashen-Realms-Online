// Ashen Realms chibi character kit: one shared rig + class outfits, toon shaded with outlines
import * as THREE from "./three.module.min.js";
const grad = (() => { const d = new Uint8Array([70, 70, 70, 255, 150, 150, 150, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const cache = {};
export const T = (c, o = {}) => { const k = c + JSON.stringify(o); if (cache[k]) return cache[k]; const m = o.glow ? new THREE.MeshToonMaterial({ color: c, gradientMap: grad, emissive: o.glow, emissiveIntensity: o.ei ?? 1.2 }) : new THREE.MeshToonMaterial({ color: c, gradientMap: grad }); if (o.side) m.side = o.side; return cache[k] = m; };
const OUT = new THREE.MeshBasicMaterial({ color: 0x1a100c, side: THREE.BackSide });
export function add(p, geo, mat, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; p.add(m);
  if (o.out !== false && mat.side !== THREE.DoubleSide) { const h = new THREE.Mesh(geo, OUT); h.scale.setScalar(1 + (o.ow ?? .06)); m.add(h); }
  return m;
}
export const G = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 16), sph = (r, w = 24, h = 18) => new THREE.SphereGeometry(r, w, h);
// ---------------- shared rig (proportions in metres; total height ~1.75)
export const P = { head: .42, chestW: .62, chestH: .44, hipW: .46, uArm: .25, fArm: .22, armR: .085, hand: .11, thigh: .27, shin: .24, legR: .1 };
export function rig(skinC, opt = {}) {
  const S = P, root = new THREE.Group(), skin = T(skinC);
  const hipY = S.thigh + S.shin + .16;
  const pelvis = G(root, 0, hipY, 0), spine = G(pelvis, 0, .06, 0), chest = G(spine, 0, S.chestH * .45, 0), neck = G(chest, 0, S.chestH * .5, 0), head = G(neck, 0, S.head * .92, 0);
  // head and face
  const skull = add(head, sph(S.head, 32, 24), skin); skull.scale.set(1, .94, .96);
  const face = G(head, 0, -S.head * .08, S.head * .86);
  for (const sx of [-1, 1]) {
    const eye = add(face, sph(.085, 16, 12), T(0x1c1418), sx * .15, 0, 0, { out: false }); eye.scale.set(.8, 1.15, .45);
    add(face, sph(.026, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), sx * .15 + .025, .04, .04, { out: false });
    const br = add(face, new THREE.BoxGeometry(.11, .025, .02), T(opt.brow ?? 0x3a2418), sx * .15, .13, .01, { out: false }); br.rotation.z = sx * -.18;
    const ear = add(head, sph(.07, 12, 10), skin, sx * S.head * .97, -.02, 0); ear.scale.set(.5, 1, .8);
    add(face, sph(.05, 10, 8), T(0xf08a80), sx * .26, -.12, -.04, { out: false }).scale.set(1, .6, .3);
  }
  const mouth = add(face, new THREE.TorusGeometry(.035, .009, 6, 12, Math.PI), T(0x5a2018), 0, -.15, .02, { out: false }); mouth.rotation.z = Math.PI;
  add(face, sph(.03, 10, 8), skin, 0, -.05, .04, { out: false });
  add(neck, cap(.07, .02), skin, 0, -.02, 0, { out: false });
  // torso (rounded)
  const torso = add(chest, cap(.27, .12), skin); torso.scale.set(1.12, 1, .8);
  const belly = add(spine, sph(.26), skin); belly.scale.set(1.05, .7, .82);
  add(pelvis, sph(.25), skin, 0, -.04, 0).scale.set(1.05, .6, .82);
  const B = { root, pelvis, spine, chest, neck, head, face, skin, S, mouth };
  for (const [sd, n] of [[-1, "L"], [1, "R"]]) {
    const sh = G(chest, sd * .33, .12, 0); sh.rotation.z = sd * -.15;
    add(sh, cap(S.armR, S.uArm - S.armR), skin, 0, -S.uArm * .5, 0); const el = G(sh, 0, -S.uArm, 0); el.rotation.x = -.3;
    add(el, cap(S.armR * .92, S.fArm - S.armR), skin, 0, -S.fArm * .5, 0); const hand = G(el, 0, -S.fArm - .04, 0);
    const palm = add(hand, sph(S.hand, 16, 12), skin); palm.scale.set(1, 1.05, .85); add(hand, sph(.045, 10, 8), skin, -sd * .08, .03, .05);
    const hip = G(pelvis, sd * .13, -.06, 0); add(hip, cap(S.legR, S.thigh - S.legR), skin, 0, -S.thigh * .5, 0);
    const kn = G(hip, 0, -S.thigh, 0); add(kn, cap(S.legR * .95, S.shin - S.legR), skin, 0, -S.shin * .5, 0);
    const foot = G(kn, 0, -S.shin - .04, 0);
    Object.assign(B, { ["sh" + n]: sh, ["el" + n]: el, ["hand" + n]: hand, ["hip" + n]: hip, ["kn" + n]: kn, ["foot" + n]: foot });
  }
  return B;
}
// ---------------- gear pieces any outfit can use
export const gear = {
  boots(B, col, cuff) { for (const n of ["L", "R"]) { const f = B["foot" + n]; const b = add(f, sph(.13, 18, 12), T(col), 0, -.02, .05); b.scale.set(.95, .65, 1.35); add(f, cap(.115, .1), T(col), 0, .08, 0); if (cuff) add(f, new THREE.TorusGeometry(.12, .035, 8, 18).rotateX(Math.PI / 2), T(cuff), 0, .17, 0); } },
  gloves(B, col, cuff) { for (const n of ["L", "R"]) { const h = B["hand" + n]; const g = add(h, sph(B.S.hand * 1.08, 16, 12), T(col)); g.scale.set(1, 1.05, .88); if (cuff) add(h, new THREE.CylinderGeometry(.1, .085, .1, 14), T(cuff), 0, .1, 0); } },
  sleeves(B, col, fcol) { for (const n of ["L", "R"]) { add(B["sh" + n], cap(B.S.armR * 1.18, B.S.uArm - B.S.armR), T(col), 0, -B.S.uArm * .5, 0); add(B["el" + n], new THREE.CylinderGeometry(B.S.armR * 1.35, B.S.armR * 1.15, B.S.fArm * .7, 14), T(fcol ?? col), 0, -B.S.fArm * .45, 0); } },
  pants(B, col) { for (const n of ["L", "R"]) { add(B["hip" + n], cap(B.S.legR * 1.2, B.S.thigh - B.S.legR), T(col), 0, -B.S.thigh * .5, 0); add(B["kn" + n], cap(B.S.legR * 1.12, B.S.shin * .5), T(col), 0, -B.S.shin * .35, 0); } },
  shirt(B, col) { const t = add(B.chest, cap(.29, .12), T(col)); t.scale.set(1.12, 1.02, .82); add(B.spine, sph(.28), T(col)).scale.set(1.05, .72, .84); add(B.pelvis, sph(.27), T(col), 0, -.04, 0).scale.set(1.05, .6, .84); },
  belt(B, col, buckle) { add(B.spine, new THREE.TorusGeometry(.27, .045, 8, 28).rotateX(Math.PI / 2), T(col), 0, -.06, 0).scale.set(1.05, 1, .84); if (buckle) add(B.spine, new THREE.BoxGeometry(.1, .08, .04), T(buckle), 0, -.06, .24); },
  pauldrons(B, col, rim, size = 1) { for (const [n, sd] of [["L", -1], ["R", 1]]) { const p = add(B["sh" + n], new THREE.SphereGeometry(.17 * size, 20, 14, 0, Math.PI * 2, 0, Math.PI * .58), T(col), sd * .02, .03, 0); p.scale.set(1.05, .85, 1); if (rim) add(B["sh" + n], new THREE.TorusGeometry(.16 * size, .025, 8, 22).rotateX(Math.PI / 2), T(rim), sd * .02, .0, 0); } },
  cape(B, col, len = .95) { const c = G(B.chest, 0, .2, -.2); c.rotation.x = .14; const g = new THREE.CylinderGeometry(.3, .42, len, 20, 1, true, Math.PI * .62, Math.PI * .76); const m = add(c, g, T(col, { side: THREE.DoubleSide }), 0, -len / 2, .2); B.cape = c; return c; },
};
// ---------------- class outfits
export const OUTFITS = {
  Paladin(B) {
    const steel = 0xb4c0ce, gold = 0xf0c04a, red = 0xb02a24;
    gear.pants(B, 0x8a919c); gear.boots(B, steel, gold); gear.gloves(B, steel, gold); gear.sleeves(B, 0x8a919c, steel);
    const pl = add(B.chest, cap(.3, .12), T(steel)); pl.scale.set(1.13, 1.04, .86);
    add(B.spine, sph(.285), T(steel)).scale.set(1.06, .72, .86);
    const tab = add(B.chest, new THREE.CylinderGeometry(.17, .21, .62, 16, 1, true, -.7, 1.4), T(red, { side: THREE.DoubleSide }), 0, -.22, .02); tab.scale.set(1, 1, 1.18);
    const sun = add(B.chest, new THREE.CylinderGeometry(.065, .065, .02, 16).rotateX(Math.PI / 2), T(gold), 0, .02, .27);
    gear.belt(B, 0x5a3a22, gold); gear.pauldrons(B, steel, gold, 1.25); gear.cape(B, red);
    // helm: open-face dome with gold crest and small wings
    const h = add(B.head, new THREE.SphereGeometry(B.S.head * 1.08, 32, 20, 0, Math.PI * 2, 0, Math.PI * .5), T(steel), 0, .02, 0);
    add(B.head, new THREE.TorusGeometry(B.S.head * 1.06, .03, 8, 32).rotateX(Math.PI / 2), T(gold), 0, .02, 0);
    for (const sd of [-1, 1]) { const ch = add(B.head, new THREE.BoxGeometry(.08, .22, .2), T(steel), sd * B.S.head * .95, -.1, .06); ch.rotation.z = sd * .12; const w = add(B.head, new THREE.ConeGeometry(.07, .3, 4), T(gold), sd * B.S.head * 1.02, .22, -.05); w.rotation.z = sd * -1.0; w.rotation.x = -.3; }
    add(B.head, new THREE.BoxGeometry(.06, .16, .5), T(gold), 0, B.S.head * 1.04, -.04);
    const hair = add(B.head, sph(B.S.head * 1.0, 24, 18), T(0x7a4a26), 0, -.06, -.1); hair.scale.set(1.02, .86, .9);
    // mace + shield
    const mace = G(B.handR, 0, 0, 0); mace.rotation.x = 1.25; B.weapon = mace; add(mace, new THREE.CylinderGeometry(.03, .035, .62, 8), T(0x6a4428), 0, .12, 0); const hd = add(mace, sph(.12, 14, 10), T(gold), 0, .48, 0); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; const f = add(mace, new THREE.BoxGeometry(.03, .14, .1), T(gold), Math.cos(a) * .1, .48, Math.sin(a) * .1, { ow: .1 }); f.rotation.y = -a; }
    const sh = G(B.elL, -.16, -.13, .07); B.shieldG = sh; sh.rotation.z = Math.PI / 2; sh.rotation.x = .1;
    add(sh, new THREE.CylinderGeometry(.3, .3, .06, 28), T(red)); add(sh, new THREE.TorusGeometry(.3, .03, 8, 28).rotateX(Math.PI / 2), T(gold), 0, .0, 0);
    add(sh, new THREE.CylinderGeometry(.1, .1, .08, 16), T(gold), 0, -.02, 0); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; const r = add(sh, new THREE.ConeGeometry(.035, .12, 4), T(gold), Math.cos(a) * .16, -.035, Math.sin(a) * .16, { out: false }); r.rotation.x = Math.PI / 2; r.rotation.z = -a + Math.PI / 2; r.rotation.order = "ZXY"; }
  },
  Mage(B) {
    const robe = 0x3c3e9a, trim = 0xe8c45a, glow = 0xb88aff;
    gear.boots(B, 0x4a3020); gear.sleeves(B, robe, robe); gear.shirt(B, robe); gear.pants(B, 0x2a2a62);
    for (const n of ["L", "R"]) add(B["el" + n], new THREE.CylinderGeometry(.11, .17, .16, 16, 1, true), T(robe, { side: THREE.DoubleSide }), 0, -.2, 0);
    const pts = [[.25, .02], [.3, -.15], [.38, -.35], [.44, -.5], [.4, -.52]].map(([x, y]) => new THREE.Vector2(x, y));
    const skirt = add(B.pelvis, new THREE.LatheGeometry(pts, 24), T(robe, { side: THREE.DoubleSide }), 0, .02, 0); skirt.scale.set(1, 1, .9);
    add(B.pelvis, new THREE.TorusGeometry(.44, .025, 6, 28).rotateX(Math.PI / 2), T(trim), 0, -.49, 0).scale.set(1, 1, .9);
    add(B.chest, new THREE.BoxGeometry(.06, .4, .04), T(trim), 0, -.02, .25);
    gear.belt(B, trim);
    // beard
    const bd = add(B.head, new THREE.ConeGeometry(.2, .36, 16), T(0xe8e2d8), 0, -.33, .22); bd.rotation.x = Math.PI + .35; add(B.face, sph(.1, 12, 10), T(0xe8e2d8), 0, -.1, .02).scale.set(1.6, .6, .5);
    // floppy hat with brim and bent tip
    const hat = G(B.head, 0, B.S.head * .55, -.02); add(hat, new THREE.CylinderGeometry(.62, .62, .04, 32), T(robe)); add(hat, new THREE.TorusGeometry(.62, .03, 6, 32).rotateX(Math.PI / 2), T(trim));
    const c1 = add(hat, new THREE.CylinderGeometry(.24, .4, .32, 24), T(robe), 0, .17, 0); add(hat, new THREE.TorusGeometry(.38, .04, 8, 28).rotateX(Math.PI / 2), T(trim), 0, .06, 0);
    const tip = G(hat, 0, .33, 0); tip.rotation.z = -.35; tip.rotation.x = -.2; add(tip, new THREE.ConeGeometry(.24, .5, 20), T(robe), 0, .22, 0); const t2 = G(tip, 0, .44, 0); t2.rotation.z = -.9; add(t2, new THREE.ConeGeometry(.09, .3, 14), T(robe), 0, .12, 0);
    add(hat, sph(.06), T(glow, { glow: glow }), .1, .26, .28);
    // staff (held upright beside the body)
    const st = G(B.root, .55, 0, .2); add(st, new THREE.CylinderGeometry(.035, .045, 1.85, 8), T(0x6a4428), 0, .93, 0);
    for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283; const p = add(st, new THREE.ConeGeometry(.03, .3, 5), T(0x6a4428), Math.cos(a) * .08, 1.9, Math.sin(a) * .08); p.rotation.z = Math.cos(a) * .4; p.rotation.x = -Math.sin(a) * .4; }
    add(st, new THREE.OctahedronGeometry(.13), T(glow, { glow: glow, ei: 2 }), 0, 2.0, 0); const L = new THREE.PointLight(glow, 4, 3); L.position.y = 2.0; st.add(L);
  },
  Rogue(B) {
    const lea = 0x9a7048, dark = 0x4e6a48, strap = 0x4a3020;
    gear.pants(B, 0x3a3028); gear.boots(B, strap, lea); gear.gloves(B, strap); gear.sleeves(B, dark, lea); gear.shirt(B, dark);
    const vest = add(B.chest, cap(.3, .1), T(lea)); vest.scale.set(1.12, 1, .84);
    for (const sd of [-1, 1]) { const s = add(B.chest, new THREE.BoxGeometry(.06, .62, .5), T(strap), 0, 0, 0); s.rotation.z = sd * .6; s.scale.set(1, 1, 1.02); }
    gear.belt(B, strap, 0xb0b8c0); for (const sd of [-1, 1]) add(B.spine, new THREE.BoxGeometry(.1, .12, .08), T(strap), sd * .22, -.12, .16);
    // hood + mask
    const hood = add(B.head, new THREE.SphereGeometry(B.S.head * 1.1, 32, 20, 0, Math.PI * 2, 0, Math.PI * .5), T(dark), 0, .1, -.06);
    const pk = add(B.head, new THREE.ConeGeometry(.16, .3, 12), T(dark), 0, .3, -.38); pk.rotation.x = -2.2;
    const mask = add(B.face, new THREE.SphereGeometry(.3, 20, 12, 0, Math.PI * 2, Math.PI * .55, Math.PI * .3), T(0x2e382e), 0, .02, -.18); mask.scale.set(1.15, 1, .9);
    B.mouth.visible = false;
    const sc = G(B.chest, 0, .18, -.22); sc.rotation.x = .25; add(sc, new THREE.BoxGeometry(.18, .5, .03), T(dark), .08, -.25, 0).rotation.z = .2;
    for (const n of ["L", "R"]) { const d = G(B["hand" + n]); d.rotation.x = 1.35; add(d, new THREE.CylinderGeometry(.025, .025, .14, 8), T(strap), 0, .0, 0); add(d, new THREE.BoxGeometry(.14, .03, .04), T(0x9aa0a8), 0, .08, 0); const bl = add(d, new THREE.ConeGeometry(.045, .42, 4), T(0xd8dee6), 0, .3, 0); bl.scale.set(1, 1, .35); }
  }
};
export const SKIN = { Paladin: 0xf0c4a4, Mage: 0xe8b898, Rogue: 0xd09a78 };
export function makeChar(cls) { const B = rig(SKIN[cls], { brow: cls === "Mage" ? 0xe8e2d8 : 0x3a2418 }); OUTFITS[cls](B); return B; }
export function idlePose(B, cls) {
  B.shL.rotation.x = -.15; B.shR.rotation.x = -.3; B.elR.rotation.x = -.8; B.elL.rotation.x = -.6; B.hipL.rotation.x = -.08; B.hipR.rotation.x = .1; B.knL.rotation.x = .12;
  B.head.rotation.z = .06; B.head.rotation.x = .04;
  if (cls === "Mage") { B.shR.rotation.z = -.55; B.elR.rotation.x = -.9; B.shL.rotation.x = -.6; B.elL.rotation.x = -1.2; B.shL.rotation.z = .35; }
  if (cls === "Rogue") { B.spine.rotation.x = .14; B.shL.rotation.x = -.8; B.elL.rotation.x = -1.1; B.shR.rotation.x = -.6; B.elR.rotation.x = -1.2; B.hipL.rotation.x = -.35; B.knL.rotation.x = .45; B.knR.rotation.x = .25; B.pelvis.position.y -= .05; B.head.rotation.x = .12; }
}

// ---------------- creatures (same toon style; materials are per-creature so hit flashes stay individual)
const mk = c => new THREE.MeshToonMaterial({ color: c, gradientMap: grad });
export function makeWolfModel(lv = 1) {
  const fur = lv > 1 ? 0x56566a : 0x8a8a96, furD = lv > 1 ? 0x38384a : 0x5e5e6c, belly = 0xd8d4cc, mFur = mk(fur), mD = mk(furD), mB = mk(belly), mEar = mk(0x4a3a40);
  const g = new THREE.Group(), part = (geo, m, p, x, y, z, o) => add(p, geo, m, x, y, z, o);
  const body = part(sph(.5, 24, 18), mFur, g, 0, .85, -.05); body.scale.set(.9, .8, 1.35);
  part(sph(.4, 20, 14), mB, g, 0, .68, .12).scale.set(.8, .6, 1.25);
  const ruff = part(sph(.42, 20, 14), mD, g, 0, .98, .55); ruff.scale.set(.95, .95, .8);
  for (let k = 0; k < 4; k++) { const sp = part(new THREE.ConeGeometry(.07, .26, 5), mD, g, (k - 1.5) * .13, 1.2, .02 - k * .06); sp.rotation.x = -.5; }
  const hd = G(g, 0, 1.02, .9);
  const skull = part(sph(.34, 24, 18), mFur, hd, 0, 0, 0); skull.scale.set(1, .92, .95);
  const snout = part(sph(.2, 16, 12), mB, hd, 0, -.1, .33); snout.scale.set(.9, .75, 1.35);
  part(sph(.065, 10, 8), T(0x1c1418), hd, 0, -.04, .6, { out: false });
  const jaw = G(hd, 0, -.2, .3); const lw = part(sph(.14, 12, 10), mD, jaw, 0, 0, .1); lw.scale.set(.9, .45, 1.2);
  for (const t of [-1, 1]) { const f = part(new THREE.ConeGeometry(.03, .09, 4), T(0xfaf6ee), hd, t * .08, -.17, .5, { out: false }); f.rotation.x = Math.PI; }
  for (const sd of [-1, 1]) {
    const ear = part(new THREE.ConeGeometry(.13, .34, 4), mFur, hd, sd * .22, .34, -.06); ear.rotation.z = sd * -.25; ear.rotation.x = -.15; part(new THREE.ConeGeometry(.07, .2, 4), mEar, hd, sd * .22, .31, -.02, { out: false }).rotation.z = sd * -.25;
    const eye = part(sph(.075, 14, 10), new THREE.MeshBasicMaterial({ color: 0xff5a28 }), hd, sd * .17, .1, .26, { out: false }); eye.scale.set(1, .85, .5);
    part(sph(.025, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), hd, sd * .17 + .015, .12, .3, { out: false });
    const br = part(new THREE.BoxGeometry(.14, .035, .03), mD, hd, sd * .17, .21, .3, { out: false }); br.rotation.z = sd * .5;
  }
  const tail = G(g, 0, .95, -.6); const t1 = part(sph(.2, 14, 10), mFur, tail, 0, .02, -.2); t1.scale.set(.8, .8, 1.7); part(sph(.15, 12, 10), mB, tail, 0, .05, -.55); tail.rotation.x = .55;
  const legs = [[-.28, .4], [.28, .4], [-.26, -.45], [.26, -.45]].map(([lx, lz], i) => { const l = G(g, lx, .65, lz); const up = part(cap(.11, .22), mFur, l, 0, -.2, 0); const paw = part(sph(.14, 12, 10), i < 2 ? mD : mD, l, 0, -.62, .05); paw.scale.set(1, .65, 1.3); part(cap(.085, .12), mFur, l, 0, -.42, 0); return l; });
  const mats = [mFur, mD, mB, mEar];
  return { g, hd, tail, legs, jaw, mats };
}
