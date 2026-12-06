// Ember Hearth Inn: an interior built far away from the fort, entered by a fade through the house door.
import * as THREE from "./three.module.min.js";

export function createInn(E) {
  const { scene, mat, makeHuman, npcs, P, fireLight, hemi, sun, say, dlg, log, msg, RPGS, saveChar, ui, toScr, setYaw, setCam } = E;
  const X0 = 3000, HW = 10, HD = 7, WH = 4.4;               // room centre x, half width, half depth, wall height
  const DOOR_OUT = { x: -9, z: 20.5 }, DOOR_IN = { x: X0, z: 6.4 };
  const S = { in: false, lock: false, fire: new THREE.Vector3(X0, 2.0, -5.4) };
  const g = new THREE.Group(); g.position.set(X0, 0, 0); scene.add(g);
  const cols = [];                                          // collision circles, world space
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .9, metalness: 0, ...o });
  const add = (geo, m, x, y, z, cast = true, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; };
  const col = (x, z, r) => cols.push({ x: X0 + x, z, r });
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);

  // ---- floor with plank lines
  { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"); x.fillStyle = "#6e4e2e"; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? "#654626" : "#76562f"; x.fillRect(0, i * 32, 256, 32); x.fillStyle = "#3a2614"; x.fillRect(0, i * 32, 256, 2); for (let k = 0; k < 2; k++) x.fillRect(((i * 97 + k * 131) % 256), i * 32, 2, 32); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 3.5); t.colorSpace = THREE.SRGBColorSpace;
    const f = add(new THREE.PlaneGeometry(HW * 2 + 1, HD * 2 + 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: .95 }), 0, 0, 0, false); f.receiveShadow = true; }
  // ---- walls, ceiling, rafters
  const stone = M(0x7d776b), wood = M(0x7a5a38), logD = M(0x4a3420), dark = M(0x35261a);
  add(box(HW * 2 + 1.2, WH, .7), stone, 0, WH / 2, -HD - .35);                                  // back (hearth) wall
  for (const sx of [-1, 1]) add(box(.7, WH, HD * 2 + 1.4), wood, sx * (HW + .35), WH / 2, 0);   // side walls
  for (const sx of [-1, 1]) add(box(9.4, WH, .7), wood, sx * 5.9, WH / 2, HD + .35);                // front wall, door gap |x|<1.2
  add(box(2.4, WH - 3.2, .7), wood, 0, 3.2 + (WH - 3.2) / 2, HD + .35);                           // lintel
  add(box(.3, 3.3, .85), logD, -1.25, 1.65, HD + .35); add(box(.3, 3.3, .85), logD, 1.25, 1.65, HD + .35); add(box(2.9, .3, .85), logD, 0, 3.3, HD + .35);
  { const m = M(0x4a3220); const ce = add(new THREE.PlaneGeometry(HW * 2 + 1, HD * 2 + 1).rotateX(Math.PI / 2), m, 0, WH, 0, true); ce.receiveShadow = false; m.side = THREE.FrontSide; }
  for (let i = -3; i <= 3; i++) add(box(.4, .45, HD * 2 + .6), logD, i * 3, WH - .22, 0);
  for (const z of [-4.5, 0, 4.5]) add(box(HW * 2, .3, .35), logD, 0, WH - .6, z);
  // wall posts
  for (const z of [-5, -2, 1, 4]) for (const sx of [-1, 1]) add(box(.35, WH, .35), logD, sx * (HW - .1), WH / 2, z);

  // ---- the hearth (back wall)
  { add(box(6.4, .7, 1.6), stone, 0, 3.6, -HD + .5); add(box(1.2, 3.6, 1.6), stone, -2.6, 1.8, -HD + .5); add(box(1.2, 3.6, 1.6), stone, 2.6, 1.8, -HD + .5);
    add(box(4.2, 3.2, .3), M(0x1c1612), 0, 1.6, -HD + .3, false); add(box(4.2, .25, 1.4), M(0x5a544a), 0, .12, -HD + 1.1);
    for (let q = 0; q < 4; q++) { const l = add(cyl(.15, .17, 2.2, 6), logD, -.9 + q * .6, .42, -HD + 1.1); l.rotation.z = Math.PI / 2; l.rotation.y = (q - 1.5) * .25; }
    S.flames = []; for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.85 - k * .17, 2.3 - k * .35, 8), new THREE.MeshBasicMaterial({ color: [0xe8501a, 0xff8a22, 0xffc04a, 0xfff0a0][k], transparent: true, opacity: .92 })); f.position.set(0, 1.2 + k * .08, -HD + 1.1); g.add(f); S.flames.push(f); }
    col(-2.6, -HD + .6, 1.1); col(2.6, -HD + .6, 1.1); col(0, -HD + 1.4, 1.2); S.fire.set(X0, 1.9, -HD + 2.2); }
  // ---- banners
  { const red = M(0xa83428); for (const [x, y, z, ry] of [[-6.2, 2.6, -HD + .1, 0], [6.2, 2.6, -HD + .1, 0], [-HW + .1, 2.6, -4, Math.PI / 2], [HW - .1, 2.6, 3.5, -Math.PI / 2]]) { const b = add(box(1.1, 2.4, .06), red, x, y, z, false); b.rotation.y = ry; const e = add(new THREE.CircleGeometry(.28, 12), new THREE.MeshBasicMaterial({ color: 0xe8b84a }), 0, .2, .04, false, b); } }
  // ---- bar counter, kegs, shelves (west)
  add(box(1.5, 1.15, 8), M(0x5a3c22), -6.3, .58, .5); add(box(1.8, .14, 8.3), M(0x7a5532), -6.3, 1.2, .5);
  for (let z = -3.2; z <= 4.3; z += 1.5) col(-6.3, z, 1.0);
  for (const z of [-4.5, 5.2]) { add(cyl(.55, .6, .9, 12), wood, -9.1, .45, z); col(-9.1, z, .7); }
  for (const z of [-3, 0, 3]) { add(box(.5, .12, 2), logD, -HW + .45, 2.3, z); for (let k = 0; k < 3; k++) add(cyl(.14, .14, .5, 8), M([0x9a4a2a, 0x3a6a8a, 0x8a8a3a][k]), -HW + .5, 2.62, z - .6 + k * .6, false); }
  // ---- tables with stools, rug
  { const rug = add(new THREE.CircleGeometry(3.2, 24).rotateX(-Math.PI / 2), M(0x7a2a22), 2.2, .02, .6, false); rug.scale.set(1.2, 1, .85); add(new THREE.RingGeometry(2.6, 3.0, 24).rotateX(-Math.PI / 2), M(0xc9a040), 2.2, .025, .6, false).scale.set(1.2, 1, .85); }
  const tab = M(0x6a4a2a), stool = M(0x4a3220);
  for (const [x, z] of [[1.6, -2.6], [6.2, -3.8], [6.6, 2.2], [1.2, 3.6]]) { add(cyl(1.15, 1.15, .12, 16), tab, x, .95, z); add(cyl(.18, .26, .95, 8), logD, x, .48, z); col(x, z, 1.7);
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + x; add(cyl(.34, .3, .55, 8), stool, x + Math.cos(a) * 1.75, .28, z + Math.sin(a) * 1.75); }
    add(cyl(.12, .12, .22, 8), M(0xd8c8a0), x - .3, 1.12, z, false); add(cyl(.1, .1, .16, 8), M(0xb8a070), x + .35, 1.1, z + .25, false); }
  // ---- crates and braziers
  for (const [x, z, s] of [[8.4, -5.4, 1.1], [8.4, -4.2, .9], [9.0, -5.4, .9], [8.7, 5.5, 1]]) { add(box(s, s, s), M(0x7a5a38), x, s / 2, z).rotation.y = x; col(x, z, s * .75); }
  S.braz = []; for (const x of [-4.2, 4.2]) { const z = 5.4; add(cyl(.5, .3, .6, 8), M(0x2a2622), x, .85, z); for (const k of [0, 2.1, 4.2]) add(cyl(.05, .05, .9, 5), M(0x2a2622), x + Math.cos(k) * .35, .45, z + Math.sin(k) * .35, false); const f = new THREE.Mesh(new THREE.ConeGeometry(.3, .8, 6), new THREE.MeshBasicMaterial({ color: 0xff9a2a })); f.position.set(x, 1.45, z); g.add(f); S.braz.push(f); col(x, z, .7); }
  add(box(2.2, .04, 1.2), M(0x3a2a1c), 0, .03, 6.2, false);
  // ---- the extra warm fill light (always in the scene so shaders never recompile)
  const fill = new THREE.PointLight(0xffb060, 0, 26, 1.6); fill.position.set(X0 + 1, 3.4, 1); scene.add(fill);

  // ---- Innkeeper Bram
  const look = { skin: "#d2a07a", tunic: "#8a4a2a", trim: "#e8d8b0", pants: "#4a3a2a", boots: "#2a1f18", helm: "none", eyes: "#3a2a1a", hair: { style: 1, color: "#4a2c1a" }, beard: { style: 3, color: "#4a2c1a" }, mark: 0, cape: null };
  const bm = makeHuman(look, { scale: 1.1 }); scene.add(bm.g); bm.g.position.set(X0 - 8.0, 0, 0.6); bm.g.rotation.y = Math.PI / 2;
  const bd = document.createElement("div"); document.getElementById("npn").appendChild(bd);
  const bram = { id: "innkeeper", name: "Innkeeper Bram", x: X0 - 8.0, z: 0.6, model: bm, g: bm.g, d: bd, mark: "", inn: true }; npcs.push(bram); S.bram = bram;

  // ---- sign over the house door outside
  { const c = document.createElement("canvas"); c.width = 512; c.height = 128; const x = c.getContext("2d"); x.fillStyle = "#3a2616"; x.fillRect(0, 0, 512, 128); x.strokeStyle = "#c9a040"; x.lineWidth = 6; x.strokeRect(6, 6, 500, 116);
    x.fillStyle = "#f0d890"; x.font = "bold 54px Georgia,serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("Ember Hearth Inn", 256, 66);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Mesh(new THREE.PlaneGeometry(3.6, .9), new THREE.MeshBasicMaterial({ map: t })); s.position.set(DOOR_OUT.x, 3.6, 18.45); scene.add(s);
    const bk = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.05, .1), new THREE.MeshStandardMaterial({ color: 0x2a1a0e })); bk.position.set(DOOR_OUT.x, 3.6, 18.38); scene.add(bk); }

  // ---- fade + prompt
  const fade = document.createElement("div"); fade.style.cssText = "position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .28s;z-index:40"; ui.appendChild(fade);
  const hint = document.createElement("div"); hint.style.cssText = "position:absolute;left:50%;bottom:24%;transform:translateX(-50%);padding:5px 14px;background:rgba(20,12,7,.82);border:1px solid #8a6a3a;border-radius:8px;color:#ffe9b0;font-size:14px;display:none;pointer-events:none;text-shadow:0 1px 2px #000"; ui.appendChild(hint);

  // ---- movement and camera
  S.blocked = (x, z, rr) => { if (x < X0 - HW + .6 + rr * .4 || x > X0 + HW - .6 - rr * .4 || z < -HD + .6 + rr * .4 || z > HD - .2) return true; for (const c of cols) { const dx = x - c.x, dz = z - c.z, r = c.r + rr; if (dx * dx + dz * dz < r * r) return true; } return false; };
  S.camClamp = cam => { cam.position.x = Math.max(X0 - HW + .5, Math.min(X0 + HW - .5, cam.position.x)); cam.position.z = Math.max(-HD + .5, Math.min(HD - .4, cam.position.z)); cam.position.y = Math.max(.7, Math.min(WH - .5, cam.position.y)); };
  const place = (x, z, yaw, inside) => { S.lock = true; fade.style.opacity = 1;
    setTimeout(() => { P.x = x; P.z = z; P.vy = 0; S.in = inside; setYaw(yaw); setCam(x + Math.sin(yaw) * 6, 3, z + Math.cos(yaw) * 6); fade.style.opacity = 0; setTimeout(() => { S.lock = false; }, 280); }, 300); };
  S.enter = () => place(X0, 3.8, 0, true);
  S.exit = () => place(DOOR_OUT.x, DOOR_OUT.z, Math.PI / 2, false);
  S.toFort = () => { S.in = false; setYaw(0); P.x = 0; P.z = 17; setCam(0, 4, 24); };
  S.hearthTo = home => { if (home === "inn") { if (S.in) return; S.lock = true; fade.style.opacity = 1; setTimeout(() => { P.x = X0; P.z = 3.2; P.vy = 0; S.in = true; setYaw(0); setCam(X0, 3, 9); fade.style.opacity = 0; setTimeout(() => S.lock = false, 280); }, 300); } else { S.toFort(); } };
  S.door = () => { if (S.lock) return null; if (S.in) { const d = Math.hypot(P.x - DOOR_IN.x, P.z - DOOR_IN.z); return d < 3.2 ? { label: "Leave the Ember Hearth Inn", go: S.exit } : null; } const d = Math.hypot(P.x - DOOR_OUT.x, P.z - DOOR_OUT.z); return d < 3.4 ? { label: "Enter the Ember Hearth Inn", go: S.enter } : null; };
  S.tick = (t, dt) => {
    const k = 1 + Math.sin(t * 17) * .08 + Math.sin(t * 29) * .06;
    if (S.flames) S.flames.forEach((f, i) => { f.scale.set(1 + Math.sin(t * 9 + i) * .08, 1 + Math.sin(t * 13 + i * 2) * .12, 1 + Math.cos(t * 11 + i) * .08); });
    S.braz.forEach((f, i) => { f.scale.y = 1 + Math.sin(t * 15 + i * 3) * .18; });
    if (S.in) { sun.intensity = 0; hemi.color.set(0xffe0b8); hemi.groundColor.set(0x6a4a2c); hemi.intensity = 1.35; fill.intensity = 16 * k; fireLight.position.set(S.fire.x + Math.sin(t * 5) * .1, S.fire.y, S.fire.z); fireLight.intensity = 34 * k; scene.fog.near = 60; scene.fog.far = 220; }
    else fill.intensity = 0;
    const d = S.door(); let h = d ? d.label : null;
    if (!h && !S.lock) { const dx = bram.x - P.x, dz = bram.z - P.z; if (dx * dx + dz * dz < 4.2 * 4.2 && S.in) h = "Speak with Innkeeper Bram"; }
    if (dlg.style.display === "block") h = null;
    if (h) { hint.textContent = "F · " + h; hint.style.display = "block"; } else hint.style.display = "none";
  };

  // ---- Bram's dialogue and the hearthstone binding
  S.talk = n => {
    const home = RPGS.home === "inn";
    if (dlg.style.display === "block" && dlg.dataset.offer === "__inn") {
      delete dlg.dataset.offer;
      if (!home) { RPGS.home = "inn"; log("Your hearthstone is now bound to the Ember Hearth Inn."); msg("Hearthstone bound to the Ember Hearth Inn"); saveChar(); say(n, "Ember Hearth Inn", "There now. Press H from anywhere and you will be at this fire in a blink.", "Press F to rest by the fire"); dlg.dataset.offer = "__inn"; return; }
      P.hp = P.max; if (E.restore) E.restore(); E.fx(); msg("You rest by the fire and feel restored."); dlg.style.display = "none"; return;
    }
    say(n, "Ember Hearth Inn", home ? "Welcome back to the Ember Hearth. This is your home: use your hearthstone (H) from anywhere to be at this fire in a blink. Sit a while, and I will have you right as rain." : "Welcome to the Ember Hearth. Make this your home, and your hearthstone will bring you here whenever you need a warm fire.", home ? "Press F to rest by the fire" : "Press F to make this inn your home"); dlg.dataset.offer = "__inn";
  };
  return S;
}
