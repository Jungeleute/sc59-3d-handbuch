import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { T, GROUPS, STD, PLAN, GENERAL } from './data.js';
import { ASM, PARTS, buildBike, TAGS } from './model.js';
import { buildKit, KITS, TOOLS14, TROUBLE14, HESD14, TAGINFO, KIT_FOR } from './k14.js';
import { KITS2 } from './kits2.js';
import { KITS3 } from './kits3.js';
import { KITS4 } from './kits4.js';
import { CHAPTERS, JOBS, PLANJOB, preOut, preList } from './handbuch.js';
import { SPECS, ANCH, checkSpecs } from './geo.js';
import { warpX } from './detail.js';
import { SKIN, REPLACE, KEEP } from './skin.js';
import { makeStill } from './still.js';
const WARPED = new Set(['nose', 'sideL', 'sideR', 'ramair']);   // Front gestaucht (detail.js): Schraubenmarker mitführen

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TI = Object.fromEntries(T.map(r => [r[0], r]));
const AI = Object.fromEntries(ASM.map(a => [a.id, a]));
// view: 'ov' = ganzes Motorrad (zusammengefasste Netze), 'asm' = nur eine Baugruppe, 'part' = nur ein Einzelteil
const S = { sel: null, asm: null, hover: null, hoverT: null, view: 'ov', ex: 0, cur: 0, exOn: false, bolts: false, xray: false, ghost: true, hidden: new Set(), tab: 'hb', hlT: null, tf: 'all', tq: '' };
// Neu zeichnen nur bei Änderungen; Schattenkarte nur bei geänderter Sichtbarkeit oder Lage
let dirty = true;
const inv = (shadow = false) => { dirty = true; if (shadow) renderer.shadowMap.needsUpdate = true; };

// ---------- Szene ----------
const canvas = $('#c'), view = $('#view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
// Studiolicht mit Lichtwannen: zeichnet klare Glanzkanten auf dunkle Guss- und Rahmenteile (Innenleben, Werkbank)
const studioEnv = (() => {
  const s = new THREE.Scene(), lamp = (w, h, x, y, z, i, c = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 p; void main(){ float h = normalize(p).y; gl_FragColor = vec4(mix(vec3(.16,.165,.175), vec3(.62,.65,.7), smoothstep(-.25,.7,h)), 1.); }' })));
  lamp(9, 3, 0, 9, 0, 7); lamp(2.2, 7, 8, 3, 5, 6); lamp(2.2, 7, -8, 3, 5, 5); lamp(8, 1.6, 0, 3.4, 9, 6.5); lamp(8, 1.6, 0, 3.4, -9, 6.5); lamp(2.2, 7, 8, 3, -5, 5); lamp(3, 5, -9, 3, -3, 4.5); lamp(10, 0.8, 0, -1.5, 9, 1.6); lamp(10, 0.8, 0, -1.5, -9, 1.6);
  return new THREE.PMREMGenerator(renderer).fromScene(s, 0.02).texture;
})();
const camera = new THREE.PerspectiveCamera(34, 1, 0.02, 60);
camera.position.set(2.75, 1.5, 2.95);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.55, 0); controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.minDistance = 0.25; controls.maxDistance = 9; controls.autoRotateSpeed = 1.2;
const hemi = new THREE.HemisphereLight(0xdfe7f2, 0x22262c, 0.7); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(2.5, 4, 2);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004;
Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: 0.5, far: 10 });
scene.add(sun);
const rim = new THREE.DirectionalLight(0xffffff, 0.8); rim.position.set(-3, 2, -2); scene.add(rim);
const fillL = new THREE.DirectionalLight(0xe8eef8, 0.9); fillL.position.set(0.5, 1.2, -3.5); scene.add(fillL);
const fillF = new THREE.DirectionalLight(0xffffff, 0.6); fillF.position.set(3.5, 1.0, 0.4); scene.add(fillF);
const still = makeStill(renderer, scene, camera, { sun, hemi, soft: [rim, fillL, fillF] }); let stillAt = 0;
const floor = new THREE.Mesh(new THREE.CircleGeometry(4, 64), new THREE.ShadowMaterial({ opacity: 0.35 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const grid = new THREE.GridHelper(8, 40, 0xa9afb6, 0xc2c7cd); grid.material.transparent = true; grid.material.opacity = 0.5; grid.material.depthWrite = false; grid.position.y = 0.001; scene.add(grid);

const root = buildBike(scene);

// Außenhaut nach Referenzbild (skin.js): Verkleidungsteile ersetzen das bisherige Netz ganz, die übrigen Schalen liegen nur in der Gesamtansicht darüber
const keepSet = new Set(KEEP), replSet = new Set(REPLACE), skinRoot = new THREE.Group(); skinRoot.name = 'skin'; scene.add(skinRoot);
PARTS.forEach(p => {
  const list = SKIN[p.id]; p.skin = []; if (!list) return;
  if (replSet.has(p.id)) { p.g.clear(); list.forEach(m => { m.userData.solo = m.userData.skin = true; p.g.add(m); }); }
  else list.forEach(m => { m.material = cloneMat(m.material); m.userData.part = p; m.userData.e = m.material.emissive.clone(); m.userData.ei = m.material.emissiveIntensity; skinRoot.add(m); p.skin.push(m); });
});
function cloneMat(a) { const m = a.clone(); m.onBeforeCompile = a.onBeforeCompile; m.customProgramCacheKey = a.customProgramCacheKey; return m; }

// Materialien je Teil klonen, damit Hervorheben/Transparenz einzeln wirkt
const markers = [];
const COL = { aloc: 0xff2a44, loc: 0x2f86ff, unut: 0xf2b22a, oil: 0x4fb56f, ang: 0xa77bff, ct: 0xcfd3d8 };
const tagColor = row => { const t = TAGS(row).map(x => x[0]); for (const k of ['aloc', 'loc', 'unut', 'oil', 'ang']) if (t.includes(k)) return COL[k]; return 0xcfd3d8; };
const usedBy = {};
PARTS.forEach(p => {
  p.meshes = [];
  p.g.traverse(o => {
    if (!o.isMesh) return;
    o.material = cloneMat(o.material);
    if (!o.userData.skin && o.material.isMeshStandardMaterial) { o.material.envMap = studioEnv; o.material.envMapIntensity *= 0.95; }
    // leicht nach vorn versetzt: hervorgehobene Teile liegen in der Gesamtansicht sauber über dem zusammengefassten Netz
    o.material.polygonOffset = true; o.material.polygonOffsetFactor = -1; o.material.polygonOffsetUnits = -2;
    o.userData.part = p;
    o.userData.base = { o: o.material.opacity, t: o.material.transparent, e: o.material.emissive.clone(), ei: o.material.emissiveIntensity };
    p.meshes.push(o);
  });
  p.t.forEach(id => (usedBy[id] = usedBy[id] || []).push(p));
  p.markers = p.f.map(([tid, x, y, z]) => {
    const row = TI[tid]; if (!row) return null;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.006, 6), new THREE.MeshBasicMaterial({ color: tagColor(row), depthTest: false, transparent: true, opacity: 0.95 }));
    m.rotation.x = Math.PI / 2; m.position.set(WARPED.has(p.id) ? warpX(x) : x, y, z); m.renderOrder = 20; m.visible = false;
    const ringM = new THREE.Mesh(new THREE.RingGeometry(0.0095, 0.0135, 6), new THREE.MeshBasicMaterial({ color: 0x0b0d10, depthTest: false, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    ringM.rotation.x = -Math.PI / 2; ringM.renderOrder = 19; m.add(ringM);
    m.userData = { marker: true, part: p, tid };
    p.g.add(m); markers.push(m); return m;
  }).filter(Boolean);
});
const PI = Object.fromEntries(PARTS.map(p => [p.id, p]));
const ORDER = ASM.flatMap(a => PARTS.filter(p => p.a === a.id));   // Reihenfolge für ◀ ▶ in der Einzelteil-Ansicht

// ---------- Schnelle Gesamtansicht ----------
// Alle Teile einer Baugruppe mit gleichem Material werden zu einem Netz zusammengefasst (wenige Zeichenaufrufe statt ~2000).
// Die Einzelteile bleiben für Auswahl, Hervorheben, Explosion und Einzelansicht erhalten: in der Gesamtansicht liegen sie
// auf Ebene 1 (unsichtbar, aber anklickbar) und werden nur für das gewählte bzw. überfahrene Teil eingeblendet.
const matKey = (m, o, a) => [a, m.type, m.color?.getHexString(), m.emissive?.getHexString(), m.emissiveIntensity, m.roughness, m.metalness, m.opacity, m.transparent, m.side,
  m.map?.uuid, m.normalMap?.uuid, m.roughnessMap?.uuid, m.alphaMap?.uuid, m.clearcoat, m.clearcoatRoughness, m.sheen, m.sheenColor?.getHexString(), m.depthWrite, m.alphaTest,
  m.vertexColors, m.flatShading, m.envMapIntensity, m.transmission, m.wireframe, m.emissiveMap?.uuid, o.castShadow, o.receiveShadow].join('|');
const flatGeo = (o, uv) => {
  const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
  for (const k of Object.keys(g.attributes)) if (!(k === 'position' || k === 'normal' || (uv && k === 'uv'))) g.deleteAttribute(k);
  g.morphAttributes = {}; g.clearGroups();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (uv && !g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  const n = g.attributes.position.count;
  let idx = g.index ? Array.from(g.index.array) : Array.from({ length: n }, (_, i) => i);
  if (o.matrixWorld.determinant() < 0) for (let i = 0; i + 2 < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }   // gespiegelte Teile: Umlaufsinn erhalten
  g.setIndex(idx);
  for (const k of Object.keys(g.attributes)) { const at = g.attributes[k]; if (at.isInterleavedBufferAttribute || !(at.array instanceof Float32Array)) g.setAttribute(k, new THREE.Float32BufferAttribute(Float32Array.from({ length: at.count * at.itemSize }, (_, i) => at.getComponent ? at.getComponent(Math.floor(i / at.itemSize), i % at.itemSize) : at.array[i]), at.itemSize)); }
  return g;
};
const batchRoot = new THREE.Group(); batchRoot.name = 'batch'; scene.add(batchRoot);
const BATCH = {};
{
  root.updateMatrixWorld(true);
  const groups = new Map();
  PARTS.forEach(p => p.meshes.forEach(o => {
    if (o.userData.skin) return;
    const g = o.geometry, m = o.material;
    if (Array.isArray(m) || o.isInstancedMesh || o.isSkinnedMesh || !g.attributes.position || g.morphAttributes?.position || o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) { o.userData.solo = true; return; }
    const kp = keepSet.has(p.id), k = matKey(m, o, p.a) + kp; if (!groups.has(k)) groups.set(k, { a: p.a, m, o, kp, list: [] }); groups.get(k).list.push(o);
  }));
  for (const gr of groups.values()) {
    const uv = !!(gr.m.map || gr.m.normalMap || gr.m.roughnessMap || gr.m.alphaMap || gr.m.emissiveMap);
    let merged = null;
    try { merged = mergeGeometries(gr.list.map(o => flatGeo(o, uv)), false); } catch (e) { merged = null; }
    if (!merged) { gr.list.forEach(o => (o.userData.solo = true)); continue; }
    merged.computeBoundingSphere();
    const mat = gr.m.clone(); mat.polygonOffset = false; mat.emissive?.copy(gr.o.userData.base.e); mat.emissiveIntensity = gr.o.userData.base.ei; mat.opacity = gr.o.userData.base.o; mat.transparent = gr.o.userData.base.t;
    const b = new THREE.Mesh(merged, mat); b.castShadow = gr.o.castShadow; b.receiveShadow = gr.o.receiveShadow; b.matrixAutoUpdate = false;
    b.userData = { asm: gr.a, real: mat, cs: gr.o.castShadow, keep: gr.kp };
    batchRoot.add(b); (BATCH[gr.a] = BATCH[gr.a] || []).push(b);
  }
}
// Umrisse der Verkleidung für den blassen Hintergrund in der Einzelteil-Ansicht
PARTS.filter(p => replSet.has(p.id)).forEach(p => p.meshes.forEach(o => {
  const b = new THREE.Mesh(o.geometry, new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.6, side: THREE.DoubleSide })); o.updateWorldMatrix(true, false); b.matrix.copy(o.matrixWorld); b.matrixAutoUpdate = false;
  b.userData = { asm: p.a, real: b.material, cs: false, ghostOnly: true }; batchRoot.add(b); (BATCH[p.a] = BATCH[p.a] || []).push(b);
}));
const ghostOf = (b, op) => { const u = b.userData; if (!u.ghost) { u.ghost = u.real.clone(); u.ghost.transparent = true; u.ghost.depthWrite = false; } u.ghost.opacity = Math.min(u.real.opacity, op); return u.ghost; };

// ---------- Darstellung ----------
function applyVisual() {
  const V = S.view, kit = !!S.kit || !!S.job, ex = S.exOn, sp = S.sel && PI[S.sel];
  // Außenhaut nur, solange das Motorrad vollständig ist und kein innen liegendes Teil gewählt wurde
  const skin = S.skin = V === 'ov' && !kit && !ex && !S.xray && !S.hidden.size && (!sp || sp.skin.length > 0 || replSet.has(sp.id) || keepSet.has(sp.id));
  skinRoot.visible = skin;
  // Explosion: zusammengefasste Netze je Teil statt tausender Einzelnetze; nur das gewählte Teil zeigt seine Originale
  const fast = V === 'ov' && ex && !S.xray && !kit; if (fast && jobTodo.length) { buildJob(); positions(false); } if (!kit) { jobRoot.visible = fast; root.visible = !fast || S.bolts; }
  if (fast) { S.jSel = null; S.jHover = S.hover ? S.hover.id : null; Object.values(JP).forEach(q => { q.hl = q.p.id === S.sel; q.st = q.k = q.tk = 0; q.g.position.copy(q.p.g.position); q.g.visible = !S.hidden.has(q.p.a); }); jobVisual(); }
  batchRoot.visible = !kit && (V === 'ov' ? !ex : S.ghost);
  for (const [a, list] of Object.entries(BATCH)) list.forEach(b => {
    b.visible = V === 'ov' ? !b.userData.ghostOnly && !S.hidden.has(a) && (!skin || b.userData.keep) : !(V === 'asm' && a === S.asm);
    b.material = V === 'ov' && !S.xray ? b.userData.real : ghostOf(b, V === 'ov' ? 0.16 : 0.07);
    b.castShadow = V === 'ov' && !S.xray && b.userData.cs;
  });
  PARTS.forEach(p => {
    const hidA = S.hidden.has(p.a);
    const shown = V === 'part' ? p.id === S.sel : V === 'asm' ? p.a === S.asm : !hidA;
    p.g.visible = shown;
    const isSel = V !== 'part' && p.id === S.sel, isHov = V !== 'part' && S.hover === p;
    const cover = skin && !replSet.has(p.id) && !keepSet.has(p.id);   // von der Außenhaut verdeckt
    const orig = !cover && (V !== 'ov' || ex || isSel || isHov) && !fast;
    p.skin.forEach(m => { m.material.emissive.copy(m.userData.e); m.material.emissiveIntensity = m.userData.ei; if (isSel) { m.material.emissive.setHex(0xff2a3a); m.material.emissiveIntensity = 0.3; } else if (isHov) { m.material.emissive.setHex(0x4da3ff); m.material.emissiveIntensity = 0.22; } });
    const ghost = V === 'ov' && S.xray && !isSel;
    p.meshes.forEach(m => {
      const lay = orig || (m.userData.solo && !cover && !fast) ? 0 : 1; if (m.layers.mask !== 1 << lay) m.layers.set(lay);
      const b = m.userData.base, mt = m.material, tr = ghost || b.t;
      if (mt.transparent !== tr) { mt.transparent = tr; mt.needsUpdate = true; }
      mt.opacity = ghost ? Math.min(b.o, 0.16) : b.o; mt.depthWrite = !ghost;
      if (isSel) { mt.emissive.setHex(0xff2a3a); mt.emissiveIntensity = 0.45; }
      else if (isHov) { mt.emissive.setHex(0x4da3ff); mt.emissiveIntensity = 0.35; }
      else { mt.emissive.copy(b.e); mt.emissiveIntensity = b.ei; }
    });
    p.markers.forEach(m => { m.visible = S.bolts && shown; });
  });
  $('#legend').classList.toggle('show', S.bolts);
  ['#mAll', '#mAsm', '#mPart'].forEach((id, i) => $(id).classList.toggle('on', V === ['ov', 'asm', 'part'][i]));
  const pb = $('#partbar'); pb.hidden = kit || V !== 'part' || !S.sel;
  if (!pb.hidden) { const p = PI[S.sel], i = ORDER.indexOf(p); $('#pMeta').textContent = `Einzelteil ${i + 1} von ${ORDER.length} · ${AI[p.a].n}`; $('#pTitle').textContent = p.n; }
  inv(true);
}
function positions(shadow = true) {
  const e = S.cur;
  PARTS.forEach(p => {
    const a = AI[p.a].ex, own = S.view === 'ov' || (S.view === 'asm' && p.a === S.asm);
    const k = own ? e : 0, ka = S.view === 'ov' ? e : 0;
    p.g.position.set(p.ex[0] * k + a[0] * ka, p.ex[1] * k + a[1] * ka, p.ex[2] * k + a[2] * ka); if (JP?.[p.id] && !S.job) JP[p.id].g.position.copy(p.g.position);
  });
  inv(shadow);
}

// ---------- Kamera ----------
let tw = null;
function flyTo(target, pos, ms = 700) { tw = { t0: performance.now(), ms, ft: controls.target.clone(), fp: camera.position.clone(), tt: target, tp: pos }; }
const C0 = new THREE.Vector3(0, 0.55, 0);
const VIEWS = { iso: [2.75, 1.5, 2.95], right: [0, 0.62, 3.4], left: [0, 0.62, -3.4], front: [3.4, 0.75, 0.001], top: [0.01, 3.8, 0.01] };
const shownBox = () => { const box = new THREE.Box3(); PARTS.forEach(p => { if (p.g.visible) p.meshes.forEach(m => box.expandByObject(m)); }); return box; };
function setView(v) {
  const d = VIEWS[v];
  if (S.view !== 'ov') {   // Einzelteil/Baugruppe: Blickrichtung der Vorgabe, Abstand nach Teilgröße
    const box = shownBox(); if (box.isEmpty()) return;
    const c = box.getCenter(new THREE.Vector3()), r = Math.max(0.06, box.getSize(new THREE.Vector3()).length());
    const dir = new THREE.Vector3(d[0], d[1] - 0.55, d[2]).normalize();
    return flyTo(c, c.clone().addScaledVector(dir, r * 1.9 + 0.12));
  }
  const c = new THREE.Vector3(0, 0.55, 0); const k = (S.cur > 0.05 ? 1.75 : 0.86) * narrow(); flyTo(c, new THREE.Vector3(d[0] * k, (d[1] - 0.55) * k + 0.55, d[2] * k));
}
function focusPart(p, tight) {
  if (!p) return;
  const box = new THREE.Box3(); p.meshes.forEach(m => box.expandByObject(m));
  if (box.isEmpty()) return;
  const c = box.getCenter(new THREE.Vector3()), r = Math.max(tight ? 0.06 : 0.18, box.getSize(new THREE.Vector3()).length());
  const dir = camera.position.clone().sub(controls.target).normalize();
  flyTo(c, c.clone().addScaledVector(dir, tight ? r * 1.9 + 0.12 : r * 2.3 + 0.4));
}

// ---------- Auswahl und Ansichten ----------
function selectPart(id, tid) {
  const p = PI[id]; if (!p) return;
  S.sel = id; S.asm = p.a; S.hlT = tid || null;
  tab('part'); renderTree(); applyVisual();
}
function selectAsm(id) { S.sel = null; S.asm = id; S.hlT = null; tab('part'); renderTree(); applyVisual(); }
function clearSel() { S.sel = null; if (S.view === 'ov') S.asm = null; S.hlT = null; renderTree(); applyVisual(); if (S.tab === 'part') renderPane(); }
// Einzelteil-Ansicht: nur dieses Teil, Umriss des Motorrads optional im Hintergrund
function openPart(id, tid) {
  const p = PI[id]; if (!p) return; leave();
  S.view = 'part'; S.ex = S.cur = 0; $('#ex').value = 0; controls.minDistance = 0.05;
  positions(); selectPart(id, tid); focusPart(p, true);
}
function openAsm(id) {
  leave();
  S.view = 'asm'; S.ex = S.cur = 0; $('#ex').value = 0; controls.minDistance = 0.08; open.add(id); positions(); selectAsm(id); focusAsm(id);
}
function openOverview() {
  S.view = 'ov'; S.ex = S.cur = 0; $('#ex').value = 0; controls.minDistance = 0.25; positions(); applyVisual(); renderTree(); if (S.tab === 'part') renderPane(); setView('iso');
}
function stepPart(d) { const i = ORDER.indexOf(PI[S.sel]); const p = ORDER[(i + d + ORDER.length) % ORDER.length]; openPart(p.id); }

// ---------- Picking ----------
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); ray.layers.enableAll();   // auch Teile auf Ebene 1 (in der Gesamtansicht zusammengefasst) treffen
function pick(ev) {
  const r = canvas.getBoundingClientRect();
  ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  if (S.bolts) { const h = ray.intersectObjects(markers.filter(m => m.visible), false)[0]; if (h) return { marker: h.object }; }
  const hits = ray.intersectObjects(S.skin ? [root, skinRoot] : [root], true);
  for (const h of hits) {
    const o = h.object, p = o.userData.part; if (!p || o.userData.marker) continue;
    if (S.skin && o.parent !== skinRoot && !replSet.has(p.id) && !keepSet.has(p.id)) continue;
    let v = true, q = o; while (q && q !== root) { if (!q.visible) { v = false; break; } q = q.parent; } if (!v) continue;
    if (o.material.opacity < 0.2 || (S.view === 'ov' && S.xray && p.id !== S.sel)) continue;
    return { part: p };
  }
  return null;
}
let down = null, hoverQ = null;
canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; if (controls.autoRotate) { controls.autoRotate = false; $('#bSpin').classList.remove('on'); } });
canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return; down = null;
  if (S.kit) { const kp = kitPick(e); S.kSel = kp ? kp.id : null; kitVisual(); if (S.tab !== 'hb') tab('hb'); else renderPane(); if (kp) $('#pane').scrollTop = 0; return; }
  if (S.job) { const p = jobPick(e); S.jSel = p ? p.id : null; S.jHover = null; if (S.job === 'free') { if (p) { S.free.push(p.id); S.jSel = null; } freeState(); } else { jobVisual(); if (S.tab !== 'hb') tab('hb'); else renderPane(); } $('#pane').scrollTop = 0; return; }
  const h = pick(e);
  if (S.view === 'part') return;   // in der Einzelteil-Ansicht gibt es nur dieses eine Teil
  if (!h) return clearSel();
  if (h.marker) { selectPart(h.marker.userData.part.id, h.marker.userData.tid); pulse(h.marker); }
  else selectPart(h.part.id);
});
canvas.addEventListener('dblclick', e => { if (S.kit) { const kp = kitPick(e); if (kp) focusPart(kp); return; } if (S.job) return; const h = pick(e); if (h) { const p = h.part || h.marker.userData.part; if (S.view === 'part') focusPart(p, true); else openPart(p.id); } });
const tip = $('#tip');
canvas.addEventListener('pointermove', e => { hoverQ = e; });
canvas.addEventListener('pointerleave', () => { hoverQ = null; tip.style.display = 'none'; if (S.hover) { S.hover = null; applyVisual(); } });
function doHover() {
  const e = hoverQ; hoverQ = null; if (!e || e.buttons) return;
  if (S.kit) {
    const kp = kitPick(e), r = view.getBoundingClientRect();
    if (kp) { const tq = kp.t.map(id => TI[id]?.[5]).filter(Boolean); tip.innerHTML = `<b>${esc(kp.n)}</b>${tq.length ? `<span>${esc(tq[0])} N·m</span>` : ''}`; tip.style.display = 'block'; tip.style.left = Math.min(e.clientX - r.left + 14, r.width - 270) + 'px'; tip.style.top = (e.clientY - r.top + 14) + 'px'; canvas.style.cursor = 'pointer'; }
    else { tip.style.display = 'none'; canvas.style.cursor = ''; }
    const id = kp ? kp.id : null; if (S.kHover !== id) { S.kHover = id; kitVisual(); }
    return;
  }
  if (S.job) {
    const p = jobPick(e), r = view.getBoundingClientRect();
    if (p) { tip.innerHTML = `<b>${esc(p.n)}</b>${S.job === 'free' ? '<br><small>Klick baut das Teil ab</small>' : ''}`; tip.style.display = 'block'; tip.style.left = Math.min(e.clientX - r.left + 14, r.width - 270) + 'px'; tip.style.top = (e.clientY - r.top + 14) + 'px'; canvas.style.cursor = 'pointer'; } else { tip.style.display = 'none'; canvas.style.cursor = ''; }
    const id = p ? p.id : null; if (S.jHover !== id) { S.jHover = id; jobVisual(); } return;
  }
  const h = pick(e), r = view.getBoundingClientRect();
  let p = null, html = '';
  if (h?.marker) { const row = TI[h.marker.userData.tid]; p = h.marker.userData.part; html = `<b>${esc(row[2])}</b><span>${esc(row[5])} N·m</span>`; }
  else if (h?.part) { p = h.part; html = `<b>${esc(p.n)}</b><br><small>${esc(AI[p.a].n)}</small>`; }
  if (html) { tip.innerHTML = html; tip.style.display = 'block'; tip.style.left = Math.min(e.clientX - r.left + 14, r.width - 270) + 'px'; tip.style.top = (e.clientY - r.top + 14) + 'px'; canvas.style.cursor = 'pointer'; }
  else { tip.style.display = 'none'; canvas.style.cursor = ''; }
  if (S.hover !== p) { S.hover = p; applyVisual(); }
}
let pulses = [];
function pulse(m) { pulses.push({ m, t0: performance.now() }); }

// ---------- Steuerung ----------
$$('.tb [data-v]').forEach(b => b.onclick = () => setView(b.dataset.v));
const tog = (id, key, extra) => $(id).onclick = () => { S[key] = !S[key]; $(id).classList.toggle('on', S[key]); extra && extra(); applyVisual(); };
tog('#bBolts', 'bolts'); tog('#bXray', 'xray'); tog('#bGhost', 'ghost');
$('#bSpin').onclick = () => { controls.autoRotate = !controls.autoRotate; $('#bSpin').classList.toggle('on', controls.autoRotate); };
$('#bReset').onclick = () => { if (S.job === 'free') { S.free = []; return goJob(-1, true); } if (S.kit || S.job) return goStep(-1); S.ex = 0; $('#ex').value = 0; S.xray = S.bolts = false; ['#bXray', '#bBolts'].forEach(i => $(i).classList.remove('on')); S.hidden.clear(); S.sel = S.asm = null; openOverview(); };
$('#ex').oninput = e => { S.ex = e.target.value / 100; if (S.kit) { const k = KI[S.kit]; if (!k.wide) kitFit(k, true); if (S.step >= 0) { S.step = -1; k.P.forEach(p => (p.tk = 0)); kitVisual(); stepBar(); if (S.tab === 'hb') renderPane(); } } };
$('#mAll').onclick = () => openOverview();
$('#mAsm').onclick = () => openAsm(S.asm || 'vr');
$('#mPart').onclick = () => openPart(S.sel || (S.asm ? PARTS.find(p => p.a === S.asm).id : ORDER[0].id));
$('#pPrev').onclick = () => stepPart(-1);
$('#pNext').onclick = () => stepPart(1);
$('#pBack').onclick = () => openOverview();
document.addEventListener('keydown', e => { if (S.kit || S.job || S.view !== 'part' || e.target.closest('input')) return; if (e.key === 'ArrowRight') stepPart(1); if (e.key === 'ArrowLeft') stepPart(-1); if (e.key === 'Escape') openOverview(); });
function explodeAsm(id) { if (S.view !== 'asm' || S.asm !== id) openAsm(id); S.ex = 1; $('#ex').value = 100; focusAsm(id); }
function focusAsm(id) {
  const box = new THREE.Box3(); PARTS.filter(p => p.a === id).forEach(p => {
    const save = p.g.position.clone(); p.g.position.set(...p.ex.map(v => v * S.ex)); p.g.updateMatrixWorld(true);
    p.meshes.forEach(m => box.expandByObject(m)); p.g.position.copy(save); p.g.updateMatrixWorld(true);
  });
  if (box.isEmpty()) return; const c = box.getCenter(new THREE.Vector3()), r = Math.max(0.3, box.getSize(new THREE.Vector3()).length());
  const dir = camera.position.clone().sub(controls.target).normalize(); flyTo(c, c.clone().addScaledVector(dir, r * 1.6 + 0.45));
}

// ---------- Baum ----------
const open = new Set();
function renderTree() {
  $('#asmList').innerHTML = ASM.map(a => {
    const ps = PARTS.filter(p => p.a === a.id);
    return `<div class="asm ${open.has(a.id) || S.asm === a.id ? 'open' : ''} ${S.hidden.has(a.id) ? 'off' : ''} ${S.asm === a.id && !S.sel ? 'sel' : ''}" data-a="${a.id}">
      <div><button class="tw" data-tw="${a.id}" aria-label="Aufklappen">${open.has(a.id) || S.asm === a.id ? '▾' : '▸'}</button>
      <button class="nm" data-as="${a.id}"><span class="dot"></span>${esc(a.n)}</button>
      <button class="eye" data-eye="${a.id}" aria-label="Ein-/Ausblenden">${S.hidden.has(a.id) ? 'aus' : 'an'}</button></div>
      <ul>${ps.map(p => `<li><button data-p="${p.id}" class="${S.sel === p.id ? 'sel' : ''}">${esc(p.n)}</button></li>`).join('')}</ul></div>`;
  }).join('');
}
$('#asmList').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tw) { const id = b.dataset.tw; open.has(id) ? open.delete(id) : open.add(id); if (S.asm === id && open.has(id) === false) open.delete(id); renderTree(); }
  else if (b.dataset.as) openAsm(b.dataset.as);
  else if (b.dataset.eye) { const id = b.dataset.eye; S.hidden.has(id) ? S.hidden.delete(id) : S.hidden.add(id); renderTree(); applyVisual(); }
  else if (b.dataset.p) openPart(b.dataset.p);
});

// ---------- Infobereich ----------
function tab(t) { S.tab = t; $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); renderPane(); }
$$('.tabs button').forEach(b => b.onclick = () => tab(b.dataset.t));
const tagHtml = row => TAGS(row).map(([k, l]) => `<span class="b ${k}">${esc(l)}</span>`).join('');
function tqCard(row, hl) {
  const kg = row[6] ? `${esc(row[6])} kgf·m` : '';
  return `<div class="tq ${hl ? 'hl' : ''}" data-tid="${row[0]}"><div class="nm">${esc(row[2])}<small>${row[3]} × M${esc(row[4])} · WHB-Abschnitt ${GROUPS[row[1]][1]}</small></div>
    <div class="nmv">${row[5] === '–' ? '–' : esc(row[5]) + ' N·m'}<small>${kg}</small></div>
    <div class="tg">${tagHtml(row)}${row[7] && !TAGS(row).length || /Siehe|Verstemmen|fetten|Dichtmittel|Öl auf|Gewinde auf/.test(row[7]) ? `<span class="b">${esc(row[7])}</span>` : ''}</div></div>`;
}
const specTable = s => s.length ? `<table class="kv"><thead><tr><th>Gegenstand</th><th>Sollwert</th><th>Grenze</th></tr></thead><tbody>${s.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td class="n">${esc(r[2] || '')}</td></tr>`).join('')}</tbody></table>` : '';
function renderPart() {
  if (S.sel) {
    const p = PI[S.sel], a = AI[p.a];
    return `<div class="crumb"><button class="lnk" data-goasm="${a.id}">${esc(a.n)}</button> · WHB-Abschnitt ${esc(a.sec)}</div><h2>${esc(p.n)}</h2><p class="lead">${esc(p.d)}</p>
      <div class="chips">${S.view !== 'part' ? '<button data-act="single" class="on">Einzeln ansehen</button>' : '<button data-act="focus">Heranfahren</button>'}${S.view !== 'ov' ? '<button data-act="ov">Im Motorrad zeigen</button>' : ''}${S.view !== 'asm' ? '<button data-act="asmview">Baugruppe ansehen</button>' : ''}<button data-act="explode">Baugruppe zerlegen</button><button data-act="bolts">${S.bolts ? 'Schrauben ausblenden' : 'Schrauben zeigen'}</button></div>
      ${(js => js.length ? `<h3>Ausbau am Motorrad</h3><ol class="steps">${js.map(j => jobRow(j.id)).join('')}</ol>` : '')(Object.values(JOBS).filter(j => j.ch && j.steps.some(s => s.out.includes(p.id))))}
      ${KIT_FOR[p.id] ? `<h3>Weiter zerlegen</h3><div class="grid2">${KIT_FOR[p.id].map(k => kitCard(KI[k])).join('')}</div>` : ''}
      ${p.s.length ? '<h3>Technische Daten</h3>' + specTable(p.s) : ''}
      ${p.t.length ? `<h3>Anzugsmomente (${p.t.length})</h3>` + p.t.map(id => tqCard(TI[id], id === S.hlT)).join('') : '<p class="note">Für dieses Teil nennt das Handbuch keine eigenen Anzugsmomente – es gelten die Standardwerte (Tab „Drehmomente“).</p>'}
      ${p.notes.length ? '<h3>Hinweise</h3>' + p.notes.map(n => `<div class="note">${esc(n)}</div>`).join('') : ''}`;
  }
  if (S.asm) {
    const a = AI[S.asm], ps = PARTS.filter(p => p.a === a.id), ids = [...new Set(ps.flatMap(p => p.t))];
    return `<div class="crumb">Baugruppe · WHB-Abschnitt ${esc(a.sec)}</div><h2>${esc(a.n)}</h2><p class="lead">${esc(a.d)}</p>
      <div class="chips">${S.view !== 'asm' ? '<button data-act="asmview" class="on">Baugruppe einzeln ansehen</button>' : ''}<button data-act="explode">Explosionsansicht</button><button data-act="bolts">${S.bolts ? 'Schrauben ausblenden' : 'Schrauben zeigen'}</button></div>
      <h3>Teile (${ps.length})</h3><div class="chips">${ps.map(p => `<button data-gop="${p.id}">${esc(p.n)}</button>`).join('')}</div>
      <h3>Alle Anzugsmomente dieser Baugruppe (${ids.length})</h3>${ids.map(id => tqCard(TI[id])).join('')}`;
  }
  return `<div class="crumb">Übersicht</div><h2>CBR1000RR Fireblade (SC59)</h2>
    <p class="lead">Links eine Baugruppe oder ein Teil wählen: Es wird einzeln gezeigt, flüssig und mit allen Details; ◀ ▶ blättert durch alle Teile. Im ganzen Motorrad zeigt ein Klick auf ein Teil Sollwerte, Verschleißgrenzen und Anzugsmomente. Mit „Schrauben“ werden die Befestigungspunkte farbig nach Montagehinweis eingeblendet; der Regler „Explosion“ zieht das Motorrad auseinander.</p>
    <div class="grid2"><div class="stat"><b>999 cm³</b><span>Reihenvierzylinder, 12,3 : 1</span></div><div class="stat"><b>199 kg</b><span>Leergewicht</span></div><div class="stat"><b>1.410 mm</b><span>Radstand, Nachlauf 96,3 mm</span></div><div class="stat"><b>17,7 l</b><span>Tankinhalt</span></div></div>
    <h3>Symbole der Anzugsmomente</h3>
    <div class="note"><span class="b aloc">ALOC – neu</span> Selbstsichernde ALOC-Schraube: nach dem Lösen immer erneuern.</div>
    <div class="note"><span class="b loc">Gewindesicherung</span> Mittelfeste Gewindesicherung auftragen, sofern nichts anderes angegeben.</div>
    <div class="note"><span class="b unut">U-Mutter</span> Selbstsichernde Mutter.</div>
    <div class="note"><span class="b oil">Ölen</span> Gewinde und Sitzfläche mit Motoröl schmieren.</div>
    <div class="note"><span class="b ang">Drehwinkel</span> Drehmoment plus Drehwinkel – Verfahren auf der angegebenen Seite beachten.</div>
    <h3>Standard-Anzugsmomente</h3><p class="lead">Für alle nicht aufgeführten Schrauben und Muttern (Seite 1-13).</p>
    <table class="kv"><tbody>${STD.map(r => `<tr><td>${esc(r[0])}</td><td class="n">${esc(r[1])} N·m (kgf·m)</td></tr>`).join('')}</tbody></table>
    <p class="foot">Die Geometrie ist eine schematische Nachbildung zur Orientierung, kein CAD-Datensatz. Zahlen stammen aus dem Werkstatthandbuch (Abschnitt 1 und 4); vor der Arbeit am Fahrzeug immer die zugehörige Handbuchseite prüfen. Grundregeln: neue Dichtungen, O-Ringe und Sicherungsbleche verwenden; über Kreuz und in Stufen anziehen, große Durchmesser und innere Schrauben zuerst.</p>`;
}
function renderTorque() {
  const f = S.tf, q = S.tq.toLowerCase();
  const ok = r => (f === 'all' || (f === 'big' ? parseFloat(r[5].replace(',', '.')) >= 50 : TAGS(r).some(t => t[0] === f))) && (!q || (r[2] + ' ' + r[7]).toLowerCase().includes(q) || r[5].includes(q));
  const chips = [['all', 'Alle'], ['aloc', 'ALOC'], ['loc', 'Gewindesicherung'], ['unut', 'U-Mutter'], ['oil', 'Ölen/Fett'], ['ang', 'Drehwinkel'], ['big', '≥ 50 N·m']];
  let n = 0;
  const body = Object.entries(GROUPS).map(([g, [name, sec]]) => {
    const rows = T.filter(r => r[1] === g && ok(r)); n += rows.length; if (!rows.length) return '';
    return `<div class="grp"><span>${esc(name)}</span><span>Abschn. ${sec}</span></div><table class="kv stack"><thead><tr><th>Gegenstand</th><th>Anz.</th><th>Ø mm</th><th>N·m (kgf·m)</th><th>Hinweis</th></tr></thead><tbody>${rows.map(r => `<tr ${usedBy[r[0]] ? `class="go" data-gt="${r[0]}" style="cursor:pointer"` : ''}><td>${esc(r[2])}${usedBy[r[0]] ? ' <span class="b">im Modell</span>' : ''}</td><td class="n">${r[3]}</td><td class="n">${esc(r[4])}</td><td class="n"><b>${esc(r[5])}</b>${r[6] ? ` (${esc(r[6])})` : ''}</td><td>${tagHtml(r)}${r[7] && !TAGS(r).length ? esc(r[7]) : /Siehe/.test(r[7]) ? ' ' + esc(r[7].match(/Siehe Seite [\d-]+/)[0]) : ''}</td></tr>`).join('')}</tbody></table>`;
  }).join('');
  return `<h2>Anzugsmomente</h2><p class="lead">Alle ${T.length} Werte für Motor und Rahmen aus Seite 1-13 bis 1-17. Zeilen mit „im Modell“ springen zum Bauteil.</p>
    <input class="filt" id="tqf" type="search" placeholder="Filtern, z. B. „Achse“ oder „113“" value="${esc(S.tq)}">
    <div class="chips">${chips.map(([k, l]) => `<button data-tf="${k}" class="${f === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <p class="crumb">${n} Treffer</p>${body}`;
}
function renderPlan() {
  const km = [1, 6, 12, 18, 24, 30, 36];
  return `<h2>Wartungsplan</h2><p class="lead">Je nachdem, was zuerst eintritt: Kilometerstand × 1.000 oder Monate (Seite 4-4). Zeile anklicken startet die Arbeit am Modell oder zeigt das Bauteil.</p>
    <div class="scroll"><table class="kv plan"><thead><tr><th>Wartungspunkt</th>${km.map(k => `<th style="text-align:center">${k}</th>`).join('')}<th>Seite</th></tr></thead><tbody>
    ${PLAN.map(r => `<tr class="${PLANJOB[r[0]] || r[5] ? 'go' : ''}" ${PLANJOB[r[0]] ? `data-job="${PLANJOB[r[0]]}"` : `data-gop="${r[5]}"`}><td style="color:var(--ink)">${esc(r[0])}${r[1] ? ` <small style="color:var(--mute)">${r[1]}</small>` : ''}${r[2] ? ` <small style="color:var(--mute)">(${r[2]})</small>` : ''}</td>${Array.isArray(r[3]) ? r[3].map(c => `<td class="c ${c}">${c}</td>`).join('') : `<td colspan="7" style="text-align:center;color:var(--ink)">${esc(r[3])}</td>`}<td class="n">${r[4]}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="crumb" style="margin-top:8px">I: Inspizieren, reinigen, nachstellen, schmieren oder ersetzen nach Bedarf · A: Austauschen · S: Schmieren · R: Reinigen · E: Einstellen</p>
    <div class="note">* Von einer Fachwerkstatt auszuführen, sofern Werkzeug, Unterlagen und Qualifikation fehlen. ** Aus Sicherheitsgründen ausschließlich von einer autorisierten Werkstatt.</div>
    <div class="note">Hinweis 1: Bei höherer Kilometerleistung verkürzen sich die Abstände. Hinweis 2: In feuchten oder staubigen Gebieten öfter warten. Hinweis 3: Austausch alle 2 Jahre oder beim angegebenen Kilometerstand – maßgeblich ist der frühere Zeitpunkt.</div>`;
}
function renderData() {
  const quick = [['2,8 / 3,0 / 3,7 l', 'Motoröl: Wechsel / mit Filter / zerlegt', 'sump'], ['3,0 + 0,34 l', 'Kühlmittel Motor+Kühler / Behälter', 'rad'], ['517 cm³', 'Gabelöl je Holm, Stand 93 mm', 'forkR'], ['250 / 290 kPa', 'Reifendruck vorn / hinten', 'tireF'], ['25–35 mm', 'Kettendurchhang', 'chain'], ['0,16 / 0,30 mm', 'Ventilspiel EIN / AUS', 'head'], ['1.200 min⁻¹', 'Leerlauf ± 100', 'tb'], ['0,80–0,90 mm', 'Zündkerze IMR9E-9HES', 'plugs']];
  return `<h2>Technische Daten</h2><h3>Füllmengen & Einstellwerte</h3><div class="grid2">${quick.map(q => `<button class="stat" data-gop="${q[2]}" style="text-align:left;border:0;cursor:pointer"><b>${q[0]}</b><span>${q[1]}</span></button>`).join('')}</div>
    ${GENERAL.map(([g, rows]) => `<h3>${esc(g)}</h3><table class="kv"><tbody>${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table>`).join('')}`;
}
function renderPane() {
  const pane = $('#pane');
  pane.innerHTML = { part: renderPart, torque: renderTorque, plan: renderPlan, data: renderData, hb: renderHB }[S.tab]();
  if (S.tab === 'part') { const h = pane.querySelector('.tq.hl'); if (h) h.scrollIntoView({ block: 'center' }); else pane.scrollTop = 0; }
  const f = $('#tqf'); if (f) f.oninput = () => { S.tq = f.value; const pos = f.selectionStart; renderPane(); const g = $('#tqf'); g.focus(); g.setSelectionRange(pos, pos); };
}
$('#pane').addEventListener('click', e => {
  const b = e.target.closest('[data-act],[data-gop],[data-goasm],[data-tf],[data-gt],.tq'); if (!b) return;
  if (b.dataset.act === 'focus') focusPart(PI[S.sel], S.view === 'part');
  else if (b.dataset.act === 'single') openPart(S.sel);
  else if (b.dataset.act === 'ov') openOverview();
  else if (b.dataset.act === 'asmview') openAsm(S.asm);
  else if (b.dataset.act === 'explode') explodeAsm(S.asm);
  else if (b.dataset.act === 'bolts') { S.bolts = !S.bolts; $('#bBolts').classList.toggle('on', S.bolts); applyVisual(); renderPane(); }
  else if (b.dataset.gop !== undefined) { if (b.dataset.gop) openPart(b.dataset.gop); }
  else if (b.dataset.goasm) openAsm(b.dataset.goasm);
  else if (b.dataset.tf) { S.tf = b.dataset.tf; renderPane(); }
  else if (b.dataset.gt) showTorque(b.dataset.gt);
  else if (b.classList.contains('tq')) showTorque(b.dataset.tid);
});
function showTorque(tid) {
  const p = (usedBy[tid] || [])[0]; if (!p || S.kit || S.job) return;
  S.bolts = true; $('#bBolts').classList.add('on');
  openPart(p.id, tid);
  p.markers.filter(m => m.userData.tid === tid).forEach(pulse);
}

// ---------- Suche ----------
const q = $('#q'), hits = $('#hits');
q.oninput = () => {
  const s = q.value.trim().toLowerCase(); if (s.length < 2) { hits.style.display = 'none'; return; }
  const ps = PARTS.filter(p => (p.n + ' ' + p.d).toLowerCase().includes(s)).slice(0, 6);
  const ts = T.filter(r => r[2].toLowerCase().includes(s)).slice(0, 8);
  const js = Object.values(JOBS).filter(j => j.n.toLowerCase().includes(s)).slice(0, 5), cs = CHAPTERS.filter(c => c.n.toLowerCase().includes(s)).slice(0, 3);
  const ks = KITL.flatMap(k => [...(k.n.toLowerCase().includes(s) ? [[k, null, k.n]] : []), ...k.parts.filter(p => p[1].toLowerCase().includes(s)).map(p => [k, p[0], p[1]])]).slice(0, 8);
  hits.innerHTML = cs.map(c => `<button data-hc="${c.no}">${c.no} ${esc(c.n)}<small>Handbuch-Abschnitt</small></button>`).join('') + js.map(j => `<button data-hj="${j.id}">${esc(j.n)}<small>Arbeit am Motorrad · Seite ${esc(j.pages)}</small></button>`).join('') + ps.map(p => `<button data-hp="${p.id}">${esc(p.n)}<small>${esc(AI[p.a].n)}</small></button>`).join('') + ks.map(([k, p, n]) => `<button data-hk="${k.id}" data-kp="${p || ''}">${esc(n)}<small>Werkbank · ${esc(k.n)}</small></button>`).join('') +
    ts.map(r => `<button data-ht="${r[0]}">${esc(r[2])}<small>${esc(r[5])} N·m · ${esc(GROUPS[r[1]][0])}</small></button>`).join('') || '<button disabled>Keine Treffer</button>';
  hits.style.display = 'block';
};
q.onkeydown = e => { if (e.key === 'Enter') hits.querySelector('button:not([disabled])')?.click(); if (e.key === 'Escape') hits.style.display = 'none'; };
hits.onclick = e => {
  const b = e.target.closest('button'); if (!b) return; hits.style.display = 'none';
  if (b.dataset.hp) openPart(b.dataset.hp);
  else if (b.dataset.hj) enterJob(b.dataset.hj);
  else if (b.dataset.hk) enterKit(b.dataset.hk, b.dataset.kp);
  else if (b.dataset.hc) { const back = S.kit || S.job; leave(); if (back) { setView('iso'); applyVisual(); } S.ch = +b.dataset.hc; tab('hb'); $('#pane').scrollTop = 0; }
  else if (b.dataset.ht) { if (usedBy[b.dataset.ht]) showTorque(b.dataset.ht); else { S.tq = TI[b.dataset.ht][2]; S.tf = 'all'; tab('torque'); } }
};
document.addEventListener('click', e => { if (!e.target.closest('.search')) hits.style.display = 'none'; });

// ---------- Wartungshandbuch: Werkbank, Arbeiten am Motorrad, Kapitel ----------
const KITL = [...KITS, ...KITS2, ...KITS3, ...KITS4].sort((a, b) => a.ch - b.ch);
const KI = Object.fromEntries(KITL.map(k => [k.id, k])), CI = Object.fromEntries(CHAPTERS.map(c => [c.no, c]));
CI[14].trouble = TROUBLE14; CI[14].tools = TOOLS14;
Object.assign(S, { kit: null, step: -1, kSel: null, kHover: null, ch: null, job: null, jstep: -1, jSel: null, jHover: null, free: [] });
const kit = () => KI[S.kit], narrow = () => Math.max(1, 1.2 / camera.aspect);
// Boden, Schattenbereich und Lichtmitte an den gezeigten Umfang anpassen
function stage(y, c, R) {
  floor.position.y = y; grid.position.y = y + 0.001;
  const s = sun.shadow.camera; s.left = s.bottom = -R; s.right = s.top = R; s.updateProjectionMatrix(); sun.target.position.copy(c); sun.target.updateMatrixWorld(); still.center(c); inv(true);
}
const stageBike = () => stage(0, new THREE.Vector3(), 2.2);
function leave() { if (S.kit) exitKit(true); if (S.job) exitJob(true); }

function kitFit(k, wide) {
  const all = new THREE.Box3(), rest = new THREE.Box3();
  k.P.forEach(p => { const sv = p.g.position.clone(); p.g.position.set(...p.ex); p.g.updateMatrixWorld(true); p.meshes.forEach(m => all.expandByObject(m)); p.g.position.set(0, 0, 0); p.g.updateMatrixWorld(true); p.meshes.forEach(m => rest.expandByObject(m)); p.g.position.copy(sv); p.g.updateMatrixWorld(true); });
  all.union(rest); k.wide = wide;
  const V3 = () => new THREE.Vector3(), a = all.getCenter(V3()), r = all.getSize(V3()).length(); stage(all.min.y - Math.max(0.012, r * 0.025), a, Math.max(0.12, r * 0.72));
  const box = wide ? all : rest, c = box.getCenter(V3()), sz = box.getSize(V3()), q = sz.length(), d = new THREE.Vector3(...k.dir).normalize();
  c.y += sz.y * 0.06; flyTo(c, c.clone().addScaledVector(d, Math.max(q * (wide ? 1.05 : 1.5), sz.y * 1.55) * narrow() + 0.08), 900);
}
function enterKit(id, sel) {
  if (S.job) exitJob(true); const k = KI[id]; if (!k) return; if (S.kit && S.kit !== id) KI[S.kit].g.visible = false; buildKit(k, scene, studioEnv);
  S.kit = id; S.ch = k.ch; S.step = -1; S.kSel = sel || null; S.kHover = null;
  root.visible = false; batchRoot.visible = false; skinRoot.visible = false; $('#partbar').hidden = true; k.g.visible = true; k.P.forEach(p => { p.tk = p.k = 0; p.g.position.set(0, 0, 0); });
  controls.autoRotate = false; $('#bSpin').classList.remove('on'); controls.minDistance = 0.04;
  S.ex = S.cur = 0; $('#ex').value = 0; view.classList.add('wb'); $('#stepbar').hidden = false;
  kitFit(k, false); kitVisual(); stepBar(); tab('hb'); $('#pane').scrollTop = 0; inv(true);
}
function exitKit(quiet) {
  kit().g.visible = false; S.kit = null; S.kSel = null; root.visible = true; S.view = 'ov'; controls.minDistance = 0.25; stageBike();
  view.classList.remove('wb'); $('#stepbar').hidden = true; S.ex = S.cur = 0; $('#ex').value = 0; if (quiet === true) return; setView('iso'); applyVisual(); renderPane();
}
function goStep(i) {
  if (S.job) return goJob(i); const k = kit(); if (!k) return;
  S.step = Math.max(-1, Math.min(k.steps.length - 1, i));
  const st = k.steps[S.step], off = !st ? [] : st.off === 'all' ? k.P.map(p => p.id) : st.off;
  k.P.forEach(p => { p.tk = off.includes(p.id) ? 1 : 0; });
  S.ex = 0; $('#ex').value = 0; S.kSel = null; if (!st) kitFit(k, false); else if (!k.wide) kitFit(k, true);
  kitVisual(); stepBar(); if (S.tab === 'hb') renderPane(); else tab('hb');
  $('#pane').scrollTop = 0;
}
function stepBar() {
  const put = (m, t, a, b) => { $('#sMeta').textContent = m; $('#sTitle').textContent = t; $('#sPrev').disabled = a; $('#sNext').disabled = b; };
  if (S.job === 'free') return put(`Frei zerlegen · ${S.free.length} von ${PARTS.length} Teilen abgebaut`, S.free.length ? `Zuletzt abgebaut: ${PI[S.free.at(-1)].n}` : 'Ein Teil anklicken, um es abzubauen', !S.free.length, true);
  if (S.job) { const j = JOBS[S.job], L = tl(j), s = L[S.jstep]; return put(s ? `${s.grp || j.n} · ${s.ph} · Schritt ${S.jstep + 1}/${L.length} · Seite ${s.p}` : `${j.n} · Seite ${j.pages}`, s ? s.t : `Ausgangslage – ▶ startet Schritt 1 von ${L.length}`, S.jstep < 0, S.jstep >= L.length - 1); }
  const k = kit(); if (!k) return; const st = k.steps[S.step];
  put(st ? `${k.n} · ${st.ph} · Schritt ${S.step + 1}/${k.steps.length} · Seite ${st.p}` : `${k.n} · Werkbank · Seite ${k.pages}`, st ? st.t : `Zusammengebaut – ▶ startet Schritt 1 von ${k.steps.length}`, S.step < 0, S.step >= k.steps.length - 1);
}
function kitVisual() {
  const k = kit(); if (!k) return; const st = k.steps[S.step], hl = st && st.hl !== 'all' ? st.hl : [];
  k.P.forEach(p => {
    const isHl = hl.includes(p.id), isSel = S.kSel === p.id, isHov = S.kHover === p.id, dim = st && p.tk === 1 && !isHl && !isSel;
    p.meshes.forEach(m => {
      const b = m.userData.base, mt = m.material, tr = dim || b.t;
      if (mt.transparent !== tr) { mt.transparent = tr; mt.needsUpdate = true; }
      mt.opacity = dim ? Math.min(b.o, 0.22) : b.o; mt.depthWrite = !dim && !b.t; m.castShadow = !dim;
      if (isSel) { mt.emissive.setHex(0x4da3ff); mt.emissiveIntensity = 0.45; }
      else if (isHl) { mt.emissive.setHex(0xff2a3a); mt.emissiveIntensity = p.tk ? 0.16 : 0.34; }
      else if (isHov) { mt.emissive.setHex(0x4da3ff); mt.emissiveIntensity = 0.3; }
      else { mt.emissive.copy(b.e); mt.emissiveIntensity = b.ei; }
    });
  });
  inv(true);
}
const aim = ev => { const r = canvas.getBoundingClientRect(); ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, camera); };
function kitPick(ev) {
  const k = kit(); if (!k) return null; aim(ev);
  for (const h of ray.intersectObject(k.g, true)) { const p = h.object.userData.kp; if (p && h.object.material.opacity > 0.15) return p; }
  return null;
}
function kitStep(dt) {
  const k = kit(); if (!k) return; const f = 1 - Math.exp(-6 * dt);
  k.P.forEach(p => { const t = S.step < 0 && S.ex > 0 ? S.ex : p.tk; if (p.k !== t) { p.k += (t - p.k) * f; if (Math.abs(t - p.k) < 0.0008) p.k = t; p.g.position.set(p.ex[0] * p.k, p.ex[1] * p.k, p.ex[2] * p.k); inv(true); } });
}

// ---------- Arbeiten am Motorrad ----------
// Je Teil wenige zusammengefasste Netze, beim ersten Öffnen aufgebaut. st: 0 montiert, 1 wird gerade bewegt, 2 abgebaut
const jobRoot = new THREE.Group(); jobRoot.name = 'job'; jobRoot.visible = false; scene.add(jobRoot);
const SHELLS = new Set(['calFL', 'calFR', 'pegs']);
const seeThrough = new THREE.MeshBasicMaterial({ color: 0xff2a3a, transparent: true, opacity: 0.2, depthTest: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp });   // jeder Bildpunkt nur einmal, sonst decken Lagen zu
const copyMesh = (o, geo, m) => { if (!o.isInstancedMesh) return new THREE.Mesh(geo, m); const n = new THREE.InstancedMesh(geo, m, o.count); n.instanceMatrix = o.instanceMatrix; return n; };
// Glatte Oberflächen eines Teils werden ein einziges Netz: Farbe, Rauheit und Metallanteil stehen je Punkt statt je Material
const plain = m => m.isMeshStandardMaterial && !m.transparent && m.opacity === 1 && !m.clearcoat && !m.sheen && !m.transmission && !m.wireframe && !m.flatShading && !m.vertexColors && !m.map && !m.normalMap && !m.bumpMap && !m.roughnessMap && !m.metalnessMap && !m.alphaMap && !m.emissiveMap && !m.alphaTest && m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile;
const uber = side => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, side });
  m.onBeforeCompile = s => { s.vertexShader = 'attribute vec2 rm; varying vec2 vRM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM = rm;');
    s.fragmentShader = 'varying vec2 vRM;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;'); };
  m.customProgramCacheKey = () => 'uber'; return m; };
const UBER = [uber(THREE.FrontSide), uber(THREE.BackSide), uber(THREE.DoubleSide)];
const plainGeo = o => { const g = flatGeo(o, false), n = g.attributes.position.count, c = new Float32Array(n * 3), r = new Float32Array(n * 2), m = o.material; for (let i = 0; i < n; i++) { m.color.toArray(c, i * 3); r[i * 2] = m.roughness; r[i * 2 + 1] = m.metalness; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('rm', new THREE.BufferAttribute(r, 2)); return g; };
let JP = null; const jobMats = new Map();   // gleiche Oberflächen teilen sich ein Material, das spart die meiste Zeichenzeit
const jobTodo = [...PARTS];
function buildJob(ms = Infinity) {   // mit Zeitgrenze: häppchenweise im Leerlauf vorbereiten
  if (!jobTodo.length) return; const t0 = performance.now(); JP = JP || {}; PARTS.forEach(p => p.g.position.set(0, 0, 0)); root.updateMatrixWorld(true); skinRoot.updateMatrixWorld(true);
  while (jobTodo.length && performance.now() - t0 < ms) { const p = jobTodo.shift();
    const g = new THREE.Group(), jp = JP[p.id] = { p, g, k: 0, tk: 0, st: 0, meshes: [], box: new THREE.Box3(), vec: null, ov: null }; jobRoot.add(g);
    const put = (geo, o, matrix) => {
      const u = o.userData.base || { e: o.userData.e, ei: o.userData.ei, o: 1, t: false }, key = (o.userData.skin || p.skin.includes(o) ? 'S' + p.id + o.material.uuid : matKey(o.material, o, '')) + '|' + !!o.isInstancedMesh + '|' + !!geo.attributes.color + '|' + u.e.getHex() + '|' + u.ei + '|' + u.o + '|' + u.t; let m = jobMats.get(key);
      if (!m) { m = cloneMat(o.material); m.emissive?.copy(u.e); m.emissiveIntensity = u.ei; m.opacity = u.o; m.transparent = u.t; m.depthWrite = !u.t; m.polygonOffset = false; jobMats.set(key, m); }
      const n = copyMesh(o, geo, m); if (matrix) { n.matrix.copy(matrix); n.matrixAutoUpdate = false; } n.castShadow = o.castShadow; n.receiveShadow = o.receiveShadow; n.userData = { mat: m };
      g.add(n); jp.meshes.push(n); if (n.isInstancedMesh) n.computeBoundingBox(); else geo.computeBoundingBox(); jp.box.union((n.isInstancedMesh ? n : geo).boundingBox.clone().applyMatrix4(matrix || new THREE.Matrix4()));
    };
    const shell = SHELLS.has(p.id) ? p.skin : [];
    shell.forEach(o => put(o.geometry, o, o.matrixWorld));
    if (shell.length) continue;
    const groups = new Map(), flat = [[], [], []];
    p.meshes.forEach(o => { const u = o.userData.base; if (!o.userData.skin && !o.isInstancedMesh && !Array.isArray(o.material) && plain(o.material) && !(u.e.getHex() && u.ei)) return flat[o.material.side].push(o); if (o.userData.skin || o.isInstancedMesh || Array.isArray(o.material)) return put(o.geometry, o, o.matrixWorld); const k = matKey(o.material, o, ''); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); });
    flat.forEach((list, side) => { if (!list.length) return; const m = UBER[side], n = new THREE.Mesh(mergeGeometries(list.map(plainGeo), false), m); n.castShadow = n.receiveShadow = true; n.userData = { mat: m }; g.add(n); jp.meshes.push(n); n.geometry.computeBoundingBox(); jp.box.union(n.geometry.boundingBox); });
    for (const list of groups.values()) {
      const m = list[0].material, uv = !!(m.map || m.normalMap || m.roughnessMap || m.alphaMap || m.emissiveMap); let geo = null;
      try { geo = mergeGeometries(list.map(o => flatGeo(o, uv)), false); } catch (e) { geo = null; }
      if (geo) put(geo, list[0]); else list.forEach(o => put(o.geometry, o, o.matrixWorld));
    }
  }
}
async function warmUp() {   // Grafikprogramme und Texturen der Abläufe vorab laden, damit der erste Schritt nicht stockt
  try { await renderer.compileAsync(jobRoot, camera, scene); } catch (e) { return; }
  const tex = new Set(); jobMats.forEach(m => ['map', 'bumpMap', 'normalMap', 'roughnessMap', 'alphaMap', 'emissiveMap'].forEach(k => m[k]?.image && tex.add(m[k])));
  for (const t of tex) { await new Promise(r => setTimeout(r, 40)); renderer.initTexture(t); }
}
function prepare() { if (!jobTodo.length) return void warmUp(); if (!S.kit && !S.job && S.view === 'ov' && !S.cur && !S.ex && !tw) buildJob(8); setTimeout(prepare, 70); }
// Ausbau vorwärts, danach derselbe Weg rückwärts als Einbau
function tl(j) {
  if (j.tl) return j.tl; const names = s => { if (s.u) return s.u; const n = s.out.map(id => PI[id].n); return n.length > 3 ? n.slice(0, 2).join(', ') + ` und ${n.length - 2} weitere` : n.join(', '); };
  const a = j.steps.map(s => ({ ...s, ph: j.care ? 'Arbeit' : 'Ausbau', dir: 1 }));
  const b = j.steps.filter(s => s.out.length || s.eb).map(s => ({ ...s, ph: 'Einbau', dir: -1, t: s.out.length ? 'Einbauen: ' + names(s) : 'Montieren: ' + s.t, x: s.eb || 'In umgekehrter Reihenfolge des Ausbaus montieren.' })).reverse();
  return (j.tl = [...a, ...b]);
}
function wayOut(p, st) {
  if (st?.mv) return new THREE.Vector3(...st.mv); const a = AI[p.a].ex, v = new THREE.Vector3(p.ex[0] + a[0] * 0.55, p.ex[1] + a[1] * 0.55, p.ex[2] + a[2] * 0.55), l = v.length() || 1; if (l < 0.01) v.set(0, 1, 0);
  return v.multiplyScalar(Math.min(0.62, Math.max(0.2, l)) / l);
}
function enterJob(id, step = -1) {
  if (S.kit) exitKit(true); buildJob(); const j = JOBS[id];
  S.job = id; S.jSel = S.jHover = null; S.jstep = -1; S.free = []; if (j?.ch) S.ch = j.ch; S.view = 'ov'; S.sel = null; S.ex = S.cur = 0; S.exOn = false; $('#ex').value = 0; S.xray = S.bolts = false; ['#bXray', '#bBolts'].forEach(i => $(i).classList.remove('on')); positions(); applyVisual();
  root.visible = batchRoot.visible = skinRoot.visible = false; jobRoot.visible = true; $('#partbar').hidden = true; $('#stepbar').hidden = false; view.classList.add('jb'); controls.minDistance = 0.12; controls.autoRotate = false; $('#bSpin').classList.remove('on');
  Object.values(JP).forEach(q => { q.k = q.tk = q.st = 0; q.vec = null; }); goJob(step, true); renderTree();
}
function exitJob(quiet) {
  S.job = null; S.jSel = null; jobRoot.visible = false; root.visible = true; view.classList.remove('jb'); $('#stepbar').hidden = true; controls.minDistance = 0.25; positions(); if (quiet === true) return; setView('iso'); applyVisual(); renderPane();
}
function goJob(i, first) {
  if (S.job === 'free') { if (!first && i < 0 && S.free.length) S.free.pop(); return freeState(first); }
  const j = JOBS[S.job], L = tl(j); S.jstep = Math.max(-1, Math.min(L.length - 1, i)); const st = L[S.jstep], state = {}, way = {};
  preOut(j.id).forEach(id => (state[id] = 2));
  for (let n = 0; n <= S.jstep; n++) L[n].out.forEach(id => { state[id] = L[n].dir > 0 ? (n === S.jstep ? 1 : 2) : 0; way[id] = L[n]; });
  Object.values(JP).forEach(q => {
    const s = state[q.p.id] || 0; if (first && s === 2) q.k = 1; if (!q.vec || q.k < 0.02 || q.k > 0.98) q.vec = wayOut(q.p, way[q.p.id]); q.st = s; q.tk = s ? 1 : 0; q.hl = !!st && st.hl.includes(q.p.id);
  });
  S.jSel = null; jobVisual(); jobFit(st, j); stepBar(); if (S.tab === 'hb') renderPane(); else tab('hb'); $('#pane').scrollTop = 0;
}
function freeState(first) {
  Object.values(JP).forEach(q => { const off = S.free.includes(q.p.id); if (!q.vec) q.vec = wayOut(q.p); q.st = off ? 2 : 0; q.tk = off ? 1 : 0; q.hl = false; }); jobVisual(); stepBar(); if (first) setView('iso'); if (S.tab === 'hb') renderPane(); else tab('hb');
}
function jobVisual() {
  Object.values(JP).forEach(q => {
    const sel = S.jSel === q.p.id, hov = S.jHover === q.p.id;
    q.meshes.forEach(m => { const u = m.userData; if (!u.mat.emissive) return; if (!(sel || q.hl || hov)) { m.material = u.mat; return; }
      const t = m.material = u.own || (u.own = cloneMat(u.mat)); t.emissive.setHex(q.hl && !sel ? 0xff2a3a : 0x4da3ff); t.emissiveIntensity = sel ? 0.4 : q.hl ? (q.st ? 0.055 : 0.15) : 0.28; });
    const thr = q.hl && q.st === 0;   // verdeckte Teile schimmern durch
    if (thr && !q.ov) { q.ov = new THREE.Group(); q.meshes.forEach(m => { const n = copyMesh(m, m.geometry, seeThrough); n.matrix.copy(m.matrix); n.matrixAutoUpdate = false; n.renderOrder = 10; q.ov.add(n); }); q.g.add(q.ov); }
    if (q.ov) q.ov.visible = thr;
  });
  inv(true);
}
const LOOK = { R: [0, 0, 1], L: [0, 0, -1], F: [1, 0, 0], B: [-1, 0, 0], T: [0, 0.75, 0] };
function jobFit(st, j) {
  const v = st?.v || (st ? 'RF' : j.steps[0]?.v || 'RF'), d = new THREE.Vector3(0, 0.3, 0); [...v].forEach(c => d.add(new THREE.Vector3(...LOOK[c]))); if (v === 'R' || v === 'L') d.x += 0.28; if (v === 'F') d.z += 0.35; d.normalize();
  const c = new THREE.Vector3(0, 0.55, 0); if (!st) return flyTo(c, c.clone().addScaledVector(d, 3.9 * narrow()), 900);
  const box = new THREE.Box3(); st.hl.forEach(id => { const q = JP[id]; box.union(q.box); if (st.out.includes(id)) box.union(q.box.clone().translate(q.vec)); }); if (box.isEmpty()) return;
  box.getCenter(c); const r = box.getSize(new THREE.Vector3()).length(); let e = Math.min(3.9, Math.max(0.75, r * 1.35 + 0.35)), far = c.clone().addScaledVector(d, 2.2);
  if (e < 1.9) { root.updateMatrixWorld(); ray.set(far, d.clone().negate()); ray.far = 2.2; const h = ray.intersectObject(root, true).find(h => { const p = h.object.userData.part; return p && !h.object.userData.marker && JP[p.id].st !== 2; }); ray.far = Infinity; if (h && !st.hl.includes(h.object.userData.part.id)) e = 1.9; }   // verdecktes Teil: Abstand halten, damit man sieht, wo es sitzt
  flyTo(c, c.clone().addScaledVector(d, e * narrow()), 900);
}
function jobMove(dt) {
  if (!S.job) return; const f = 1 - Math.exp(-5.5 * dt); let act = false;
  Object.values(JP).forEach(q => {
    if (q.k !== q.tk) { q.k += (q.tk - q.k) * f; if (Math.abs(q.tk - q.k) < 0.004) q.k = q.tk; act = true; }
    const vis = !(q.st === 2 && q.k > 0.93); if (q.g.visible !== vis) { q.g.visible = vis; act = true; }
    if (q.vec) { q.g.position.copy(q.vec).multiplyScalar(q.k); q.p.g.position.copy(q.g.position); }   // Einzelteile laufen unsichtbar mit und dienen als Trefferfläche
  });
  if (act) inv(true);
}
function jobPick(ev) {
  aim(ev); for (const h of ray.intersectObject(root, true)) { const p = h.object.userData.part; if (p && !h.object.userData.marker && JP[p.id].g.visible) return p; }
  return null;
}
$('#sPrev').onclick = () => goStep(S.job === 'free' ? -1 : (S.job ? S.jstep : S.step) - 1);
$('#sNext').onclick = () => goStep((S.job ? S.jstep : S.step) + 1);
$('#sBack').onclick = () => (S.job ? exitJob() : exitKit());
document.addEventListener('keydown', e => { if (!(S.kit || S.job) || e.target.closest('input')) return; if (e.key === 'ArrowRight' && S.job !== 'free') $('#sNext').click(); if (e.key === 'ArrowLeft') $('#sPrev').click(); if (e.key === 'Escape') $('#sBack').click(); });

// ---------- Handbuchseiten ----------
const tqAny = x => typeof x === 'string' ? (TI[x] ? tqCard(TI[x]) : '') : `<div class="tq"><div class="nm">${esc(x[0])}<small>Arbeitsschritt</small></div><div class="nmv">${esc(x[1])}</div></div>`;
const kv2 = s => `<table class="kv"><tbody>${s.map(r => `<tr><td>${esc(r[0])}</td><td><b>${esc(r[1])}</b></td></tr>`).join('')}</tbody></table>`;
const tools = t => t.map(([n, c]) => `<div class="tool"><span>${esc(n)}</span><code>${esc(c)}</code></div>`).join('');
const ktags = p => p.tags.map(t => `<span class="b ${TAGINFO[t][1]}">${TAGINFO[t][0]}</span>`).join(' ');
const ul = l => `<ul class="ls">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
const fold = (t, body, n = '', op = false) => `<details class="fold"${op ? ' open' : ''}><summary>${esc(t)}${n !== '' ? `<span>${n}</span>` : ''}</summary>${body}</details>`;
const crumbs = (c, rest = '') => `<div class="crumb"><button class="lnk" data-hb="toc">Handbuch</button>${c ? ` › <button class="lnk" data-hb="${c.no}">${c.no} ${esc(c.n)}</button>` : ''}${rest}</div>`;
const jobRow = id => { const j = JOBS[id], n = tl(j); return `<li><button data-job="${id}"><span class="no">▸</span><span>${esc(j.n)}<small>${n.length} Schritte${j.pre.length ? ` · Vorarbeiten: ${j.pre.map(q => esc(JOBS[q].n)).join(', ')}` : ''}</small></span><span class="pg">S. ${esc(j.pages)}</span></button></li>`; };
const kitCard = k => `<button class="stat" data-kit="${k.id}"><b>${esc(k.n)}</b><span>${k.parts.length} Teile · ${k.steps.length} Schritte</span></button>`;
const nav2 = (i, n, start) => `<div class="nav2"><button data-kact="prev" ${i < 0 ? 'disabled' : ''}>◀ Zurück</button><button class="pri" data-kact="next" ${i >= n - 1 ? 'disabled' : ''}>${i < 0 ? start : 'Weiter ▶'}</button></div>`;
const stepList = (L, cur, zero) => { let ph = '', h = `<ol class="steps"><li><button data-st="-1" class="${cur === -1 ? 'cur' : ''}"><span class="no">0</span><span>${zero}</span><span></span></button></li>`; L.forEach((s, i) => { const g = s.grp ? `${s.ph}: ${s.grp}` : s.ph; if (g !== ph) { ph = g; h += `<li class="grp" style="margin:12px 0 2px"><span>${esc(ph)}</span><span></span></li>`; } h += `<li><button data-st="${i}" class="${i === cur ? 'cur' : i < cur ? 'done' : ''}"><span class="no">${i + 1}</span><span>${esc(s.t)}</span><span class="pg">${esc(s.p)}</span></button></li>`; }); return h + '</ol>'; };
function stepCard(s, i, n) {
  const later = s.dir === 1 && (s.out.length || s.eb) && s.tq.length;
  return `<div class="step"><div class="ph">${esc(s.ph)} · Schritt ${i + 1} von ${n} · Seite ${esc(s.p)}</div><h3>${esc(s.t)}</h3><p>${esc(s.x)}</p>${s.tq.length ? (later ? fold('Beim Einbau anziehen mit', s.tq.map(tqAny).join(''), s.tq.length) : s.tq.map(tqAny).join('')) : ''}${s.spec.length ? kv2(s.spec) : ''}${s.tools.length ? `<div style="margin-top:8px"><b style="font-size:13px">Spezialwerkzeug</b>${tools(s.tools)}</div>` : ''}</div>`;
}
const FOOT = '<p class="foot">Teile schematisch nachgebildet, Texte gekürzt. Abläufe und Werte stammen aus dem Werkstatthandbuch; vor der Arbeit immer die angegebene Handbuchseite prüfen.</p>';
function renderHB() {
  if (S.kit) return pageKit(); if (S.job === 'free') return pageFree(); if (S.job) return pageJob(); if (S.ch) return pageCh(CI[S.ch]); return pageToc();
}
function pageToc() {
  const jobs = Object.values(JOBS).filter(j => j.ch).length, parts = KITL.reduce((n, k) => n + k.parts.length, 0);
  return `<h2>Wartungshandbuch</h2><p class="lead">Aufgebaut wie das Werkstatthandbuch: ${CHAPTERS.length} Abschnitte mit ${jobs} Arbeiten am Motorrad und ${KITL.length} Werkbänken (${parts} Einzelteile). Jeder Schritt bewegt die Teile im Modell, erst Ausbau, dann Einbau mit Anzugsmoment.</p>
    <div class="big"><button data-job="all"><b>Komplett zerlegen</b><span>Schritt für Schritt bis zum nackten Rahmen</span></button><button data-job="free"><b>Frei zerlegen</b><span>Teil anklicken, Teil ist ab</span></button></div>
    <h3>Häufige Arbeiten</h3><div class="chips">${['oil', 'airfilter', 'plugs', 'chain', 'padsf', 'padsr', 'coolant', 'battery', 'fwheel', 'rwheel'].map(id => `<button data-job="${id}">${esc(JOBS[id].n)}</button>`).join('')}</div>
    <h3>Abschnitte</h3><ol class="steps toc">${CHAPTERS.map(c => { const k = KITL.filter(q => q.ch === c.no || c.kits.includes(q.id)).length, m = [c.jobs.length && `${c.jobs.length} ${c.jobs.length > 1 ? 'Arbeiten' : 'Arbeit'}`, k && `${k} ${k > 1 ? 'Werkbänke' : 'Werkbank'}`, (c.trouble.length || c.flow.length) && 'Fehlersuche'].filter(Boolean).join(' · '); return `<li><button data-hb="${c.no}"><span class="no">${c.no}</span><span>${esc(c.n)}${m ? `<small>${m}</small>` : ''}</span><span class="pg">${esc(c.p.split(' ')[0])}</span></button></li>`; }).join('')}</ol>${FOOT}`;
}
const CHP = { 5: ['sump', 'case'], 8: ['case', 'block', 'head', 'frameMain'], 9: ['head', 'vcover', 'plugs'], 10: ['clutch', 'case'], 11: ['alt'], 12: ['case', 'pinion'], 13: ['block', 'case'], 17: ['battery', 'alt'], 18: ['plugs', 'alt', 'clutch'], 19: ['starter', 'battery'], 20: ['dash', 'nose', 'tail', 'stand', 'bars'], 21: ['ytop', 'dash'], 22: ['battery', 'dash', 'abs'] };
function pageCh(c) {
  const ps = (CHP[c.no] || PARTS.filter(p => c.asm.includes(p.a)).map(p => p.id)).filter(id => PI[id]), ks = KITL.filter(k => k.ch === c.no || c.kits.includes(k.id)), rows = c.tg ? T.filter(r => r[1] === c.tg) : [], i = CHAPTERS.indexOf(c);
  let h = `${crumbs()}<div class="chno">Abschnitt ${c.no}</div><h2>${esc(c.n)}</h2><p class="lead">${esc(c.d)} <span class="pg">Seiten ${esc(c.p)}</span></p>`;
  if (c.no === 1) h += `<div class="chips"><button data-tab="data">Technische Daten</button><button data-tab="torque">Alle Anzugsmomente</button></div>`;
  if (c.no === 4) h += `<div class="chips"><button data-tab="plan" class="on">Wartungsplan öffnen</button></div>`;
  if (ps.length) h += `<h3>Systemanordnung</h3><div class="chips">${ps.map(id => `<button data-gop="${id}">${esc(PI[id].n)}</button>`).join('')}</div>`;
  if (c.jobs.length) h += `<h3>Arbeiten am Motorrad</h3><ol class="steps">${c.jobs.map(jobRow).join('')}</ol>`;
  if (ks.length) h += `<h3>Werkbank: Einzelteile zerlegen</h3><div class="grid2">${ks.map(kitCard).join('')}</div>`;
  if (c.notes.length || c.lim.length || rows.length) h += `<h3>Wartungsinformationen</h3>${c.notes.length ? ul(c.notes) : ''}${c.lim.length ? specTable(c.lim) : ''}${rows.length ? fold('Anzugsmomente', rows.map(r => tqCard(r)).join(''), rows.length) : ''}`;
  if (c.trouble.length || c.flow.length) { h += '<h3>Fehlersuche</h3>' + c.trouble.map(([t, l]) => fold(t, ul(l), l.length)).join(''); for (let n = 0; n < c.flow.length; n += 2) h += fold(c.flow[n].replace(/^([\d-]+): /, '') , `<p class="crumb">Seite ${esc(c.flow[n].split(':')[0])} · der Reihe nach prüfen</p><ol class="flow">${c.flow[n + 1].map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ol>`, c.flow[n + 1].length); }
  if (c.no === 14) h += `<h3>HESD-Diagnose</h3>` + fold('Funktionstest', `<div class="note">${esc(HESD14.pre)}</div>${ul(HESD14.test)}`, HESD14.test.length) + fold('Fehlercodes', `<table class="kv stack"><thead><tr><th>Code</th><th>Ursache</th><th>Symptom</th><th>Seite</th></tr></thead><tbody>${HESD14.dtc.map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`, HESD14.dtc.length) + fold('Linearmagnetventil prüfen (DTC 51-1)', ul(HESD14.check), HESD14.check.length);
  if (c.tools.length) h += `<h3>Spezialwerkzeuge</h3>${tools(c.tools)}`;
  const a = CHAPTERS[i - 1], b = CHAPTERS[i + 1];
  return h + `<div class="nav2" style="margin-top:22px"><button data-hb="${a ? a.no : 'toc'}">◀ ${a ? a.no : 'Inhalt'}</button><button data-hb="${b ? b.no : 'toc'}">${b ? b.no : 'Inhalt'} ▶</button></div>${FOOT}`;
}
function pageKit() {
  const k = kit(), st = k.steps[S.step], ids = [...new Set(k.P.flatMap(p => p.t))]; let h = `${crumbs(CI[k.ch])}<h2>${esc(k.n)}</h2>`;
  if (S.kSel) {
    const p = k.PI[S.kSel];
    h += `<div class="step" style="box-shadow:0 0 0 3px #4da3ff33"><div class="ph">Einzelteil</div><h3>${esc(p.n)}</h3>${p.tags.length ? `<p>${ktags(p)}</p>` : ''}${p.d ? `<p>${esc(p.d)}</p>` : ''}${p.s.length ? kv2(p.s) : ''}${p.t.map(tqAny).join('')}
      <div class="chips" style="margin-bottom:0"><button data-kact="unsel">Schließen</button>${k.steps.some(s => s.hl !== 'all' && s.hl.includes(p.id)) ? `<button data-kact="firststep" data-kp="${p.id}">Ersten Arbeitsschritt zeigen</button>` : ''}</div></div>`;
  }
  h += st ? stepCard(st, S.step, k.steps.length) : `<p class="lead">${esc(k.d)} ${k.P.length} Einzelteile, ${k.steps.length} Schritte, Seiten ${esc(k.pages)}. Teil anklicken zeigt seine Daten, der Regler „Explosion“ zieht alles auseinander.</p>`;
  h += nav2(S.step, k.steps.length, 'Schritt 1 starten') + '<h3>Arbeitsschritte</h3>' + stepList(k.steps, S.step, 'Zusammengebaut') + `<h3>Einzelteile (${k.P.length})</h3><div class="chips">${k.P.map(p => `<button data-kpart="${p.id}" class="${S.kSel === p.id ? 'on' : ''}">${esc(p.n)}</button>`).join('')}</div>`;
  const oth = KITL.filter(q => q.ch === k.ch && q !== k);
  return h + (ids.length ? `<h3>Anzugsmomente (${ids.length})</h3>${ids.map(tqAny).join('')}` : '') + (oth.length ? `<h3>Weitere Werkbänke</h3><div class="grid2">${oth.map(kitCard).join('')}</div>` : '') + FOOT;
}
function pageJob() {
  const j = JOBS[S.job], L = tl(j), st = L[S.jstep], ks = j.kit.map(id => KI[id]).filter(Boolean); let h = `${crumbs(CI[j.ch])}<h2>${esc(j.n)}</h2>`;
  if (S.jSel) h += selCard(S.jSel);
  if (st) h += stepCard(st, S.jstep, L.length);
  else { const pre = preList(j.id); h += `<p class="lead">${j.d ? esc(j.d) + ' ' : ''}${L.length} Schritte, Seiten ${esc(j.pages)}. Rot zeigt, worum es gerade geht; verdeckte Teile schimmern durch.</p>${pre.length ? `<div class="note">Vorher ausbauen (im Modell schon erledigt): ${pre.map(q => `<button class="lnk" data-job="${q}">${esc(JOBS[q].n)}</button>`).join(', ')}</div>` : ''}`; }
  h += nav2(S.jstep, L.length, 'Schritt 1 starten') + (ks.length ? `<h3>Weiter zerlegen auf der Werkbank</h3><div class="grid2">${ks.map(kitCard).join('')}</div>` : '') + '<h3>Ablauf</h3>' + stepList(L, S.jstep, 'Ausgangslage');
  return h + FOOT;
}
const selCard = id => { const p = PI[id]; return `<div class="step" style="box-shadow:0 0 0 3px #4da3ff33"><div class="ph">Bauteil</div><h3>${esc(p.n)}</h3><p>${esc(p.d)}</p><div class="chips" style="margin-bottom:0"><button data-gop="${id}">Einzeln ansehen</button>${(KIT_FOR[id] || []).map(k => `<button data-kit="${k}">Werkbank: ${esc(KI[k].n)}</button>`).join('')}</div></div>`; };
const PACK = [['Verkleidung', ['seat', 'belly', 'sideR', 'sideL', 'nose', 'fender', 'tail']], ['Tank und Airbox', ['tank', 'inj2', 'abtop', 'afilter', 'airbox', 'ramair']], ['Vorderrad', ['calFL', 'calFR', 'axleF', 'spacerF', 'discFL', 'discFR', 'rimF', 'tireF']], ['Hinterrad', ['axleR', 'calR', 'sprocket', 'discR', 'rimR', 'tireR']], ['Auspuff und Kühler', ['muffler', 'headers', 'rad', 'fans']]];
function pageFree() {
  return `${crumbs()}<h2>Frei zerlegen</h2><p class="lead">Klick auf ein Teil baut es ab. Darunter liegende Teile werden dadurch erreichbar.</p>${S.jSel ? selCard(S.jSel) : ''}
    <div class="chips">${PACK.map(([n], i) => `<button data-pack="${i}">${n} ab</button>`).join('')}</div>
    <div class="nav2"><button data-kact="prev" ${S.free.length ? '' : 'disabled'}>◀ Letztes zurück</button><button data-kact="freeall" ${S.free.length ? '' : 'disabled'}>Alles montieren</button></div>
    <h3>Abgebaut (${S.free.length} von ${PARTS.length})</h3>${S.free.length ? `<ol class="steps">${[...S.free].reverse().map(id => `<li><button data-back="${id}"><span class="no">↩</span><span>${esc(PI[id].n)}</span><span class="pg">montieren</span></button></li>`).join('')}</ol>` : '<p class="crumb">Noch nichts abgebaut.</p>'}`;
}
$('#pane').addEventListener('click', e => {
  const b = e.target.closest('[data-hb],[data-job],[data-kact],[data-st],[data-kpart],[data-kit],[data-pack],[data-back],[data-tab]'); if (!b) return; const d = b.dataset;
  if (d.hb) { const back = S.kit || S.job; leave(); S.ch = d.hb === 'toc' ? null : +d.hb; if (back) { setView('iso'); applyVisual(); } tab('hb'); $('#pane').scrollTop = 0; }
  else if (d.job) { enterJob(d.job); $('#pane').scrollTop = 0; }
  else if (d.kit) enterKit(d.kit);
  else if (d.tab) tab(d.tab);
  else if (d.st !== undefined) goStep(+d.st);
  else if (d.pack) { PACK[d.pack][1].forEach(id => { if (!S.free.includes(id)) S.free.push(id); }); S.jSel = null; freeState(); }
  else if (d.back) { S.free = S.free.filter(id => id !== d.back); freeState(); }
  else if (d.kpart) { S.kSel = d.kpart; kitVisual(); renderPane(); $('#pane').scrollTop = 0; }
  else if (d.kact === 'prev') $('#sPrev').click();
  else if (d.kact === 'next') $('#sNext').click();
  else if (d.kact === 'freeall') { S.free = []; S.jSel = null; freeState(); }
  else if (d.kact === 'unsel') { S.kSel = null; kitVisual(); renderPane(); }
  else if (d.kact === 'firststep') goStep(kit().steps.findIndex(s => s.hl !== 'all' && s.hl.includes(d.kp)));
});
// ---------- Schleife ----------
function resize() { const w = view.clientWidth, h = view.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); inv(); }
const ro = new ResizeObserver(resize); ro.observe(view);
let lastT = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.25, (now - lastT) / 1000 || 0.016); lastT = now;
  if (S.ex !== S.cur) { S.cur += (S.ex - S.cur) * (1 - Math.exp(-7 * dt)); if (Math.abs(S.ex - S.cur) < 0.003) S.cur = S.ex; positions(S.cur === S.ex); }   // zeitgesteuert, Schatten erst am Ende
  const exOn = S.cur > 0.002 || S.ex > 0; if (exOn !== S.exOn) { S.exOn = exOn; applyVisual(); }   // Explosion: Einzelteile statt zusammengefasster Netze
  if (tw) { inv(); let k = Math.min(1, (now - tw.t0) / tw.ms); k = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; controls.target.lerpVectors(tw.ft, tw.tt, k); camera.position.lerpVectors(tw.fp, tw.tp, k); if (k >= 1) tw = null; }
  pulses = pulses.filter(pu => { const t = (now - pu.t0) / 1400; const s = t < 1 ? 1 + Math.sin(t * Math.PI * 4) * 0.9 * (1 - t) : 1; pu.m.scale.setScalar(s); inv(); return t < 1; });
  kitStep(dt); jobMove(dt);
  if (hoverQ) doHover();
  if (controls.update()) dirty = true;
  if (dirty) { dirty = false; still.reset(); stillAt = now + 180; renderer.render(scene, camera); }
  else if (now > stillAt && !controls.autoRotate && !tw && !pulses.length) still.step();
}
renderTree(); renderPane(); applyVisual(); positions(); resize();
requestAnimationFrame(loop);
{ const ids = ASM.map(a => a.id), partOf = o => { let p = o; while (p && p.parent) { if (ids.includes(p.parent.name)) return p.name; p = p.parent; } return '?'; };
  PARTS.forEach(p => p.meshes.forEach(m => m.layers.set(0)));   // Maßkontrolle sieht alle Einzelteile
  window.__specCheck = checkSpecs(root, partOf); applyVisual(); console.info('SC59-Maßkontrolle gegen SPECS (mm):'); console.table(window.__specCheck); }
camera.position.sub(controls.target).multiplyScalar(0.86 * narrow()).add(controls.target); inv(true);
window.__ok = true; $('#load').remove(); setTimeout(prepare, 2500);
