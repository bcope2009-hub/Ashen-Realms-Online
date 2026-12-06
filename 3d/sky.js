// Ashen Realms 3D: sky dome with sun, moon, stars and clouds, and a day and night cycle that drives the lights and fog.
import * as THREE from "./three.module.min.js";
export const DAY_SECONDS = 1200; // one full day is 20 real minutes, the same for every player (follows the wall clock)
const K = [ // time (0 = midnight, .25 = sunrise, .5 = noon, .75 = sunset), then colours and strengths
  { t: 0.00, zen: 0x050a1e, hor: 0x142040, sun: 0x000000, si: 0, hs: 0x3a4c8c, hg: 0x181a26, hi: .62, fog: 0x0e1730, ex: .95, cl: 0x2a3250 },
  { t: 0.20, zen: 0x141c4a, hor: 0x5a4468, sun: 0x000000, si: 0, hs: 0x5a5c9a, hg: 0x2a2630, hi: .75, fog: 0x3a3258, ex: .95, cl: 0x5a4a6a },
  { t: 0.27, zen: 0x3a5a9a, hor: 0xff9a5a, sun: 0xffb070, si: 1.3, hs: 0xc8a8a0, hg: 0x5a4a38, hi: 1.1, fog: 0xd89466, ex: 1.0, cl: 0xffb08a },
  { t: 0.36, zen: 0x3a78d0, hor: 0xa8cae8, sun: 0xfff0d4, si: 2.4, hs: 0xa6b8e0, hg: 0x5e5240, hi: 1.5, fog: 0xa4c0dc, ex: .98, cl: 0xffffff },
  { t: 0.50, zen: 0x2a6ed6, hor: 0xb4d4f0, sun: 0xffffff, si: 2.8, hs: 0xb0c8f0, hg: 0x6a5a40, hi: 1.7, fog: 0xb0d0ee, ex: .96, cl: 0xffffff },
  { t: 0.64, zen: 0x3a76cc, hor: 0xb8ccdc, sun: 0xffe8c0, si: 2.4, hs: 0xb0bce0, hg: 0x625240, hi: 1.5, fog: 0xb4c4d6, ex: .98, cl: 0xfff0e0 },
  { t: 0.73, zen: 0x4a4a9a, hor: 0xff7a40, sun: 0xff9050, si: 1.4, hs: 0xc89aa0, hg: 0x4a3a30, hi: 1.1, fog: 0xc86e4a, ex: 1.0, cl: 0xff9a70 },
  { t: 0.80, zen: 0x1a2252, hor: 0x7a3a5a, sun: 0x000000, si: 0, hs: 0x5a5a9a, hg: 0x2a2430, hi: .75, fog: 0x3e2c4a, ex: .95, cl: 0x6a4a70 },
  { t: 1.00, zen: 0x050a1e, hor: 0x142040, sun: 0x000000, si: 0, hs: 0x3a4c8c, hg: 0x181a26, hi: .62, fog: 0x0e1730, ex: .95, cl: 0x2a3250 }];
const C = h => new THREE.Color(h), mix = (a, b, f) => a + (b - a) * f;
function at(t) { let i = 0; while (i < K.length - 2 && t >= K[i + 1].t) i++; const a = K[i], b = K[i + 1], f0 = (t - a.t) / (b.t - a.t), f = f0 * f0 * (3 - 2 * f0), o = {};
  for (const k of ["zen", "hor", "sun", "hs", "hg", "fog", "cl"]) o[k] = C(a[k]).lerp(C(b[k]), f); for (const k of ["si", "hi", "ex"]) o[k] = mix(a[k], b[k], f); return o; }
const VS = `varying vec3 vP; void main(){ vP = position; vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`;
const FS = `varying vec3 vP; uniform vec3 uSun, uMoon, uZen, uHor, uFog, uCl; uniform float uNight, uTime, uSunI;
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*vn(p); p*=2.03; a*=.5; } return s; }
void main(){ vec3 d = normalize(vP); float h = d.y;
  vec3 col = mix(uHor, uZen, pow(clamp(h,0.,1.), .55)); col = mix(col, uFog, smoothstep(.12, -.02, h)); if (h < 0.) col = mix(uFog, uFog*.55, clamp(-h*3.,0.,1.));
  float sd = max(dot(d,uSun),0.); vec3 sunC = mix(vec3(1.,.75,.45), vec3(1.), smoothstep(0.,.5,uSun.y));
  col += sunC * (pow(sd,900.)*6. + pow(sd,40.)*.35 + pow(sd,6.)*.12) * step(.0,uSun.y+.08) * min(uSunI,1.5);
  float md = max(dot(d,uMoon),0.); col += vec3(.75,.82,1.) * (smoothstep(.9992,.9997,md)*1.4 + pow(md,60.)*.08) * uNight;
  if (h > 0.) { vec2 sp = d.xz/(h+.12)*5.; vec3 q = floor(d*210.); float s = h21(q.xz+q.y*7.1); float tw = .6+.4*sin(uTime*2.+s*40.); col += vec3(.9,.95,1.)*step(.9965,s)*tw*uNight*smoothstep(.02,.25,h);
    vec2 cp = d.xz/(h+.28)*1.35 + vec2(uTime*.012, uTime*.004); float c = fbm(cp); c = smoothstep(.5,.78,c) * smoothstep(0.,.2,h); float lit = .55 + .45*clamp(dot(vec3(0.,1.,0.), normalize(uSun+vec3(0.,.4,0.))),0.,1.);
    vec3 cc = uCl * (.7 + .5*lit) + sunC*pow(sd,5.)*.4*step(.0,uSun.y); col = mix(col, cc, c*.78); }
  gl_FragColor = vec4(col,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function createSky(D) {
  const { scene, sun, hemi, renderer, camera, fire } = D;
  const U = { uSun: { value: new THREE.Vector3(0, 1, 0) }, uMoon: { value: new THREE.Vector3(0, -1, 0) }, uZen: { value: C(0) }, uHor: { value: C(0) }, uFog: { value: C(0) }, uCl: { value: C(0xffffff) }, uNight: { value: 0 }, uTime: { value: 0 }, uSunI: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 24), mat); dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
  const q = new URLSearchParams(location.search); let manual = q.has("time") ? +q.get("time") : null, tsec = 0;
  const now = () => manual !== null ? manual : (Date.now() / 1000 % DAY_SECONDS) / DAY_SECONDS;
  const sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3(); let T = now();
  function hhmm(t) { const m = Math.floor(t * 1440), h = Math.floor(m / 60) % 24; return String(h).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
  function update(dt, P) { tsec += dt; T = now(); const a = (T - .25) * Math.PI * 2; sunDir.set(Math.cos(a) * .88, Math.sin(a), -.47 * Math.cos(a)).normalize(); moonDir.copy(sunDir).multiplyScalar(-1);
    const s = at(T), night = THREE.MathUtils.clamp(1 - (sunDir.y + .08) / .3, 0, 1);
    U.uSun.value.copy(sunDir); U.uMoon.value.copy(moonDir); U.uZen.value.copy(s.zen); U.uHor.value.copy(s.hor); U.uFog.value.copy(s.fog); U.uCl.value.copy(s.cl); U.uNight.value = night; U.uTime.value = tsec; U.uSunI.value = s.si / 2;
    dome.position.copy(camera.position);
    scene.fog.color.copy(s.fog); renderer.toneMappingExposure = s.ex;
    hemi.color.copy(s.hs); hemi.groundColor.copy(s.hg); hemi.intensity = s.hi;
    const useSun = sunDir.y > -.04, dir = useSun ? sunDir : moonDir; sun.color.copy(useSun ? s.sun : C(0x8aa0e0)); sun.intensity = useSun ? Math.max(.25, s.si) * THREE.MathUtils.smoothstep(sunDir.y, -.04, .12) + (useSun ? 0 : 0) : .55;
    if (!useSun) sun.intensity = .55 * THREE.MathUtils.smoothstep(moonDir.y, -.04, .2) + .12;
    const e = Math.max(.35, dir.y); sun.position.set(P.x + dir.x * 70, P.y + Math.max(8, dir.y * 70), P.z + dir.z * 70); sun.target.position.set(P.x, 0, P.z);
    if (fire) fire.intensity = 38 * (1 - .45 * (1 - night)); }
  return { update, setTime: v => { manual = v; }, auto: () => { manual = null; }, getTime: () => T, clock: () => hhmm(T), isNight: () => sunDir.y < -.02, dome };
}
