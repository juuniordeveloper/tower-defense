/* Son görüntü işleme: hafif parıltı, renk dengesi, vuruş ve ayaz tonu */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { U } from './kit.js';
import { POST } from '../config/theme.js';
export function createPost(renderer, scene, cam, Q) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Q.msaa }), comp = new EffectComposer(renderer, rt); comp.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), POST.bloom, .5, 1.2); comp.addPass(bloom);
  const fin = new ShaderPass(new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, uT: U.time, uHurt: { value: 0 }, uIce: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uT, uHurt, uIce; varying vec2 v; void main(){ vec3 c = texture2D(tDiffuse, v).rgb; vec2 q = v - 0.5; float vg = dot(q, q); c *= 1.0 - vg * 0.5; float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, ${POST.saturation.toFixed(2)}); c = mix(c, vec3(l) * vec3(0.65, 0.95, 1.25), uIce * 0.35); c += vec3(0.11, 0.008, 0.012) * uHurt * smoothstep(0.2, 0.5, vg); c *= 1.0 + (fract(sin(dot(v * 913.0 + uT, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.025; gl_FragColor = vec4(c, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); comp.addPass(fin); return { comp, bloom, fin };
}
