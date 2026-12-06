// The Armory (O): browse every armour set, its bonuses and its look on a turning character.
import * as THREE from "./three.module.min.js";
import { SETS, SETIDS, SETSLOTS, DTIER, SETSRC, srcOf, tierSet, setCounts, setTier, setPieceColor } from "./sets.js?v=179659289123378";
const SLOTN = { head: "Head", chest: "Chest", legs: "Legs", boots: "Boots", cloak: "Cloak" };
const esc = s => String(s == null ? "" : s).replace(/[<>&"]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]));
const BN = { hpPct: "max health", dr: "less damage taken", dmg: "damage", crit: "crit chance", haste: "haste", speed: "move speed", cdr: "cooldown", scd: "cooldown", healPow: "healing", leech: "leech", critDmg: "crit damage" };
export function createArmory(E) {
  const { makeChar, ui, RPGS, getCls, getApp, isImpl, hideState } = E;
  const css = document.createElement("style");
  css.textContent = `#arm{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(900px,96vw);max-height:90vh;display:none;pointer-events:auto;background:linear-gradient(#2a211b,#17120f);border:2px solid #8a6a3a;border-radius:10px;color:#ffe9b0;font:14px Georgia,serif;box-shadow:0 10px 40px rgba(0,0,0,.65);overflow:hidden}
#arm .ah{display:flex;gap:10px;align-items:center;padding:10px 14px;border-bottom:1px solid #5a4630} #arm .ah h2{margin:0;flex:1;font:22px "IM Fell English SC",Georgia,serif;color:#ffd88a}
#arm button{font:13px Georgia,serif;padding:3px 10px;border-radius:5px;border:1px solid #8a6a3a;background:#3a2c20;color:#ffe2a0;cursor:pointer} #arm button:hover,#arm button.on{background:#6a5030}
#arm .xab{display:grid;grid-template-columns:230px 1fr 250px;gap:0;height:min(560px,calc(90vh - 52px))} #arm .xal{overflow:auto;border-right:1px solid #3a2c20;padding:8px} #arm .xac{overflow:auto;padding:10px 14px} #arm .xar{padding:8px;border-left:1px solid #3a2c20;display:grid;gap:6px;justify-items:center;align-content:start}
#arm .src{font:11px Georgia;letter-spacing:.1em;text-transform:uppercase;color:#a89a88;margin:8px 0 3px} #arm .si{display:block;width:100%;text-align:left;margin:2px 0;padding:4px 8px} #arm .si small{display:block;color:#a89a88;font-size:11px}
#arm h3{margin:0 0 2px;font:20px "IM Fell English SC",Georgia,serif} #arm .lo{font-style:italic;color:#c9b890;margin:2px 0 8px} #arm .pc{display:flex;gap:8px;padding:2px 0;border-bottom:1px solid #2f261c} #arm .pc i{width:10px;height:10px;border-radius:2px;flex:none;margin-top:4px;border:1px solid #000} #arm .pc b{flex:1;font-weight:400} #arm .pc em{color:#a89a88;font-style:normal;font-size:12px}
#arm .bn{padding:3px 0;color:#8f8573} #arm .bn.on{color:#9fe58a} #arm .bn u{text-decoration:none;color:#ff9a5a;font-size:11px} #arm canvas{width:240px;height:300px;border-radius:8px;background:radial-gradient(#3a2c20,#140f0b)}
@media(max-width:760px){#arm .xab{grid-template-columns:1fr} #arm .xar{border-left:0;border-top:1px solid #3a2c20}}`;
  document.head.appendChild(css);
  const el = document.createElement("div"); el.id = "arm"; el.innerHTML = '<div class="ah"><h2>Armory</h2><span id="atier"></span><button id="ax">Close [O]</button></div><div class="xab"><div class="xal" id="alist"></div><div class="xac" id="adet"></div><div class="xar"><canvas id="acv" width="480" height="600"></canvas><div id="ahide"></div></div></div>';
  ui.appendChild(el);
  let open = false, cur = null, tier = 0, raf = 0, R = null, sc = null, cam = null, hero = null, yaw = .4, last = 0;
  const own = id => { const n = {}; for (const it of [...Object.values(RPGS.equip), ...RPGS.bag]) if (it && it.set === id) n[it.slot] = (n[it.slot] || 0) + 1; return n; };
  function stage() { if (R) return; R = new THREE.WebGLRenderer({ canvas: el.querySelector("#acv"), antialias: true, alpha: true }); R.setPixelRatio(1); R.setSize(480, 600, false); R.setClearColor(0, 0); sc = new THREE.Scene(); sc.add(new THREE.AmbientLight(0xffffff, 1.6)); const d = new THREE.DirectionalLight(0xfff0dc, 2.4); d.position.set(3, 5, 4); sc.add(d); const rim = new THREE.DirectionalLight(0xff8a44, 1.6); rim.position.set(-3, 2, -3); sc.add(rim); cam = new THREE.PerspectiveCamera(30, 480 / 600, .1, 50); cam.position.set(0, 1.5, 6.6); cam.lookAt(0, 1.0, 0); const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.45, .16, 40), new THREE.MeshToonMaterial({ color: 0x3a2618 })); dais.position.y = -.08; sc.add(dais); }
  function dress() {
    stage(); if (hero) sc.remove(hero.root); if (!cur) return; const S = SETS[cur], B = makeChar(S.cls, getApp()); hero = B; B.root.scale.setScalar(1.15); sc.add(B.root);
    const sm = B.slotMats, Sx = tierSet({ id: cur, tier }); if (sm) for (const s of SETSLOTS) { const m = sm[s]; if (!m) continue; m.color.set(setPieceColor(cur, tier, s)); m.emissive.set(Sx.glow).multiplyScalar(.35); }
  }
  function list() {
    const L = el.querySelector("#alist"); L.innerHTML = ""; const mine = getCls();
    for (let g = 0; g < SETSRC.length; g++) { const ids = SETIDS.filter(id => (srcOf(SETS[id]) === SETSRC[g])).sort((a, b) => (SETS[b].cls === mine) - (SETS[a].cls === mine)); if (!ids.length) continue; const h = document.createElement("div"); h.className = "src"; h.textContent = SETSRC[g]; L.appendChild(h);
      for (const id of ids) { const S = SETS[id], b = document.createElement("button"); b.className = "si" + (id === cur ? " on" : ""); b.innerHTML = `<span style="color:${S.glow}">${esc(S.name)}</span><small>${S.cls}${S.cls === mine ? " · yours" : ""}${S.req ? " · level " + S.req : ""}</small>`; b.onclick = () => { cur = id; render(); }; L.appendChild(b); } }
  }
  function detail() {
    const D = el.querySelector("#adet"); if (!cur) { D.innerHTML = '<div class="lo">Pick a set on the left.</div>'; return; } const S = SETS[cur], Sx = tierSet({ id: cur, tier }), o = own(cur), c = setCounts(RPGS), n = c[cur] || 0, T = DTIER[tier];
    let h = `<h3 style="color:${S.glow}">${esc(S.name)}</h3><div class="lo">${S.cls} · ${esc(srcOf(S))} · ${n}/5 worn</div><div class="lo">${esc(S.lore || "")}</div>`;
    for (const sl of SETSLOTS) h += `<div class="pc"><i style="background:${setPieceColor(cur, tier, sl)}"></i><b>${esc(S.names[sl])}</b><em>${SLOTN[sl]}${o[sl] ? " · owned" : ""}</em></div>`;
    h += `<div style="margin-top:10px;color:#ffd88a">Set bonuses${tier ? " (" + T.n + " ×" + T.m + ")" : ""}</div>`;
    for (const [need, fx, txt] of S.bon) { const dis = Object.keys(fx).some(k => !isImpl(k)); h += `<div class="bn ${n >= need ? "on" : ""}"><b>${need} pieces:</b> ${esc(txt)}${dis ? ' <u>(partly not active in 3D yet)</u>' : ""}</div>`; }
    h += `<div class="lo" style="margin-top:10px">Not dropped in 3D yet: the dungeons that hold these sets are still being ported.</div>`;
    D.innerHTML = h;
  }
  function render() {
    list(); detail(); const t = el.querySelector("#atier"); t.innerHTML = ""; DTIER.forEach((T, i) => { const b = document.createElement("button"); b.textContent = T.n; b.className = i === tier ? "on" : ""; b.style.color = T.c; b.onclick = () => { tier = i; render(); }; t.appendChild(b); t.appendChild(document.createTextNode(" ")); });
    const hb = el.querySelector("#ahide"); hb.innerHTML = ""; for (const [k, n] of [["head", "Hide helm"], ["cloak", "Hide cloak"]]) { const b = document.createElement("button"); b.className = hideState()[k] ? "on" : ""; b.textContent = (hideState()[k] ? "✓ " : "") + n; b.onclick = () => { E.setHide(k, !hideState()[k]); render(); }; hb.appendChild(b); }
    dress();
  }
  function loop(ts) { if (!open) { raf = 0; return; } raf = requestAnimationFrame(loop); const dt = Math.min(.05, (ts - (last || ts)) / 1000); last = ts; yaw += dt * .6; if (hero) { hero.root.rotation.y = yaw; } R && R.render(sc, cam); }
  function toggle(force) { open = force != null ? force : !open; el.style.display = open ? "block" : "none"; if (open) { if (!cur) { const mine = getCls(); cur = SETIDS.find(id => SETS[id].cls === mine) || SETIDS[0]; tier = 0; } render(); if (!raf) { last = 0; raf = requestAnimationFrame(loop); } } return open; }
  el.querySelector("#ax").onclick = () => toggle(false);
  return { toggle, isOpen: () => open, refresh: () => { if (open) render(); } };
}
