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
    const eye = add(face, sph(.085, 16, 12), T(opt.eye ?? 0x1c1418), sx * .15, 0, 0, { out: false }); eye.scale.set(.8, 1.15, .45);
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
const TM = c => (c && c.isMaterial) ? c : T(c);
export const gear = {
  boots(B, col, cuff) { for (const n of ["L", "R"]) { const f = B["foot" + n]; const b = add(f, sph(.13, 18, 12), TM(col), 0, -.02, .05); b.scale.set(.95, .65, 1.35); add(f, cap(.115, .1), TM(col), 0, .08, 0); if (cuff) add(f, new THREE.TorusGeometry(.12, .035, 8, 18).rotateX(Math.PI / 2), T(cuff), 0, .17, 0); } },
  gloves(B, col, cuff) { for (const n of ["L", "R"]) { const h = B["hand" + n]; const g = add(h, sph(B.S.hand * 1.08, 16, 12), TM(col)); g.scale.set(1, 1.05, .88); if (cuff) add(h, new THREE.CylinderGeometry(.1, .085, .1, 14), T(cuff), 0, .1, 0); } },
  sleeves(B, col, fcol) { for (const n of ["L", "R"]) { add(B["sh" + n], cap(B.S.armR * 1.18, B.S.uArm - B.S.armR), TM(col), 0, -B.S.uArm * .5, 0); add(B["el" + n], new THREE.CylinderGeometry(B.S.armR * 1.35, B.S.armR * 1.15, B.S.fArm * .7, 14), TM(fcol ?? col), 0, -B.S.fArm * .45, 0); } },
  pants(B, col) { for (const n of ["L", "R"]) { add(B["hip" + n], cap(B.S.legR * 1.2, B.S.thigh - B.S.legR), TM(col), 0, -B.S.thigh * .5, 0); add(B["kn" + n], cap(B.S.legR * 1.12, B.S.shin * .5), TM(col), 0, -B.S.shin * .35, 0); } },
  shirt(B, col) { const t = add(B.chest, cap(.29, .12), TM(col)); t.scale.set(1.12, 1.02, .82); add(B.spine, sph(.28), TM(col)).scale.set(1.05, .72, .84); add(B.pelvis, sph(.27), TM(col), 0, -.04, 0).scale.set(1.05, .6, .84); },
  belt(B, col, buckle) { add(B.spine, new THREE.TorusGeometry(.27, .045, 8, 28).rotateX(Math.PI / 2), TM(col), 0, -.06, 0).scale.set(1.05, 1, .84); if (buckle) add(B.spine, new THREE.BoxGeometry(.1, .08, .04), T(buckle), 0, -.06, .24); },
  pauldrons(B, col, rim, size = 1) { for (const [n, sd] of [["L", -1], ["R", 1]]) { const p = add(B["sh" + n], new THREE.SphereGeometry(.17 * size, 20, 14, 0, Math.PI * 2, 0, Math.PI * .58), TM(col), sd * .02, .03, 0); p.scale.set(1.05, .85, 1); if (rim) add(B["sh" + n], new THREE.TorusGeometry(.16 * size, .025, 8, 22).rotateX(Math.PI / 2), T(rim), sd * .02, .0, 0); } },
  cape(B, col, len = .95) { const c = G(B.chest, 0, .2, -.2); c.rotation.x = .14; const g = new THREE.CylinderGeometry(.3, .42, len, 20, 1, true, Math.PI * .62, Math.PI * .76); const m = add(c, g, (col && col.isMaterial ? col : T(col, { side: THREE.DoubleSide })), 0, -len / 2, .2); B.cape = c; return c; },
};
// ---------------- class outfits
export const OUTFITS = {
  Paladin(B) {
    const steel = 0xb4c0ce, gold = 0xf0c04a, red = 0xb02a24;
    const SM = (c, o) => { const m = T(c, o).clone(); m.userData.def = new THREE.Color(c); return m; };
    const mats = B.slotMats = { head: SM(steel), chest: SM(steel), legs: SM(0x8a919c), boots: SM(steel), cloak: SM(red, { side: THREE.DoubleSide }), weapon: SM(gold), offhand: SM(red) };
    gear.pants(B, mats.legs); gear.boots(B, mats.boots, gold); gear.gloves(B, steel, gold); gear.sleeves(B, 0x8a919c, steel);
    const pl = add(B.chest, cap(.3, .12), mats.chest); pl.scale.set(1.13, 1.04, .86);
    add(B.spine, sph(.285), mats.chest).scale.set(1.06, .72, .86);
    const tabM = T(red, { side: THREE.DoubleSide }).clone(), tab = add(B.chest, new THREE.CylinderGeometry(.17, .21, .62, 16, 1, true, -.7, 1.4), tabM, 0, -.22, .02); tab.scale.set(1, 1, 1.18);
    const sun = add(B.chest, new THREE.CylinderGeometry(.065, .065, .02, 16).rotateX(Math.PI / 2), T(gold), 0, .02, .27);
    gear.belt(B, 0x5a3a22, gold); gear.pauldrons(B, mats.chest, gold, 1.25); gear.cape(B, mats.cloak);
    // helm: open-face dome with gold crest and small wings
    const hg = G(B.head, 0, 0, 0); B.hat = hg;
    const h = add(hg, new THREE.SphereGeometry(B.S.head * 1.08, 32, 20, 0, Math.PI * 2, 0, Math.PI * .5), mats.head, 0, .02, 0);
    add(hg, new THREE.TorusGeometry(B.S.head * 1.06, .03, 8, 32).rotateX(Math.PI / 2), T(gold), 0, .02, 0);
    for (const sd of [-1, 1]) { const ch = add(hg, new THREE.BoxGeometry(.08, .22, .2), T(steel), sd * B.S.head * .95, -.1, .06); ch.rotation.z = sd * .12; const w = add(hg, new THREE.ConeGeometry(.07, .3, 4), T(gold), sd * B.S.head * 1.02, .22, -.05); w.rotation.z = sd * -1.0; w.rotation.x = -.3; }
    add(hg, new THREE.BoxGeometry(.06, .16, .5), T(gold), 0, B.S.head * 1.04, -.04);
    const hair = add(hg, sph(B.S.head * 1.0, 24, 18), T(0x7a4a26), 0, -.06, -.1); hair.scale.set(1.02, .86, .9);
    // mace + shield
    const mace = G(B.handR, 0, 0, 0); mace.rotation.x = 1.25; B.weapon = mace; add(mace, new THREE.CylinderGeometry(.03, .035, .62, 8), T(0x6a4428), 0, .12, 0); const hd = add(mace, sph(.12, 14, 10), mats.weapon, 0, .48, 0); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; const f = add(mace, new THREE.BoxGeometry(.03, .14, .1), T(gold), Math.cos(a) * .1, .48, Math.sin(a) * .1, { ow: .1 }); f.rotation.y = -a; }
    const sh = G(B.elL, -.16, -.13, .07); B.shieldG = sh; sh.rotation.z = Math.PI / 2; sh.rotation.x = .1;
    add(sh, new THREE.CylinderGeometry(.3, .3, .06, 28), mats.offhand); add(sh, new THREE.TorusGeometry(.3, .03, 8, 28).rotateX(Math.PI / 2), T(gold), 0, .0, 0);
    add(sh, new THREE.CylinderGeometry(.1, .1, .08, 16), T(gold), 0, -.02, 0); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; const r = add(sh, new THREE.ConeGeometry(.035, .12, 4), T(gold), Math.cos(a) * .16, -.035, Math.sin(a) * .16, { out: false }); r.rotation.x = Math.PI / 2; r.rotation.z = -a + Math.PI / 2; r.rotation.order = "ZXY"; }
  
    B.tint = c => { for (const m of [mats.cloak, mats.offhand]) { m.userData.def.set(c); m.color.set(c); } tabM.color.set(c); };
  },
  Mage(B) {
    const robe = 0x3c3e9a, trim = 0xe8c45a, glow = 0xb88aff; const RM = T(robe).clone(), RMd = T(robe, { side: THREE.DoubleSide }).clone();
    gear.boots(B, 0x4a3020); gear.sleeves(B, RM, RM); gear.shirt(B, RM); gear.pants(B, 0x2a2a62);
    for (const n of ["L", "R"]) add(B["el" + n], new THREE.CylinderGeometry(.11, .17, .16, 16, 1, true), RMd, 0, -.2, 0);
    const pts = [[.25, .02], [.3, -.15], [.38, -.35], [.44, -.5], [.4, -.52]].map(([x, y]) => new THREE.Vector2(x, y));
    const skirt = add(B.pelvis, new THREE.LatheGeometry(pts, 24), RMd, 0, .02, 0); skirt.scale.set(1, 1, .9);
    add(B.pelvis, new THREE.TorusGeometry(.44, .025, 6, 28).rotateX(Math.PI / 2), T(trim), 0, -.49, 0).scale.set(1, 1, .9);
    add(B.chest, new THREE.BoxGeometry(.06, .4, .04), T(trim), 0, -.02, .25);
    gear.belt(B, trim);
    // beard
    // floppy hat with brim and bent tip
    const hat = G(B.head, 0, B.S.head * .55, -.02); B.hat = hat; add(hat, new THREE.CylinderGeometry(.62, .62, .04, 32), RM); add(hat, new THREE.TorusGeometry(.62, .03, 6, 32).rotateX(Math.PI / 2), T(trim));
    const c1 = add(hat, new THREE.CylinderGeometry(.24, .4, .32, 24), RM, 0, .17, 0); add(hat, new THREE.TorusGeometry(.38, .04, 8, 28).rotateX(Math.PI / 2), T(trim), 0, .06, 0);
    const tip = G(hat, 0, .33, 0); tip.rotation.z = -.35; tip.rotation.x = -.2; add(tip, new THREE.ConeGeometry(.24, .5, 20), RM, 0, .22, 0); const t2 = G(tip, 0, .44, 0); t2.rotation.z = -.9; add(t2, new THREE.ConeGeometry(.09, .3, 14), RM, 0, .12, 0);
    add(hat, sph(.06), T(glow, { glow: glow }), .1, .26, .28);
    // staff (held upright beside the body)
    const st = G(B.root, .55, 0, .2); add(st, new THREE.CylinderGeometry(.035, .045, 1.85, 8), T(0x6a4428), 0, .93, 0);
    for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283; const p = add(st, new THREE.ConeGeometry(.03, .3, 5), T(0x6a4428), Math.cos(a) * .08, 1.9, Math.sin(a) * .08); p.rotation.z = Math.cos(a) * .4; p.rotation.x = -Math.sin(a) * .4; }
    add(st, new THREE.OctahedronGeometry(.13), T(glow, { glow: glow, ei: 2 }), 0, 2.0, 0); const L = new THREE.PointLight(glow, 4, 3); L.position.y = 2.0; st.add(L); B.staffG = st; B.staffLight = L;
  
    B.tint = c => { RM.color.set(c); RMd.color.set(c); };
  },
  Rogue(B) {
    const lea = 0x9a7048, dark = 0x4e6a48, strap = 0x4a3020; const DM = T(dark).clone();
    gear.pants(B, 0x3a3028); gear.boots(B, strap, lea); gear.gloves(B, strap); gear.sleeves(B, DM, lea); gear.shirt(B, DM);
    const vest = add(B.chest, cap(.3, .1), T(lea)); vest.scale.set(1.12, 1, .84);
    for (const sd of [-1, 1]) { const s = add(B.chest, new THREE.BoxGeometry(.06, .62, .5), T(strap), 0, 0, 0); s.rotation.z = sd * .6; s.scale.set(1, 1, 1.02); }
    gear.belt(B, strap, 0xb0b8c0); for (const sd of [-1, 1]) add(B.spine, new THREE.BoxGeometry(.1, .12, .08), T(strap), sd * .22, -.12, .16);
    // hood + mask
    const hg = G(B.head, 0, 0, 0); B.hat = hg; const hood = add(hg, new THREE.SphereGeometry(B.S.head * 1.1, 32, 20, 0, Math.PI * 2, 0, Math.PI * .5), DM, 0, .1, -.06);
    const pk = add(hg, new THREE.ConeGeometry(.16, .3, 12), DM, 0, .3, -.38); pk.rotation.x = -2.2;
    const mask = add(B.face, new THREE.SphereGeometry(.3, 20, 12, 0, Math.PI * 2, Math.PI * .55, Math.PI * .3), T(0x2e382e), 0, .02, -.18); mask.scale.set(1.15, 1, .9);
    B.mouth.visible = false;
    const sc = G(B.chest, 0, .18, -.22); sc.rotation.x = .25; add(sc, new THREE.BoxGeometry(.18, .5, .03), DM, .08, -.25, 0).rotation.z = .2;
    B.daggerG = []; for (const n of ["L", "R"]) { const d = G(B["hand" + n]); B.daggerG.push(d); d.rotation.x = 1.35; add(d, new THREE.CylinderGeometry(.025, .025, .14, 8), T(strap), 0, .0, 0); add(d, new THREE.BoxGeometry(.14, .03, .04), T(0x9aa0a8), 0, .08, 0); const bl = add(d, new THREE.ConeGeometry(.045, .42, 4), T(0xd8dee6), 0, .3, 0); bl.scale.set(1, 1, .35); }
    B.tint = c => { DM.color.set(c); };
  },
  Warrior(B) {
    OUTFITS.Paladin(B); const mats = B.slotMats, steel = 0x7d8aa0;
    for (const k of ["head", "chest", "boots"]) { mats[k].userData.def.set(steel); mats[k].color.set(steel); }
    mats.legs.userData.def.set(0x5a6578); mats.legs.color.set(0x5a6578);
    B.weapon.visible = false; B.hat.children.forEach(c => { if (c.geometry && c.geometry.type === "ConeGeometry") c.visible = false; });
    mats.weapon.userData.def.set(0xd4dbe6); mats.weapon.color.set(0xd4dbe6);
    const sw = G(B.handR, 0, 0, 0); sw.rotation.x = 1.25; B.weapon = sw; add(sw, new THREE.CylinderGeometry(.03, .035, .22, 8), T(0x5a3a22), 0, .02, 0); add(sw, new THREE.BoxGeometry(.3, .05, .07), T(0xc9a24c), 0, .15, 0);
    const bl = add(sw, new THREE.BoxGeometry(.09, .95, .025), mats.weapon, 0, .66, 0); add(sw, new THREE.ConeGeometry(.045, .14, 4).rotateY(Math.PI / 4), mats.weapon, 0, 1.2, 0).scale.set(1, 1, .3);
    const plume = add(B.hat, new THREE.CylinderGeometry(.03, .08, .3, 8), T(0xb02a24), 0, B.S.head * 1.15, -.04); plume.rotation.x = -.5;
    B.tintBase = B.tint; B.tint = c => { B.tintBase(c); };
  },
  Priest(B) {
    const robe = 0xe8e0c8, gold = 0xe8c45a, glow = 0xffe27a; const RM = T(robe).clone(), RMd = T(robe, { side: THREE.DoubleSide }).clone();
    gear.boots(B, 0x8a6a40); gear.sleeves(B, RM, RM); gear.shirt(B, RM); gear.pants(B, 0xcfc6ae);
    for (const n of ["L", "R"]) add(B["el" + n], new THREE.CylinderGeometry(.11, .17, .16, 16, 1, true), RMd, 0, -.2, 0);
    const pts = [[.25, .02], [.3, -.15], [.38, -.35], [.44, -.5], [.4, -.52]].map(([x, y]) => new THREE.Vector2(x, y));
    const skirt = add(B.pelvis, new THREE.LatheGeometry(pts, 24), RMd, 0, .02, 0); skirt.scale.set(1, 1, .9);
    add(B.pelvis, new THREE.TorusGeometry(.44, .025, 6, 28).rotateX(Math.PI / 2), T(gold), 0, -.49, 0).scale.set(1, 1, .9);
    add(B.chest, new THREE.BoxGeometry(.07, .44, .04), T(gold), 0, -.02, .25); gear.belt(B, gold);
    const hg = G(B.head, 0, 0, 0); B.hat = hg; const hood = add(hg, new THREE.SphereGeometry(B.S.head * 1.12, 32, 20, 0, Math.PI * 2, 0, Math.PI * .56), RM, 0, .05, -.07); add(hg, new THREE.TorusGeometry(B.S.head * .98, .03, 8, 28), T(gold), 0, .02, -.02).rotation.x = Math.PI / 2 - .25;
    add(hg, new THREE.TorusGeometry(.26, .018, 8, 30), T(glow, { glow }), 0, B.S.head * 1.5, -.1).rotation.x = Math.PI / 2;
    const sc = G(B.handR, 0, 0, 0); sc.rotation.x = 1.25; B.weapon = sc; add(sc, new THREE.CylinderGeometry(.025, .03, .8, 8), T(0xc9a24c), 0, .3, 0); add(sc, new THREE.TorusGeometry(.1, .02, 8, 16), T(gold), 0, .78, 0); add(sc, new THREE.SphereGeometry(.07, 12, 10), T(glow, { glow, ei: 2 }), 0, .78, 0);
    B.tint = c => { RM.color.set(c); RMd.color.set(c); };
  },
  Ranger(B) {
    const tun = 0x3f5a2c, lea = 0x8a6a3c, strap = 0x4a3020; const TM2 = T(tun).clone(), HM = T(0x34482a).clone();
    gear.pants(B, 0x4b3b2a); gear.boots(B, 0x3a2a1c, lea); gear.gloves(B, strap); gear.sleeves(B, TM2, lea); gear.shirt(B, TM2);
    const vest = add(B.chest, cap(.3, .1), T(lea)); vest.scale.set(1.12, 1, .84); gear.belt(B, strap, 0xb0b8c0);
    const hg = G(B.head, 0, 0, 0); B.hat = hg; add(hg, new THREE.SphereGeometry(B.S.head * 1.1, 32, 20, 0, Math.PI * 2, 0, Math.PI * .5), HM, 0, .1, -.06); const pk = add(hg, new THREE.ConeGeometry(.16, .3, 12), HM, 0, .3, -.38); pk.rotation.x = -2.2;
    const fe = add(hg, new THREE.ConeGeometry(.04, .4, 6), T(0xd24a2a), .25, .35, -.05); fe.rotation.z = -.9;
    const qv = G(B.chest, .1, .1, -.3); qv.rotation.z = .35; add(qv, new THREE.CylinderGeometry(.09, .07, .55, 12), T(lea), 0, 0, 0); for (let k = 0; k < 4; k++) add(qv, new THREE.ConeGeometry(.025, .1, 5), T(0xd8d0b0), (k - 1.5) * .04, .32, 0);
    const bow = G(B.handL, 0, -.02, 0); bow.rotation.x = 0; bow.rotation.z = Math.PI / 2; B.bowG = bow; add(bow, new THREE.TorusGeometry(.55, .03, 8, 24, Math.PI).rotateZ(-Math.PI / 2), T(0x6a4428), 0, 0, 0); add(bow, new THREE.CylinderGeometry(.008, .008, 1.1, 4), T(0xe8e0c8), -.0, 0, 0, { out: false });
    B.tint = c => { TM2.color.set(c); HM.color.set(c); };
  },
  Necromancer(B) {
    const robe = 0x3a2a52, trim = 0x7fe08a, glow = 0x7fe08a; const RM = T(robe).clone(), RMd = T(robe, { side: THREE.DoubleSide }).clone();
    gear.boots(B, 0x1a1420); gear.sleeves(B, RM, RM); gear.shirt(B, RM); gear.pants(B, 0x1c1626);
    for (const n of ["L", "R"]) add(B["el" + n], new THREE.CylinderGeometry(.11, .19, .2, 16, 1, true), RMd, 0, -.2, 0);
    const pts = [[.25, .02], [.31, -.15], [.4, -.35], [.46, -.5], [.4, -.54]].map(([x, y]) => new THREE.Vector2(x, y));
    const skirt = add(B.pelvis, new THREE.LatheGeometry(pts, 24), RMd, 0, .02, 0); skirt.scale.set(1, 1, .9);
    add(B.pelvis, new THREE.TorusGeometry(.45, .022, 6, 28).rotateX(Math.PI / 2), T(trim, { glow, ei: .6 }), 0, -.5, 0).scale.set(1, 1, .9);
    gear.belt(B, 0x1a1420, 0xc8d4cc); add(B.chest, new THREE.SphereGeometry(.05, 10, 8), T(glow, { glow, ei: 2 }), 0, .02, .27);
    const hg = G(B.head, 0, 0, 0); B.hat = hg; add(hg, new THREE.SphereGeometry(B.S.head * 1.14, 32, 20, 0, Math.PI * 2, 0, Math.PI * .58), RM, 0, .06, -.08); const pk = add(hg, new THREE.ConeGeometry(.17, .34, 12), RM, 0, .32, -.38); pk.rotation.x = -2.1;
    const sc = G(B.root, .55, 0, .2); B.scytheG = sc; add(sc, new THREE.CylinderGeometry(.03, .04, 1.9, 8), T(0x3a2a1c), 0, .95, 0); const bl = add(sc, new THREE.TorusGeometry(.42, .035, 6, 22, Math.PI * .8).rotateZ(Math.PI * .6), T(0xb8c4cc), .22, 1.95, 0); add(sc, new THREE.SphereGeometry(.07, 10, 8), T(glow, { glow, ei: 2 }), 0, 1.92, 0);
    const L = new THREE.PointLight(glow, 3, 3); L.position.y = 1.9; sc.add(L);
    B.tint = c => { RM.color.set(c); RMd.color.set(c); };
  }
};
// ---------------- appearance (same tables as the 2D game's creator)
export const AP = {
  SKIN: ["#f1c9a5", "#d9a982", "#c08a66", "#a06a48", "#7a4a32", "#523022"],
  HAIRC: ["#1c1512", "#4a2c1a", "#8a5a2b", "#d2ae5f", "#b3472a", "#cfcfcf", "#3a4f8a", "#6a2a6a"],
  EYEC: ["#1a1210", "#3b6aa8", "#3f8a4a", "#8a5a2b", "#8a3ab0", "#c0392b"],
  OUTFIT: ["#2f4f86", "#8a1f2a", "#3a6a34", "#5a3a8a", "#a8641e", "#45505c", "#1f6a6a", "#6a645e"],
  HAIRS: ["Bald", "Short", "Long", "Mohawk", "Ponytail", "Topknot"], BEARDS: ["None", "Stubble", "Short", "Full"], MARKS: ["None", "Scar", "War paint", "Rune brand"], HELMS: ["Bare head", "Class helm"] };
export const defaultApp = cls => ({ skin: { Paladin: 0, Mage: 0, Rogue: 2, Warrior: 1, Priest: 0, Ranger: 2, Necromancer: 5 }[cls] ?? 1, hair: 1, hairColor: { Paladin: 2, Mage: 5, Rogue: 1, Warrior: 1, Priest: 3, Ranger: 2, Necromancer: 0 }[cls] ?? 1, beard: cls === "Mage" ? 3 : 0, mark: 0, eyes: 0, outfit: { Paladin: 1, Mage: 0, Rogue: 2, Warrior: 0, Priest: 7, Ranger: 2, Necromancer: 3 }[cls] ?? 0, helm: 1 });
const hex = c => new THREE.Color(c).getHex();
function dress(B, a) {
  const hm = T(hex(AP.HAIRC[a.hairColor])).clone(), h = B.S.head, hg = G(B.head, 0, 0, 0); B.hair = hg;
  const capH = () => { const m = add(hg, sph(h * 1.01, 24, 18), hm, 0, -.05, -.1); m.scale.set(1.02, .88, .92); return m; };
  if (a.hair === 1) capH();
  else if (a.hair === 2) { capH(); add(hg, cap(.17, .34), hm, 0, -.3, -.3).scale.set(1.6, 1, .75); }
  else if (a.hair === 3) { add(hg, new THREE.BoxGeometry(.08, .22, .54), hm, 0, h * .98, -.06); }
  else if (a.hair === 4) { capH(); add(hg, sph(.1, 14, 10), hm, 0, 0, -.44); add(hg, cap(.06, .26), hm, 0, -.2, -.5); }
  else if (a.hair === 5) { capH(); add(hg, sph(.12, 14, 10), hm, 0, .47, -.1); }
  const bm = T(hex(AP.HAIRC[a.hairColor])).clone();
  if (a.beard === 1) add(B.face, sph(.165, 14, 10), bm, 0, -.17, 0, { out: false }).scale.set(1.28, .72, .5);
  else if (a.beard === 2) add(B.face, sph(.17, 14, 10), bm, 0, -.17, .02).scale.set(1.3, .8, .6);
  else if (a.beard === 3) { add(B.face, sph(.19, 14, 10), bm, 0, -.2, .03).scale.set(1.4, 1.05, .7); const c = add(B.face, new THREE.ConeGeometry(.12, .24, 12), bm, 0, -.38, .06); c.rotation.x = Math.PI - .25; }
  if (a.mark === 1) { const m = add(B.face, new THREE.BoxGeometry(.02, .17, .012), T(0x9a4a4a), -.15, .03, .045, { out: false }); m.rotation.z = .5; }
  else if (a.mark === 2) { for (const sx of [-1, 1]) for (const y of [-.05, -.1]) add(B.face, new THREE.BoxGeometry(.12, .022, .012), T(0xb02a24), sx * .25, y, -.02, { out: false }).rotation.z = sx * .12; }
  else if (a.mark === 3) add(B.face, new THREE.OctahedronGeometry(.045), T(0xff8a22, { glow: 0xff6a10 }), 0, .27, .02, { out: false });
  if (B.tint) B.tint(hex(AP.OUTFIT[a.outfit]));
  if (B.hat) B.hat.visible = a.helm !== 0;
  if (B.hat && B.hair) B.hair.visible = true;
}
export function makeChar(cls, app) { const a = Object.assign(defaultApp(cls), app || {}); const B = rig(hex(AP.SKIN[a.skin]), { brow: hex(AP.HAIRC[a.hairColor]), eye: hex(AP.EYEC[a.eyes]) }); OUTFITS[cls](B); dress(B, a); return B; }
export function idlePose(B, cls) {
  B.shL.rotation.x = -.15; B.shR.rotation.x = -.3; B.elR.rotation.x = -.8; B.elL.rotation.x = -.6; B.hipL.rotation.x = -.08; B.hipR.rotation.x = .1; B.knL.rotation.x = .12;
  B.head.rotation.z = .06; B.head.rotation.x = .04;
  if (cls === "Mage" || cls === "Necromancer") { B.shR.rotation.z = -.55; B.elR.rotation.x = -.9; B.shL.rotation.x = -.6; B.elL.rotation.x = -1.2; B.shL.rotation.z = .35; }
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

// ---------------- generic creature factory: returns { g, update(t, spd, lunge, chasing), mats }
const col = c => new THREE.Color(c);
export function makeHuman(look = {}, o = {}) {
  const skin = parseInt((look.skin || "#c89c78").slice(1), 16), B = rig(skin, { brow: 0x3a2418 }), x = h => parseInt((h || "#555555").slice(1), 16);
  const tunic = x(look.tunic), pants = x(look.pants), boots = x(look.boots), trim = x(look.trim);
  gear.pants(B, pants); gear.boots(B, boots); gear.gloves(B, boots); gear.sleeves(B, tunic, tunic); gear.shirt(B, tunic); gear.belt(B, boots, trim);
  if (look.robe) { const pts = [[.25, .02], [.3, -.15], [.38, -.35], [.42, -.5], [.38, -.52]].map(([a, b]) => new THREE.Vector2(a, b)); add(B.pelvis, new THREE.LatheGeometry(pts, 20), T(tunic, { side: THREE.DoubleSide }), 0, .02, 0).scale.set(1, 1, .9); }
  if (look.cape) gear.cape(B, x(look.cape));
  if (look.armor) { const pl = add(B.chest, cap(.3, .12), T(x(look.armor))); pl.scale.set(1.13, 1.04, .86); gear.pauldrons(B, x(look.armor), trim, 1.1); }
  const hr = look.hair; if (hr && !look.helm || look.helm === "none") { if (hr) { const h = add(B.head, sph(B.S.head * 1.01, 24, 18), T(x(hr.color)), 0, -.05, -.1); h.scale.set(1.02, .88, .92); } }
  if (look.beard) add(B.face, sph(.17, 12, 10), T(x(look.beard.color)), 0, -.17, .02).scale.set(1.3, .8, .6);
  const hd = look.helm;
  if (hd === "bandana") { add(B.head, new THREE.TorusGeometry(B.S.head * 1.0, .05, 8, 28).rotateX(Math.PI / 2), T(x(look.bandana)), 0, .08, 0); const k = add(B.head, new THREE.BoxGeometry(.14, .16, .06), T(x(look.bandana)), .2, .06, -.4); k.rotation.z = .4; add(B.head, new THREE.SphereGeometry(B.S.head * 1.02, 20, 12, 0, Math.PI * 2, 0, Math.PI * .4), T(x(look.bandana)), 0, .06, 0); }
  if (hd === "hood") { const c = x(look.hood || look.tunic); add(B.head, new THREE.SphereGeometry(B.S.head * 1.1, 24, 16, 0, Math.PI * 2, 0, Math.PI * .6), T(c), 0, .06, -.05); const pk = add(B.head, new THREE.ConeGeometry(.17, .3, 12), T(c), 0, .28, -.35); pk.rotation.x = -2.1; }
  if (hd === "plate" || hd === "horned") { add(B.head, new THREE.SphereGeometry(B.S.head * 1.08, 24, 16, 0, Math.PI * 2, 0, Math.PI * .55), T(0x9aa4b0), 0, .04, 0); add(B.head, new THREE.BoxGeometry(.07, .2, .1), T(0x9aa4b0), 0, -.02, B.S.head * .95); if (hd === "horned") for (const sd of [-1, 1]) { const h = add(B.head, new THREE.ConeGeometry(.07, .34, 6), T(0xe8dcc0), sd * .38, .2, 0); h.rotation.z = sd * -.7; } }
  const w = look.weapon;
  if (w === "dagger" || w === "sword") { const d = G(B.handR); d.rotation.x = 1.3; add(d, new THREE.CylinderGeometry(.025, .025, .14, 8), T(0x4a3020), 0, 0, 0); const bl = add(d, new THREE.ConeGeometry(.05, w === "sword" ? .6 : .42, 4), T(0xd8dee6), 0, w === "sword" ? .38 : .28, 0); bl.scale.set(1, 1, .3); B.weaponG = d; }
  if (w === "flame") { const d = G(B.handR); d.rotation.x = 1.2; add(d, new THREE.CylinderGeometry(.03, .035, .7, 8), T(0x4a3020), 0, .2, 0); add(d, sph(.1, 10, 8), T(0xff9a2a, { glow: 0xff7a1a, ei: 2 }), 0, .62, 0); B.weaponG = d; }
  if (w === "club") { const d = G(B.handR); d.rotation.x = 1.25; add(d, new THREE.CylinderGeometry(.05, .035, .6, 8), T(0x6a4428), 0, .15, 0); add(d, sph(.11, 10, 8), T(0x6a4428), 0, .5, 0); B.weaponG = d; }
  const g = B.root, sc = o.scale || 1; g.scale.setScalar(sc); const PEL = B.pelvis.position.y;
  let wt = 0;
  const update = (t, spd, lunge, chasing, dt = .016) => { const k = Math.min(1.5, spd / 4); wt += dt * (3 + spd * 1.3); const sw = Math.sin(wt);
    B.hipL.rotation.x = -sw * .7 * k; B.hipR.rotation.x = sw * .7 * k; B.knL.rotation.x = Math.max(0, Math.sin(wt + 1.6)) * .9 * k; B.knR.rotation.x = Math.max(0, Math.sin(wt + 1.6 + Math.PI)) * .9 * k;
    B.pelvis.position.y = PEL + Math.abs(Math.cos(wt)) * .04 * k + Math.sin(t * 1.8) * .005; B.spine.rotation.y = -sw * .1 * k;
    B.shL.rotation.x = sw * .6 * k - .1; B.elL.rotation.x = -.3 - k * .3; B.shR.rotation.x = -sw * .6 * k - (chasing ? .4 : 0); B.elR.rotation.x = -.3 - k * .3 - (chasing ? .4 : 0);
    if (lunge > 0) { const u = 1 - lunge / .3; B.shR.rotation.x = -2.4 * Math.sin(Math.min(1, u * 1.4) * Math.PI * .8) + .3; B.elR.rotation.x = -.6; B.spine.rotation.y = .4 * Math.sin(u * 3); }
    if (B.weaponG) B.weaponG.rotation.x = 1.2; };
  return { g, update, mats: [], B, h: 1.5 * sc };
}
const toonM = c => new THREE.MeshToonMaterial({ color: c, gradientMap: grad });
export function makeBeast(kind, o = {}) {
  const sc = o.scale || 1, fur = parseInt((o.fur || { wolf: "#8a8a96", boar: "#7a5a46", bear: "#6a4a32" }[kind] || "#8a8a96").replace("#", ""), 16);
  const furC = new THREE.Color(fur), dk = furC.clone().multiplyScalar(.62).getHex(), lt = furC.clone().lerp(new THREE.Color(0xffffff), .55).getHex();
  const mFur = toonM(fur), mD = toonM(dk), mB = toonM(kind === "boar" ? 0xb89a80 : lt), mEar = toonM(0x4a3a40), mats = [mFur, mD, mB, mEar];
  const g = new THREE.Group(), part = (geo, m, p, x, y, z, op) => add(p, geo, m, x, y, z, op);
  const big = kind === "bear" ? 1.25 : kind === "boar" ? .95 : 1;
  const body = part(sph(.5, 24, 18), mFur, g, 0, .85 * big, -.05); body.scale.set(.9 * big, .8 * big, (kind === "boar" ? 1.1 : 1.35) * big);
  part(sph(.4, 20, 14), mB, g, 0, .68 * big, .12).scale.set(.8, .6, 1.25);
  const ruff = part(sph(.42, 20, 14), mD, g, 0, .98 * big, .55 * big); ruff.scale.set(.95 * big, .95 * big, .8);
  if (kind !== "bear") for (let k = 0; k < 4; k++) { const sp = part(new THREE.ConeGeometry(.07, kind === "boar" ? .34 : .26, 5), mD, g, (k - 1.5) * .13, 1.2 * big, .02 - k * .06); sp.rotation.x = -.5; }
  const hd = G(g, 0, 1.02 * big, .9 * big);
  const skull = part(sph(kind === "bear" ? .38 : .34, 24, 18), mFur, hd, 0, 0, 0); skull.scale.set(1, .92, .95);
  const snout = part(sph(.2, 16, 12), mB, hd, 0, -.1, .33); snout.scale.set(.9, .75, kind === "boar" ? 1.1 : 1.35);
  part(sph(.065, 10, 8), T(0x1c1418), hd, 0, -.04, kind === "boar" ? .5 : .6, { out: false });
  const jaw = G(hd, 0, -.2, .3); part(sph(.14, 12, 10), mD, jaw, 0, 0, .1).scale.set(.9, .45, 1.2);
  for (const t of [-1, 1]) { const f = part(new THREE.ConeGeometry(kind === "boar" ? .06 : .03, kind === "boar" ? .26 : .09, 4), T(0xfaf6ee), hd, t * .12, kind === "boar" ? -.08 : -.17, kind === "boar" ? .45 : .5, { out: false }); f.rotation.x = kind === "boar" ? .5 : Math.PI; if (kind === "boar") f.rotation.z = t * .5; }
  for (const sd of [-1, 1]) {
    const ear = part(kind === "bear" ? sph(.12, 12, 10) : new THREE.ConeGeometry(.13, .34, 4), mFur, hd, sd * .24, kind === "bear" ? .3 : .34, -.06); if (kind !== "bear") { ear.rotation.z = sd * -.25; ear.rotation.x = -.15; }
    const eye = part(sph(.07, 14, 10), new THREE.MeshBasicMaterial({ color: o.poison ? 0x8aff4a : 0xff5a28 }), hd, sd * .17, .1, .26, { out: false }); eye.scale.set(1, .85, .5);
    part(sph(.025, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), hd, sd * .17 + .015, .12, .3, { out: false });
    const br = part(new THREE.BoxGeometry(.14, .035, .03), mD, hd, sd * .17, .21, .3, { out: false }); br.rotation.z = sd * .5;
  }
  const tail = G(g, 0, .95 * big, -.6 * big); part(sph(.2, 14, 10), mFur, tail, 0, .02, -.2).scale.set(.8, .8, kind === "wolf" ? 1.7 : .8); if (kind === "wolf") part(sph(.15, 12, 10), mB, tail, 0, .05, -.55); tail.rotation.x = kind === "wolf" ? .55 : .2;
  const legs = [[-.28, .4], [.28, .4], [-.26, -.45], [.26, -.45]].map(([lx, lz]) => { const l = G(g, lx * big, .65 * big, lz * big); part(cap(.11 * big, .22), mFur, l, 0, -.2 * big, 0); const paw = part(sph(.14 * big, 12, 10), mD, l, 0, -.62 * big, .05); paw.scale.set(1, .65, 1.3); part(cap(.085 * big, .12), mFur, l, 0, -.42 * big, 0); return l; });
  g.scale.setScalar(sc * 1.3); let wt = Math.random() * 6;
  const update = (t, spd, lunge, chasing, dt = .016) => { wt += dt * spd * 2.2; legs.forEach((l, i) => l.rotation.x = Math.sin(wt + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * .8 * Math.min(1, spd / 5)); tail.rotation.y = Math.sin(t * 4 + wt) * .3; hd.rotation.x = lunge > 0 ? .35 : Math.sin(t * 2 + wt) * .04; jaw.rotation.x = lunge > 0 ? .7 : (chasing ? .25 : 0); };
  return { g, update, mats, h: 1.4 * sc * 1.3 };
}
export function makeSpider(o = {}) {
  const sc = o.scale || 1, c = o.fur ? parseInt(o.fur.slice(1), 16) : 0x3a3040, m = toonM(c), md = toonM(new THREE.Color(c).multiplyScalar(.6).getHex()), mats = [m, md], g = new THREE.Group();
  const ab = add(g, sph(.55, 20, 14), m, 0, .75, -.5); ab.scale.set(1, .85, 1.15); const ce = add(g, sph(.38, 18, 12), md, 0, .72, .22);
  add(g, sph(.15, 10, 8), T(0xff3030, { glow: 0xff2020 }), -.14, .86, .54, { out: false }); add(g, sph(.15, 10, 8), T(0xff3030, { glow: 0xff2020 }), .14, .86, .54, { out: false });
  add(g, sph(.07, 8, 6), T(0xff3030, { glow: 0xff2020 }), 0, .93, .5, { out: false });
  for (let k = 0; k < 2; k++) { const f = add(g, new THREE.ConeGeometry(.05, .24, 5), T(0xf0e8d8), (k ? 1 : -1) * .1, .5, .55); f.rotation.x = Math.PI; }
  add(ab, new THREE.TorusGeometry(.3, .04, 6, 16), T(0xc03030), 0, .3, -.1, { out: false }).rotation.x = 1.2;
  const legs = [];
  for (let k = 0; k < 8; k++) { const sd = k < 4 ? -1 : 1, i = k % 4, hip = G(g, sd * .28, .75, .3 - i * .22); hip.rotation.y = sd * (.5 + i * .25 - .9) + (sd > 0 ? 0 : 0); hip.rotation.z = sd * -.5; add(hip, cap(.045, .5), md, sd * .3, 0, 0).rotation.z = sd * -Math.PI / 2; const kn = G(hip, sd * .62, 0, 0); kn.rotation.z = sd * .9; add(kn, cap(.035, .55), md, sd * .0, -.3, 0); legs.push({ hip, i, sd, base: hip.rotation.y }); }
  g.scale.setScalar(sc * 1.25); let wt = 0;
  const update = (t, spd, lunge, chasing, dt = .016) => { wt += dt * (2 + spd * 2); legs.forEach(l => l.hip.rotation.y = l.base + Math.sin(wt + l.i * 1.3 + (l.sd > 0 ? Math.PI : 0)) * .35 * Math.min(1, .3 + spd / 4)); g.position.y = lunge > 0 ? .1 : 0; };
  return { g, update, mats, h: 1.3 * sc };
}
export function makeBat(o = {}) {
  const sc = o.scale || 1, c = o.fur ? parseInt(o.fur.slice(1), 16) : 0x4a3a52, m = toonM(c), md = toonM(new THREE.Color(c).multiplyScalar(.6).getHex()), mats = [m, md], g = new THREE.Group();
  const fly = G(g, 0, 1.5, 0); const body = add(fly, sph(.28, 16, 12), m); body.scale.set(.9, .9, 1.2); add(fly, sph(.2, 14, 10), m, 0, .12, .28);
  for (const sd of [-1, 1]) { add(fly, new THREE.ConeGeometry(.07, .18, 4), md, sd * .1, .3, .28).rotation.z = sd * -.2; add(fly, sph(.05, 8, 6), new THREE.MeshBasicMaterial({ color: o.flame ? 0xffc040 : 0xff4a30 }), sd * .09, .15, .44, { out: false }); }
  add(fly, new THREE.ConeGeometry(.05, .14, 4), T(0xe8c050), 0, .08, .5).rotation.x = Math.PI / 2;
  const wings = [-1, 1].map(sd => { const w = G(fly, sd * .2, .08, 0); const wm = add(w, new THREE.ConeGeometry(.3, .75, 3), md, sd * .35, 0, 0); wm.rotation.z = sd * -Math.PI / 2; wm.rotation.x = Math.PI / 2; wm.scale.set(1, 1, .18); return { w, sd }; });
  add(fly, new THREE.ConeGeometry(.06, .3, 4), md, 0, 0, -.38).rotation.x = -Math.PI / 2;
  if (o.flame) add(fly, sph(.14, 10, 8), T(0xff8a2a, { glow: 0xff6a10, ei: 2 }), 0, .02, -.2, { out: false });
  g.scale.setScalar(sc * 1.2); let wt = Math.random() * 6;
  const update = (t, spd, lunge, chasing, dt = .016) => { wt += dt * (14 + spd); const f = Math.sin(wt); wings.forEach(({ w, sd }) => w.rotation.z = sd * f * .7); fly.position.y = 1.35 + Math.sin(t * 2.2 + wt * .1) * .12 - (lunge > 0 ? .4 : 0); fly.rotation.x = chasing ? .3 : 0; };
  return { g, update, mats, h: 2 * sc };
}
export function makeScarecrow(look = {}, o = {}) {
  const g = new THREE.Group(), sc = o.scale || 1, m = T(0x7a5a38), cl = T(parseInt((look.tunic || "#8a6a3a").slice(1), 16));
  add(g, new THREE.CylinderGeometry(.06, .07, 2.1, 8), m, 0, 1.05, 0); const arms = G(g, 0, 1.55, 0); add(arms, new THREE.CylinderGeometry(.05, .05, 1.5, 8), m).rotation.z = Math.PI / 2;
  add(g, new THREE.CylinderGeometry(.28, .32, .8, 10), cl, 0, 1.3, 0); const hd = G(g, 0, 1.95, 0); add(hd, sph(.27, 16, 12), T(0xd8c080)); add(hd, new THREE.CylinderGeometry(.42, .42, .04, 16), T(0x4a3a28), 0, .18, 0); add(hd, new THREE.CylinderGeometry(.2, .24, .24, 12), T(0x4a3a28), 0, .3, 0);
  for (const sd of [-1, 1]) { add(hd, sph(.05, 8, 6), T(0x1a1410), sd * .1, .02, .24, { out: false }); add(g, sph(.1, 8, 6), T(0xd8c080), sd * .75, 1.55, 0); }
  add(hd, new THREE.BoxGeometry(.2, .03, .02), T(0x1a1410), 0, -.1, .26, { out: false });
  g.scale.setScalar(sc * 1.0); let wt = 0;
  const update = (t, spd, lunge, chasing, dt = .016) => { wt += dt * (4 + spd); g.rotation.z = Math.sin(wt) * .12 * Math.min(1, spd / 3 + .1); arms.rotation.z = lunge > 0 ? Math.sin(lunge * 20) * .5 : 0; g.position.y = Math.abs(Math.sin(wt * 1.2)) * .1 * Math.min(1, spd / 3); };
  return { g, update, mats: [], h: 2.6 * sc };
}
// kind dispatcher for enemy definitions exported from the 2D game
export function makeFoe(id, def) {
  const k = def.kind, s = def.scale || 1;
  if (id === "scarecrow" || id === "scarecrowmarrow") return makeScarecrow(def.look || {}, { scale: s });
  if (k === "human") return makeHuman(def.look || {}, { scale: s * 1.1 });
  if (k === "wolf") return makeBeast("wolf", { scale: s, fur: def.fur || ({ direwolf: "#4a4a5a", thornstalker: "#4a6a3a", thornmaw: "#3a4a30", mouser: "#7a6a5a", wolf: "#8a8a96" }[id]) });
  if (k === "boar") return makeBeast("boar", { scale: s });
  if (k === "bear") return makeBeast("bear", { scale: s, fur: id === "emberbrute" ? "#5a3a2a" : null });
  if (k === "spider") return makeSpider({ scale: s, fur: id === "brookwidow" ? "#2a4a3a" : id === "brookspider" ? "#3a5a4a" : null });
  if (k === "bat") return makeBat({ scale: s, fur: def.fur, flame: def.flame });
  return makeBeast("wolf", { scale: s });
}
