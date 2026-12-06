// Swaying grass tufts and wildflowers, scattered by the GPU in a window that follows the camera.
import * as THREE from "./three.module.min.js";

export function createGrass(scene, o) {
  // o: { gradientMap, mapTex, vegTex, hTex, box:[minx,minz,sx,sz], ZB, S0, IC, I0, S, JC, GW, GH, fortR }
  const U = { uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uMap: { value: o.mapTex }, uVeg: { value: o.vegTex }, uH: { value: o.hTex }, uBox: { value: new THREE.Vector4(...o.box) } };
  const head = `
    uniform vec3 uCam; uniform float uTime; uniform sampler2D uMap, uVeg, uH; uniform vec4 uBox;
    varying vec3 vTuft;
    float hs(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
    vec2 w2uv(vec2 w){ float j = w.x / ${o.S.toFixed(1)} + ${o.JC.toFixed(2)}; float i = w.y < ${o.ZB.toFixed(3)} ? w.y / ${o.S0.toFixed(2)} + ${o.IC.toFixed(2)} : ${o.I0.toFixed(2)} + (w.y - ${o.ZB.toFixed(3)}) / ${o.S.toFixed(1)}; return vec2(j / ${o.GH.toFixed(1)}, i / ${o.GW.toFixed(1)}); }`;
  const mk = (kind, N, sp, geo, far, dens) => {
    const m = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: o.gradientMap, side: THREE.DoubleSide });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + head + "\nattribute float aPart;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
        float id = float(gl_InstanceID); float NN = ${N.toFixed(1)}; float SP = ${sp.toFixed(2)}; float WW = NN * SP;
        vec2 cp = vec2(mod(id, NN), floor(id / NN)) * SP;
        vec2 wp = cp + WW * floor((uCam.xz - cp) / WW + .5);
        vec2 cid = floor(wp / SP);
        float h1 = hs(cid), h2 = hs(cid + 17.3), h3 = hs(cid + 41.7), h4 = hs(cid + 7.1);
        wp += (vec2(h1, h2) - .5) * SP * .95;
        vec2 uvg = w2uv(wp);
        float veg = texture2D(uVeg, uvg).r;
        float keep = ${kind === "flower" ? "step(h3, veg * veg * veg * " + dens.toFixed(3) + ")" : "step(h3, veg * veg * " + dens.toFixed(3) + ")"};
        float fortk = smoothstep(${o.fortR.toFixed(1)}, ${(o.fortR + 4).toFixed(1)}, length(wp));
        float dd = length(wp - uCam.xz); float fade = 1. - smoothstep(${(far * .72).toFixed(1)}, ${far.toFixed(1)}, dd);
        float sc = keep * fortk * fade * (.65 + h1 * .85) * (veg > .55 ? 1. : .7);
        float gh = texture2D(uH, (wp - uBox.xy) / uBox.zw).r * 6. - 3.;
        float ca = cos(h4 * 6.2832), sa = sin(h4 * 6.2832);
        vec3 lp = transformed; lp.xz = vec2(lp.x * ca - lp.z * sa, lp.x * sa + lp.z * ca);
        float tip = clamp(transformed.y / ${kind === "flower" ? ".5" : "1.0"}, 0., 1.);
        lp.x += sin(uTime * 1.9 + wp.x * .35 + wp.y * .21) * .09 * tip * tip + sin(uTime * 3.1 + wp.y * .6) * .03 * tip;
        lp.z += cos(uTime * 1.5 + wp.y * .3 + wp.x * .17) * .07 * tip * tip;
        transformed = lp * sc + vec3(wp.x, gh - .02, wp.y);
        vec3 gc = texture2D(uMap, uvg).rgb;
        ${kind === "flower"
          ? `vec3 pal = h2 < .2 ? vec3(1., .95, .9) : h2 < .4 ? vec3(1., .82, .2) : h2 < .6 ? vec3(1., .42, .62) : h2 < .8 ? vec3(.5, .66, 1.) : vec3(1., .6, .2);
             vTuft = aPart > .5 ? pal : gc * vec3(.9, 1.15, .8);`
          : `vTuft = gc * (1.05 + .5 * h2 + .45 * tip) * vec3(1., 1.04, .9);`}
      `);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vTuft;").replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb = vTuft;");
    };
    const im = new THREE.InstancedMesh(geo, m, N * N); const id4 = new THREE.Matrix4(); for (let k = 0; k < N * N; k++) im.setMatrixAt(k, id4);
    im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; scene.add(im); return im;
  };
  // grass tuft: a fan of tapered blades
  const tuft = (() => { const pos = [], nor = [], part = []; let q = 5; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
    for (let b = 0; b < 9; b++) { const a = b / 9 * 6.28 + r(), off = .1 + r() * .16, hgt = .28 + r() * .34, w = .07 + r() * .04, lean = .08 + r() * .16, cx = Math.cos(a) * off, cz = Math.sin(a) * off, dx = -Math.sin(a), dz = Math.cos(a);
      pos.push(cx - dx * w, 0, cz - dz * w, cx + dx * w, 0, cz + dz * w, cx + Math.cos(a) * lean + dx * .005, hgt, cz + Math.sin(a) * lean + dz * .005); for (let k = 0; k < 3; k++) { nor.push(0, 1, 0); part.push(0); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("aPart", new THREE.Float32BufferAttribute(part, 1)); return g; })();
  const flower = (() => { const stem = new THREE.CylinderGeometry(.014, .02, .36, 4).translate(0, .18, 0), hd = new THREE.IcosahedronGeometry(.09, 0).scale(1, .55, 1).translate(0, .38, 0), lf = new THREE.ConeGeometry(.07, .16, 3).translate(.06, .1, 0).rotateZ(-.8);
    const parts = [[stem, 0], [lf, 0], [hd, 1]], pos = [], nor = [], part = [];
    for (const [g, p] of parts) { const gi = g.index ? g.toNonIndexed() : g, pa = gi.attributes.position, na = gi.attributes.normal; for (let i = 0; i < pa.count; i++) { pos.push(pa.getX(i), pa.getY(i), pa.getZ(i)); nor.push(na.getX(i), na.getY(i), na.getZ(i)); part.push(p); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("aPart", new THREE.Float32BufferAttribute(part, 1)); return g; })();
  const gr = mk("grass", 160, .8, tuft, 62, 1.0), fl = mk("flower", 70, 2.1, flower, 60, .55);
  return { update: (t, cam) => { U.uTime.value = t; U.uCam.value.copy(cam); }, meshes: [gr, fl] };
}
