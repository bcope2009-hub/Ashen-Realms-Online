// Ashen Realms 3D scythes: the 2D game's 25 scythes (5 rarities x 5 looks) as toon meshes, plus 2D-style icons.
// makeScythe(rarity, look) -> { g, update(t), name }. Upright: butt at origin, haft up +Y (~1.95), blade sweeping out along +X.
import * as THREE from "./three.module.min.js";
import { GEAR } from "./swords.js?v=179659609611560";
const { toon, flat, OUT, solid, glowTexture } = GEAR;
// ---- data copied from the 2D game
const SH=[
 {n:'Sweep',o:[[[86,46],[108,44],[118,18],[96,7]],[[96,7],[84,1],[66,4],[50,14]]],i:[[[50,14],[66,10],[80,12],[88,18]],[[88,18],[94,23],[92,32],[80,40]]]},
 {n:'Long moon',o:[[[86,46],[104,46],[112,22],[94,10]],[[94,10],[78,-2],[52,4],[26,22]]],i:[[[26,22],[52,12],[76,14],[86,22]],[[86,22],[92,28],[90,36],[80,40]]]},
 {n:'Hook',o:[[[86,46],[104,46],[116,32],[110,16]],[[110,16],[106,8],[96,6],[90,12]]],i:[[[90,12],[98,14],[100,22],[94,28]],[[94,28],[90,33],[86,38],[80,40]]]}
];
SH[3]=SH[0];SH[4]=SH[0];
const bz=(P,t)=>{const u=1-t,a=u*u*u,b=3*u*u*t,c=3*u*t*t,d=t*t*t;return[a*P[0][0]+b*P[1][0]+c*P[2][0]+d*P[3][0],a*P[0][1]+b*P[1][1]+c*P[2][1]+d*P[3][1]]};
const segAt=(segs,u)=>{const n=segs.length,k=Math.min(n-1,Math.floor(u*n));return bz(segs[k],u*n-k)};
const cstr=segs=>segs.map(s=>`C${s[1][0]} ${s[1][1]} ${s[2][0]} ${s[2][1]} ${s[3][0]} ${s[3][1]}`).join('');
// rarity base: thorns, haft spikes, chain level, ornament slot, glow
const R=[
 {n:'Common',c:'#8b8378',th:0,hth:0,chain:0,orn:0,glow:0,sub:'Plain farm tools. Different woods and metals, no decoration.'},
 {n:'Uncommon',c:'#4f9a4a',th:2,hth:0,chain:0,orn:0,glow:0,sub:'Tinted steel with a few small barbs.'},
 {n:'Rare',c:'#3f7fd0',th:4,hth:3,chain:1,orn:0,glow:1,sub:'Blackened thorned blades, bone knobs and a faint chain.'},
 {n:'Epic',c:'#9a4fd0',th:8,hth:4,chain:2,orn:1,glow:1,sub:'Heavy thorns, skulls or eye-gems and a glowing chain with a hanging weight.'},
 {n:'Legendary',c:'#e8892a',th:11,hth:6,chain:3,orn:2,glow:1,sub:'Crowned in skulls and horns, burning edges and chains wrapped around the whole weapon.'}
];
// variants: [name, desc, wood, blade, edge/glow, shape, haft style, ornament]
const V=[
 [['Farm Hand','Straight ash haft, soft iron.','#6a4a2a','#8a8f96',null,0,0,'-'],['Old Reaper','Dark oak, rusty brown blade.','#4a3322','#8c735a',null,1,0,'-'],['Crescent Hoe','Pale wood and a short hook.','#8a7048','#9a9a96',null,2,0,'-'],['Twin Tines','A small second blade below.','#5a4a3a','#7f8a8a',null,3,0,'-'],['Saw Edge','Toothed inner edge.','#4a3a2a','#96969c',null,4,0,'-']],
 [['Moss Steel','Green steel, tiny barbs.','#3a2a1c','#a9b8a2','#c8e8c0',0,0,'-'],['Verdigris','Teal copper, long blade.','#2e2a22','#6f9f94','#a8e8d8',1,1,'-'],['Hedge Cutter','Olive hook with banded haft.','#3a3320','#8d9a62','#d0e090',2,3,'-'],['Mantis','Twin green blades.','#2a3020','#7fa070','#b8f0a0',3,2,'-'],['Bramble','Saw edge, thorn haft.','#33281c','#9aa88a','#e0f0c0',4,0,'-']],
 [['Nightglass','Black blade, blue chain.','#1c1822','#2a2c3a','#9fb8dc',0,0,'-'],['Frostbite','Long pale-blue moon blade.','#1c2430','#3a4a60','#bfe4ff',1,1,'-'],['Hooked Gale','Hook blade, banded haft.','#1a1e2a','#2a3448','#8fd0ff',2,3,'-'],['Tidecaller','Twin blades, twisted haft.','#14202a','#243a48','#80e0f0',3,2,'-'],['Stormsaw','Saw edge, indigo glow.','#1a1a30','#2a2a48','#a8a8ff',4,0,'-']],
 [['Voidwhisper','Violet blade, skull at the socket.','#17121f','#221a30','#c3aee0',0,0,'skull'],['Plague Moon','Long blade, glaring eye-gem.','#1a1428','#2c1c3a','#e0a8ff',1,1,'gem'],['Crypt Hook','Hook blade, horn and skull.','#161020','#28183a','#b080ff',2,3,'hornskull'],['Wraith Twin','Twin blades, two skulls.','#1a1020','#301838','#ff80d0',3,2,'skulls'],['Bone Choir','Saw edge, eye-gem.','#140e1c','#241a34','#a0a0ff',4,0,'gem']],
 [['Reaper King','Gold edge, three skulls and a horn.','#120d10','#1a1216','#f0c870',0,0,'crown'],['Emberwake','Long hellfire blade, skull.','#1a0c0c','#2a1210','#ff7a3a',1,1,'skull'],['Moonreaver','White-gold hook, horn.','#14121a','#1e1c26','#fff2c8',2,3,'horn'],['Gravemother','Twin blades, red-gold crown.','#180c10','#2a1018','#ff5a4a',3,2,'crown'],['Soulsaw','Emerald saw edge, skulls.','#0e1612','#142018','#7fffa8',4,0,'skulls']]
];
export const SC_R = R, SC_V = V;
const OLC = "#0b0807";
export const names = V.map(r => r.map(x => x[0]));

// 2D space: haft runs x 0 -> 90 along y=50.5, blade rises toward y=0. 3D: Y up the haft, X toward the blade.
const K = 1.95 / 90, P = (x, y) => new THREE.Vector2((50.5 - y) * K, x * K);
const P3 = (x, y, z = 0) => { const p = P(x, y); return new THREE.Vector3(p.x, p.y, z); };
const sample = (segs, n = 14) => { const o = []; for (const s of segs) for (let i = 0; i < n; i++) o.push(bz(s, i / n)); const l = segs[segs.length - 1][3]; o.push([l[0], l[1]]); return o; };
function slab(parent, pts2d, mat, depth = .022, ow = .0065) { const s = new THREE.Shape(); pts2d.forEach(([x, y], i) => { const p = P(x, y); i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y); }); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: .006, bevelSize: .005, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, -depth / 2); return solid(parent, g, mat, ow); }
function skull(parent, x, y, rr, eye) { const k = new THREE.Group(); k.position.copy(P3(x, y)); parent.add(k); const h = solid(k, new THREE.SphereGeometry(rr * K, 12, 10), toon("#e6dfcc"), .005); h.scale.z = .8; const j = solid(k, new THREE.BoxGeometry(rr * K, rr * .5 * K, rr * .9 * K), toon("#e6dfcc"), .004); j.position.y = -rr * .75 * K; const em = flat(eye || "#222"); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(rr * .26 * K, 8, 6), em); e.position.set(sx * rr * .38 * K, .1 * rr * K, sz * rr * .72 * K); k.add(e); } return k; }
function chain(parent, pts, mat, glow) { const c = new THREE.CatmullRomCurve3(pts); const L = c.getLength(), n = Math.max(4, Math.round(L / .045)); const lg = new THREE.TorusGeometry(.016, .005, 5, 10);
  for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPoint(t), tg = c.getTangent(t); const m = new THREE.Mesh(lg, mat); m.position.copy(p); m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), tg); if (i % 2) m.rotateX(Math.PI / 2); parent.add(m); }
  if (glow) { const t = new THREE.Mesh(new THREE.TubeGeometry(c, 30, .016, 6), flat(glow, .28, true)); parent.add(t); } }

export function makeScythe(r, v) {
  r = Math.max(0, Math.min(4, r | 0)); v = Math.max(0, Math.min(4, v | 0));
  const RR = R[r], [name, , wood, blade, edge, sh, hs, orn] = V[r][v], S = SH[sh], th = RR.th, cx = 80, cy = 25;
  const g = new THREE.Group(), fx = [], Wd = toon(wood), Bm = toon(blade, edge && RR.glow ? edge : 0, RR.glow ? .08 : 0);
  // haft, butt and socket
  const hf = solid(g, new THREE.CylinderGeometry(2.6 * K, 3 * K, 90 * K, 10), Wd); hf.position.y = 45 * K;
  if (hs === 1) for (let x = 10; x < 76; x += 14) { const b = solid(g, new THREE.SphereGeometry(3.4 * K, 10, 8), toon("#d8d0b8"), .004); b.position.y = x * K; }
  if (hs === 2) { const dm = toon(new THREE.Color(wood).multiplyScalar(.5).getStyle()); for (let x = 6; x < 84; x += 6) { const t = new THREE.Mesh(new THREE.TorusGeometry(2.9 * K, .7 * K, 5, 12), dm); t.position.y = x * K; t.rotation.x = Math.PI / 2 + .5; g.add(t); } }
  if (hs === 3) for (let x = 14; x < 80; x += 16) { const b = solid(g, new THREE.CylinderGeometry(3.6 * K, 3.6 * K, 3.5 * K, 10), toon(RR.c), .004); b.position.y = (x + 1.75) * K; }
  for (let i = 0; i < RR.hth; i++) { const x = 34 + i * (46 / Math.max(1, RR.hth)), h = 3 + (i / RR.hth) * 5; const c = solid(g, new THREE.ConeGeometry(2.2 * K, (h + 2) * K, 6), Wd, .004); c.position.set(2.5 * K + (h / 2) * K * .7, x * K, 0); c.rotation.z = -1.2; }
  if (RR.hth >= 5) { const c = solid(g, new THREE.ConeGeometry(3 * K, 8 * K, 6), Wd, .004); c.position.y = -3.5 * K; c.rotation.z = Math.PI; }
  else if (RR.hth >= 1) { const b = solid(g, new THREE.SphereGeometry(3.4 * K, 10, 8), toon("#d8d0b8"), .004); b.position.y = 1 * K; }
  const so = solid(g, new THREE.CylinderGeometry(5.4 * K, 5.4 * K, 12 * K, 8), toon(RR.hth ? "#2a2530" : "#59616a")); so.position.y = 85 * K;
  // chains (rare+)
  if (RR.chain) { const cm = toon("#f4f0ff", edge, .5); chain(g, [P3(14, 51, .04), P3(30, 66, .05), P3(46, 70, .055), P3(66, 66, .05), P3(86, 51, .04)], cm, edge);
    if (RR.chain >= 2) { chain(g, [P3(8, 50, .05), P3(8, 56, .055), P3(8, 61, .055)], cm); const w = solid(g, new THREE.ConeGeometry(2.6 * K, 4 * K, 6), cm, .004); w.position.copy(P3(8, 63.5, .055)); w.rotation.z = -Math.PI / 2; }
    if (RR.chain >= 3) chain(g, [P3(86, 48, -.04), P3(98, 50, -.05), P3(102, 42, -.05), P3(100, 30, -.04)], cm, edge); }
  // twin blade below
  if (sh === 3) { const segs = [[[84, 52], [102, 54], [112, 64], [106, 78]], [[106, 78], [100, 68], [90, 62], [76, 58]]]; slab(g, sample(segs), Bm, .018); if (edge) g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sample([segs[1]]).map(([x, y]) => P3(x, y))), 20, .006, 5), flat(edge))); }
  // main blade with thorns
  const outer = sample(S.o), inner = sample(S.i); slab(g, [...outer, ...inner.slice(1, -1)], Bm);
  for (let i = 0; i < th; i++) { const u = .1 + .8 * (i + .5) / th, p = segAt(S.o, u), a = segAt(S.o, Math.max(0, u - .03)), b = segAt(S.o, Math.min(1, u + .03)); let dx = b[0] - a[0], dy = b[1] - a[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L; let nx = dy, ny = -dx; if ((p[0] - cx) * nx + (p[1] - cy) * ny < 0) { nx = -nx; ny = -ny; }
    const len = (th >= 8 ? 13 : th >= 4 ? 8 : 5) * (1 - .5 * u) + (i % 2) * 2; slab(g, [a, [p[0] + nx * len + dx * 4, p[1] + ny * len + dy * 4], b], Bm, .012, .005); }
  if (sh === 4) { const k = th ? 7 : 5; for (let i = 0; i < k; i++) { const u = .08 + .55 * (i + .5) / k, p = segAt(S.i, u), a = segAt(S.i, u - .04), b = segAt(S.i, u + .04); let dx = b[0] - a[0], dy = b[1] - a[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L; let nx = dy, ny = -dx; if ((p[0] - cx) * nx + (p[1] - cy) * ny > 0) { nx = -nx; ny = -ny; } slab(g, [a, [p[0] + nx * 4 - dx * 2, p[1] + ny * 4 - dy * 2], b], Bm, .012, .004); } }
  // glowing inner edge and aura
  if (edge) { const c = new THREE.CatmullRomCurve3(inner.map(([x, y]) => P3(x, y))); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 40, (th >= 11 ? 1.4 : .95) * K, 5), flat(edge))); }
  if (RR.glow && edge) { const s = new THREE.Shape(); [...outer, ...inner.slice(1, -1)].forEach(([x, y], i) => { const p = P(x, y); i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y); }); const lum = new THREE.Color(edge).getHSL({}).l; const au = new THREE.Mesh(new THREE.ShapeGeometry(s), flat(edge, (r >= 4 ? .3 : .18) * (lum > .8 ? .5 : 1), true)); const c0 = P(88, 22); au.geometry.translate(-c0.x, -c0.y, 0); au.position.set(c0.x, c0.y, 0); au.scale.setScalar(1.18); g.add(au); fx.push({ k: "aura", m: au, b: au.material.opacity }); }
  // ornaments
  const aura = edge, gemAt = (x, y) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(5 * K), flat(aura)); m.position.copy(P3(x, y)); m.scale.set(1, 1.3, .7); g.add(m); };
  const horn = () => slab(g, [[90, 24], [108, 12], [98, 32]], Bm, .03);
  if (orn === "skull") skull(g, 87, 38, 5.2, aura);
  if (orn === "skulls" || orn === "crown") { skull(g, 87, 38, 5.2, aura); skull(g, 95, 31, 3.3, aura); skull(g, 79, 36, 3.3, aura); }
  if (orn === "gem") gemAt(87, 39);
  if (orn === "horn") { horn(); gemAt(87, 39); }
  if (orn === "hornskull") { horn(); skull(g, 87, 38, 5.2, aura); }
  if (orn === "crown") horn();
  if (RR.glow && r >= 3) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: edge, transparent: true, opacity: r >= 4 ? .5 : .3, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.copy(P3(85, 30)); sp.scale.setScalar(r >= 4 ? .9 : .6); g.add(sp); fx.push({ k: "halo", m: sp, b: sp.material.opacity }); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { g, name, rar: r, look: v, update(t) { for (const f of fx) f.m.material.opacity = f.b * (.8 + .2 * Math.sin(t * (f.k === "aura" ? 2.4 : 3))); } };
}

// ---- 2D icon (same SVG as the 2D game)
function draw(r,v){const [vn,vd,wood,blade,edge,sh,hs,orn]=v;const S=SH[sh],th=r.th,aura=edge,s0=[];let s='';
 const cx=80,cy=25;
 if(r.glow)s+=`<path d="M${S.o[0][0][0]} ${S.o[0][0][1]}${cstr(S.o)}${cstr(S.i)}Z" fill="${aura}" opacity=".5" filter="url(#bl)"/>`;
 const lp=(d,w,col,op)=>`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-dasharray="2.600 1.600" opacity="${op}" stroke-linecap="round"/>`;
 if(r.chain){const D="M14 50Q46 84 86 50";s+=lp(D,4.500,aura,.45)+lp(D,2,'#f4f0ff',.95);
  if(r.chain>=2)s+=lp("M8 49v12",2,'#f4f0ff',.95)+`<path d="M8 61l-2.500 3.500h5z" fill="#f4f0ff"/>`;
  if(r.chain>=3)s+=lp("M86 48Q104 52 100 30",4.500,aura,.4)+lp("M86 48Q104 52 100 30",2,'#f4f0ff',.95);}
 // haft
 s+=`<path d="M0 47.500h90v6H0z" fill="${wood}" stroke="${OLC}" stroke-width="2" stroke-linejoin="round"/>`;
 if(hs===1)for(let x=10;x<76;x+=14)s+=`<ellipse cx="${x}" cy="50.500" rx="3" ry="3.600" fill="#d8d0b8" stroke="${OLC}" stroke-width="1.200"/>`;
 if(hs===2)for(let x=6;x<84;x+=6)s+=`<path d="M${x} 47.500l4 6" stroke="#000" stroke-width="1.300" opacity=".55"/>`;
 if(hs===3)for(let x=14;x<80;x+=16)s+=`<rect x="${x}" y="46.500" width="3.500" height="8" rx="1" fill="${r.c}" stroke="${OLC}" stroke-width="1"/>`;
 if(r.th===0)s+=`<path d="M20 49h1M44 49h1M62 49h1" stroke="#8a6a44" stroke-width="1"/>`;
 for(let i=0;i<r.hth;i++){const x=34+i*(46/Math.max(1,r.hth)),h=3+(i/r.hth)*5;s+=`<path d="M${x-3} 47.500L${x+2} ${47.500-h}L${x+4} 47.500Z" fill="${wood}" stroke="${OLC}" stroke-width="1.400" stroke-linejoin="round"/>`;}
 if(r.hth>=5)s+=`<path d="M0 46L-7 50.500 0 55z" fill="${wood}" stroke="${OLC}" stroke-width="1.400" stroke-linejoin="round"/>`;
 else if(r.hth>=1)s+=`<circle cx="2" cy="50.500" r="3.200" fill="#d8d0b8" stroke="${OLC}" stroke-width="1.400"/>`;
 s+=`<rect x="80" y="44" width="10" height="12" rx="2" fill="${r.hth?'#2a2530':'#59616a'}" stroke="${OLC}" stroke-width="1.800"/>`;
 // twin blade (below)
 if(sh===3)s+=`<path d="M84 52C102 54 112 64 106 78 100 68 90 62 76 58Z" fill="${blade}" stroke="${OLC}" stroke-width="2" stroke-linejoin="round"/>`+(edge?`<path d="M106 78C100 68 90 62 76 58" fill="none" stroke="${edge}" stroke-width="1.300" opacity=".9"/>`:'');
 // main blade
 const bp=`M${S.o[0][0][0]} ${S.o[0][0][1]}${cstr(S.o)}${cstr(S.i)}Z`;
 let thn='';for(let i=0;i<th;i++){const u=.1+.8*(i+.5)/th,p=segAt(S.o,u),a=segAt(S.o,Math.max(0,u-.03)),b=segAt(S.o,Math.min(1,u+.03));let dx=b[0]-a[0],dy=b[1]-a[1];const L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;let nx=dy,ny=-dx;if((p[0]-cx)*nx+(p[1]-cy)*ny<0){nx=-nx;ny=-ny}
  const len=(th>=8?13:th>=4?8:5)*(1-.5*u)+(i%2)*2;thn+=`<path d="M${a[0]} ${a[1]}L${p[0]+nx*len+dx*4} ${p[1]+ny*len+dy*4}L${b[0]} ${b[1]}Z" fill="${blade}" stroke="${OLC}" stroke-width="1.600" stroke-linejoin="round"/>`;}
 s+=`<path d="${bp}" fill="${blade}" stroke="${OLC}" stroke-width="2.400" stroke-linejoin="round"/>`+thn;
 // saw teeth on inner edge
 if(sh===4){const k=r.th?7:5;for(let i=0;i<k;i++){const u=.08+.55*(i+.5)/k,p=segAt(S.i,u),a=segAt(S.i,u-.04),b=segAt(S.i,u+.04);let dx=b[0]-a[0],dy=b[1]-a[1];const L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;let nx=dy,ny=-dx;if((p[0]-cx)*nx+(p[1]-cy)*ny>0){nx=-nx;ny=-ny}
  s+=`<path d="M${a[0]} ${a[1]}L${p[0]+nx*4-dx*2} ${p[1]+ny*4-dy*2}L${b[0]} ${b[1]}Z" fill="${blade}" stroke="${OLC}" stroke-width="1.300" stroke-linejoin="round"/>`;}}
 if(th>=4)for(let u=.1;u<.5;u+=.09){const p=segAt(S.o,u),a=segAt(S.o,u-.02),b=segAt(S.o,u+.02);let dx=b[0]-a[0],dy=b[1]-a[1];const L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;let nx=dy,ny=-dx;if((p[0]-cx)*nx+(p[1]-cy)*ny>0){nx=-nx;ny=-ny}s+=`<path d="M${p[0]} ${p[1]}l${nx*9} ${ny*9}" stroke="#000" stroke-width="1.300" opacity=".5"/>`;}
 if(edge){const e=S.i;s+=`<path d="M${e[0][0][0]} ${e[0][0][1]}${cstr(e)}" fill="none" stroke="${edge}" stroke-width="${th>=11?2.600:1.700}" opacity=".95" stroke-linecap="round"/>`;}
 const sk=(x,y,rr)=>`<ellipse cx="${x}" cy="${y}" rx="${rr}" ry="${rr*.9}" fill="#e6dfcc" stroke="${OLC}" stroke-width="1.400"/><rect x="${x-rr*.5}" y="${y+rr*.6}" width="${rr}" height="${rr*.5}" rx="1" fill="#e6dfcc" stroke="${OLC}" stroke-width="1.100"/><circle cx="${x-rr*.38}" cy="${y}" r="${rr*.26}" fill="${aura||'#222'}"/><circle cx="${x+rr*.38}" cy="${y}" r="${rr*.26}" fill="${aura||'#222'}"/>`;
 const horn=`<path d="M90 24L108 12 98 32z" fill="${blade}" stroke="${OLC}" stroke-width="1.600" stroke-linejoin="round"/>`;
 const gem=`<path d="M87 33l5 6-5 7-5-7z" fill="${aura}" stroke="${OLC}" stroke-width="1.500"/><path d="M85 38l2-3 2 3" stroke="#fff" stroke-width="1" opacity=".8" fill="none"/>`;
 if(orn==='skull')s+=sk(87,38,5.2);
 if(orn==='skulls')s+=sk(87,38,5.2)+sk(95,31,3.300)+sk(79,36,3.300);
 if(orn==='gem')s+=gem;
 if(orn==='horn')s+=horn+gem;
 if(orn==='hornskull')s+=horn+sk(87,38,5.2);
 if(orn==='crown')s+=horn+sk(87,38,5.2)+sk(95,31,3.300)+sk(79,36,3.300);
 return s;}


const iconCache = {};
export function scytheIcon(r, v) { r = Math.max(0, Math.min(4, r | 0)); v = Math.max(0, Math.min(4, v | 0)); const k = r * 5 + v; return iconCache[k] || (iconCache[k] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -2 134 84" width="268" height="168"><defs><filter id="bl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5"/></filter></defs>${draw(R[r], V[r][v])}</svg>`)); }
export const scytheLook = it => it && it.vis && it.vis.v != null ? Math.max(0, Math.min(4, it.vis.v | 0)) : (([...String(it && it.id || "")].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7) >>> 0) % 5);
