// Renderer, seamless infinity cove, white-product studio light rig and post chain (written fresh for this video).
import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";

export const W = 1080, H = 1920, SS = 1.5;    // supersampled: renders 1620x2880, shown at 1080x1920

export async function createStage(canvasEl, base = "") {
  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(SS); renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();

  // background must be a Texture: a Color/null background washes the post chain out
  { const c = document.createElement("canvas"); c.width = c.height = 4; const g = c.getContext("2d"); g.fillStyle = "#0b0c0e"; g.fillRect(0, 0, 4, 4);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }

  // reflections only: Poly Haven studio_small_09 (CC0) through PMREM; RoomEnvironment if the file is missing
  { const pm = new THREE.PMREMGenerator(renderer);
    try { const hdr = await new RGBELoader().loadAsync(base + "assets/hdri/studio_small_09_2k.hdr"); hdr.mapping = THREE.EquirectangularReflectionMapping; scene.environment = pm.fromEquirectangular(hdr).texture; hdr.dispose(); }
    catch (e) { scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; }
    scene.environmentIntensity = 0.3; scene.environmentRotation = new THREE.Euler(0, 2.0, 0); }

  // seamless infinity cove: flat floor -> 0.9 m radius curve -> wall, lathed all the way round
  { const prof = [new THREE.Vector2(0.001, 0)], R0 = 2.6, RC = 1.0;
    for (let i = 1; i <= 8; i++) prof.push(new THREE.Vector2(R0 * i / 8, 0));
    for (let i = 1; i <= 24; i++) { const a = i / 24 * Math.PI / 2; prof.push(new THREE.Vector2(R0 + RC * Math.sin(a), RC * (1 - Math.cos(a)))); }
    prof.push(new THREE.Vector2(R0 + RC, 4.5));
    const cove = new THREE.Mesh(new THREE.LatheGeometry(prof, 180), new THREE.MeshStandardMaterial({ color: 0x4a4d53, roughness: 0.9, metalness: 0, envMapIntensity: 0.25, side: THREE.DoubleSide }));
    cove.receiveShadow = true; scene.add(cove); }

  // white-product rig: ~1/3 of a dark-product rig, neutral white, no light near any flight path or the lens
  RectAreaLightUniformsLib.init();
  const L = {};
  L.key = new THREE.RectAreaLight(0xfffaf4, 7, 0.9, 0.6); L.key.position.set(0.9, 1.25, 1.5); L.key.lookAt(0, 0.25, 0); scene.add(L.key);
  L.rimL = new THREE.RectAreaLight(0xe6edff, 9, 0.18, 1.0); L.rimL.position.set(-1.1, 0.55, -0.7); L.rimL.lookAt(0, 0.25, 0); scene.add(L.rimL);
  L.rimR = new THREE.RectAreaLight(0xe6edff, 6, 0.18, 1.0); L.rimR.position.set(1.2, 0.6, -0.7); L.rimR.lookAt(0, 0.25, 0); scene.add(L.rimR);
  L.sun = new THREE.SpotLight(0xfffaf5, 3.6, 0, 0.42, 0.85, 2); L.sun.position.set(0.95, 1.7, 1.45); L.sun.target.position.set(0, 0.2, 0); scene.add(L.sun.target);
  L.sun.castShadow = true; L.sun.shadow.mapSize.set(4096, 4096); L.sun.shadow.camera.near = 0.8; L.sun.shadow.camera.far = 5; L.sun.shadow.bias = -0.0002; L.sun.shadow.normalBias = 0.0015; L.sun.shadow.radius = 4; scene.add(L.sun);
  L.hemi = new THREE.HemisphereLight(0xffffff, 0x15161a, 0.2); scene.add(L.hemi);
  L.fill = new THREE.RectAreaLight(0xfff6ee, 2.5, 0.6, 0.5); L.fill.position.set(1.4, 0.38, 0.8); L.fill.lookAt(0.1, 0.22, 0); scene.add(L.fill);
  L.inside = new THREE.RectAreaLight(0xfff4ea, 1.4, 0.6, 0.44); L.inside.position.set(0.0, 0.45, 1.0); L.inside.lookAt(-0.04, 0.27, -0.04); scene.add(L.inside);
  L.close = new THREE.RectAreaLight(0xfff6ec, 0, 0.44, 0.28); scene.add(L.close);    // close-up softbox: follows the camera, far behind the lens

  const camera = new THREE.PerspectiveCamera(30, W / H, 0.02, 30);

  // post: GTAO (moderate) -> bloom (emitters only) -> DOF -> tone map -> grade (S-curve, cool shadows/neutral highlights, +7 % sat, grain, vignette)
  const rt = new THREE.WebGLRenderTarget(W * SS, H * SS, { samples: 4, type: THREE.HalfFloatType });
  const composer = new EffectComposer(renderer, rt); composer.setPixelRatio(SS); composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, W * SS, H * SS); gtao.blendIntensity = 0.5;
  gtao.updateGtaoMaterial({ radius: 0.016, distanceExponent: 1.4, thickness: 1.5, scale: 1.0, samples: 16 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 16 });
  composer.addPass(gtao);
  const bloom = new UnrealBloomPass(new THREE.Vector2(W * SS, H * SS), 0.35, 0.3, 1.05); composer.addPass(bloom);
  const bokeh = new BokehPass(scene, camera, { focus: 2.0, aperture: 0.004, maxblur: 0.003 }); composer.addPass(bokeh);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uSeed: { value: 0 }, uLift: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uSeed; uniform float uLift; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uSeed) * 43758.5453); }
      void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = vUv - vec2(0.5, 0.46);
        float v = smoothstep(0.95, 0.25, length(d * vec2(1.0, 0.75)));
        float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
        c.rgb = mix(c.rgb, c.rgb * c.rgb * (3.0 - 2.0 * c.rgb), 0.22);
        c.rgb *= mix(vec3(0.975, 0.995, 1.035), vec3(1.012, 1.0, 0.99), smoothstep(0.08, 0.6, l));
        c.rgb = mix(vec3(dot(c.rgb, vec3(0.2126, 0.7152, 0.0722))), c.rgb, 1.07);
        c.rgb *= mix(0.8, 1.0, v); c.rgb += vec3(0.95, 0.85, 0.75) * uLift * (1.0 - length(d)) * 0.10;
        c.rgb += (h(vUv * 1600.0) - 0.5) * 0.014; gl_FragColor = c; }` });
  composer.addPass(grade);

  const target = new THREE.Vector3();
  // frame(camPos, lookAt): sets near plane, DOF and the close-up softbox for this camera, then renders
  function frame(cp, cl) {
    camera.position.set(...cp); target.set(...cl); camera.lookAt(target);
    const focus = camera.position.distanceTo(target);
    camera.near = Math.max(0.003, Math.min(0.02, focus * 0.03)); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    bokeh.uniforms.focus.value = focus; bokeh.uniforms.aperture.value = Math.min(0.006, 0.004 / focus); bokeh.uniforms.maxblur.value = 0.003;
    const close = Math.max(0, Math.min(1, (1.3 - focus) / 0.9)), d = camera.position.clone().sub(target).normalize();
    L.close.intensity = 2 * Math.max(close, Math.max(0, Math.min(1, -d.x * 1.5)));
    L.close.position.set(target.x + d.x * 0.7 + 0.1, target.y + 0.34, target.z + d.z * 0.7); L.close.lookAt(target);
    L.hemi.intensity = 0.18 + 0.1 * close; L.inside.intensity = 1.2 + 1.0 * close;
    composer.render();
  }
  return { THREE, renderer, scene, camera, composer, grade, bokeh, L, frame };
}
