// Post-processing: soft bloom, vignette and time-of-day colour grading on top of the toon scene.
import * as THREE from "./three.module.min.js";
import { EffectComposer } from "./fx/EffectComposer.js";
import { RenderPass } from "./fx/RenderPass.js";
import { UnrealBloomPass } from "./fx/UnrealBloomPass.js";
import { ShaderPass } from "./fx/ShaderPass.js";
import { OutputPass } from "./fx/OutputPass.js";

export function createFx(renderer, scene, camera) {
  const size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio();
  const rt = new THREE.WebGLRenderTarget(size.x * pr, size.y * pr, { type: THREE.HalfFloatType, samples: 4 });
  const comp = new EffectComposer(renderer, rt); comp.setPixelRatio(pr); comp.setSize(size.x, size.y);
  comp.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), .32, .7, .92); comp.addPass(bloom);
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uSat: { value: 1.12 }, uCon: { value: 1.08 }, uVig: { value: .32 }, uLift: { value: new THREE.Vector3(0, 0, 0) } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 uTint, uLift; uniform float uSat, uCon, uVig; varying vec2 vUv;
      void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 col = c.rgb * uTint + uLift;
        float l = dot(col, vec3(.2126, .7152, .0722)); col = mix(vec3(l), col, uSat);
        col = (col - .18) * uCon + .18; col = max(col, 0.);
        vec2 q = vUv - .5; float v = smoothstep(.85, .2, length(q * vec2(1.05, 1.)) ); col *= mix(1. - uVig, 1., v);
        gl_FragColor = vec4(col, c.a); }` });
  comp.addPass(grade); comp.addPass(new OutputPass());
  const tint = new THREE.Vector3(), lift = new THREE.Vector3();
  return {
    render: () => comp.render(),
    resize: (w, h) => { comp.setSize(w, h); },
    // T: time of day 0..1 (.5 noon), kind: weather, indoors: inside the inn
    update(T, kind, indoors) {
      const el = Math.sin((T - .25) * Math.PI * 2), warm = Math.exp(-Math.pow(el / .22, 2)), night = THREE.MathUtils.smoothstep(-el, .02, .3);
      tint.set(1 + .12 * warm - .12 * night, 1 - .02 * warm - .04 * night, 1 - .12 * warm + .1 * night); lift.set(-.005 * night, -.002 * night, .012 * night);
      let sat = 1.12 - (kind === "storm" ? .3 : kind === "rain" ? .18 : kind === "fog" ? .25 : kind === "ash" ? .2 : 0) - .1 * night, vig = .3 + .12 * night;
      if (indoors) { tint.set(1.08, 1.0, .9); lift.set(0, 0, 0); sat = 1.12; vig = .42; }
      const u = grade.uniforms; u.uTint.value.copy(tint); u.uLift.value.copy(lift); u.uSat.value = sat; u.uVig.value = vig; bloom.strength = indoors ? .4 : .3 + .1 * night;
    }
  };
}
