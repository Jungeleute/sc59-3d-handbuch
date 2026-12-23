// Standbild-Veredelung: Sobald sich nichts mehr bewegt, werden mehrere Bilder mit leicht versetzter Kamera und wechselnder
// Lichtrichtung gemittelt (glatte Kanten, weiche Schatten, Abdunklung in Spalten). Jede Bewegung bricht sofort ab.
import * as THREE from 'three';

export function makeStill(renderer, scene, camera, { sun, hemi, soft = [] }) {
  const N = 28, SKY = 11;   // davon SKY Bilder mit Licht aus dem Himmelshalbraum
  const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true };
  const rtS = new THREE.WebGLRenderTarget(4, 4, { ...opt, samples: 2, stencilBuffer: true }), rtA = new THREE.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: false });
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(); qs.add(quad); quad.frustumCulled = false;
  const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const add = new THREE.ShaderMaterial({ uniforms: { t: { value: rtS.texture }, w: { value: 1 } }, vertexShader: vs, fragmentShader: 'uniform sampler2D t; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = vec4(min(texture2D(t, vUv), vec4(24.)) * w); }',
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, toneMapped: false });
  const out = new THREE.ShaderMaterial({ uniforms: { t: { value: rtA.texture }, k: { value: 1 } }, vertexShader: vs, depthTest: false, depthWrite: false, transparent: false,
    fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 vUv; void main(){ vec4 c = texture2D(t, vUv) * k; float a = clamp(c.a, 0., 1.); gl_FragColor = vec4(a > 0. ? c.rgb / a : vec3(0.), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb * a, a); }' });
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  const base = { sp: sun.position.clone(), si: sun.intensity, hi: hemi.intensity, so: soft.map(l => l.intensity) }, tmp = new THREE.Vector2(), side = new THREE.Vector3(), up = new THREE.Vector3();
  let n = 0, slow = 0, off = false; const D = base.sp.length();
  side.crossVectors(base.sp, new THREE.Vector3(0, 1, 0)).normalize(); up.crossVectors(side, base.sp).normalize();
  const ctr = new THREE.Vector3();   // Mittelpunkt des beleuchteten Bereichs (Werkbank)
  const restore = () => { sun.position.copy(base.sp).add(ctr); sun.intensity = base.si; hemi.intensity = base.hi; soft.forEach((l, i) => (l.intensity = base.so[i])); };
  const api = {
    get done() { return off || n >= N; }, get n() { return n; }, N,
    reset() { n = 0; }, center(c) { ctr.copy(c); restore(); n = 0; }, setOff(v) { off = v; n = 0; },
    step() {   // ein weiteres Bild rechnen und das Mittel anzeigen
      if (api.done) return false; const t0 = performance.now();
      renderer.getDrawingBufferSize(tmp); if (rtS.width !== tmp.x || rtS.height !== tmp.y) { rtS.setSize(tmp.x, tmp.y); rtA.setSize(tmp.x, tmp.y); }
      const i = n + 1, h2 = halton(i, 2), h3 = halton(i, 3), sky = Math.floor((n + 1) * SKY / N) > Math.floor(n * SKY / N);
      camera.setViewOffset(tmp.x, tmp.y, h2 - 0.5, h3 - 0.5, tmp.x, tmp.y);
      const hs = 0.42; hemi.intensity = base.hi * hs; soft.forEach((l, j) => (l.intensity = base.so[j] * 0.7));
      if (sky) { const a = Math.PI * 2 * h2, r = Math.sqrt(h3) * 0.97; sun.position.set(Math.cos(a) * r, Math.sqrt(1 - r * r) + 0.04, Math.sin(a) * r).multiplyScalar(D).add(ctr); sun.intensity = 2.1 * N / SKY * 0.42; }
      else { const a = Math.PI * 2 * h2, r = Math.sqrt(h3) * 0.45; sun.position.copy(base.sp).addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).add(ctr); sun.intensity = base.si * N / (N - SKY) * 0.9; }
      renderer.shadowMap.needsUpdate = true;
      const ca = renderer.getClearAlpha(), ac = renderer.autoClear; renderer.setRenderTarget(rtS); renderer.setClearAlpha(0); renderer.clear(); renderer.render(scene, camera);
      renderer.autoClear = false; renderer.setRenderTarget(rtA); if (n === 0) renderer.clear(); quad.material = add; add.uniforms.w.value = 1 / N; renderer.render(qs, cam);
      renderer.setRenderTarget(null); renderer.autoClear = ac; renderer.setClearAlpha(ca); camera.clearViewOffset(); restore(); n++;
      if (n >= N) { renderer.clear(); quad.material = out; out.uniforms.k.value = 1; renderer.render(qs, cam); renderer.shadowMap.needsUpdate = true; }
      const dt = performance.now() - t0; if (dt > 90 && ++slow > 5) off = true;   // schwache Grafik: Veredelung abschalten
      return true;
    }
  };
  return api;
}
