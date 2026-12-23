// Detailgeometrie der CBR1000RR (SC59) – Formen und Lackierung nach Fotos des Fahrzeugs (Perlweiß/Schwarz).
// Einheiten Meter; x = Fahrtrichtung, y = oben, z = rechts.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const DS = THREE.DoubleSide, TAU = Math.PI * 2;
import { ANCH, SPECS, liftBelow, lowestY } from "./geo.js";
const { RAKE, CYL } = ANCH;   // aus SPECS berechnet (geo.js)
const U = ANCH.U.clone(), NB = ANCH.NB.clone();
const FA = ANCH.FA.clone(), RA = ANCH.RA.clone(), PIV = ANCH.PIV.clone();
const fk = (t, off = 0, z = 0) => FA.clone().addScaledVector(U, t).addScaledVector(NB, off).setZ(z);
const crank = ANCH.crank.clone(), cyU = V(Math.sin(CYL), Math.cos(CYL)), cy = (t, z = 0) => crank.clone().addScaledVector(cyU, t).setZ(z);
const lerp = (a, b, t) => a + (b - a) * t;
// stückweise lineare, geglättete Tabelle [[x, y], …]
const tab = T => x => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { let t = (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); t = t * t * (3 - 2 * t); return lerp(T[i - 1][1], T[i][1], t); } return T[T.length - 1][1]; };

// ---------- Texturen ----------
function ctex(w, h, draw, rep, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
const PEARL = '#f2f1eb', INK = '#0c0d10';
const poly = (x, w, h, pts, col) => { x.fillStyle = col; x.beginPath(); pts.forEach(([u, v], i) => i ? x.lineTo(u * w, (1 - v) * h) : x.moveTo(u * w, (1 - v) * h)); x.closePath(); x.fill(); };
const smoothPoly = (x, w, h, pts, col) => { // geschlossene, weiche Kurve durch Punkte
  x.fillStyle = col; x.beginPath(); const P = pts.map(([u, v]) => [u * w, (1 - v) * h]), n = P.length;
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!i) x.moveTo(m[0], m[1]); else x.quadraticCurveTo(a[0], a[1], m[0], m[1]); }
  const a = P[0], b = P[1]; x.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); x.closePath(); x.fill();
};
const TX = {};
function textures() {
  if (TX.ok) return TX;
  TX.carbon = ctex(128, 128, (x, w, h) => { x.fillStyle = '#16171a'; x.fillRect(0, 0, w, h); const s = 16; for (let i = 0; i < w / s; i++) for (let j = 0; j < h / s; j++) { const g = x.createLinearGradient(i * s, j * s, i * s + s, j * s + s); const on = (i + j) % 2; g.addColorStop(0, on ? '#2b2d33' : '#0d0e10'); g.addColorStop(0.5, on ? '#4a4d55' : '#1f2125'); g.addColorStop(1, on ? '#24262b' : '#0b0c0e'); x.fillStyle = g; x.fillRect(i * s + 1, j * s + 1, s - 2, s - 2); } }, [10, 3]);
  TX.grill = ctex(128, 128, (x, w, h) => { x.fillStyle = '#060708'; x.fillRect(0, 0, w, h); x.strokeStyle = '#3a3d44'; x.lineWidth = 3; for (let i = -h; i < w + h; i += 12) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); x.beginPath(); x.moveTo(i, h); x.lineTo(i + h, 0); x.stroke(); } }, [6, 5]);
  TX.core = ctex(64, 64, (x, w, h) => { x.fillStyle = '#1b1d20'; x.fillRect(0, 0, w, h); x.fillStyle = '#3c4047'; for (let i = 0; i < w; i += 4) x.fillRect(i, 0, 1, h); x.fillStyle = '#101113'; for (let j = 0; j < h; j += 8) x.fillRect(0, j, w, 2); }, [14, 10]);
  TX.tread = ctex(1024, 128, (x, w, h) => { // Reifenprofil (u = Umfang, v = quer)
    x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#000'; x.lineCap = 'round';
    for (let i = 0; i < 40; i++) { const u = i / 40 * w; x.lineWidth = 5; x.beginPath(); x.moveTo(u, h * 0.2); x.quadraticCurveTo(u + 14, h * 0.32, u + 36, h * 0.44); x.stroke(); x.beginPath(); x.moveTo(u + 12, h * 0.8); x.quadraticCurveTo(u + 26, h * 0.68, u + 48, h * 0.57); x.stroke(); }
  }, null, false);
  TX.grip = ctex(64, 64, (x, w, h) => { x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, w, h); x.fillStyle = '#000'; for (let i = 0; i < w; i += 8) for (let j = 0; j < h; j += 8) x.fillRect(i + ((j / 8) % 2) * 4, j, 3, 3); }, [6, 2], false);
  // Tank: u = vorn→hinten, v = Winkel (0 rechts Mitte, .25 oben, .5 links, .75 unten)
  TX.tank = ctex(1024, 1024, (x, w, h) => {
    x.fillStyle = PEARL; x.fillRect(0, 0, w, h);
    const side = (pts, col) => [[0, 1], [0.5, -1]].forEach(([v0, dir]) => [-1, 0, 1].forEach(k => smoothPoly(x, w, h, pts.map(([u, d]) => [u, 1 - (v0 + dir * d + k)]), col)));
    side([[0.0, 0.3], [0.0, -0.09], [0.12, -0.07], [0.3, -0.03], [0.45, 0], [0.6, 0.02], [0.8, 0.04], [1.0, 0.05], [1.0, 0.3]], INK);   // unterer schwarzer Bereich bis zum Kniebereich
    side([[0.03, -0.035], [0.3, 0.03], [0.62, 0.075], [0.66, 0.06], [0.3, 0.01], [0.06, -0.05]], PEARL);                        // weißer Begleitstreifen
    side([[0.0, -0.2], [0.0, -0.14], [0.2, -0.11], [0.44, -0.075], [0.3, -0.1], [0.1, -0.15]], INK);                                      // oberer Pfeil
    // Tankpad (Fischgrät) oben hinten
    const v = 1 - 0.25; x.fillStyle = '#101113'; x.beginPath(); x.roundRect(0.6 * w, (v - 0.07) * h, 0.34 * w, 0.14 * h, 18); x.fill();
    x.strokeStyle = '#3d4047'; x.lineWidth = 6; for (let i = 0; i < 7; i++) { const u = (0.64 + i * 0.045) * w; x.beginPath(); x.moveTo(u, (v - 0.055) * h); x.lineTo(u + 22, v * h); x.lineTo(u, (v + 0.055) * h); x.stroke(); }
  });
  // Seitenverkleidung: u = hinten→vorn, v = unten→oben; transparent = Ausschnitt
  const sideTex = mirror => ctex(1024, 512, (x, w, h) => {
    x.fillStyle = PEARL; x.fillRect(0, 0, w, h);
    poly(x, w, h, [[-0.01, 1.01], [1.01, 1.01], [1.01, 0.66], [0.86, 0.7], [0.62, 0.76], [0.38, 0.8], [0.15, 0.82], [-0.01, 0.83]], INK);   // schwarze Oberverkleidung
    poly(x, w, h, [[1.01, 0.56], [0.78, 0.63], [0.52, 0.71], [0.4, 0.745], [0.5, 0.735], [0.76, 0.675], [1.01, 0.62]], INK);              // Pfeilstreifen oben
    poly(x, w, h, [[1.01, 0.42], [0.8, 0.49], [0.58, 0.57], [0.47, 0.61], [0.6, 0.6], [0.8, 0.545], [1.01, 0.5]], INK);                   // Pfeilstreifen unten
    smoothPoly(x, w, h, [[0.56, 0.5], [0.7, 0.45], [0.74, 0.3], [0.66, 0.16], [0.6, 0.3]], INK);                                         // schwarzer Einsatz (Luftauslass)
    poly(x, w, h, [[-0.01, -0.01], [-0.01, 0.4], [0.08, 0.3], [0.2, 0.12], [0.3, -0.01]], '#141518');                                    // hinten unten schwarz
    x.save(); if (mirror) { x.translate(0.52 * w, 0); x.scale(-1, 1); x.translate(-0.2 * w, 0); } else x.translate(0.2 * w, 0); x.fillStyle = '#9ea3aa'; x.font = 'italic bold 46px sans-serif'; x.fillText('CBR', 0, 0.55 * h); x.font = 'italic 24px sans-serif'; x.fillText('1000RR', 4, 0.6 * h); x.restore();
    x.globalCompositeOperation = 'destination-out';
    smoothPoly(x, w, h, [[0.615, 0.42], [0.69, 0.39], [0.71, 0.3], [0.66, 0.22], [0.635, 0.3]], '#000');                                 // Öffnung im Einsatz
    x.globalCompositeOperation = 'source-over';
  });
  TX.side = sideTex(false); TX.sideL = sideTex(true);
  TX.tail = ctex(512, 512, (x, w, h) => { // u = vorn→hinten, v = Winkel
    x.fillStyle = INK; x.fillRect(0, 0, w, h); x.fillStyle = PEARL; x.fillRect(0, h * 0.922, w * 0.97, h * 0.078); x.fillRect(0, 0, w * 0.97, h * 0.058); x.fillRect(0, h * 0.442, w * 0.97, h * 0.136);   /* Seitenflächen weiß, Oberseite (Soziuspolster) und Unterseite schwarz */   /* Soziuspolster oben (schwarz) */   // wie Serie: obere Seitenhälfte weiß, untere Hälfte und Unterseite schwarz
  });
  TX.dash = ctex(512, 256, (x, w, h) => {
    x.fillStyle = '#0b0d10'; x.fillRect(0, 0, w, h); x.fillStyle = '#9fb0a6'; x.beginPath(); x.roundRect(14, 14, w - 28, h - 28, 30); x.fill();
    x.strokeStyle = '#1d2420'; x.lineWidth = 16; x.beginPath(); x.arc(w * 0.36, h * 0.92, h * 0.68, Math.PI * 1.08, Math.PI * 1.92); x.stroke();
    x.fillStyle = '#1d2420'; x.font = 'bold 22px sans-serif'; for (let i = 1; i <= 13; i += 2) { const a = Math.PI * (1.1 + 0.8 * (i - 1) / 12); x.fillText(String(i), w * 0.36 + Math.cos(a) * h * 0.5 - 8, h * 0.92 + Math.sin(a) * h * 0.5 + 6); }
    x.fillStyle = '#c4122f'; x.fillRect(w * 0.6, h * 0.18, 60, 14); x.fillStyle = '#1d2420'; x.font = 'bold 74px sans-serif'; x.fillText('0', w * 0.72, h * 0.72); x.font = 'bold 20px sans-serif'; x.fillText('km/h', w * 0.8, h * 0.84);
  });
  TX.ok = true; return TX;
}

// ---------- Materialien ----------
const std = (c, m, r, o = {}) => new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r, ...o });
const phys = o => new THREE.MeshPhysicalMaterial(o);
export const D = {};
function mats() {
  if (D.ok) return D; const T = textures();
  Object.assign(D, {
    pearl: phys({ color: 0xf3f2ec, roughness: 0.32, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.4, sheenColor: 0xfff6e8, side: DS }),
    gloss: phys({ color: 0x0b0c0e, roughness: 0.28, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.04, side: DS }),
    satin: std(0x1c1d20, 0.2, 0.56, { side: DS }), matte: std(0x1e1f22, 0.45, 0.5), frame: std(0x202226, 0.55, 0.36),
    tankP: phys({ map: T.tank, roughness: 0.3, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05, side: DS }),
    sideP: phys({ map: T.side, roughness: 0.3, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05, side: DS, alphaTest: 0.5 }),
    sidePL: phys({ map: T.sideL, roughness: 0.3, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05, side: DS, alphaTest: 0.5 }),
    tailP: phys({ map: T.tail, roughness: 0.3, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05, side: DS }),
    screen: phys({ color: 0x9aa2aa, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.4, side: DS, clearcoat: 1 }),   // hell getönt wie Serienscheibe
    lens: phys({ color: 0xe8f0ff, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.35, side: DS }),
    chrome: std(0xe6e9ec, 1, 0.08), refl: std(0xd8dde4, 1, 0.1, { emissive: 0x9fb8d8, emissiveIntensity: 0.55 }),
    led: std(0xffffff, 0, 0.2, { emissive: 0xe8f1ff, emissiveIntensity: 1.4 }), red: std(0xb0101c, 0.1, 0.3, { emissive: 0xff1424, emissiveIntensity: 0.7, transparent: true, opacity: 0.9 }),
    amber: std(0xffa12a, 0.1, 0.25, { emissive: 0xff8a00, emissiveIntensity: 0.25, transparent: true, opacity: 0.85 }),
    wheel: phys({ color: 0x0d0e10, roughness: 0.25, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.06 }), stripe: std(0xf4f1e6, 0.1, 0.4),
    rubber: std(0x151515, 0, 0.88, { bumpMap: T.tread, bumpScale: 2.5 }), side_rubber: std(0x111111, 0, 0.8),
    disc: std(0xb9bec4, 0.95, 0.28), carrier: std(0x2a2c30, 0.7, 0.4), cal: std(0x2c2e32, 0.75, 0.34), alu: std(0xb4b9bf, 0.92, 0.28), cast: std(0x9aa0a7, 0.88, 0.42),
    steel: std(0xd5d8dc, 1, 0.2), bolt: std(0xc9ccd0, 1, 0.25), black: std(0x1a1b1e, 0.35, 0.46), eng: std(0x48494b, 0.6, 0.55), engCover: std(0x3f4042, 0.6, 0.45),
    mag: std(0x63676d, 0.85, 0.42), carbon: phys({ map: T.carbon, roughness: 0.35, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03 }), ti: std(0xa9aaa6, 0.95, 0.3),
    header: std(0x8b7f73, 0.95, 0.32), gold: std(0xc9a24c, 0.95, 0.28), fork: phys({ color: 0x15171a, roughness: 0.25, metalness: 0.6, clearcoat: 1 }),
    grill: std(0xffffff, 0.6, 0.5, { map: T.grill }), core: std(0xffffff, 0.6, 0.6, { map: T.core }), hose: std(0x101010, 0, 0.75),
    chain: std(0x8d9096, 0.95, 0.32), chainIn: std(0x55585e, 0.9, 0.4), sprocket: std(0xa7aaae, 0.95, 0.32), grip: std(0x1a1a1a, 0, 0.9, { bumpMap: T.grip, bumpScale: 3 }),
    glassClear: phys({ color: 0xd7e2ea, roughness: 0.05, transparent: true, opacity: 0.45, side: DS }), seat: std(0x111214, 0, 0.85), plate: std(0xf5f5f0, 0, 0.6),
    dash: std(0xffffff, 0, 0.4, { map: T.dash, emissive: 0x334033, emissiveIntensity: 0.4, emissiveMap: T.dash }), blue: std(0x1f6fd1, 0.2, 0.5), spring: std(0xc4122f, 0.3, 0.4),
    batt: std(0x2b2f36, 0.1, 0.7)
  });
  D.ok = true; return D;
}

// ---------- Geometrie-Helfer ----------
function mk(geo, mat, pos, rot, scl) {
  const m = new THREE.Mesh(geo, mat); if (pos) m.position.copy(pos);
  if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0); if (scl) m.scale.set(scl[0], scl[1], scl[2]);
  m.castShadow = true; m.receiveShadow = true; return m;
}
const rbox = (w, h, d, mat, pos, rot, r) => mk(new RoundedBoxGeometry(w, h, d, 3, r ?? Math.min(w, h, d) * 0.25), mat, pos, rot);
const cyl = (r1, r2, h, mat, pos, rot, seg = 28) => mk(new THREE.CylinderGeometry(r1, r2, h, seg), mat, pos, rot);
const zc = (r, h, mat, pos, seg = 32) => cyl(r, r, h, mat, pos, [Math.PI / 2, 0, 0], seg);
const hex = (r, h, mat, pos, axis = 'z') => cyl(r, r, h, mat, pos, axis === 'z' ? [Math.PI / 2, 0, 0] : axis === 'x' ? [0, 0, Math.PI / 2] : null, 6);
function rod(a, b, r, mat, seg = 16, r2) {
  const d = b.clone().sub(a), m = mk(new THREE.CylinderGeometry(r2 ?? r, r, d.length(), seg), mat);
  m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m;
}
const pipe = (pts, r, mat, closed = false, seg = 80, rs = 12) => mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'catmullrom', 0.5), seg, r, rs, closed), mat);
// Parametrische Fläche
function surf(fn, nu, nv, mat) {
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3), uv = new Float32Array((nu + 1) * (nv + 1) * 2), idx = [];
  let k = 0; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = fn(i / nu, j / nv); pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z; uv[k * 2] = i / nu; uv[k * 2 + 1] = j / nv; k++; }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return mk(g, mat);
}
// Catmull-Rom-Interpolation von Querschnittsparametern
function sec(S, u) {
  const f = u * (S.length - 1), i = Math.min(S.length - 2, Math.floor(f)), t = f - i, P = [S[Math.max(0, i - 1)], S[i], S[i + 1], S[Math.min(S.length - 1, i + 2)]], o = {};
  for (const k in S[i]) { const [a, b, c, d] = P.map(s => s[k] ?? S[i][k]); o[k] = 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t); }
  return o;
}
const se = (c, e) => Math.sign(c) * Math.abs(c) ** e;
// Loft entlang x: Abschnitte {x, y, w (halbe Breite z), t (oben), b (unten), p (Superellipse)}
function loft(S, mat, { a0 = 0, a1 = TAU, nu = 60, nv = 64, z0 = 0 } = {}) {
  return surf((u, v) => { const s = sec(S, u), a = a0 + (a1 - a0) * v, c = Math.cos(a), si = Math.sin(a), e = 2 / s.p; return V(s.x, s.y + (si >= 0 ? s.t : s.b) * se(si, e), z0 + (s.z ?? 0) + s.w * se(c, e)); }, nu, nv, mat);
}
// Sweep entlang einer Bahn in der xy-Ebene (z darf variieren); Querschnitt Superellipse w (z) × h (in der Ebene)
function sweep(pts, S, mat, { nu = 60, nv = 28, p = 4 } = {}) {
  const cv = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  return surf((u, v) => { const c = cv.getPointAt(u), t = cv.getTangentAt(u), n = V(-t.y, t.x, 0).normalize(), s = sec(S, u), a = v * TAU, e = 2 / (s.p ?? p); return c.clone().addScaledVector(n, s.h * se(Math.sin(a), e)).add(V(0, 0, s.w * se(Math.cos(a), e))); }, nu, nv, mat);
}
// Linsen-/Schalenform aus 2D-Umriss (yz-Ebene), extrudiert entlang x
function plate(pts, depth, mat, pos, rot, bevel = 0.002) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 16 }); g.translate(0, 0, -depth / 2);
  return mk(g, mat, pos, rot);
}
function boltRing(g, c, r, n, axisZ, mat, size = 0.0045, a0 = 0, len = 0.005) {
  for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; g.add(hex(size, len, mat, V(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, axisZ))); }
}
const lathe = (prof, mat, pos, seg = 64, rot = [Math.PI / 2, 0, 0]) => mk(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), seg), mat, pos, rot);

// ---------- Räder ----------
export function tire(c, rimR, R, w, mat) {
  const M = mats(), h = R - rimR, pts = [[rimR - 0.003, -w * 0.4]];
  for (let i = 0; i <= 40; i++) { const t = -1 + 2 * i / 40, a = t * 1.42; pts.push([rimR + h * (0.12 + 0.88 * Math.cos(a) ** 0.5), (w / 2) * Math.sin(a) / Math.sin(1.42)]); }
  pts.push([rimR - 0.003, w * 0.4]);
  return mk(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 128), M.rubber, c, [Math.PI / 2, 0, 0]);
}
export function rim(g, c, w, spokes = 3) {
  const M = mats(), hw = w / 2;
  g.add(lathe([[0.199, -hw + 0.012], [0.206, -hw], [0.216, -hw - 0.004], [0.217, -hw - 0.009], [0.209, -hw - 0.01], [0.197, -hw - 0.001], [0.19, -hw + 0.02], [0.186, 0], [0.19, hw - 0.02], [0.197, hw + 0.001], [0.209, hw + 0.01], [0.217, hw + 0.009], [0.216, hw + 0.004], [0.206, hw], [0.199, hw - 0.012], [0.199, -hw + 0.012]], M.wheel, V(c.x, c.y, 0), 96));
  g.add(lathe([[0.03, -hw * 0.95], [0.047, -hw * 0.92], [0.052, -hw * 0.5], [0.05, 0], [0.052, hw * 0.5], [0.047, hw * 0.92], [0.03, hw * 0.95]], M.wheel, V(c.x, c.y, 0), 48));
  for (let k = 0; k < 12; k++) {   // 12 schlanke Speichen, paarweise (Serie)
    const a = Math.floor(k / 2) / 6 * TAU + 0.5 + (k % 2 ? 0.13 : -0.13), b = a + (k % 2 ? 0.05 : -0.05), P = (r, t) => V(c.x + Math.cos(t) * r, c.y + Math.sin(t) * r, 0);
    const m = rod(P(0.048, a - (k % 2 ? 0.09 : -0.09)), P(0.196, b), 0.0075, M.wheel, 10, 0.0055); m.scale.set(1.6, 1, 1.6); g.add(m);
  }
  g.add(rod(V(c.x + Math.cos(-1.2) * 0.19, c.y + Math.sin(-1.2) * 0.19, 0.0), V(c.x + Math.cos(-1.2) * 0.16, c.y + Math.sin(-1.2) * 0.16, 0.01), 0.003, M.chrome, 8));
}
export function disc(R, r, holes, mat, c, z, th = 0.005) {
  const s = new THREE.Shape(); s.absarc(0, 0, R, 0, TAU, false);
  const h = new THREE.Path(); h.absarc(0, 0, r, 0, TAU, true); s.holes.push(h);
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < holes; i++) {
    const a = (i + ring * 0.33) / holes * TAU + ring * 0.05, rr = r + (R - r) * (0.25 + ring * 0.25);
    const p = new THREE.Path(); p.absarc(Math.cos(a) * rr, Math.sin(a) * rr, 0.0032, 0, TAU, true); s.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false, curveSegments: 64 }); g.translate(0, 0, -th / 2);
  return mk(g, mat, V(c.x, c.y, z));
}
function carrier(g, c, z, R, n, mat) { // Bremsscheibenträger mit Armen
  const s = new THREE.Shape(); s.absarc(0, 0, R * 0.42, 0, TAU, false); const h = new THREE.Path(); h.absarc(0, 0, 0.03, 0, TAU, true); s.holes.push(h);
  const g0 = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false, curveSegments: 40 }); g0.translate(0, 0, -0.003); g.add(mk(g0, mat, V(c.x, c.y, z)));
  for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.3; const m = rod(V(c.x + Math.cos(a) * R * 0.38, c.y + Math.sin(a) * R * 0.38, z), V(c.x + Math.cos(a) * R * 0.99, c.y + Math.sin(a) * R * 0.99, z), 0.006, mat, 8); m.scale.set(1.8, 1, 0.8); g.add(m); }
}
function sprocketG(teeth, R, mat, c, z, th = 0.006, slots = true) {
  const s = new THREE.Shape(), n = teeth * 4;
  for (let i = 0; i <= n; i++) { const a = i / n * TAU, ph = i % 4, rr = ph === 0 ? R - 0.0085 : ph === 2 ? R + 0.0005 : R - 0.003; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(rr, 0); }
  const h = new THREE.Path(); h.absarc(0, 0, R * (slots ? 0.62 : 0.33), 0, TAU, true); s.holes.push(h);
  if (slots && R > 0.06) for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, rr = R * 0.8, p = new THREE.Path(); p.absellipse(Math.cos(a) * rr, Math.sin(a) * rr, 0.0055, 0.0095, 0, TAU, true, a); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelSize: 0.0008, bevelThickness: 0.0008, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -th / 2);
  return mk(g, mat, V(c.x, c.y, z));
}
export { sprocketG as sprocket };

// ---------- Bauteile ----------
export const DETAIL = {};
const B = DETAIL;
B.tireF = g => g.add(tire(FA, ANCH.rimR, ANCH.RF, SPECS.tireF.width / 1000));
B.rimF = g => rim(g, FA, 0.09);
B.axleF = g => { const M = mats(); g.add(zc(0.0125, 0.27, M.steel, V(FA.x, FA.y, -0.005))); g.add(hex(0.018, 0.012, M.steel, V(FA.x, FA.y, 0.135))); g.add(zc(0.02, 0.012, M.steel, V(FA.x, FA.y, -0.142))); };
B.spacerF = g => { const M = mats(); [-1, 1].forEach(s => { g.add(zc(0.021, 0.028, M.alu, V(FA.x, FA.y, s * 0.062))); g.add(mk(new THREE.TorusGeometry(0.026, 0.005, 8, 32), M.black, V(FA.x, FA.y, s * 0.048))); }); };
[-1, 1].forEach(s => {
  B[s < 0 ? 'forkL' : 'forkR'] = g => {
    const M = mats(), z = s * 0.105;
    g.add(rod(fk(-0.01, 0, z), fk(0.32, 0, z), 0.0215, M.chrome, 28));                        // Standrohr
    g.add(rod(fk(0.27, 0, z), fk(0.665, 0, z), 0.0285, M.fork, 32));                          // Tauchrohr
    g.add(rod(fk(0.255, 0, z), fk(0.285, 0, z), 0.031, M.fork, 32, 0.0295));                  // Abstreifer-Kragen
    g.add(rod(fk(0.247, 0, z), fk(0.257, 0, z), 0.027, M.black, 32));
    g.add(rbox(0.075, 0.085, 0.052, M.black, fk(0.005, 0.006, z), [0, 0, RAKE], 0.012));      // Achshalter
    g.add(rbox(0.05, 0.09, 0.022, M.black, fk(0.03, 0.05, s * 0.122), [0, 0, RAKE], 0.008)); // Sattelaufnahme (radial)
    [0.02, -0.02].forEach(o => g.add(hex(0.0055, 0.01, M.bolt, fk(-0.005 + o, 0.025, s * 0.133))));
    g.add(cyl(0.025, 0.025, 0.016, M.gold, fk(0.672, 0, z), [0, 0, RAKE], 6));                // Gabelschraube
    g.add(cyl(0.007, 0.007, 0.012, M.gold, fk(0.684, 0, z), [0, 0, RAKE]));                   // Zugstufeneinsteller
    [-0.012, 0.012].forEach(o => g.add(cyl(0.004, 0.004, 0.008, M.alu, fk(0.68, o, z), [0, 0, RAKE])));
    g.add(hex(0.006, 0.01, M.alu, fk(0.02, -0.03, z + s * 0.0)));
  };
});
B.ytop = g => {
  const M = mats(), c = fk(0.64, 0.01), sh = new THREE.Shape();
  sh.moveTo(-0.045, -0.16); sh.quadraticCurveTo(0.05, -0.16, 0.045, -0.1); sh.lineTo(0.03, -0.04); sh.quadraticCurveTo(0.03, 0, 0.0, 0.0); sh.quadraticCurveTo(0.03, 0, 0.03, 0.04); sh.lineTo(0.045, 0.1); sh.quadraticCurveTo(0.05, 0.16, -0.045, 0.16); sh.quadraticCurveTo(-0.075, 0, -0.045, -0.16);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 2 }); geo.translate(0, 0, -0.011);
  const m = mk(geo, M.cast, c); m.rotation.set(-Math.PI / 2, 0, 0); m.rotateOnWorldAxis(V(0, 0, 1), RAKE); g.add(m);
  [-1, 1].forEach(s => { g.add(rod(fk(0.62, 0, s * 0.105), fk(0.66, 0, s * 0.105), 0.033, M.cast, 32)); g.add(hex(0.006, 0.02, M.bolt, fk(0.64, -0.035, s * 0.135))); });
  g.add(cyl(0.021, 0.021, 0.014, M.steel, fk(0.66, ANCH.offset), [0, 0, RAKE], 6)); g.add(cyl(0.018, 0.018, 0.006, M.black, fk(0.67, ANCH.offset), [0, 0, RAKE], 32));
};
B.ybot = g => {
  const M = mats();
  g.add(rbox(0.07, 0.04, 0.17, M.cast, fk(0.51, 0.02), [0, 0, RAKE], 0.012));
  [-1, 1].forEach(s => { g.add(rod(fk(0.49, 0, s * 0.105), fk(0.535, 0, s * 0.105), 0.034, M.cast, 32)); g.add(rod(fk(0.51, 0.02, s * 0.06), fk(0.51, 0, s * 0.09), 0.018, M.cast, 12)); [0.0, 0.02].forEach(o => g.add(hex(0.006, 0.02, M.bolt, fk(0.5 + o, -0.036, s * 0.135)))); });
  g.add(rod(fk(0.47, ANCH.offset), fk(0.632, ANCH.offset), 0.0125, M.steel, 28));   // Lenkschaft endet in der hohlen Steuerkopfmutter
};
B.bars = g => {
  const M = mats();
  [-1, 1].forEach(s => {
    const a = fk(0.6, 0, s * 0.105), b = V(a.x - 0.075, a.y - 0.025, s * (ANCH.barEndZ - 0.015));   // Griffende aus SPECS.width
    g.add(rod(fk(0.585, 0, s * 0.105), fk(0.62, 0, s * 0.105), 0.034, M.cast, 32)); g.add(hex(0.006, 0.02, M.bolt, fk(0.6, -0.04, s * 0.14)));
    g.add(rod(a, b, 0.011, M.alu, 16));
    const gr = rod(V(a.x - 0.048, a.y - 0.017, s * 0.218), b, 0.0165, s < 0 ? M.grip : M.grip, 24); g.add(gr);
    g.add(cyl(0.018, 0.016, 0.03, M.alu, V(b.x - 0.002, b.y, s * ANCH.barEndZ), [Math.PI / 2, 0, 0]));
    g.add(rbox(0.045, 0.04, 0.045, M.black, V(a.x - 0.04, a.y - 0.008, s * 0.19), null, 0.012));                   // Schaltereinheit
    [[0.0, 0.01, 'red'], [-0.012, -0.01, 'black']].forEach(([dx, dy]) => g.add(rbox(0.012, 0.01, 0.012, s > 0 && dy > 0 ? M.red : M.matte, V(a.x - 0.04 + dx, a.y - 0.008 + dy + 0.02, s * 0.19), null, 0.003)));
    // Hebel (Bremse rechts / Kupplung links)
    const lp = [V(a.x - 0.005, a.y - 0.01, s * 0.205), V(a.x + 0.035, a.y - 0.03, s * 0.25), V(a.x + 0.045, a.y - 0.045, s * (ANCH.barEndZ - 0.03)), V(a.x + 0.035, a.y - 0.05, s * (ANCH.barEndZ - 0.0125))];
    g.add(sweep(lp, [{ w: 0.0045, h: 0.007 }, { w: 0.004, h: 0.006 }, { w: 0.0035, h: 0.005 }], M.alu, { nu: 24, nv: 12 }));
    if (s < 0) { g.add(rbox(0.03, 0.03, 0.03, M.black, V(a.x - 0.02, a.y - 0.01, -0.165), null, 0.008)); g.add(pipe([V(a.x - 0.02, a.y - 0.02, -0.17), V(a.x - 0.01, a.y - 0.05, -0.13), V(0.43, 0.775, -0.09), V(0.405, 0.765, -0.071)], 0.003, M.hose, false, 30, 6)); g.add(rbox(0.012, 0.01, 0.006, M.black, V(0.405, 0.765, -0.068), null, 0.002));   /* Kupplungszug bis Zugführung am Lenkkopf */ }
  });
  g.add(pipe([V(0.4, 0.87, 0.165), V(0.44, 0.81, 0.13), V(0.43, 0.775, 0.09), V(0.405, 0.765, 0.071)], 0.0028, M.hose, false, 30, 6)); g.add(rbox(0.012, 0.01, 0.006, M.black, V(0.405, 0.765, 0.068), null, 0.002));   /* Schalterkabel bis Kabelschelle */
};
B.hesd = g => { const M = mats(); g.add(rbox(0.07, 0.035, 0.1, M.mag, fk(0.67, -0.07), null, 0.01)); g.add(rod(fk(0.67, -0.07, 0.035), fk(0.62, -0.02, 0.06), 0.004, M.steel, 8)); g.add(rbox(0.018, 0.015, 0.02, M.black, fk(0.67, -0.09, -0.05))); };
// Bremse vorn
[-1, 1].forEach(s => {
  B[s < 0 ? 'discFL' : 'discFR'] = g => {
    const M = mats(), z = s * 0.082; g.add(disc(0.16, 0.118, 18, M.disc, FA, z, 0.0045)); carrier(g, FA, z, 0.12, 6, M.carrier);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.15; g.add(zc(0.0055, 0.008, M.steel, V(FA.x + Math.cos(a) * 0.119, FA.y + Math.sin(a) * 0.119, z), 12)); }
    boltRing(g, FA, 0.09, 6, z + s * 0.004, M.bolt, 0.0045, 0.3);
  };
  const ph = 2.45, cp = V(FA.x + Math.cos(ph) * 0.137, FA.y + Math.sin(ph) * 0.137);
  B[s < 0 ? 'calFL' : 'calFR'] = g => {
    const M = mats(), rot = [0, 0, ph];
    g.add(rbox(0.05, 0.13, 0.022, M.cal, V(cp.x, cp.y, s * 0.098), rot, 0.008));   // Außenhälfte
    g.add(rbox(0.05, 0.13, 0.02, M.cal, V(cp.x, cp.y, s * 0.066), rot, 0.008));    // Innenhälfte
    g.add(rbox(0.03, 0.12, 0.054, M.cal, V(cp.x + Math.cos(ph) * 0.022, cp.y + Math.sin(ph) * 0.022, s * 0.082), rot, 0.008)); // Brücke
    [-0.035, -0.012, 0.012, 0.035].forEach(o => g.add(zc(0.013, 0.004, M.steel, V(cp.x - Math.sin(ph) * o, cp.y + Math.cos(ph) * o, s * 0.11), 20)));
    g.add(rod(V(cp.x - Math.sin(ph) * 0.05 + Math.cos(ph) * 0.02, cp.y + Math.cos(ph) * 0.05 + Math.sin(ph) * 0.02, s * 0.11), V(cp.x + Math.sin(ph) * 0.05 + Math.cos(ph) * 0.02, cp.y - Math.cos(ph) * 0.05 + Math.sin(ph) * 0.02, s * 0.11), 0.0025, M.steel, 8));
    [-1, 1].forEach(o => g.add(hex(0.006, 0.03, M.bolt, V(cp.x - Math.sin(ph) * o * 0.05 + Math.cos(ph) * 0.03, cp.y + Math.cos(ph) * o * 0.05 + Math.sin(ph) * 0.03, s * 0.12), 'x')));
  };
});
B.mcf = g => {
  const M = mats(), a = fk(0.6, 0, 0.17);
  g.add(rbox(0.075, 0.032, 0.034, M.black, V(a.x - 0.03, a.y + 0.004, 0.168), [0, 0.15, 0], 0.008));
  g.add(rod(V(a.x - 0.06, a.y + 0.01, 0.17), V(a.x - 0.06, a.y + 0.05, 0.175), 0.003, M.alu, 8));
  g.add(cyl(0.016, 0.016, 0.042, M.glassClear, V(a.x - 0.06, a.y + 0.075, 0.175), null, 24)); g.add(cyl(0.017, 0.017, 0.008, M.black, V(a.x - 0.06, a.y + 0.1, 0.175), null, 24));
  g.add(pipe([V(a.x - 0.06, a.y + 0.055, 0.175), V(a.x - 0.03, a.y + 0.03, 0.17), V(a.x - 0.03, a.y + 0.015, 0.168)], 0.003, M.hose, false, 20, 6));
};
B.lines = g => {
  const M = mats(), m = fk(0.6, 0.02, 0.17);
  g.add(pipe([m, fk(0.57, -0.06, 0.08), fk(0.52, -0.07, 0.0), fk(0.47, -0.065, 0.0)], 0.0042, M.hose, false, 40, 8));
  [-1, 1].forEach(s => g.add(pipe([fk(0.47, -0.065, 0), fk(0.45, -0.062, s * 0.06), fk(0.4, -0.058, s * 0.088), fk(0.28, -0.05, s * 0.12), fk(0.18, -0.05, s * 0.132), fk(0.1, -0.06, s * 0.12)], 0.0042, M.hose, false, 50, 8)));
  g.add(rbox(0.025, 0.02, 0.02, M.alu, fk(0.47, -0.065), null, 0.004));   // Verteiler über dem Ram-Air-Kanal
  g.add(zc(0.009, 0.03, M.black, V(FA.x + 0.055, FA.y - 0.075, -0.1)));
  g.add(pipe([V(FA.x + 0.055, FA.y - 0.075, -0.115), fk(0.15, 0.06, -0.125), fk(0.3, 0.04, -0.13), fk(0.45, -0.02, -0.07)], 0.0025, M.hose, false, 30, 6));
};
// Hinterrad
B.tireR = g => g.add(tire(RA, ANCH.rimR, ANCH.RR, SPECS.tireR.width / 1000));
B.rimR = g => { rim(g, RA, 0.152); const M = mats(); g.add(zc(0.06, 0.04, M.carrier, V(RA.x, RA.y, -0.085))); };
B.axleR = g => { const M = mats(); g.add(zc(0.0125, 0.31, M.steel, RA)); g.add(hex(0.02, 0.014, M.steel, V(RA.x, RA.y, -0.158))); g.add(zc(0.022, 0.01, M.steel, V(RA.x, RA.y, 0.155))); };
B.sprocket = g => { const M = mats(); g.add(sprocketG(42, 0.108, M.sprocket, RA, -0.105)); boltRing(g, RA, 0.07, 6, -0.11, M.bolt, 0.0065, 0.26, 0.008); };
// Schwinge
B.swing = g => {
  const M = mats();
  [-1, 1].forEach(s => {
    const z = s * 0.125;
    // hoher Kastenarm (Gull-Arm) wie Serie: oben gewölbt, zur Achse hin schmal
    g.add(sweep([V(PIV.x, PIV.y + 0.01, z * 0.96), V(-0.3, 0.468, z), V(-0.46, 0.447, z), V(-0.61, 0.392, z), V(RA.x + 0.03, RA.y + 0.004, z)], [{ w: 0.026, h: 0.052 }, { w: 0.026, h: 0.058 }, { w: 0.025, h: 0.056 }, { w: 0.024, h: 0.048 }, { w: 0.022, h: 0.032 }], M.satin, { nu: 70, nv: 28, p: 5 }));
    g.add(zc(0.036, 0.05, M.matte, V(PIV.x, PIV.y, s * 0.12))); g.add(hex(0.016, 0.012, M.bolt, V(PIV.x, PIV.y, s * 0.15)));
    // Kettenspanner
    g.add(rbox(0.055, 0.04, 0.012, M.alu, V(RA.x + 0.005, RA.y, s * 0.14), null, 0.004));
    g.add(rod(V(RA.x + 0.03, RA.y, s * 0.14), V(RA.x + 0.08, RA.y, s * 0.14), 0.0045, M.bolt, 8)); g.add(hex(0.007, 0.008, M.bolt, V(RA.x + 0.085, RA.y, s * 0.14), 'x'));
    for (let i = 0; i < 6; i++) g.add(rbox(0.0015, 0.006, 0.002, M.stripe, V(RA.x - 0.02 + i * 0.008, RA.y - 0.027, s * 0.147)));
  });
  g.add(rbox(0.05, 0.04, 0.24, M.matte, V(-0.22, 0.425, 0), null, 0.012));
  g.add(zc(0.018, 0.3, M.steel, PIV));
  g.add(sweep([V(-0.18, 0.48, -0.15), V(-0.3, 0.462, -0.15), V(-0.45, 0.42, -0.15)], [{ w: 0.004, h: 0.012 }, { w: 0.004, h: 0.012 }], M.black, { nu: 20, nv: 10 }));   // Kettengleitschutz
  // Hinterradabdeckung (Hugger)
  g.add(surf((u, v) => { const a = lerp(1.05, 1.95, u), r = 0.32 + 0.004 * Math.sin(u * Math.PI), z = lerp(-0.075, 0.105, v); return V(RA.x + Math.cos(a) * r, RA.y + Math.sin(a) * r - (Math.abs(v - 0.5) * 0.02), z); }, 40, 8, M.gloss));
  // Kettenschutz oben
  g.add(surf((u, v) => V(lerp(-0.36, -0.62, u), lerp(0.43, 0.36, u) + 0.022 + v * 0.008, -0.11 - v * 0.04), 16, 4, M.satin));
};
B.shock = g => {
  const M = mats(), a = V(-0.27, 0.33), b = V(-0.21, 0.62), d = b.clone().sub(a);
  g.add(rod(a, a.clone().addScaledVector(d, 0.55), 0.008, M.chrome, 16)); g.add(rod(a.clone().addScaledVector(d, 0.45), b, 0.023, M.black, 24));
  g.add(rod(a.clone().addScaledVector(d, 0.12), a.clone().addScaledVector(d, 0.17), 0.04, M.gold, 24));
  const pts = []; for (let i = 0; i <= 200; i++) { const t = i / 200, an = t * TAU * 8; const p = a.clone().addScaledVector(d, 0.17 + 0.62 * t); pts.push(V(p.x + Math.cos(an) * 0.032, p.y, Math.sin(an) * 0.032)); }
  g.add(pipe(pts, 0.0058, M.spring, false, 500, 8));
  g.add(rod(a.clone().addScaledVector(d, 0.8), a.clone().addScaledVector(d, 0.84), 0.04, M.gold, 24));
  g.add(cyl(0.024, 0.024, 0.09, M.gold, V(-0.17, 0.6, 0.06), [0, 0, 0.4])); g.add(pipe([V(-0.2, 0.6, 0.02), V(-0.185, 0.62, 0.05), V(-0.17, 0.64, 0.06)], 0.004, M.hose, false, 12, 6));
};
B.link = g => { const M = mats(); g.add(rbox(0.11, 0.04, 0.065, M.cast, V(-0.27, 0.305), [0, 0, 0.3], 0.012)); [-1, 1].forEach(s => g.add(rod(V(-0.23, 0.3, s * 0.036), V(-0.12, 0.33, s * 0.036), 0.01, M.cast, 12))); [V(-0.3, 0.3), V(-0.23, 0.3), V(-0.12, 0.33)].forEach(p => g.add(hex(0.008, 0.09, M.bolt, p))); };
const C1 = V(-0.105, 0.37), r1 = 0.0407, r2 = 0.1063;
B.chain = g => {
  const M = mats(), d = RA.clone().sub(C1), L = d.length(), ph = Math.atan2(d.y, d.x), al = Math.acos((r1 - r2) / L), pts = [];
  const arc = (c, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push(V(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, -0.11)); } };
  arc(C1, r1 + 0.003, ph + al, ph + TAU - al, 18); arc(RA, r2 + 0.003, ph - al, ph + al, 40);
  const cv = new THREE.CatmullRomCurve3(pts, true, 'centripetal'), len = cv.getLength(), n = Math.round(len / 0.015875), dummy = new THREE.Object3D();
  const no = Math.ceil(n / 2) * 2, ni = Math.floor(n / 2) * 2;
  const outer = new THREE.InstancedMesh(new RoundedBoxGeometry(0.021, 0.012, 0.0018, 2, 0.004), M.chain, no), inner = new THREE.InstancedMesh(new RoundedBoxGeometry(0.02, 0.0105, 0.0016, 2, 0.004), M.chainIn, ni), pins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0034, 0.0034, 0.024, 10), M.chain, n);
  let co = 0, ci = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n, p = cv.getPointAt(u), t = cv.getTangentAt(u), a = Math.atan2(t.y, t.x), odd = i % 2 === 1;
    [-1, 1].forEach(s => { dummy.position.set(p.x, p.y, -0.11 + s * (odd ? 0.0062 : 0.0086)); dummy.rotation.set(0, 0, a); dummy.updateMatrix(); if (odd) { if (ci < ni) inner.setMatrixAt(ci++, dummy.matrix); } else if (co < no) outer.setMatrixAt(co++, dummy.matrix); });
    const q = cv.getPointAt(((i + 0.5) / n) % 1); dummy.position.set(q.x, q.y, -0.11); dummy.rotation.set(Math.PI / 2, 0, 0); dummy.updateMatrix(); pins.setMatrixAt(i, dummy.matrix);
  }
  [outer, inner, pins].forEach(m => { m.castShadow = true; m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); g.add(m); });
};
B.pinion = g => { const M = mats(); g.add(sprocketG(16, 0.0407, M.steel, C1, -0.11, 0.008, false)); g.add(hex(0.014, 0.008, M.bolt, V(C1.x, C1.y, -0.118))); };
// Bremse hinten
B.discR = g => { const M = mats(); g.add(disc(0.11, 0.072, 12, M.disc, RA, 0.088, 0.005)); g.add(zc(0.072, 0.004, M.carrier, V(RA.x, RA.y, 0.086))); boltRing(g, RA, 0.055, 4, 0.093, M.bolt, 0.0055); };
const rc = V(RA.x + 0.045, RA.y - 0.085);
B.calR = g => { const M = mats(); g.add(rbox(0.075, 0.05, 0.05, M.cal, V(rc.x, rc.y, 0.09), [0, 0, -0.5], 0.01)); g.add(rbox(0.2, 0.025, 0.012, M.cast, V(RA.x + 0.08, RA.y - 0.035, 0.11), [0, 0, -0.35], 0.005)); g.add(hex(0.007, 0.03, M.bolt, V(rc.x + 0.02, rc.y + 0.015, 0.12))); };
B.mcr = g => {
  const M = mats();
  g.add(cyl(0.012, 0.012, 0.08, M.black, V(-0.2, 0.32, 0.15), [0, 0, 0.3])); g.add(cyl(0.014, 0.014, 0.04, M.glassClear, V(-0.24, 0.52, 0.13), null, 20)); g.add(cyl(0.015, 0.015, 0.008, M.black, V(-0.24, 0.545, 0.13)));
  g.add(sweep([V(-0.215, 0.4, 0.195), V(-0.15, 0.37, 0.2), V(-0.07, 0.34, 0.205)], [{ w: 0.004, h: 0.009 }, { w: 0.004, h: 0.007 }, { w: 0.004, h: 0.006 }], M.alu, { nu: 20, nv: 10 }));
  g.add(rbox(0.03, 0.008, 0.035, M.alu, V(-0.06, 0.345, 0.215), null, 0.003));
  g.add(pipe([V(-0.2, 0.3, 0.15), V(-0.35, 0.28, 0.14), V(-0.55, 0.28, 0.12), V(rc.x, rc.y + 0.02, 0.1)], 0.0038, M.hose, false, 50, 8));
  g.add(pipe([V(-0.24, 0.5, 0.13), V(-0.23, 0.42, 0.14), V(-0.2, 0.36, 0.15)], 0.0035, M.hose, false, 20, 6));
};
// Motor
B.case = g => {
  const M = mats();
  g.add(rbox(0.36, 0.24, 0.3, M.eng, V(-0.01, 0.35), null, 0.05)); g.add(rbox(0.2, 0.13, 0.28, M.eng, V(-0.08, 0.5), null, 0.04));
  g.add(rbox(0.06, 0.08, 0.06, M.eng, V(-0.13, 0.38, -0.15), null, 0.015)); // Ritzelabdeckung-Basis
  g.add(surf((u, v) => V(lerp(-0.07, -0.18, u), lerp(0.31, 0.45, v) + 0.02 * Math.sin(u * Math.PI), -0.165 - 0.012 * Math.sin(v * Math.PI)), 12, 12, M.engCover)); // Ritzelabdeckung
  g.add(rod(V(-0.11, 0.39, -0.16), V(-0.11, 0.39, -0.2), 0.006, M.steel, 10));                                                             // Schaltwelle
  g.add(rbox(0.05, 0.012, 0.008, M.alu, V(-0.13, 0.4, -0.205), [0, 0, 0.4], 0.003)); g.add(rod(V(-0.15, 0.41, -0.205), V(-0.2, 0.42, -0.205), 0.003, M.steel, 8));
  for (let i = 0; i < 8; i++) g.add(hex(0.005, 0.006, M.bolt, V(-0.17 + i * 0.045, 0.235, i % 2 ? 0.15 : -0.15)));
};
B.block = g => { const M = mats(); g.add(rbox(0.11, 0.14, 0.31, M.eng, cy(0.13), [0, 0, -CYL], 0.02)); for (let i = 0; i < 5; i++) g.add(rbox(0.004, 0.13, 0.315, M.engCover, cy(0.08 + i * 0.025), [0, 0, -CYL], 0.002)); };
B.head = g => { const M = mats(); g.add(rbox(0.13, 0.1, 0.33, M.mag, cy(0.245), [0, 0, -CYL], 0.02)); g.add(rbox(0.06, 0.05, 0.32, M.mag, cy(0.22).add(V(-0.06, 0.03)), [0, 0, -CYL], 0.015)); [-0.12, -0.04, 0.04, 0.12].forEach(z => g.add(hex(0.006, 0.016, M.bolt, cy(0.22, z).add(V(0.06, -0.035)), 'x'))); };
B.vcover = g => {
  const M = mats(); g.add(rbox(0.11, 0.04, 0.31, M.black, cy(0.315), [0, 0, -CYL], 0.015));
  for (let i = 0; i < 7; i++) g.add(rbox(0.09, 0.006, 0.004, M.engCover, cy(0.338, -0.15 + i * 0.05), [0, 0, -CYL], 0.002));
  [-0.09, 0.09].forEach(z => g.add(rbox(0.05, 0.022, 0.05, M.black, cy(0.345, z), [0, 0, -CYL], 0.006)));
  for (let i = 0; i < 6; i++) g.add(hex(0.005, 0.01, M.bolt, cy(0.34, -0.13 + i * 0.052).add(V(-0.04, 0.02))));
};
B.plugs = g => { const M = mats(); [-0.12, -0.04, 0.04, 0.12].forEach(z => { g.add(cyl(0.012, 0.012, 0.07, M.black, cy(0.36, z), [0, 0, -CYL])); g.add(rbox(0.03, 0.02, 0.028, M.black, cy(0.4, z), [0, 0, -CYL], 0.006)); }); };
B.clutch = g => {
  const M = mats(), c = V(-0.09, 0.38);
  g.add(lathe([[0, 0.0], [0.096, 0.0], [0.098, 0.012], [0.09, 0.03], [0.07, 0.042], [0.0, 0.045]], M.engCover, V(c.x, c.y, 0.155), 64, [-Math.PI / 2, 0, 0]));
  g.add(zc(0.038, 0.008, M.alu, V(c.x, c.y, 0.202))); boltRing(g, c, 0.088, 10, 0.17, M.bolt, 0.0045, 0.2, 0.01);
  g.add(zc(0.016, 0.01, M.gold, V(c.x + 0.07, c.y + 0.07, 0.19))); // Öleinfüllschraube
  g.add(lathe([[0, 0], [0.042, 0], [0.04, 0.012], [0, 0.022]], M.engCover, V(0.1, 0.33, 0.15), 40, [-Math.PI / 2, 0, 0])); boltRing(g, V(0.1, 0.33), 0.036, 5, 0.165, M.bolt, 0.0035); // Impulsgeberdeckel
};
B.alt = g => { const M = mats(), c = V(0.0, 0.4); g.add(lathe([[0, 0], [0.082, 0], [0.084, 0.012], [0.07, 0.04], [0, 0.045]], M.engCover, V(c.x, c.y, -0.155), 64, [Math.PI / 2, 0, 0])); boltRing(g, c, 0.075, 9, -0.17, M.bolt, 0.0045, 0.1, 0.01); };
B.sump = g => { const M = mats(); g.add(rbox(0.24, 0.07, 0.24, M.engCover, V(0.02, 0.2), null, 0.02)); for (let i = 0; i < 6; i++) g.add(rbox(0.22, 0.004, 0.006, M.eng, V(0.02, 0.175, -0.1 + i * 0.04))); g.add(cyl(0.036, 0.036, 0.075, M.black, V(0.17, 0.27), [0, 0, -1.0], 32)); g.add(hex(0.008, 0.012, M.bolt, V(-0.02, 0.163), 'y')); };
B.starter = g => { const M = mats(); g.add(cyl(0.028, 0.028, 0.11, M.alu, V(-0.06, 0.6, -0.05), [Math.PI / 2, 0, 0])); g.add(cyl(0.03, 0.03, 0.012, M.black, V(-0.06, 0.6, -0.11), [Math.PI / 2, 0, 0])); };
// Abgasanlage
B.headers = g => {
  const M = mats();
  [-0.12, -0.04, 0.04, 0.12].forEach(z => { const st = cy(0.24, z).add(V(0.065, -0.03)); g.add(pipe([st, V(st.x + 0.07, st.y - 0.05, z * 1.05), V(0.33, 0.37, z * 0.95), V(0.3, 0.22, z * 0.7), V(0.2, 0.14, z * 0.45), V(0.08, 0.12, z * 0.3)], 0.018, M.header, false, 80, 14)); g.add(cyl(0.022, 0.022, 0.012, M.steel, st, [0, 0, -CYL + Math.PI / 2])); });
  [-1, 1].forEach(s => g.add(pipe([V(0.08, 0.12, s * 0.025), V(0.0, 0.12, s * 0.02), V(-0.05, 0.13, 0.03 * s + 0.03)], 0.026, M.header, false, 20, 14)));
  // Vorschalldämpfer unter dem Motor
  g.add(loft([{ x: 0.06, y: 0.14, w: 0.06, t: 0.03, b: 0.03, p: 3 }, { x: 0.0, y: 0.135, w: 0.11, t: 0.045, b: 0.035, p: 3.2 }, { x: -0.12, y: 0.15, w: 0.12, t: 0.05, b: 0.04, p: 3.2 }, { x: -0.2, y: 0.18, w: 0.08, t: 0.04, b: 0.035, p: 3 }].reverse(), M.black, { nu: 30, nv: 32 }));
  g.add(cyl(0.01, 0.01, 0.04, M.steel, V(0.02, 0.17, 0.06)));
};
B.muffler = g => {
  const M = mats(), grp = new THREE.Group();
  grp.add(pipe([V(-0.2, 0.2, 0.06), V(-0.24, 0.22, 0.12), V(-0.27, 0.235, 0.15)], 0.028, M.header, false, 16, 14));
  grp.add(loft([{ x: -0.26, y: 0.24, w: 0.05, t: 0.06, b: 0.06, p: 2.2, z: 0.15 }, { x: -0.3, y: 0.25, w: 0.062, t: 0.075, b: 0.075, p: 2.2, z: 0.152 }, { x: -0.5, y: 0.3, w: 0.062, t: 0.075, b: 0.075, p: 2.2, z: 0.158 }, { x: -0.52, y: 0.305, w: 0.06, t: 0.072, b: 0.072, p: 2.2, z: 0.158 }], M.carbon, { nu: 30, nv: 40 }));
  grp.add(lathe([[0.0, 0], [0.07, 0], [0.074, 0.01], [0.068, 0.03], [0.035, 0.04], [0.0, 0.04]], M.ti, V(-0.52, 0.305, 0.158), 40, [0, 0, Math.PI / 2 + 0.24]));
  grp.add(cyl(0.024, 0.024, 0.03, M.black, V(-0.555, 0.315, 0.158), [0, 0, Math.PI / 2 + 0.24], 24));
  grp.add(rbox(0.06, 0.012, 0.03, M.ti, V(-0.38, 0.35, 0.15), [0, 0, 0.24], 0.004));
  grp.add(rbox(0.12, 0.03, 0.01, M.black, V(-0.33, 0.33, 0.215), null, 0.004));
  g.add(grp);
};
// Kühlung
B.rad = g => {
  const M = mats(), c = V(0.355, 0.57), rot = [0, 0, 0.22];
  g.add(surf((u, v) => { const zz = lerp(-0.17, 0.17, u), yy = lerp(-0.16, 0.16, v), bend = -0.035 * (zz / 0.17) ** 2; return V(c.x + bend - yy * Math.sin(0.22) + 0.023, c.y + yy * Math.cos(0.22), zz); }, 24, 12, M.grill));
  g.add(surf((u, v) => { const zz = lerp(-0.17, 0.17, u), yy = lerp(-0.16, 0.16, v), bend = -0.035 * (zz / 0.17) ** 2; return V(c.x + bend - yy * Math.sin(0.22) + 0.008, c.y + yy * Math.cos(0.22), zz); }, 24, 12, M.core));
  [-1, 1].forEach(s => g.add(rbox(0.04, 0.33, 0.022, M.alu, V(c.x - 0.03, c.y, s * 0.176), rot, 0.006)));
  g.add(rbox(0.04, 0.02, 0.33, M.alu, V(c.x - 0.035 - Math.sin(0.22) * 0.165, c.y + 0.162, 0), rot, 0.006));
  g.add(pipe([V(0.33, 0.73, 0.15), V(0.25, 0.73, 0.15), V(0.2, 0.62, 0.12)], 0.013, M.hose, false, 20, 12)); g.add(pipe([V(0.31, 0.42, -0.15), V(0.22, 0.35, -0.172), V(0.14, 0.3, -0.172), V(0.115, 0.29, -0.17)], 0.013, M.hose, false, 24, 12));
  g.add(cyl(0.02, 0.02, 0.012, M.alu, V(0.3, 0.75, 0.15)));
};
B.fans = g => { const M = mats(); [-0.095, 0.095].forEach(z => { g.add(cyl(0.078, 0.078, 0.03, M.black, V(0.315, 0.57, z), [0, 0, Math.PI / 2 + 0.22], 32)); for (let i = 0; i < 6; i++) { const m = rbox(0.004, 0.065, 0.02, M.matte, V(0.3, 0.57, z), [i / 6 * Math.PI, 0, 0.22], 0.002); m.translateY(0.03); g.add(m); } }); };
B.pump = g => { const M = mats(); g.add(lathe([[0, 0], [0.042, 0], [0.04, 0.03], [0, 0.035]], M.engCover, V(0.08, 0.28, -0.155), 40, [Math.PI / 2, 0, 0])); boltRing(g, V(0.08, 0.28), 0.036, 4, -0.19, M.bolt, 0.0035); g.add(cyl(0.025, 0.025, 0.03, M.engCover, V(-0.02, 0.62, 0.0), [0, 0, 0.3])); };
// Kraftstoff
B.tank = g => {
  const M = mats();
  g.add(loft([{ x: 0.425, y: 0.858, w: 0.05, t: 0.03, b: 0.035, p: 2.4 }, { x: 0.395, y: 0.874, w: 0.12, t: 0.066, b: 0.06, p: 2.6 }, { x: 0.32, y: 0.885, w: 0.158, t: 0.08, b: 0.07, p: 2.9 }, { x: 0.22, y: 0.886, w: 0.172, t: 0.086, b: 0.075, p: 3.1 }, { x: 0.12, y: 0.866, w: 0.166, t: 0.08, b: 0.07, p: 3 }, { x: 0.03, y: 0.835, w: 0.138, t: 0.062, b: 0.06, p: 2.8 }, { x: -0.03, y: 0.812, w: 0.1, t: 0.042, b: 0.05, p: 2.6 }, { x: -0.055, y: 0.8, w: 0.045, t: 0.02, b: 0.03, p: 2.4 }], M.tankP, { nu: 90, nv: 90 }));
  g.add(lathe([[0, 0], [0.043, 0], [0.045, 0.004], [0.04, 0.008], [0, 0.008]], M.black, V(0.29, 0.963, 0), 40, [0, 0, 0.12])); g.add(cyl(0.031, 0.031, 0.006, M.mag, V(0.29, 0.972, 0), [0, 0, 0.12], 40));
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.add(hex(0.0035, 0.004, M.bolt, V(0.29 + Math.cos(a) * 0.037, 0.97, Math.sin(a) * 0.037), 'y')); }
};
B.airbox = g => { const M = mats(); g.add(rbox(0.26, 0.11, 0.27, M.black, V(0.17, 0.74), [0, 0, -0.1], 0.03)); [-1, 1].forEach(s => g.add(pipe([V(0.55, 0.62, s * 0.06), V(0.45, 0.7, s * 0.09), V(0.3, 0.74, s * 0.1)], 0.03, M.satin, false, 24, 14))); };
B.tb = g => { const M = mats(); [-0.12, -0.04, 0.04, 0.12].forEach(z => { g.add(cyl(0.025, 0.025, 0.08, M.alu, V(0.08, 0.66, z), [0, 0, 0.7])); g.add(rbox(0.02, 0.014, 0.014, M.black, V(0.1, 0.69, z + 0.02), [0, 0, 0.7], 0.004)); }); g.add(rod(V(0.1, 0.7, -0.15), V(0.1, 0.7, 0.15), 0.006, M.steel, 8)); g.add(pipe([V(0.1, 0.71, -0.15), V(0.12, 0.74, -0.16), V(0.15, 0.75, -0.14)], 0.004, M.hose, false, 12, 6)); };
// Rahmen
B.frameMain = g => {
  const M = mats();
  [-1, 1].forEach(s => {
    g.add(sweep([fk(0.56, 0.08, s * 0.055), V(0.33, 0.78, s * 0.13), V(0.18, 0.745, s * 0.165), V(0.02, 0.7, s * 0.17), V(-0.1, 0.645, s * 0.165), V(-0.152, 0.56, s * 0.155), V(-0.162, 0.44, s * 0.15), V(-0.16, 0.31, s * 0.145)],
      [{ w: 0.02, h: 0.045 }, { w: 0.022, h: 0.058 }, { w: 0.024, h: 0.06 }, { w: 0.024, h: 0.058 }, { w: 0.022, h: 0.05 }, { w: 0.02, h: 0.06 }, { w: 0.02, h: 0.07 }, { w: 0.02, h: 0.05 }], M.frame, { nu: 80, nv: 24, p: 5 }));
    g.add(sweep([fk(0.5, 0.07, s * 0.05), V(0.36, 0.62, s * 0.1), V(0.26, 0.55, s * 0.125)], [{ w: 0.016, h: 0.03 }, { w: 0.016, h: 0.026 }, { w: 0.016, h: 0.022 }], M.frame, { nu: 24, nv: 16 }));
    for (let i = 0; i < 4; i++) g.add(rbox(0.006, 0.09, 0.004, M.matte, V(0.28 - i * 0.09, 0.77 - i * 0.025, s * (0.168 + 0.024)), [0, 0, 0.25 + i * 0.05], 0.002));   // Rippen
    g.add(hex(0.012, 0.01, M.bolt, V(-0.155, 0.55, s * 0.18))); g.add(hex(0.012, 0.01, M.bolt, V(0.2, 0.52, s * 0.14)));
  });
  g.add(rod(fk(0.46, 0.045), fk(0.67, 0.045), 0.034, M.frame, 32));
  g.add(rod(V(-0.12, 0.64, -0.16), V(-0.12, 0.64, 0.16), 0.018, M.frame)); g.add(rod(V(-0.15, 0.33, -0.15), V(-0.15, 0.33, 0.15), 0.016, M.frame));
};
B.subframe = g => { const M = mats(); [-1, 1].forEach(s => { g.add(sweep([V(-0.12, 0.66, s * 0.1), V(-0.45, 0.78, s * 0.085), V(-0.74, 0.87, s * 0.06)], [{ w: 0.012, h: 0.016 }, { w: 0.011, h: 0.014 }, { w: 0.01, h: 0.012 }], M.frame, { nu: 30, nv: 14 })); g.add(rod(V(-0.18, 0.5, s * 0.12), V(-0.5, 0.79, s * 0.08), 0.01, M.frame, 12)); }); [-0.38, -0.62].forEach(x => g.add(rod(V(x, tab([[-0.62, 0.84], [-0.38, 0.77]])(x), -0.08), V(x, tab([[-0.62, 0.84], [-0.38, 0.77]])(x), 0.08), 0.008, M.frame, 10))); };
B.pegs = g => {
  const M = mats();
  [-1, 1].forEach(s => {
    const z = s * 0.172, sh = new THREE.Shape(); sh.moveTo(-0.06, 0.09); sh.quadraticCurveTo(0.02, 0.1, 0.05, 0.06); sh.lineTo(0.04, -0.02); sh.quadraticCurveTo(0.0, -0.06, -0.05, -0.04); sh.quadraticCurveTo(-0.08, 0.02, -0.06, 0.09);
    [[0.0, 0.03, 0.012], [-0.025, -0.01, 0.009], [0.02, -0.01, 0.008]].forEach(([x, y, r]) => { const h = new THREE.Path(); h.absarc(x, y, r, 0, TAU, true); sh.holes.push(h); });
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2 }); geo.translate(0, 0, -0.004); g.add(mk(geo, M.alu, V(-0.2, 0.44, z), [0, 0, -0.15]));
    g.add(rod(V(-0.24, 0.396, z), V(-0.24, 0.396, s * 0.235), 0.0095, M.alu, 12)); for (let i = 0; i < 6; i++) g.add(rod(V(-0.252 + i * 0.005, 0.405, s * 0.18), V(-0.252 + i * 0.005, 0.405, s * 0.232), 0.0015, M.steel, 4));
    g.add(rbox(0.12, 0.045, 0.01, M.black, V(-0.43, 0.56, s * 0.14), [0, 0, 0.5], 0.004)); g.add(rod(V(-0.46, 0.53, s * 0.14), V(-0.46, 0.53, s * 0.2), 0.0085, M.rubber, 10));
  });
  g.add(sweep([V(-0.215, 0.425, -0.195), V(-0.15, 0.39, -0.2), V(-0.08, 0.36, -0.205)], [{ w: 0.004, h: 0.008 }, { w: 0.004, h: 0.006 }], M.alu, { nu: 16, nv: 10 })); g.add(rod(V(-0.08, 0.36, -0.2), V(-0.08, 0.36, -0.235), 0.006, M.alu, 8));
};
B.stand = g => { const M = mats(); g.add(rod(V(-0.06, 0.29, -0.16), V(-0.3, 0.26, -0.2), 0.011, M.black, 10)); g.add(rbox(0.04, 0.008, 0.03, M.black, V(-0.31, 0.258, -0.2), null, 0.003)); };
// Windschild-Schnitte: Unterkante (Winkel a0) bleibt fest, Höhe so skaliert, dass die Oberkante genau auf SPECS.height liegt
function screenSections() {
  const S = [{ x: 0.865, y: 0.75, w: 0.105, t: 0.1 }, { x: 0.78, y: 0.766, w: 0.158, t: 0.175 }, { x: 0.68, y: 0.776, w: 0.178, t: 0.245 }, { x: 0.59, y: 0.781, w: 0.17, t: 0.275 }, { x: 0.55, y: 0.782, w: 0.15, t: 0.262 }];
  const p = 1.75, s0 = se(Math.sin(0.62), 2 / p), top = S.reduce((a, q) => (q.y + q.t > a.y + a.t ? q : a));
  const k = (ANCH.screenTop - (top.y + top.t * s0)) / (top.t * (1 - s0));
  return S.map(q => { const base = q.y + q.t * s0; return { x: q.x, y: base - k * q.t * s0, w: q.w, t: k * q.t, b: 0.01, p }; });
}
// Verkleidung
B.nose = g => {
  const M = mats();
  const NS = [{ x: 0.982, y: 0.732, w: 0.009, t: 0.010, b: 0.01, p: 1.6 }, { x: 0.962, y: 0.74, w: 0.056, t: 0.032, b: 0.04, p: 1.8 }, { x: 0.905, y: 0.752, w: 0.11, t: 0.060, b: 0.072, p: 2.0 }, { x: 0.81, y: 0.765, w: 0.158, t: 0.084, b: 0.09, p: 2.25 }, { x: 0.71, y: 0.775, w: 0.18, t: 0.094, b: 0.095, p: 2.5 }, { x: 0.6, y: 0.78, w: 0.19, t: 0.099, b: 0.095, p: 2.8 }];
  // Scheibe
  if (!NOSE_V2) g.add(loft(screenSections(), M.screen, { a0: 0.62, a1: Math.PI - 0.62, nu: 40, nv: 30 }));
  [-1, 1].forEach(s => {
    // Spiegel mit Blinker
    mirrorUnit(g, s, M);
    // seitliche Lufteinlässe der Nase
  });
  // Innenverkleidung & Instrument
  if (!NOSE_V2) g.add(surf((u, v) => V(lerp(0.58, 0.48, u), lerp(0.84, 0.92, u) + v * 0.0, lerp(-0.17, 0.17, v)), 6, 10, M.satin));
  g.add(rbox(0.035, 0.11, 0.18, M.black, V(0.585, 0.93, 0), [0, 0, -0.75], 0.012));
  g.add(mk(new THREE.PlaneGeometry(0.15, 0.08), M.dash, V(0.585 - Math.cos(0.75) * 0.019, 0.93 + Math.sin(0.75) * 0.019, 0), [0, -Math.PI / 2, 0]).rotateOnWorldAxis(V(0, 0, 1), -0.75));
};
[-1, 1].forEach(s => {
  B[s < 0 ? 'sideL' : 'sideR'] = g => {
    const M = mats(), x0 = 0.02, x1 = 0.7;
    const top = tab([[0.02, 0.64], [0.12, 0.7], [0.25, 0.75], [0.4, 0.785], [0.55, 0.792], [0.7, 0.79]]), bot = tab([[0.02, 0.33], [0.1, 0.26], [0.25, 0.24], [0.36, 0.28], [0.47, 0.4], [0.58, 0.54], [0.7, 0.64]]);
    const wz = tab([[0.02, 0.175], [0.15, 0.198], [0.35, 0.206], [0.55, 0.207], [0.7, 0.205]]);
    g.add(surf((u, v) => { const x = lerp(x0, x1, u), b = bot(x), t = top(x), y = lerp(b, t, v), yy = (v - 0.55) / 0.55; let z = wz(x) - 0.035 * yy * yy - (v > 0.82 ? (v - 0.82) ** 2 * 1.6 : 0); return V(x, y, s * z); }, 70, 34, s < 0 ? M.sidePL : M.sideP));
    // Innenverkleidung hinter dem Luftauslass
    g.add(surf((u, v) => V(lerp(0.45, 0.66, u), lerp(0.36, 0.66, v), s * 0.165), 4, 4, M.satin));
  };
});
B.belly = g => { const M = mats(); [-1, 1].forEach(sd => g.add(surf((u, v) => { const x = lerp(0.3, -0.14, u), a = lerp(0.75, 1, v), ac = Math.min(a, 0.8), t = sstep(0.8, 1, a), front = Math.max(0, (x - 0.2) / 0.14); const y = 0.15 + 0.12 * ac ** 1.6 + front * 0.1 - (x < -0.05 ? (x + 0.05) * 0.3 : 0) + 0.004 * t; return V(x, y, sd * lerp(ac * (0.17 - front * 0.03), 0.198 - front * 0.03, t));   /* oben waagrechter Steg bis unter die Seitenverkleidung, unter der Wasserpumpe */ }, 40, 8, M.satin))); };   // nur Seitenschalen, Mitte offen
B.fender = g => {
  const M = mats();
  g.add(surf((u, v) => { const a = lerp(0.95, 2.05, u), r = 0.326 + 0.01 * Math.sin(u * Math.PI), vv = lerp(-1, 1, v), z = vv * (0.064 + 0.008 * Math.sin(u * Math.PI)); return V(FA.x + Math.cos(a) * (r + 0.02 * (1 - vv * vv)), FA.y + Math.sin(a) * (r + 0.02 * (1 - vv * vv)), z); }, 50, 16, M.gloss));
  [-1, 1].forEach(s => g.add(surf((u, v) => { const a = lerp(1.0, 1.75, u); return V(FA.x + Math.cos(a) * lerp(0.28, 0.335, v), FA.y + Math.sin(a) * lerp(0.28, 0.335, v), s * 0.078); }, 12, 4, M.gloss)));
};
// Sitzbank: Profil zwischen Tank/Sitz-Übergang (ANCH.seatFront) und Sitzende (ANCH.seatRear); Sitzfläche = Sitzhöhe + dh, tiefster Punkt genau SPECS.seatHeight
function seatSections() {
  const X0 = ANCH.seatFront.x, X1 = ANCH.seatRear.x + 0.03, H = ANCH.seatH, rise0 = ANCH.seatFront.y - H;
  // Anteil Länge, Sitzfläche über Sitzhöhe, Unterkante (Sitzbankträger) unter Sitzhöhe, Halbbreite, Polsterwölbung oben, Formexponent
  const P = [[0, rise0, 0.012, 0.05, 0.012, 2.4], [0.121, 0.006, 0.03, 0.1, 0.03, 2.6], [0.303, 0, 0.042, 0.13, 0.038, 2.8], [0.515, 0.002, 0.04, 0.138, 0.04, 2.9], [0.727, 0.01, 0.015, 0.13, 0.038, 2.8], [0.909, 0.035, -0.006, 0.11, 0.03, 2.6], [1, 0.037, -0.006, 0.07, 0.016, 2.4]];   // Unterseite liegt auf Rahmenheck/Batterie, vorn dünne Lippe auf dem Tank
  return P.map(([f, dh, lo, w, t, p]) => { const y = H + dh - t; return { x: lerp(X0, X1, f), y, w, t, b: y - (H - lo), p }; });
}
B.seat = g => {
  const M = mats(), SEAM = std(0x34363a, 0.1, 0.6);
  const S = seatSections();
  g.add(loft(S.slice().reverse(), M.seat, { nu: 60, nv: 64 }));                                                                                     // Polster mit Bezug
  g.add(loft(S.slice(1, 6).reverse().map(s => ({ ...s, t: s.t * 1.012, w: s.w * 1.0 })), M.grip, { a0: Math.PI / 2 - 0.55, a1: Math.PI / 2 + 0.55, nu: 40, nv: 16 }));   // rutschfester Mittelbereich
  [-1, 1].forEach(s => g.add(pipe(S.slice(1, 6).map(q => V(q.x, q.y + q.t * 0.86, s * q.w * 0.66)), 0.0022, SEAM, false, 40, 6)));      // Ziernähte
  [-1, 1].forEach(s => g.add(pipe(S.map(q => V(q.x, q.y - q.b * 0.2, s * q.w * 1.003)), 0.0025, SEAM, false, 50, 6)));                   // Keder an der Seite
  g.add(rbox(0.2, 0.008, 0.13, M.black, V(-0.16, 0.784, 0), null, 0.003));                                                           // Sitzbankträger
};
// Heckschale: Profilpunkte hängen an berechneten Ankern – Anfang am Sitzende (REF.seatRearX), Ende an der Heckspitze (REF.tailTipX), Höhen relativ zur Sitzhöhe (SPECS.seatHeight)
// Heckunterteil-Wanne (schwarz) unter dem Rahmenheck: Querschnitte; Rahmenheck-Oberholm liegt 16 mm über ihrer Mitte
const TRAY = [{ x: -0.34, y: 0.735, w: 0.1, t: 0.035, b: 0.02, p: 3 }, { x: -0.5, y: 0.77, w: 0.1, t: 0.05, b: 0.028, p: 3 }, { x: -0.68, y: 0.83, w: 0.078, t: 0.05, b: 0.03, p: 3 }, { x: -0.8, y: 0.87, w: 0.05, t: 0.04, b: 0.03, p: 2.6 }, { x: -0.84, y: 0.885, w: 0.02, t: 0.02, b: 0.02, p: 2 }];
function tailSections() {
  const X0 = ANCH.seatRear.x + 0.03, X1 = ANCH.tailTip.x + 0.01, H = ANCH.seatH;
  //            Anteil Länge, Höhe über Sitzhöhe, Halbbreite, oben, unten, Formexponent
  // schlanker Keil wie Serie (aus Referenz-Seitenbild): vorn an der Sitzbank, steigt flach zur Spitze
  const P = [[0, 0.025, 0.145, 0.04, 0.1, 3.4], [0.234, 0.08, 0.14, 0.06, 0.12, 3.8], [0.467, 0.105, 0.118, 0.055, 0.11, 4], [0.701, 0.122, 0.08, 0.045, 0.09, 4], [0.888, 0.132, 0.055, 0.03, 0.06, 3.6], [0.97, 0.137, 0.035, 0.018, 0.024, 3], [1, 0.14, 0.012, 0.006, 0.01, 2]];
  return P.map(([f, dy, w, t, b, p]) => ({ x: lerp(X0, X1, f), y: H + dy, w, t, b, p }));
}
B.tail = g => {
  const M = mats();
  g.add(loft(tailSections(), M.tailP, { nu: 60, nv: 64 }));
  // Soziuspolster: schwarzes Feld in der Hecktextur (wie Serie), kein separates Teil mehr
  if (0) g.add(loft([{ x: -0.35, y: 0.83, w: 0.097, t: 0.01, b: 0.012, p: 4.4 }, { x: -0.41, y: 0.866, w: 0.118, t: 0.026, b: 0.012, p: 4.4 }, { x: -0.51, y: 0.906, w: 0.108, t: 0.03, b: 0.012, p: 4.4 }, { x: -0.6, y: 0.94, w: 0.086, t: 0.024, b: 0.012, p: 4.4 }, { x: -0.66, y: 0.955, w: 0.046, t: 0.012, b: 0.012, p: 4.4 }], M.seat, { a0: 0.05, a1: Math.PI - 0.05, nu: 36, nv: 30 }));
  if (0) g.add(mk(new THREE.SphereGeometry(1, 28, 14, 0, TAU, 0, Math.PI / 2), M.black, V(-0.6, 0.966, 0), [0, 0, 0.32], [0.03, 0.006, 0.04]));
  // seitliche Abdeckungen unter der Fahrersitzbank
  [-1, 1].forEach(s => g.add(surf((u, v) => V(lerp(-0.15, -0.34, u), lerp(0.68, 0.762, v) + u * 0.012, s * (0.147 + 0.008 * Math.sin(Math.PI * v))), 20, 8, M.satin)));
  // Heckunterteil (schwarz) schließt die Lücke zwischen Heck, Kennzeichenhalter und Rahmenheck
  g.add(loft(TRAY, M.satin, { a0: Math.PI, a1: TAU, nu: 40, nv: 18 }));   // oben offene Wanne, das Rahmenheck liegt darin
  [-0.45, -0.62].forEach(x => [-1, 1].forEach(s => place(g, 'button', 5, V(x, tab([[-0.62, 0.81], [-0.45, 0.76]])(x), s * 0.1), V(0, 0, s), M.black)));
  // LED-Rücklicht am Heckende
  g.add(loft([{ x: -0.815, y: 0.942, w: 0.05, t: 0.016, b: 0.016, p: 2.4 }, { x: -0.845, y: 0.952, w: 0.032, t: 0.012, b: 0.012, p: 2.2 }, { x: -0.858, y: 0.956, w: 0.01, t: 0.005, b: 0.005, p: 2 }], M.red, { nu: 12, nv: 20 }));
  // kurzer Kennzeichenhalter mit Blinkern
  g.add(sweep([V(-0.78, 0.885, 0), V(-0.86, 0.862, 0), V(-0.94, 0.852, 0), V(-0.985, 0.835, 0), V(-0.993, 0.765, 0)], [{ w: 0.05, h: 0.008 }, { w: 0.06, h: 0.008 }, { w: 0.07, h: 0.008 }, { w: 0.08, h: 0.008 }, { w: 0.08, h: 0.008 }], M.black, { nu: 16, nv: 12 }));
  g.add(rbox(0.01, 0.13, 0.25, M.plate, V(-1.0, 0.7, 0), [0, 0, -0.27], 0.008)); g.add(rbox(0.012, 0.13, 0.035, M.blue, V(-1.001, 0.7, -0.105), [0, 0, -0.27], 0.006));
  g.add(rbox(0.014, 0.137, 0.257, M.black, V(-0.997, 0.701, 0), [0, 0, -0.27], 0.008));
  [-1, 1].forEach(s => { g.add(rod(V(-0.94, 0.852, s * 0.04), V(-0.94, 0.852, s * 0.11), 0.005, M.black, 8)); g.add(mk(new THREE.SphereGeometry(1, 16, 12), M.amber, V(-0.945, 0.852, s * 0.12), null, [0.012, 0.01, 0.016])); });
  g.add(cyl(0.006, 0.006, 0.012, M.led, V(-0.962, 0.793, 0)));
};
// Elektrik
B.battery = g => { const M = mats(); g.add(rbox(0.11, 0.09, 0.07, M.batt, V(-0.24, 0.72), null, 0.006)); [-0.02, 0.02].forEach((z, i) => g.add(cyl(0.006, 0.006, 0.012, i ? M.red : M.black, V(-0.21, 0.77, z)))); };
B.dash = g => { const M = mats(); g.add(cyl(0.022, 0.022, 0.022, M.alu, fk(0.66, -0.06, 0.0).add(V(0.0, 0.02)), [0, 0, RAKE], 24)); g.add(cyl(0.01, 0.01, 0.024, M.black, fk(0.66, -0.06, 0.0).add(V(0.0, 0.022)), [0, 0, RAKE], 12)); };
B.abs = g => { const M = mats(); g.add(rbox(0.1, 0.08, 0.09, M.matte, V(-0.46, 0.66, 0.0), null, 0.01)); [-0.02, 0.0, 0.02].forEach(z => g.add(pipe([V(-0.41, 0.66, z), V(-0.36, 0.64, z * 2), V(-0.3, 0.6, z * 3)], 0.0025, M.steel, false, 12, 6))); g.add(rbox(0.12, 0.02, 0.1, M.black, V(-0.47, 0.711, 0.0), null, 0.005)); };

// ===================== Verbindungselemente =====================
const YAX = V(0, 1, 0), ZAX = V(0, 0, 1);
// Schraubenkopf entlang +y, Auflage bei y = 0; d = Gewinde-Ø in mm
export function fastener(d = 6, kind = 'hex', mat) {
  const M = mats(), m = mat || M.bolt, s = d / 1000, f = new THREE.Group();
  const add = (geo, mt, y) => { const o = new THREE.Mesh(geo, mt); o.position.y = y; o.castShadow = true; f.add(o); return o; };
  if (kind === 'button') {                                   // Linsenkopf (Verkleidung)
    add(new THREE.CylinderGeometry(s * 1.15, s * 1.2, s * 0.12, 20), m, s * 0.06);
    const h = add(new THREE.SphereGeometry(s * 1.0, 20, 10, 0, TAU, 0, Math.PI / 2), m, s * 0.12); h.scale.y = 0.42;
    add(new THREE.CylinderGeometry(s * 0.36, s * 0.36, s * 0.1, 6), M.black, s * 0.52);
  } else if (kind === 'rivet') {                             // Spreizniete (Verkleidungsclip): flacher Kopf mit Spreizstift
    const h = add(new THREE.SphereGeometry(s * 1.1, 18, 8, 0, TAU, 0, Math.PI / 2), m, 0); h.scale.y = 0.28;
    add(new THREE.CylinderGeometry(s * 0.32, s * 0.32, s * 0.36, 10), M.black, s * 0.16);
  } else if (kind === 'blind') {                             // Blindniete (Endtopf, Hitzeschild)
    const h = add(new THREE.SphereGeometry(s * 0.95, 14, 6, 0, TAU, 0, Math.PI / 2), m, 0); h.scale.y = 0.35;
    add(new THREE.CylinderGeometry(s * 0.28, s * 0.28, s * 0.1, 10), M.black, s * 0.32);
  } else if (kind === 'socket') {                            // Innensechskant / Torx
    add(new THREE.CylinderGeometry(s * 0.82, s * 0.85, s * 0.7, 24), m, s * 0.35);
    add(new THREE.CylinderGeometry(s * 0.38, s * 0.38, s * 0.08, 6), M.black, s * 0.71);
  } else if (kind === 'nut') {                               // Mutter mit Bolzenende
    add(new THREE.CylinderGeometry(s * 0.92, s * 0.92, s * 0.8, 6), m, s * 0.4);
    add(new THREE.CylinderGeometry(s * 0.5, s * 0.5, s * 0.5, 14), M.steel, s * 1.05);
  } else {                                                   // Flanschschraube Sechskant
    add(new THREE.CylinderGeometry(s * 1.05, s * 1.1, s * 0.16, 24), m, s * 0.08);
    add(new THREE.CylinderGeometry(s * 0.82, s * 0.82, s * 0.62, 6), m, s * 0.47);
    add(new THREE.CylinderGeometry(s * 0.72, s * 0.82, s * 0.06, 6), m, s * 0.81);
  }
  return f;
}
export function place(g, kind, d, pos, dir, mat) {
  // auf die nächste Fläche des Bauteils setzen, falls der Kopf frei in der Luft stehen würde
  const n = dir.clone().normalize(), ms = []; g.updateMatrixWorld(true); g.traverse(o => { if (o.isMesh && !o.userData.fst) ms.push(o); });
  if (ms.length) { const rc = new THREE.Raycaster(pos.clone().addScaledVector(n, 0.02), n.clone().negate(), 0, 0.07); const h = rc.intersectObjects(ms, false)[0]; if (h && h.distance > 0.021) pos = h.point; }
  const f = fastener(d, kind, mat); f.traverse(o => o.userData.fst = true); f.position.copy(pos); f.quaternion.setFromUnitVectors(YAX, dir.clone().normalize()); g.add(f); return f;
}
// Schrauben auf eine Fläche setzen: Strahl von o in Richtung dir, Kopf entlang der Flächennormalen
export function screwsOn(g, list, kind = 'button', d = 5, mat) {
  g.updateMatrixWorld(true); const ms = []; g.traverse(o => o.isMesh && ms.push(o));
  const rc = new THREE.Raycaster();
  list.forEach(([o, dir]) => {
    const dv = dir.clone().normalize(); rc.set(o, dv); const h = rc.intersectObjects(ms, false)[0]; if (!h || !h.face) return;
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.dot(dv) > 0) n.negate();
    place(g, kind, d, h.point, n, mat);
  });
}
function along(m, dir) { m.quaternion.setFromUnitVectors(YAX, dir.clone().normalize()); return m; }
const latheAlong = (prof, mat, base, dir, seg = 40) => { const m = mk(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), seg), mat, base); return along(m, dir); };

// ===================== Motor nach Handbuch 9-2 =====================
const cyN = V(-Math.cos(CYL), Math.sin(CYL));                       // senkrecht zur Zylinderachse, nach hinten
const E = (t, n = 0, z = 0) => crank.clone().addScaledVector(cyU, t).addScaledVector(cyN, n).setZ(z);
const RC = [0, 0, -CYL], Z4 = [-0.12, -0.04, 0.04, 0.12];
const CER = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.35, metalness: 0 });

B.block = g => {
  const M = mats();
  g.add(rbox(0.112, 0.14, 0.31, M.eng, E(0.13), RC, 0.02));
  Z4.forEach(z => g.add(cyl(0.036, 0.036, 0.13, M.eng, E(0.135, -0.03, z), RC, 32)));          // Zylinderwölbungen vorn
  g.add(rbox(0.118, 0.004, 0.316, M.engCover, E(0.2), RC, 0.001));                                 // Kopfdichtung
  g.add(rbox(0.07, 0.165, 0.045, M.eng, E(0.14, 0, 0.17), RC, 0.015));                             // Steuerkettenschacht rechts
  g.add(rod(E(0.12, 0.054, -0.12), E(0.12, 0.085, -0.12), 0.009, M.engCover, 16));                 // Kühlmittelanschluss
  g.add(pipe([E(0.12, 0.085, -0.12), E(0.1, 0.12, -0.14), E(0.04, 0.15, -0.16)], 0.011, M.hose, false, 20, 10));
  g.add(rod(E(0.1, 0.054, 0.0), E(0.1, 0.068, 0.0), 0.012, M.black, 20)); place(g, 'hex', 8, E(0.1, 0.068, 0), cyN);   // Klopfsensor
  // Steuerkettenspanner hinten rechts
  g.add(rbox(0.01, 0.07, 0.03, M.alu, E(0.17, 0.058, 0.12), RC, 0.004));
  g.add(rod(E(0.17, 0.06, 0.12), E(0.17, 0.1, 0.12), 0.012, M.alu, 20)); place(g, 'hex', 12, E(0.17, 0.1, 0.12), cyN);
  [0.145, 0.195].forEach(t => place(g, 'hex', 6, E(t, 0.063, 0.12), cyN));
  // Stehbolzen-Muttern am Zylinderfuß
  [-0.155, 0.155].forEach(z => [-0.045, 0.045].forEach(n => place(g, 'hex', 6, E(0.07, n, z), V(0, 0, Math.sign(z)))));
};
B.head = g => {
  const M = mats();
  g.add(rbox(0.132, 0.095, 0.33, M.eng, E(0.247), RC, 0.018));
  g.add(rbox(0.136, 0.007, 0.334, M.engCover, E(0.292), RC, 0.003));                               // Dichtfläche Deckel
  Z4.forEach(z => {
    g.add(rod(E(0.235, -0.074, z), E(0.235, -0.062, z), 0.025, M.engCover, 28));                     // Auslassflansch
    g.add(rod(E(0.235, -0.0745, z), E(0.235, -0.0735, z), 0.017, M.black, 24));
    [-1, 1].forEach(s => g.add(rod(E(0.235, -0.074, z + s * 0.027), E(0.235, -0.088, z + s * 0.027), 0.003, M.steel, 8)));
    g.add(rod(E(0.252, 0.06, z), E(0.252, 0.072, z), 0.031, M.engCover, 28));                        // Einlassflansch
  });
  [-0.08, 0, 0.08].forEach(z => g.add(rbox(0.012, 0.06, 0.008, M.eng, E(0.24, -0.066, z), RC, 0.003)));   // Gussrippen
  [-1, 1].forEach(s => [-0.03, 0.03].forEach(n => { g.add(rod(E(0.272, n, s * 0.163), E(0.272, n, s * 0.171), 0.017, M.engCover, 24)); }));
  g.add(rbox(0.04, 0.03, 0.04, M.engCover, E(0.24, 0.07, -0.14), RC, 0.008));                       // Thermostatgehäuse
  g.add(rod(E(0.24, 0.085, -0.14), E(0.24, 0.1, -0.14), 0.007, M.gold, 12));                          // ECT-Sensor
  g.add(rbox(0.016, 0.014, 0.02, M.black, E(0.24, 0.106, -0.14), RC, 0.003));
  [0.2, 0.28].forEach(t => place(g, 'hex', 6, E(t, 0.02, 0.1925), ZAX));                              // Schrauben Kettenschacht
};
B.vcover = g => {
  const M = mats();
  g.add(rbox(0.118, 0.008, 0.336, M.black, E(0.299), RC, 0.003));                                   // Dichtung
  g.add(rbox(0.11, 0.03, 0.322, M.engCover, E(0.317), RC, 0.013));
  g.add(rbox(0.06, 0.016, 0.3, M.engCover, E(0.336, 0.004), RC, 0.008));                            // Mittelrücken
  [-0.036, 0.042].forEach(n => g.add(rbox(0.004, 0.006, 0.29, M.eng, E(0.332, n), RC, 0.002)));     // Zierlinien
  Z4.forEach(z => g.add(rod(E(0.343, 0, z), E(0.346, 0, z), 0.016, M.black, 24)));                   // Kerzenschächte
  [-0.08, 0.08].forEach(z => {                                                                       // PAIR-Membranventildeckel
    g.add(rbox(0.04, 0.016, 0.05, M.engCover, E(0.336, 0.042, z), RC, 0.006));
    [-1, 1].forEach(s => place(g, 'hex', 6, E(0.344, 0.042, z + s * 0.018), cyU));
    g.add(rod(E(0.344, 0.05, z), E(0.36, 0.064, z), 0.006, M.engCover, 14));
    g.add(pipe([E(0.36, 0.064, z), E(0.385, 0.09, z * 0.6), E(0.4, 0.11, 0)], 0.007, M.hose, false, 20, 10));
  });
  [[-0.155, -0.02], [0.155, -0.02], [-0.08, -0.04], [0.08, -0.04]].forEach(([z, n]) => {             // Deckelschrauben mit Gummischeibe
    g.add(rod(E(0.331, n, z), E(0.337, n, z), 0.01, M.black, 18)); place(g, 'hex', 6, E(0.337, n, z), cyU);
  });
  g.add(rbox(0.05, 0.012, 0.04, M.engCover, E(0.335, 0.03, -0.14), RC, 0.005));                    // Entlüftungsabdeckung
  [[-0.155, 0.015], [-0.125, 0.015], [-0.14, 0.046]].forEach(([z, n]) => place(g, 'hex', 6, E(0.341, n, z), cyU));
};
B.plugs = g => {
  const M = mats();
  Z4.forEach(z => {
    g.add(rod(E(0.255, 0, z), E(0.275, 0, z), 0.006, M.steel, 12));       // Gewinde
    g.add(rod(E(0.275, 0, z), E(0.285, 0, z), 0.0085, M.steel, 6));       // Sechskant
    g.add(rod(E(0.285, 0, z), E(0.31, 0, z), 0.0055, CER, 16));           // Isolator
    g.add(rod(E(0.31, 0, z), E(0.36, 0, z), 0.0105, M.black, 20));        // Stabzündspule
    g.add(rbox(0.03, 0.026, 0.034, M.black, E(0.372, 0.004, z), RC, 0.006));
    g.add(rbox(0.016, 0.014, 0.02, M.engCover, E(0.374, 0.026, z), RC, 0.003));
    g.add(pipe([E(0.374, 0.034, z), E(0.376, 0.044, z * 0.95)], 0.003, M.black, false, 6, 6));
  });
  g.add(pipe([E(0.376, 0.045, 0.15), E(0.376, 0.046, 0.04), E(0.376, 0.046, -0.04), E(0.374, 0.048, -0.15), E(0.362, 0.07, -0.163)], 0.005, M.black, false, 60, 8));
};
{ const old = B.case; B.case = g => {
  old(g); const M = mats();
  g.add(rbox(0.364, 0.004, 0.304, M.engCover, V(-0.01, 0.4), null, 0.001));                         // Gehäusetrennung
  [-0.16, -0.11, 0.06, 0.11, 0.155].forEach(x => [-1, 1].forEach(s => place(g, 'hex', 7, V(x, 0.405, s * 0.151), V(0, 0, s))));
  [-0.14, -0.07, 0.0, 0.07, 0.14].forEach(x => [-0.09, 0.09].forEach(z => place(g, 'hex', 8, V(x, 0.231, z), V(0, -1, 0))));
  place(g, 'hex', 10, V(-0.13, 0.29, -0.151), V(0, 0, -1)); g.add(pipe([V(-0.13, 0.29, -0.16), V(-0.15, 0.3, -0.17), V(-0.2, 0.33, -0.16)], 0.002, M.black, false, 10, 6));   // Neutralschalter
}; }

// ===================== Ansaugung nach Handbuch 6-2 =====================
const IP0 = E(0.25, 0.066), ID = V(-0.238, 0.97, 0).normalize(), IR = V(-ID.y, ID.x, 0);
const IA = (t, z = 0, r = 0) => IP0.clone().addScaledVector(ID, t).addScaledVector(IR, r).setZ(z);
const ITH = Math.atan2(-ID.x, ID.y);
B.tb = g => {
  const M = mats(), injD = IR.clone().multiplyScalar(0.9).addScaledVector(ID, 0.45).normalize();
  Z4.forEach(z => {
    g.add(latheAlong([[0.023, 0], [0.031, 0], [0.031, 0.004], [0.028, 0.007], [0.029, 0.02], [0.031, 0.022], [0.031, 0.026], [0.023, 0.026], [0.023, 0]], M.black, IA(0, z), ID));   // Ansaugstutzen (Gummi)
    g.add(latheAlong([[0.0296, 0.01], [0.0308, 0.01], [0.0308, 0.017], [0.0296, 0.017]], M.steel, IA(0, z), ID));                   // Schelle
    place(g, 'hex', 5, IA(0.0135, z, -0.031), IR.clone().negate());
    g.add(latheAlong([[0.023, 0.026], [0.035, 0.026], [0.035, 0.031], [0.029, 0.035], [0.029, 0.075], [0.031, 0.08], [0.031, 0.088], [0.023, 0.088], [0.023, 0.026]], M.alu, IA(0, z), ID));   // Drosselbohrung 46 mm
    const bf = cyl(0.0224, 0.0224, 0.0015, M.alu, IA(0.05, z)); along(bf, ID.clone().applyAxisAngle(ZAX, 0.26)); g.add(bf);           // Drosselklappe
    const b0 = IA(0.06, z, 0.03);
    g.add(rod(IA(0.055, z, 0.024), b0, 0.009, M.alu, 16));                                                                            // Injektor-Aufnahme
    g.add(rod(b0, b0.clone().addScaledVector(injD, 0.028), 0.0062, M.black, 16));                                                    // primäres Einspritzventil
    g.add(rbox(0.012, 0.016, 0.016, M.engCover, b0.clone().addScaledVector(injD, 0.022).addScaledVector(ZAX, 0.012), [0, 0, ITH], 0.003));
  });
  [-0.08, 0, 0.08].forEach(z => g.add(rbox(0.02, 0.04, 0.024, M.alu, IA(0.057, z), [0, 0, ITH], 0.004)));                          // Stege
  g.add(rod(IA(0.05, -0.168), IA(0.05, 0.168), 0.0035, M.steel, 10));                                                               // Drosselwelle
  g.add(zc(0.024, 0.014, M.alu, IA(0.05, 0.156))); g.add(zc(0.0262, 0.004, M.black, IA(0.05, 0.156)));                               // Gaszugrolle
  [[0.03, 0.08], [0.026, 0.12]].forEach(([r, zz], i) => g.add(pipe([IA(0.05 + (i ? -0.02 : 0.02), 0.158, -r * (i ? 1 : -1)), V(0.17, 0.722 + i * 0.006, 0.156), V(0.29, 0.727 + i * 0.006, 0.122), V(0.338, 0.79, 0.105 + i * 0.006), V(0.36, 0.858, 0.112 + i * 0.006), V(0.43, 0.878, 0.15), V(0.55, 0.86, 0.22)], 0.0028, M.black, false, 40, 6)));
  place(g, 'nut', 6, IA(0.07, 0.163, -0.03), ZAX);                                                                                   // Gaszugeinsteller
  g.add(rbox(0.03, 0.04, 0.016, M.black, IA(0.05, -0.158), [0, 0, ITH], 0.004)); g.add(rbox(0.012, 0.018, 0.012, M.engCover, IA(0.05, -0.167, 0.01), [0, 0, ITH], 0.003));   // TP-Sensor
  [-1, 1].forEach(s => place(g, 'socket', 4, IA(0.05 + s * 0.015, -0.166), ZAX.clone().negate()));
  const rail = IA(0.06, 0, 0.03).addScaledVector(injD, 0.034);                                                                       // Kraftstoffprimärverteiler
  g.add(rod(rail.clone().setZ(-0.17), rail.clone().setZ(0.17), 0.007, M.alu, 16));
  [-0.16, -0.08, 0.08, 0.16].forEach(z => { g.add(rbox(0.012, 0.012, 0.014, M.alu, rail.clone().setZ(z).addScaledVector(injD, -0.01), [0, 0, ITH], 0.003)); place(g, 'hex', 5, rail.clone().setZ(z).addScaledVector(injD, 0.007), injD); });
  g.add(pipe([rail.clone().setZ(0.0).addScaledVector(IR, 0.006), rail.clone().setZ(0.02).addScaledVector(IR, 0.04), V(-0.06, 0.78, 0.04), V(-0.03, 0.8, 0.02)], 0.0055, M.hose, false, 30, 10));   // Kraftstoffschlauch
  g.add(rbox(0.05, 0.03, 0.05, M.black, IA(0.068, 0, -0.04), [0, 0, ITH], 0.006));                                                  // IACV
  [-1, 1].forEach(s => place(g, 'socket', 4, IA(0.068, s * 0.02, -0.056), IR.clone().negate()));
  g.add(rbox(0.022, 0.016, 0.026, M.black, IA(0.07, -0.08, 0.038), [0, 0, ITH], 0.004)); place(g, 'hex', 5, IA(0.07, -0.08, 0.047), IR);   // MAP-Sensor
  g.add(rod(IA(0.07, -0.08, 0.012), IA(0.07, -0.08, 0.03), 0.008, M.alu, 10));                                                     // Gussauge am Drosselklappengehäuse für den MAP-Sensor
  Z4.forEach(z => g.add(pipe([IA(0.04, z, 0.03), IA(0.04, z * 0.8, 0.045), IA(0.07, -0.08, 0.045)], 0.0022, M.hose, false, 12, 6)));   // Unterdruckleitungen
};
B.airbox = g => {
  const M = mats(), PL = M.black;
  Z4.forEach(z => g.add(latheAlong([[0.0235, 0.088], [0.03, 0.088], [0.03, 0.1], [0.033, 0.118], [0.041, 0.128], [0.042, 0.132], [0.036, 0.132], [0.028, 0.12], [0.024, 0.1], [0.0235, 0.088]], M.satin, IA(0, z), ID, 48)));   // Ansaugtrichter
  const fy = IA(0.088).y;
  g.add(rbox(0.36, 0.008, 0.34, PL, V(0.14, fy + 0.002, 0), null, 0.003));                                     // Boden unten
  g.add(rbox(0.008, 0.05, 0.34, PL, V(-0.036, fy + 0.026, 0), null, 0.003));                                     // Wände
  g.add(rbox(0.008, 0.05, 0.34, PL, V(0.316, fy + 0.026, 0), null, 0.003));
  [-1, 1].forEach(s => g.add(rbox(0.36, 0.05, 0.008, PL, V(0.14, fy + 0.026, s * 0.166), null, 0.003)));
  [-1, 1].forEach(s => { g.add(rbox(0.05, 0.04, 0.06, PL, V(0.34, fy + 0.03, s * 0.075), null, 0.008)); g.add(rbox(0.004, 0.03, 0.05, M.engCover, V(0.366, fy + 0.03, s * 0.075), null, 0.001)); });   // Lufteinlässe
};
B.abtop = g => {
  const M = mats(), PL = M.black, cy0 = IA(0.088).y + 0.062;
  g.add(rbox(0.37, 0.014, 0.35, PL, V(0.14, cy0, 0), null, 0.005));
  g.add(rbox(0.3, 0.022, 0.26, PL, V(0.13, cy0 + 0.014, 0), null, 0.01));
  for (let i = 0; i < 5; i++) g.add(rbox(0.26, 0.006, 0.006, M.satin, V(0.14, cy0 + 0.027, -0.1 + i * 0.05), null, 0.002));
  // 14 Luftfiltergehäuseschrauben 0,8 N·m
  const pts = []; for (let i = 0; i < 5; i++) { const x = -0.02 + i * 0.08; pts.push([x, -0.17], [x, 0.17]); } pts.push([-0.04, -0.06], [-0.04, 0.06], [0.32, -0.06], [0.32, 0.06]);
  pts.forEach(([x, z]) => place(g, 'socket', 4, V(x, cy0 + 0.007, z), YAX, M.steel));
  // IAT-Sensor
  g.add(rbox(0.03, 0.014, 0.02, M.engCover, V(0.25, cy0 + 0.014, 0.12), null, 0.003)); [-1, 1].forEach(s => place(g, 'socket', 5, V(0.25 + s * 0.02, cy0 + 0.007, 0.12), YAX));
};
B.afilter = g => {
  const M = mats(), PAPER = new THREE.MeshStandardMaterial({ color: 0xe3d7b4, roughness: 0.95 }), y = IA(0.088).y + 0.052;
  [-1, 1].forEach(s => { g.add(rbox(0.3, 0.02, 0.012, M.black, V(0.14, y + 0.002, s * 0.144), null, 0.003)); g.add(rbox(0.012, 0.02, 0.3, M.black, V(0.14 + s * 0.144, y + 0.002, 0), null, 0.003)); });
  for (let i = 0; i < 34; i++) { const m = rbox(0.27, 0.016, 0.0035, PAPER, V(0.14, y + 0.003, -0.135 + i * 0.0082), [i % 2 ? 0.25 : -0.25, 0, 0], 0.001); g.add(m); }   // Faltenbalg
  g.add(rbox(0.28, 0.002, 0.28, M.grill, V(0.14, y - 0.007, 0), null, 0.0005));                              // Stützgitter
};
B.inj2 = g => {
  const M = mats(), y = IA(0.088).y + 0.09;
  Z4.forEach(z => {
    const p = V(IA(0.12).x, y, z);
    g.add(rod(p, p.clone().add(V(0, 0.03, 0)), 0.0062, M.black, 16)); g.add(rod(p.clone().add(V(0, 0.03, 0)), p.clone().add(V(0, 0.038, 0)), 0.0075, M.engCover, 16));
    g.add(rbox(0.016, 0.012, 0.014, M.engCover, p.clone().add(V(-0.014, 0.022, 0)), null, 0.003));
  });
  const r = V(IA(0.12).x + 0.012, y + 0.04, 0);
  g.add(rod(r.clone().setZ(-0.17), r.clone().setZ(0.17), 0.0075, M.alu, 16));
  [-0.08, 0.08].forEach(z => { g.add(rbox(0.02, 0.008, 0.016, M.alu, r.clone().setZ(z).add(V(0.014, -0.006, 0)), null, 0.002)); place(g, 'hex', 6, r.clone().setZ(z).add(V(0.018, -0.002, 0)), YAX); });
  g.add(pipe([r.clone().setZ(0.17), r.clone().setZ(0.2).add(V(-0.02, 0, 0)), V(-0.05, 0.79, 0.12), V(-0.04, 0.8, 0.03)], 0.0055, M.hose, false, 30, 10));
  g.add(pipe([V(r.x - 0.02, y + 0.035, -0.17), V(r.x - 0.02, y + 0.036, 0.15)], 0.004, M.black, false, 20, 6));   // Kabelbaum
};
B.ramair = g => {
  const M = mats();
  [-1, 1].forEach(s => {
    g.add(sweep([V(0.883, 0.71, s * 0.022), V(0.821, 0.714, s * 0.05), V(0.715, 0.726, s * 0.09), V(0.6, 0.75, s * 0.105), V(0.47, 0.772, s * 0.095), V(0.37, 0.774, s * 0.075)],
      [{ w: 0.02, h: 0.02 }, { w: 0.028, h: 0.026 }, { w: 0.03, h: 0.03 }, { w: 0.028, h: 0.03 }, { w: 0.028, h: 0.026 }], M.satin, { nu: 50, nv: 24, p: 5 }));
    place(g, 'socket', 5, V(0.715, 0.757, s * 0.09), YAX);
  });
};
// Frontscheinwerfer gerader nach vorn, Verkleidungsschrauben
{ const oldN = B.nose; B.nose = g => {
  oldN(g); const M = mats(); if (NOSE_V2) return;
  screwsOn(g, [[0.83, 0.12], [0.73, 0.15], [0.63, 0.16]].flatMap(([x, z]) => [-1, 1].map(s => [V(x, 1.3, s * z), V(0, -1, 0)])), 'button', 5, M.chrome);
  screwsOn(g, [[0.66, 0.62], [0.8, 0.64]].flatMap(([x, y]) => [-1, 1].map(s => [V(x, y, s * 0.6), V(0, 0, -s)])), 'button', 5, M.black);
}; }
['sideL', 'sideR'].forEach((k, i) => { const old = B[k], s = i ? 1 : -1; B[k] = g => {
  old(g);
  screwsOn(g, [[0.08, 0.58], [0.3, 0.7], [0.52, 0.72], [0.64, 0.55], [0.45, 0.36], [0.22, 0.36], [0.6, 0.42]].map(([x, y]) => [V(x, y, s * 0.6), V(0, 0, -s)]), 'button', 5, mats().black);
}; });

// ===================== Seitenverkleidung nach Foto (eine durchgehende Schale, Umriss per Textur-Alpha) =====================
const SPX0 = 0.04, SPX1 = 0.92, SPY0 = 0.137, SPY1 = 0.86, W2 = ([px, py]) => [(px - SPX0) / (SPX1 - SPX0), (py - SPY0) / (SPY1 - SPY0)];
const SP_VENT = [[0.3, 0.695], [0.405, 0.705], [0.37, 0.52], [0.338, 0.335], [0.318, 0.5]];   // schmaler schwarzer Keil wie Serie (Referenzbild)
const SP_OUT = [[0.865, 0.69], [0.8, 0.685], [0.662, 0.678], [0.542, 0.578], [0.438, 0.478], [0.382, 0.378], [0.36, 0.267], [0.338, 0.152], [0.28, 0.145], [0.22, 0.15],   /* unten weit herunter wie Serie */
  [0.215, 0.25], [0.235, 0.4], [0.2, 0.5], [0.14, 0.565], [0.09, 0.62], [0.07, 0.68], [0.07, 0.74], [0.11, 0.772], [0.22, 0.788], [0.4, 0.786], [0.5, 0.79], [0.58, 0.803], [0.634, 0.79], [0.707, 0.738], [0.79, 0.708], [0.85, 0.693]];   // vorn oben unter den Scheinwerfern (Referenz)
function panelTex(mirror) {
  return ctex(1024, 720, (x, w, h) => {
    const path = pts => { x.beginPath(); pts.map(W2).forEach(([u, v], i) => i ? x.lineTo(u * w, (1 - v) * h) : x.moveTo(u * w, (1 - v) * h)); x.closePath(); };
    const fill = (pts, c) => { path(pts); x.fillStyle = c; x.fill(); };
    x.save(); path(SP_OUT); x.clip();
    x.fillStyle = PEARL; x.fillRect(0, 0, w, h);
    fill([[0.0, 0.66], [0.0, 0.9], [0.95, 0.9], [0.95, 0.765], [0.8, 0.76], [0.6, 0.735], [0.4, 0.722], [0.22, 0.69], [0.12, 0.66]], INK);           // schwarzer Oberteil unter Tank/Cockpit
    x.globalCompositeOperation = "destination-out"; fill(SP_VENT, "#000"); x.globalCompositeOperation = "source-over";   // großer Pfeil = offener Luftauslass (Vertiefung als eigene Geometrie)
    fill([[0.72, 0.752], [0.56, 0.72], [0.4, 0.68], [0.26, 0.63], [0.2, 0.6], [0.3, 0.655], [0.44, 0.705], [0.6, 0.74], [0.74, 0.762]], INK);   // schmaler Begleitstreifen
    x.save(); const [tu, tv] = W2([0.2, 0.585]); x.translate(tu * w, (1 - tv) * h); if (mirror) x.scale(-1, 1); x.rotate(-0.06);
    x.fillStyle = '#8f949b'; x.font = 'italic bold 54px sans-serif'; x.fillText('CBR', -60, 0); x.font = 'italic 26px sans-serif'; x.fillText('1000RR', -52, 30); x.restore();
    x.restore();
    path(SP_OUT); x.lineWidth = 3; x.strokeStyle = '#2a2c30'; x.stroke();                                                                          // Fuge
  });
}
['sideL', 'sideR'].forEach((k, i) => { const s = i ? 1 : -1; B[k] = g => {
  const M = mats(), mat = phys({ map: panelTex(s < 0), roughness: 0.28, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide, alphaTest: 0.5 });
  // Fläche = spZ (gemeinsam mit Kanzel, Lufteinlass, Innenteilen)
  g.add(surf((u, v) => { const px = lerp(SPX0, SPX1, u), py = lerp(SPY0, SPY1, v); return V(px, py, s * spZ(px, py)); }, 96, 64, mat));
  screwsOn(g, [[0.12, 0.74], [0.35, 0.77], [0.6, 0.785], [0.8, 0.72], [0.5, 0.42], [0.26, 0.3], [0.24, 0.5], [0.66, 0.58]].map(([px, py]) => [V(px, py, s * 0.6), V(0, 0, -s)]), 'button', 5, M.black);
}; });

// ===================== Rahmen: Schwingenlagerplatten, Motoraufhängung, Taschen =====================
{ const old = B.frameMain; B.frameMain = g => {
  old(g); const M = mats();
  [-1, 1].forEach(s => {
    const pl = plate([[-0.06, 0.665], [-0.13, 0.69], [-0.2, 0.63], [-0.215, 0.5], [-0.205, 0.37], [-0.17, 0.28], [-0.11, 0.285], [-0.09, 0.36], [-0.1, 0.45], [-0.07, 0.56]], 0.026, M.frame, V(0, 0, s * 0.152), null, 0.004);
    g.add(pl);
    // Taschen (vertiefte Gussflächen) auf der Lagerplatte und den Brückenholmen
    g.add(plate([[-0.12, 0.62], [-0.185, 0.6], [-0.195, 0.48], [-0.13, 0.5]], 0.004, M.matte, V(0, 0, s * 0.166), null, 0.001));
    g.add(plate([[-0.19, 0.42], [-0.185, 0.34], [-0.13, 0.32], [-0.125, 0.4]], 0.004, M.matte, V(0, 0, s * 0.166), null, 0.001));
    [[0.3, 0.74, 0.25], [0.15, 0.71, 0.27], [0.0, 0.67, 0.3]].forEach(([x, y, r]) => g.add(rbox(0.11, 0.05, 0.004, M.matte, V(x, y, s * 0.192), [0, 0, r], 0.008)));
    // Schwingenachse: Mutter rechts, Kopf links
    place(g, s > 0 ? 'nut' : 'hex', 18, V(-0.15, 0.42, s * 0.166), V(0, 0, s));
    // Motoraufhängung: obere und untere Aufhängungsschrauben, vordere Hängerschraube
    place(g, 'hex', 12, V(-0.15, 0.6, s * 0.166), V(0, 0, s)); place(g, 'hex', 12, V(-0.16, 0.31, s * 0.166), V(0, 0, s));
    g.add(plate([[0.18, 0.55], [0.27, 0.6], [0.3, 0.52], [0.25, 0.47], [0.18, 0.49]], 0.012, M.frame, V(0, 0, s * 0.135), null, 0.002));
    place(g, 'hex', 10, V(0.255, 0.53, s * 0.142), V(0, 0, s));
    // Federbein-Umlenkhebel-Aufnahme
    g.add(rbox(0.04, 0.04, 0.02, M.frame, V(-0.17, 0.3, s * 0.05), null, 0.006));
  });
  // Steuerkopf-Gusskörper
  g.add(rbox(0.09, 0.12, 0.13, M.frame, fk(0.56, 0.065), [0, 0, RAKE], 0.02));
  place(g, 'hex', 8, fk(0.56, 0.12, 0.0), V(-1, 0.15, 0).normalize());
  // Querrohr hinten oben mit Federbein-Kopfaufnahme
  g.add(rbox(0.05, 0.04, 0.03, M.frame, V(-0.13, 0.66, 0), null, 0.008)); place(g, 'hex', 10, V(-0.13, 0.66, 0.022), ZAX);
}; }

// ===================== Rahmenheck (Alu-Guss, schwarz) nach Foto =====================
B.subframe = g => {
  const M = mats(), C = M.matte;
  [-1, 1].forEach(s => {
    g.add(sweep([V(-0.1, 0.665, s * 0.115), V(-0.3, 0.73, s * 0.105), V(-0.55, 0.79, s * 0.08), V(-0.8, 0.855, s * 0.05)], [{ w: 0.03, h: 0.022 }, { w: 0.028, h: 0.02 }, { w: 0.025, h: 0.016 }, { w: 0.02, h: 0.013 }], C, { nu: 40, nv: 20, p: 6 }));   // Oberholm
    g.add(sweep([V(-0.17, 0.5, s * 0.12), V(-0.33, 0.56, s * 0.118), V(-0.45, 0.6, s * 0.114), V(-0.55, 0.79, s * 0.08)], [{ w: 0.016, h: 0.02 }, { w: 0.015, h: 0.019 }, { w: 0.014, h: 0.018 }, { w: 0.014, h: 0.016 }], C, { nu: 24, nv: 16, p: 6 }));                              // Strebe
    g.add(plate([[-0.3, 0.71], [-0.36, 0.72], [-0.38, 0.69], [-0.33, 0.66]], 0.01, C, V(0, 0, s * 0.112), null, 0.002));                                                                                                    // Gussknoten
    place(g, 'hex', 10, V(-0.1, 0.665, s * 0.136), V(0, 0, s)); place(g, "hex", 10, V(-0.12, 0.6, s * 0.141), V(0, 0, s));
    [-0.42, -0.62].forEach(x => place(g, 'socket', 6, V(x, tab([[-0.62, 0.808], [-0.42, 0.757]])(x) + 0.02, s * (x < -0.5 ? 0.074 : 0.09)), YAX));                                                                                         // Verkleidungshalter
  });
  g.add(sweep([V(-0.79, 0.853, -0.052), V(-0.83, 0.86, 0), V(-0.79, 0.853, 0.052)], [{ w: 0.014, h: 0.014 }, { w: 0.014, h: 0.014 }], C, { nu: 20, nv: 14, p: 6 }));                                                     // hinterer Bügel
  g.add(rbox(0.04, 0.02, 0.19, C, V(-0.45, 0.762, 0), null, 0.006)); g.add(rbox(0.04, 0.02, 0.14, C, V(-0.65, 0.815, 0), null, 0.006));                                                                              // Querträger
  g.add(rbox(0.18, 0.006, 0.2, C, V(-0.3, 0.675, 0), [0, 0, 0.3], 0.002));                                                                                                                                       // Batteriefach-Boden
  [-1, 1].forEach(s => g.add(rbox(0.18, 0.06, 0.005, C, V(-0.3, 0.705, s * 0.1), [0, 0, 0.3], 0.002)));
};
// ===================== Fußrastenanlage (Alu, silber) nach Foto =====================
B.pegs = g => {
  const M = mats();
  const bracket = (pts, holes, depth, pos, z) => { const sh = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))); holes.forEach(hp => { const p = new THREE.Path(hp.map(([a, b]) => new THREE.Vector2(a, b))); sh.holes.push(p); }); const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2, curveSegments: 12 }); geo.translate(0, 0, -depth / 2); return mk(geo, M.alu, V(pos[0], pos[1], z)); };
  const circ = (x, y, r) => Array.from({ length: 16 }, (_, i) => [x + Math.cos(-i / 16 * TAU) * r, y + Math.sin(-i / 16 * TAU) * r]);
  [-1, 1].forEach(s => {
    const z = s * 0.172;
    // Fahrer-Fußrastenträger mit Fersenschutz und Langloch
    g.add(bracket([[-0.07, 0.15], [-0.01, 0.17], [0.05, 0.1], [0.055, 0.0], [0.02, -0.05], [-0.03, -0.055], [-0.06, -0.02], [-0.085, 0.06]], [[[-0.05, 0.12], [-0.02, 0.135], [0.01, 0.07], [-0.02, 0.06]], circ(0.025, 0.01, 0.01), circ(-0.035, 0.0, 0.008)], 0.009, [-0.2, 0.42], z));
    [[-0.205, 0.545], [-0.19, 0.46]].forEach(([x, y]) => place(g, 'socket', 8, V(x, y, z + s * 0.0065), V(0, 0, s)));
    const PG = ANCH.peg; g.add(rod(V(PG.x, PG.y, z), V(PG.x, PG.y, s * 0.24), ANCH.pegR, M.alu, 14));                                                    // Fußraste
    for (let i = 0; i < 7; i++) g.add(rod(V(PG.x - 0.014 + i * 0.0045, PG.y + ANCH.pegR, s * 0.18), V(PG.x - 0.014 + i * 0.0045, PG.y + ANCH.pegR, s * 0.238), 0.0015, M.steel, 4));   // Zahnung
    g.add(mk(new THREE.TorusGeometry(0.008, 0.0025, 8, 16), M.steel, PG.clone().add(V(0.007, -0.007, s * 0.19)), [0, Math.PI / 2, 0]));          // Rückholfeder
    // Sozius-Fußrastenträger silber mit Aussparung
    { const pb = bracket([[-0.07, 0.05], [0.0, 0.05], [0.07, -0.03], [0.05, -0.05], [-0.02, -0.01], [-0.075, 0.0]], [[[-0.04, 0.03], [0.0, 0.03], [0.03, -0.01], [-0.02, 0.005]]], 0.008, [-0.48, 0.655], s * 0.14); pb.scale.x = -1; g.add(pb); }   // vorn hoch am Rahmenheck, Raste hinten unten (Referenz)
    place(g, 'socket', 8, V(-0.435, 0.68, s * 0.146), V(0, 0, s)); place(g, 'socket', 8, V(-0.51, 0.675, s * 0.146), V(0, 0, s));
    g.add(rod(V(-0.535, 0.615, s * 0.145), V(-0.535, 0.615, s * 0.2), 0.0085, M.alu, 12));
    for (let i = 0; i < 6; i++) g.add(rod(V(-0.546 + i * 0.0045, 0.624, s * 0.155), V(-0.546 + i * 0.0045, 0.624, s * 0.198), 0.0014, M.steel, 4));
  });
  // Schalthebel links
  g.add(sweep([V(-0.215, 0.425, -0.195), V(-0.15, 0.39, -0.2), V(-0.08, 0.36, -0.205)], [{ w: 0.004, h: 0.008 }, { w: 0.004, h: 0.006 }], M.alu, { nu: 16, nv: 10 })); g.add(rod(V(-0.08, 0.36, -0.2), V(-0.08, 0.36, -0.235), 0.006, M.alu, 8));
};

// ===================== Tank: Form, Emblem, Tankpad; Spiegel nach Foto =====================
{ const TS = [{ x: 0.425, y: 0.86, w: 0.05, t: 0.03, b: 0.035, p: 2.6 }, { x: 0.4, y: 0.876, w: 0.12, t: 0.07, b: 0.06, p: 3.0 }, { x: 0.33, y: 0.888, w: 0.158, t: 0.085, b: 0.07, p: 3.4 }, { x: 0.23, y: 0.89, w: 0.172, t: 0.09, b: 0.075, p: 3.6 }, { x: 0.13, y: 0.88, w: 0.17, t: 0.082, b: 0.075, p: 3.6 }, { x: 0.03, y: 0.865, w: 0.165, t: 0.082, b: 0.1, p: 3.6 }, { x: -0.07, y: 0.835, w: 0.145, t: 0.073, b: 0.105, p: 3.4 }, { x: -0.13, y: 0.81, w: 0.11, t: 0.05, b: 0.08, p: 3 }, { x: ANCH.seatFront.x, y: ANCH.seatFront.y + 0.004 - 0.02, w: 0.06, t: 0.02, b: 0.04, p: 2.4 }];   /* hohes Tankheck bis zur Sitzbank wie Serie */   // Tankende sitzt 4 mm über der Sitzfläche am Übergang
B.tank = g => {
  const M = mats();
  g.add(loft(TS, M.tankP, { nu: 100, nv: 100 }));
  g.add(lathe([[0, 0], [0.043, 0], [0.045, 0.004], [0.04, 0.008], [0, 0.008]], M.black, V(0.29, 0.972, 0), 40, [0, 0, 0.12])); g.add(cyl(0.031, 0.031, 0.006, M.mag, V(0.29, 0.981, 0), [0, 0, 0.12], 40));
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; place(g, 'socket', 4, V(0.29 + Math.cos(a) * 0.037, 0.978, Math.sin(a) * 0.037), YAX); }
  // Tankpad (Fischgrät) als eigene, leicht erhabene Gummifläche oben hinten
  g.add(loft(TS.slice(4, 7).map(s => ({ ...s, t: s.t * 1.012, w: s.w * 1.012 })), M.grip, { a0: Math.PI / 2 - 0.5, a1: Math.PI / 2 + 0.5, nu: 30, nv: 16 }));
  // Embleme links und rechts: Ring, rote Fläche, Flügel
  g.updateMatrixWorld(true); const rc = new THREE.Raycaster(), tm = g.children[0];
  [-1, 1].forEach(s => {
    rc.set(V(0.29, 0.875, s * 0.6), V(0, 0, -s)); const h = rc.intersectObject(tm, false)[0]; if (!h) return;
    const n = h.face.normal.clone().transformDirection(tm.matrixWorld); if (n.z * s < 0) n.negate();
    const e = new THREE.Group(); e.position.copy(h.point); e.quaternion.setFromUnitVectors(YAX, n);
    e.add(mk(new THREE.CylinderGeometry(0.03, 0.031, 0.004, 40), M.chrome, V(0, 0.002, 0)));
    e.add(mk(new THREE.CylinderGeometry(0.025, 0.025, 0.002, 40), M.gloss, V(0, 0.0045, 0)));
    /* neutrales Emblem ohne Markenzeichen */
    g.add(e);
  });
}; }
function mirrorUnit(g, s, M) {
  const m = new THREE.Group(); m.position.set(0.575, 0.932, s * ANCH.mirrorZ); m.rotation.y = -s * Math.PI / 2;
  const MS = [{ x: 0.0, y: 0.0, w: 0.022, t: 0.022, b: 0.02, p: 2.6 }, { x: 0.05, y: 0.004, w: 0.026, t: 0.027, b: 0.024, p: 3 }, { x: 0.1, y: 0.006, w: 0.024, t: 0.025, b: 0.022, p: 3 }, { x: 0.135, y: 0.004, w: 0.016, t: 0.016, b: 0.014, p: 2.6 }, { x: 0.145, y: 0.003, w: 0.004, t: 0.004, b: 0.004, p: 2 }];
  m.add(loft(MS, M.gloss, { nu: 30, nv: 40 }));
  const rear = s > 0 ? Math.PI : 0;
  const fz = -s;   // lokale z-Richtung = Fahrtrichtung
  m.add(mk(new THREE.SphereGeometry(1, 28, 14), M.chrome, V(0.075, -0.004, fz * 0.021), null, [0.05, 0.013, 0.006]));   // Reflektor
  m.add(mk(new THREE.SphereGeometry(1, 28, 14), M.lens, V(0.075, -0.004, fz * 0.024), null, [0.052, 0.0145, 0.008]));   // klares Blinkerglas
  m.add(loft(MS.slice(0, 4).map(q => ({ ...q, w: q.w * 1.01, t: q.t * 0.85, b: q.b * 0.85 })), M.chrome, { a0: rear - 1.0, a1: rear + 1.0, nu: 24, nv: 12 }));         // Spiegelglas hinten
  m.add(mk(new THREE.SphereGeometry(0.005, 10, 8), M.amber, V(0.06, -0.004, fz * 0.026)));
  g.add(m);
  g.add(rod(V(0.6, 0.86, s * 0.185), V(0.578, 0.93, s * (ANCH.mirrorZ + 0.025)), 0.008, M.black, 12));                                                  // Spiegelfuß
  place(g, 'socket', 6, V(0.603, 0.862, s * 0.19), V(0.3, -1, 0).normalize());
}

// ===================== Front kompakter: Oberverkleidung in Längsrichtung auf Serienmaß (Gesamtlänge 2075 mm) =====================
{ const old = B.nose; B.nose = g => { const t = new THREE.Group(); old(t); t.scale.x = 0.82; t.position.x = 0.6 * (1 - 0.82); t.updateMatrixWorld(true); g.add(t); }; }

// ===================== Befestigungen: Kennzeichenträger, Spiegelfüße, Sozius-Fußrasten =====================
{ const old = B.tail; B.tail = g => { old(g); const M = mats();
  g.add(rbox(0.008, 0.115, 0.17, M.black, V(-0.992, 0.705, 0), [0, 0, -0.12], 0.004));                                   // Kennzeichenträgerplatte hinter dem Schild
  [[-0.06, 0.745], [0.06, 0.745], [-0.06, 0.665], [0.06, 0.665]].forEach(([z, y]) => place(g, 'button', 5, V(-1.005 + (y - 0.7) * 0.12, y, z), V(-Math.cos(0.12), -Math.sin(0.12), 0)));   // Schildschrauben
}; }
{ const old = B.pegs; B.pegs = g => { old(g); const M = mats();
  [-1, 1].forEach(s => {
    g.add(rod(V(-0.4, 0.57, s * 0.137), V(-0.4, 0.583, s * 0.112), 0.008, M.black, 12));                                  // Distanzstück zum Rahmenheck
    g.add(rod(V(-0.475, 0.575, s * 0.137), V(-0.462, 0.625, s * 0.112), 0.008, M.black, 12));
  });
}; }
// Luftfilterdeckel liegt vollständig unter dem Tank
{ const old = B.abtop; B.abtop = g => { const t = new THREE.Group(); old(t); t.scale.z = 0.84; t.position.x = 0.015; t.updateMatrixWorld(true); g.add(t); }; }

// ===================== Endtopf wie am eigenen Motorrad: schräg unter dem rechten Sozius-Fußrastenträger =====================
B.muffler = g => {
  const M = mats(), z = 0.222, th = 0.43, d = V(-Math.cos(th), Math.sin(th), 0), p0 = V(-0.285, 0.335, z), L = 0.3, p1 = p0.clone().addScaledVector(d, L);
  // Verbindungsrohr vom Vorschalldämpfer unter dem Motor zum Endtopf, außen an der Schwinge vorbei
  g.add(pipe([V(-0.2, 0.2, 0.06), V(-0.245, 0.235, 0.16), p0.clone().addScaledVector(d, -0.03), p0.clone().addScaledVector(d, 0.02)], 0.028, M.header, false, 40, 16));
  g.add(mk(new THREE.TorusGeometry(0.03, 0.006, 8, 24), M.steel, V(-0.2, 0.2, 0.06), [0, Math.PI / 2, 0]));                                       // Federklemmverbindung
  // Carbonkörper (Loft entlang d)
  const sec = (t, r) => { const c = p0.clone().addScaledVector(d, t); return { x: c.x, y: c.y, w: r * 0.84, t: r, b: r, p: 2.2, z }; };
  const cmat = M.carbon.clone(); cmat.side = THREE.DoubleSide; cmat.transparent = false; cmat.opacity = 1;
  const body = loft([sec(L, 0.072), sec(L - 0.02, 0.075), sec(0.03, 0.072), sec(0.0, 0.05)], cmat, { nu: 30, nv: 40 }); g.add(body);
  // geschlossene Stirnflächen, damit der Körper nicht durchsichtig wirkt
  [[0.0, 0.05], [L, 0.072]].forEach(([t, r]) => { const c = mk(new THREE.CircleGeometry(1, 32), M.black, p0.clone().addScaledVector(d, t)); c.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(Math.sin(th), Math.cos(th), 0), V(0, 0, -1), d)); c.scale.set(r * 0.99, r * 0.84 * 0.99, 1); c.material = c.material.clone(); c.material.side = THREE.DoubleSide; g.add(c); });
  // Titanringe vorn und hinten mit je 6 Blindnieten
  [[0.012, 0.064], [L - 0.012, 0.0745]].forEach(([t, r]) => { const c = p0.clone().addScaledVector(d, t), ring = mk(new THREE.CylinderGeometry(1, 1, 0.024, 40, 1, true), M.ti, c); ring.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(Math.sin(th), Math.cos(th), 0), d, V(0, 0, 1))); ring.scale.set(r * 1.1, 1, r * 1.12 * 0.84); ring.material = ring.material.clone(); ring.material.side = THREE.DoubleSide; g.add(ring);
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU, n = V(Math.sin(th) * Math.cos(a), Math.cos(th) * Math.cos(a), 0.84 * Math.sin(a)).normalize(), q = c.clone().add(V(Math.sin(th) * Math.cos(a) * r * 1.035, Math.cos(th) * Math.cos(a) * r * 1.035, Math.sin(a) * r * 0.87)); const f = fastener(4, 'blind', M.steel); f.position.copy(q).addScaledVector(n, 0.004); f.quaternion.setFromUnitVectors(YAX, n); g.add(f); } });
  // Endkappe Titan mit Auslass
  const rot = [0, 0, Math.PI / 2 - th];   // lokale y-Achse = Achsrichtung d des Endtopfs
  // Endkappe: ovaler Titan-Konus, sitzt bündig auf dem Carbonkörper und ist mit 6 Blindnieten vernietet
  const cap = lathe([[0.0, -0.012], [0.0745, -0.012], [0.0755, 0.0], [0.0745, 0.006], [0.066, 0.022], [0.048, 0.036], [0.034, 0.042], [0.0, 0.042]], M.ti, p1.clone(), 48, rot); cap.scale.z = 0.84; g.add(cap);
  for (let i = 0; i < 6; i++) { const a = (i + 0.25) / 6 * TAU, n0 = V(Math.sin(th), Math.cos(th), 0), q = p1.clone().addScaledVector(d, 0.012).addScaledVector(n0, Math.cos(a) * 0.072).add(V(0, 0, Math.sin(a) * 0.072 * 0.84)); const nn = n0.clone().multiplyScalar(Math.cos(a)).add(V(0, 0, Math.sin(a))).addScaledVector(d, 0.45).normalize(); const f = fastener(4, 'blind', M.steel); f.position.copy(q); f.quaternion.setFromUnitVectors(YAX, nn); g.add(f); }
  { const lip = mk(new THREE.TorusGeometry(0.026, 0.0035, 8, 28), M.ti, p1.clone().addScaledVector(d, 0.068)); lip.lookAt(p1.clone().addScaledVector(d, 1)); g.add(lip); }   // gebördelter Auslassrand
  g.add(cyl(0.024, 0.024, 0.05, M.black, p1.clone().addScaledVector(d, 0.044), rot, 24)); { const ins = cyl(0.0225, 0.0225, 0.051, std(0x050505, 0, 0.9), p1.clone().addScaledVector(d, 0.044), rot, 24); ins.material.side = THREE.BackSide; g.add(ins); }
  g.add(lathe([[0.0, 0], [0.05, 0], [0.056, 0.01], [0.052, 0.02], [0.0, 0.02]], M.ti, p0.clone().addScaledVector(d, 0.012), 40, [0, 0, -Math.PI / 2 - th]));   // Einlasskonus
  // Halteschelle um den Endtopf mit Lasche nach oben zum Sozius-Fußrastenträger
  const cpos = p0.clone().addScaledVector(d, 0.17), band = mk(new THREE.TorusGeometry(0.077, 0.004, 6, 40), M.black, cpos); band.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(Math.sin(th), Math.cos(th), 0), V(0, 0, -1), d)); band.scale.set(1, 0.84, 1); g.add(band);
  const top = cpos.clone().add(V(Math.sin(th) * 0.077, Math.cos(th) * 0.077, 0));
  g.add(sweep([top, V(-0.445, 0.5, 0.19), V(-0.44, 0.535, 0.15)], [{ w: 0.014, h: 0.004 }, { w: 0.014, h: 0.004 }], M.black, { nu: 14, nv: 8 }));
  place(g, 'socket', 6, V(-0.44, 0.537, 0.15), V(0, 0, 1));
};

// ===================== Spreiznieten / Clips an Verkleidung, Heck und Bugspoiler; Schrauben am Schwingen-Kettenschleifer =====================
{ ['sideL', 'sideR'].forEach((k, i) => { const s = i ? 1 : -1, old = B[k]; B[k] = g => { old(g); const M = mats();
    screwsOn(g, [[0.84, 0.68], [0.7, 0.595], [0.56, 0.475], [0.38, 0.305], [0.17, 0.315], [0.085, 0.68], [0.2, 0.81], [0.47, 0.822], [0.72, 0.785]].map(([px, py]) => [V(px, py, s * 0.6), V(0, 0, -s)]), 'rivet', 6, M.black);
  }; });
  const oldT = B.tail; B.tail = g => { oldT(g); const M = mats();
    screwsOn(g, [-0.38, -0.5, -0.62, -0.74].flatMap(x => [-1, 1].map(s => [V(x, tab([[-0.74, 0.84], [-0.38, 0.75]])(x), s * 0.5), V(0, 0, -s)])), 'rivet', 6, M.black);
    screwsOn(g, [-0.45, -0.65].flatMap(x => [-1, 1].map(s => [V(x, 0.6, s * 0.04), V(0, 1, 0)])), 'rivet', 6, M.black);
  };
  const oldB = B.belly; B.belly = g => { oldB(g); const M = mats();
    screwsOn(g, [0.25, 0.1, -0.05].flatMap(x => [-1, 1].map(s => [V(x, 0.0, s * 0.11), V(0, 1, 0)])), 'rivet', 6, M.black);
  };
  const oldF = B.fender; B.fender = g => { oldF(g); const M = mats();
    [-1, 1].forEach(s => [1.15, 1.55].forEach(a => place(g, 'socket', 6, V(FA.x + Math.cos(a) * 0.3, FA.y + Math.sin(a) * 0.3, s * 0.081), V(0, 0, s), M.bolt)));
  };
}

// ===================== Abgasanlage nach Handbuch Kap. 3: Krümmerflansche, Federn, Lambdasonde, ECV mit EGCA-Zug, Hitzeschutz, Aufhängung =====================
function spring(a, b, r = 0.006, turns = 9, mat) {   // Zugfeder mit Ösen zwischen zwei Punkten
  const d = b.clone().sub(a), L = d.length(), u = d.clone().normalize(), n1 = Math.abs(u.y) < 0.9 ? V(0, 1, 0).cross(u).normalize() : V(1, 0, 0).cross(u).normalize(), n2 = u.clone().cross(n1);
  const pts = []; for (let i = 0; i <= turns * 12; i++) { const t = i / (turns * 12), a2 = t * turns * TAU; pts.push(a.clone().addScaledVector(u, 0.008 + t * (L - 0.016)).addScaledVector(n1, Math.cos(a2) * r).addScaledVector(n2, Math.sin(a2) * r)); }
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 24, 0.0011, 5, false), mat); m.castShadow = true; return m;
}
{ const old = B.headers; B.headers = g => { old(g); const M = mats();
  // Krümmerflansche: Zweiloch-Flanschplatte, Stehbolzen und Flanschmuttern (27 N·m) je Auslass
  [-0.12, -0.04, 0.04, 0.12].forEach(z => {
    const st = cy(0.24, z).add(V(0.065, -0.03)), dir = V(0.07, -0.05, 0).normalize(), ang = Math.atan2(dir.y, dir.x);
    g.add(rbox(0.007, 0.03, 0.074, M.steel, st.clone().addScaledVector(dir, 0.008), [0, 0, ang], 0.003));
    [-1, 1].forEach(k => { const p = st.clone().addScaledVector(dir, 0.012).add(V(0, 0, k * 0.027)); g.add(rod(p.clone().addScaledVector(dir, -0.01), p.clone().addScaledVector(dir, 0.012), 0.0035, M.steel, 8)); const f = fastener(8, 'nut', M.bolt); f.position.copy(p); f.quaternion.setFromUnitVectors(YAX, dir); g.add(f); });
    g.add(mk(new THREE.TorusGeometry(0.02, 0.003, 6, 20), M.steel, st.clone().addScaledVector(dir, 0.004), [0, Math.PI / 2, ang]));   // Krümmerdichtung
  });
  // 4-in-2-Sammler: Steckverbindungen mit je zwei Zugfedern
  [-1, 1].forEach(s => {
    const c = V(0.09, 0.122, s * 0.026);
    g.add(mk(new THREE.CylinderGeometry(0.03, 0.03, 0.024, 24), M.header, c, [0, 0, Math.PI / 2]));
    [-1, 1].forEach(k => { const a = c.clone().add(V(0.03, 0.0, k * 0.022)), b = c.clone().add(V(-0.03, 0.0, k * 0.022)); g.add(spring(a, b, 0.0045, 8, M.steel)); [a, b].forEach(p => g.add(mk(new THREE.SphereGeometry(0.003, 8, 6), M.steel, p))); });
  });
  // Lambdasonde am Einlass des Schalldämpfers (24,5 N·m) mit Kabel zum Stecker
  const ls = V(0.035, 0.168, 0.05);
  g.add(mk(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 6), M.steel, ls.clone().add(V(0, 0.004, 0))));
  g.add(cyl(0.0065, 0.006, 0.03, M.steel, ls.clone().add(V(0, 0.022, 0))));
  g.add(cyl(0.0045, 0.0045, 0.012, M.rubber, ls.clone().add(V(0, 0.043, 0))));
  g.add(pipe([ls.clone().add(V(0, 0.048, 0)), V(0.03, 0.22, 0.08), V(0.0, 0.27, 0.12), V(-0.05, 0.33, 0.12)], 0.0028, M.rubber, false, 30, 6));
  g.add(rbox(0.026, 0.014, 0.016, M.black, V(-0.058, 0.338, 0.12), [0, 0, 0.6], 0.003));
  // Schweißnähte und Kammertrennungen am Vorschalldämpfer (Kammern 1–3)
  [[0.03, 0.137, 0.1, 0.037], [-0.06, 0.142, 0.118, 0.046], [-0.15, 0.162, 0.1, 0.043]].forEach(([x, y, w, h]) => { const b = mk(new THREE.CylinderGeometry(1, 1, 0.006, 40, 1, true), M.steel, V(x, y, 0), [0, 0, Math.PI / 2], [h * 1.04, 1, w * 1.03]); b.material = b.material.clone(); b.material.side = THREE.DoubleSide; g.add(b); });   // Kammertrennungen / Schweißnähte
  // Abgassteuerventil (ECV) in Kammer 3 mit Seilrolle, Deckel und EGCA-Kabelzug
  const ev = V(-0.15, 0.17, 0.108);
  g.add(cyl(0.022, 0.024, 0.016, M.cast, ev, [Math.PI / 2, 0, 0], 24));
  g.add(cyl(0.018, 0.018, 0.006, M.black, ev.clone().add(V(0, 0, 0.011)), [Math.PI / 2, 0, 0], 24));
  [0, 1, 2].forEach(i => { const a = i / 3 * TAU + 0.5; place(g, 'socket', 5, ev.clone().add(V(Math.cos(a) * 0.019, Math.sin(a) * 0.019, 0.008)), V(0, 0, 1)); });
  g.add(pipe([ev.clone().add(V(0.0, 0.02, 0.006)), V(-0.15, 0.24, 0.12), V(-0.13, 0.36, 0.13), V(-0.11, 0.5, 0.115), V(-0.1, 0.6, 0.1)], 0.0025, M.black, false, 40, 6));   // EGCA-Kabelzug
  // EGCA-Stellmotor mit Seilführungsrolle und Abdeckung (Kunststoff-Clips)
  g.add(rbox(0.05, 0.04, 0.03, M.black, V(-0.1, 0.62, 0.09), null, 0.006)); g.add(cyl(0.017, 0.017, 0.01, M.alu, V(-0.1, 0.6, 0.108), [Math.PI / 2, 0, 0], 20));
  [[-0.12, 0.635], [-0.08, 0.605]].forEach(([x, y]) => place(g, 'rivet', 5, V(x, y, 0.11), V(0, 0, 1), M.black));
  g.add(cyl(0.004, 0.004, 0.018, M.steel, V(-0.15, 0.24, 0.12)));   // Einsteller mit Sicherungsmutter
  place(g, 'nut', 6, V(-0.15, 0.25, 0.12), V(0, 1, 0));
  // Hitzeschutzblech am Vorschalldämpfer rechts (4,3 N·m)
  g.add(surf((u, v) => { const x = lerp(0.02, -0.17, u), a = lerp(-0.2, 0.9, v); return V(x, 0.15 + Math.sin(a) * 0.058, Math.cos(a) * 0.128); }, 16, 10, M.alu));
  [0.0, -0.13].forEach(x => place(g, 'button', 6, V(x, 0.15 + Math.sin(0.4) * 0.058, Math.cos(0.4) * 0.128 + 0.004), V(0, Math.sin(0.4), Math.cos(0.4))));
  // Gummilagerung des Vorschalldämpfers am Motorgehäuse
  [-1, 1].forEach(s => { g.add(rod(V(-0.08, 0.19, s * 0.06), V(-0.08, 0.235, s * 0.06), 0.006, M.black, 10)); g.add(cyl(0.012, 0.012, 0.014, M.rubber, V(-0.08, 0.22, s * 0.06))); place(g, 'hex', 8, V(-0.08, 0.238, s * 0.06), YAX); });
}; }

// ===================== Flächenorientierung: nach innen zeigende Flächen automatisch umdrehen =====================
function windingScore(geo) {   // +1: Flächen zeigen vom Mittelpunkt weg (außen), −1: nach innen
  const p = geo.attributes.position, idx = geo.index, n = idx ? idx.count / 3 : p.count / 3;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), cr = new THREE.Vector3(), ce = new THREE.Vector3();
  geo.computeBoundingBox(); const C = geo.boundingBox.getCenter(new THREE.Vector3()); let s = 0, t = 0;
  for (let i = 0; i < n; i++) {
    const i0 = idx ? idx.getX(3 * i) : 3 * i, i1 = idx ? idx.getX(3 * i + 1) : 3 * i + 1, i2 = idx ? idx.getX(3 * i + 2) : 3 * i + 2;
    a.fromBufferAttribute(p, i0); b.fromBufferAttribute(p, i1); c.fromBufferAttribute(p, i2);
    cr.subVectors(b, a).cross(c.clone().sub(a)); ce.copy(a).add(b).add(c).multiplyScalar(1 / 3).sub(C);
    const ar = cr.length(), d = ce.length(); if (ar < 1e-14 || d < 1e-9) continue; s += cr.dot(ce); t += ar * d;
  }
  return t ? s / t : 0;
}
function flipGeo(geo) {
  if (geo.index) { const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) { const k = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = k; } geo.index.needsUpdate = true; }
  else Object.values(geo.attributes).forEach(at => { const s = at.itemSize, ar = at.array; for (let i = 0; i < at.count; i += 3) for (let k = 0; k < s; k++) { const x = ar[(i + 1) * s + k]; ar[(i + 1) * s + k] = ar[(i + 2) * s + k]; ar[(i + 2) * s + k] = x; } at.needsUpdate = true; });
  const nr = geo.attributes.normal; if (nr) { for (let i = 0; i < nr.array.length; i++) nr.array[i] = -nr.array[i]; nr.needsUpdate = true; }
}
export function fixWinding(g) {
  let n = 0;
  g.traverse(o => { if (!o.isMesh) return; const geo = o.geometry; if (geo.userData.wfix || !(geo.type === 'BufferGeometry' || geo.type === 'LatheGeometry')) return; geo.userData.wfix = true; if (windingScore(geo) < -0.15) { flipGeo(geo); n++; } });
  return n;
}

// ===================== Kühler nach Teilekatalog F__3300: Deckel, Aufhängung (Gummi + Hülse), untere Stütze, Ausgleichsbehälter, Schellen =====================
function clampOn(g, p, dir, r, M) {   // Schlauchschelle mit Schraubenschloss
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().normalize());
  const t = mk(new THREE.TorusGeometry(r + 0.0015, 0.0022, 6, 24), M.steel, p); t.quaternion.copy(q); g.add(t);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q), b = rbox(0.008, 0.006, 0.006, M.steel, p.clone().addScaledVector(up, r + 0.004)); b.quaternion.copy(q); g.add(b);
}
{ const old = B.rad; B.rad = g => { old(g); const M = mats(), c = V(0.355, 0.57), sn = Math.sin(0.22), cs = Math.cos(0.22);
  const plast = new THREE.MeshPhysicalMaterial({ color: 0xe9e6dc, roughness: 0.45, transmission: 0.25, thickness: 0.01, transparent: true, opacity: 0.92 });
  // Kühlerdeckel (10) auf Einfüllstutzen (9)
  g.add(lathe([[0, 0], [0.023, 0], [0.024, 0.004], [0.022, 0.009], [0.012, 0.013], [0, 0.013]], M.alu, V(0.3, 0.756, 0.15), 32, [0, 0, 0]));
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.add(rbox(0.003, 0.006, 0.004, M.alu, V(0.3 + Math.cos(a) * 0.023, 0.761, 0.15 + Math.sin(a) * 0.023), [0, -a, 0], 0.001)); }
  [-1, 1].forEach(s => {
    // obere Aufhängung: Befestigungsgummi (12), Hülse (13), Schraube 6 mm (46) am Rahmenhalter
    const top = V(c.x - 0.03 - sn * 0.15, c.y + cs * 0.15, s * 0.176);
    g.add(mk(new THREE.TorusGeometry(0.009, 0.005, 8, 20), M.side_rubber, top.clone().add(V(0, 0, s * 0.012))));
    g.add(zc(0.0045, 0.03, M.steel, top.clone().add(V(0, 0, s * 0.012))));
    g.add(rod(top.clone().add(V(0, 0, s * 0.016)), V(0.33, 0.77, s * 0.14), 0.006, M.frame));
    place(g, 'hex', 6, top.clone().add(V(0, 0, s * 0.026)), V(0, 0, s));
    // untere Stütze (19) mit Gummi auf Zapfen
    const bot = V(c.x - 0.03 + sn * 0.15, c.y - cs * 0.15, s * 0.15);
    g.add(sweep([bot, V(0.33, 0.39, s * 0.12), V(0.27, 0.35, s * 0.1)], [{ w: 0.004, h: 0.018 }, { w: 0.004, h: 0.018 }, { w: 0.004, h: 0.018 }], M.black, { nu: 12, nv: 8 }));
    g.add(mk(new THREE.TorusGeometry(0.008, 0.0045, 8, 18), M.side_rubber, bot, [Math.PI / 2, 0, 0]));
    place(g, 'hex', 6, V(0.27, 0.35, s * 0.104), V(0, 0, s));
    // Schutzbügel (20/21) oben an den Seitenkästen
    g.add(sweep([V(c.x - 0.045 - sn * 0.16, c.y + cs * 0.16, s * 0.12), V(c.x - 0.05 - sn * 0.165, c.y + cs * 0.165, s * 0.16), V(c.x - 0.04 - sn * 0.12, c.y + cs * 0.12, s * 0.19)],
      [{ w: 0.003, h: 0.016 }, { w: 0.003, h: 0.016 }, { w: 0.003, h: 0.014 }], M.black, { nu: 12, nv: 8 }));
  });
  // Schellen an Kühlerschläuchen (25/34)
  clampOn(g, V(0.322, 0.723, 0.15), V(-1, 0, 0), 0.013, M); clampOn(g, V(0.208, 0.635, 0.123), V(-0.4, -1, -0.2), 0.013, M);
  clampOn(g, V(0.302, 0.413, -0.152), V(-1, -0.8, -0.3), 0.013, M); clampOn(g, V(0.135, 0.302, -0.18), V(-1, -0.1, 0), 0.013, M);
  // Ausgleichsbehälter (16) rechts mit Kappe (18), Schlauch zum Einfüllstutzen (17) und Überlaufschlauch (44)
  const rt = V(0.205, 0.5, 0.165);
  g.add(rbox(0.075, 0.095, 0.034, plast, rt, [0, 0, -0.1], 0.01));
  g.add(rbox(0.06, 0.003, 0.036, M.black, rt.clone().add(V(0, 0.02, 0)), [0, 0, -0.1], 0.001));   // Max-Marke
  g.add(rbox(0.06, 0.003, 0.036, M.black, rt.clone().add(V(0.003, -0.025, 0)), [0, 0, -0.1], 0.001));   // Min-Marke
  g.add(cyl(0.012, 0.012, 0.012, M.black, rt.clone().add(V(-0.008, 0.053, 0)), [0, 0, -0.1], 20));
  g.add(pipe([V(0.3, 0.745, 0.15), V(0.29, 0.73, 0.175), V(0.24, 0.62, 0.18), V(0.2, 0.555, 0.17)], 0.0045, M.hose, false, 24, 8));
  g.add(pipe([rt.clone().add(V(0.02, -0.045, 0)), V(0.24, 0.4, 0.17), V(0.24, 0.26, 0.16), V(0.235, 0.2, 0.155)], 0.004, M.hose, false, 24, 8));
  [[0.03, 0.03], [-0.03, 0.03]].forEach(([dx, dy]) => place(g, 'button', 5, rt.clone().add(V(dx, dy, 0.019)), V(0, 0, 1)));
}; }

// ===================== Sitz nach Teilekatalog F__1700: Sitzbankschloss (12) links mit Schließhaken (11), Sitzgummis (8) =====================
{ const old = B.tail; B.tail = g => { old(g); const M = mats();
  const p = V(-0.55, 0.775, -0.103), n = V(0.05, 0.25, -1).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
  const bez = lathe([[0, -0.006], [0.0125, -0.006], [0.0125, 0.0015], [0.011, 0.003], [0.0075, 0.003], [0.0075, 0.001], [0, 0.001]], M.chrome, p, 32, [0, 0, 0]); bez.quaternion.copy(q); g.add(bez);
  const slot = rbox(0.0025, 0.002, 0.009, M.black, p.clone().addScaledVector(n, 0.0028)); slot.quaternion.copy(q); g.add(slot);
  g.add(rbox(0.04, 0.012, 0.012, M.steel, V(-0.53, 0.775, -0.08), [0, 0, 0.05], 0.003));   // Schlossgestänge zum Haken
  g.add(rbox(0.016, 0.02, 0.006, M.steel, V(-0.505, 0.79, -0.072), [0, 0, 0], 0.002));      // Schließhaken
}; }
{ const old = B.seat; B.seat = g => { old(g); const M = mats();
  [[-0.08, -1], [-0.08, 1], [-0.24, -1], [-0.24, 1]].forEach(([x, s]) => g.add(cyl(0.008, 0.008, 0.008, M.side_rubber, V(x, 0.735, s * 0.08), [0, 0, 0], 12)));   // Sitzgummis (8)
}; }

// ===================== Verkleidung nach Teilekatalog F__3400 / F__3600: Verkleidungsträger, Hupe, Innenabdeckungen, Luftkanaldeckel, Unterverkleidungsstützen =====================
{ const old = B.nose; B.nose = g => { old(g); const M = mats();
  // Verkleidungsträger oben (Stütze A, 6): Alu-Rohrrahmen vom Lenkkopf zum Scheinwerfer, in Gummilagern (16) mit Bundschrauben 8×28 (12)
  [-1, 1].forEach(s => {
    g.add(pipe([V(0.6, 0.79, s * 0.05), V(0.68, 0.775, s * 0.07), V(0.76, 0.74, s * 0.075), V(0.8, 0.7, s * 0.07)], 0.0065, M.alu, true, 20, 10));
    g.add(rod(V(0.68, 0.775, s * 0.07), V(0.7, 0.86, s * 0.12), 0.005, M.alu));                 // Spiegelarm
    g.add(mk(new THREE.TorusGeometry(0.011, 0.005, 8, 20), M.side_rubber, V(0.6, 0.79, s * 0.05), [0, Math.PI / 2, 0]));
    place(g, 'hex', 8, V(0.6, 0.79, s * 0.062), V(0, 0, s));
  });
  g.add(rod(V(0.76, 0.74, -0.075), V(0.76, 0.74, 0.075), 0.0055, M.alu));                      // Querrohr
  g.add(rbox(0.012, 0.05, 0.11, M.alu, V(0.8, 0.69, 0), [0, 0, -0.15], 0.004));              // Scheinwerferhalter
  // Hupe (1) mit Halter unter dem Träger
  g.add(rbox(0.004, 0.035, 0.012, M.steel, V(0.785, 0.702, 0.03), [0, 0, 0.2], 0.001));
  g.add(lathe([[0, 0], [0.034, 0], [0.036, 0.006], [0.03, 0.016], [0.012, 0.02], [0, 0.02]], M.black, V(0.79, 0.672, 0.03), 32, [0, 0, -Math.PI / 2]));
  g.add(cyl(0.012, 0.012, 0.003, M.chrome, V(0.8115, 0.672, 0.03), [0, 0, Math.PI / 2], 20));
  g.add(pipe([V(0.775, 0.677, 0.05), V(0.74, 0.69, 0.07), V(0.7, 0.72, 0.07)], 0.002, M.black, false, 12, 6));   // Hupenkabel
  // Innenabdeckungen oben L/R (18/19) zwischen Frontmaske und Tank, mit Gummischutz (20) und Kegelkopfschrauben 5×15 (26)
  [-1, 1].forEach(s => {
    const P = (u, v) => { const x = lerp(0.585, 0.44, u), y = 0.772 + 0.012 * u + 0.008 * Math.sin(Math.PI * v); return V(x, y, s * lerp(0.14, spZ(x, y) - 0.006, v)); };   // unter dem Lenker, außerhalb der Gabelrohre
    g.add(surf(P, 16, 10, M.satin));
    g.add(sweep([P(0, 0.02), P(0.5, 0.0), P(1, 0.02)], [{ w: 0.004, h: 0.006 }, { w: 0.004, h: 0.006 }, { w: 0.004, h: 0.006 }], M.side_rubber, { nu: 16, nv: 6 }));
    [[0.2, 0.6], [0.8, 0.55]].forEach(([u, v]) => place(g, 'button', 5, P(u, v).add(V(0, 0.003, 0)), YAX, M.black));
  });
}; }
['sideL', 'sideR'].forEach((k, i) => { const s = i ? 1 : -1, old = B[k]; B[k] = g => { old(g); const M = mats();
  // Windlauf innen, Mitte (9/10): schwarze Innenschale hinter der Seitenverkleidung, mit Spezialschrauben 6 mm (22/23) und Halteklammern (27)
  const P = (u, v) => { const x = lerp(0.42, 0.66, u), y = lerp(0.5, 0.78, v) - 0.05 * u * (1 - v); return V(x, y, s * (0.158 - 0.018 * u + 0.008 * Math.sin(Math.PI * v))); };
  g.add(surf(P, 18, 12, M.satin));
  [[0.15, 0.85], [0.85, 0.8], [0.5, 0.15]].forEach(([u, v]) => { place(g, 'button', 6, P(u, v).add(V(0, 0, s * 0.002)), V(0, 0, s), M.black); g.add(rbox(0.014, 0.014, 0.003, M.steel, P(u, v).add(V(0, 0, -s * 0.003)), null, 0.001)); });
  // Luftkanaldeckel (3/4) mit Abdichtgummi (1/2) am Übergang zum Ram-Air-Kanal
  g.add(surf((u, v) => V(lerp(0.6, 0.4, u), lerp(0.73, 0.775, v), s * (0.15 + 0.006 * Math.sin(Math.PI * v))), 12, 6, M.satin));   // außerhalb der Gabelrohre (z ≥ 0,15)
  g.add(mk(new THREE.TorusGeometry(0.03, 0.004, 6, 24), M.side_rubber, V(0.6, 0.752, s * 0.15), [0, Math.PI / 2 - s * 0.25, 0]));
  // Stütze Unterverkleidung (15/16) vom Motor zur unteren Verkleidung, Mutter 5 mm (24)
  g.add(sweep([V(0.135, 0.33, s * 0.11), V(0.135, 0.28, s * 0.14), V(0.132, 0.245, s * 0.152)], [{ w: 0.003, h: 0.016 }, { w: 0.003, h: 0.016 }, { w: 0.003, h: 0.014 }], M.black, { nu: 10, nv: 6 }));
  place(g, "hex", 6, V(0.135, 0.33, s * 0.113), V(0, 0, s));   /* Stütze hinter der Wasserpumpe */
}; });

// ===================== Lichter nach Teilekatalog F__0100 / F__2700 / F__2600 =====================
// Scheinwerfereinheit (1): Gehäuse hinter den Gläsern, H7-Fassungen (5) mit Abdeckung (2) und Dichtring (4), Gummitüllen (3), Schrauben 5×13 (6/9), Einstellschraube (10/11)
{ const old = B.nose; B.nose = g => { old(g); const M = mats();
  g.add(rbox(0.07, 0.07, 0.19, M.black, V(0.825, 0.735, 0), [0, 0, -0.08], 0.018));
  [-1, 1].forEach(s => {
    const c = V(0.787, 0.738, s * 0.052);
    g.add(lathe([[0, 0], [0.026, 0], [0.027, 0.004], [0.026, 0.012], [0.022, 0.016], [0, 0.016]], M.side_rubber, c, 32, [0, 0, Math.PI / 2]));     // Abdeckung, Sockel
    g.add(mk(new THREE.TorusGeometry(0.027, 0.0025, 6, 28), M.side_rubber, c.clone().add(V(0.001, 0, 0)), [0, Math.PI / 2, 0]));             // Dichtring
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.4; g.add(rbox(0.006, 0.004, 0.008, M.side_rubber, c.clone().add(V(0.0, Math.cos(a) * 0.029, Math.sin(a) * 0.029)), [a, 0, 0], 0.001)); }
    g.add(cyl(0.006, 0.006, 0.012, M.black, c.clone().add(V(-0.021, 0, 0)), [0, 0, Math.PI / 2], 12));                                       // H7-Stecker
    g.add(pipe([c.clone().add(V(-0.027, 0, 0)), V(0.74, 0.72, s * 0.06), V(0.7, 0.7, s * 0.05)], 0.0025, M.black, false, 12, 6));
    // Befestigung am Verkleidungsträger: Gummitülle + Schraube
    const m = V(0.8, 0.772, s * 0.08);
    g.add(cyl(0.007, 0.007, 0.008, M.side_rubber, m, [0, 0, 0], 14)); place(g, 'hex', 5, m.clone().add(V(0, 0.006, 0)), YAX);
    g.add(cyl(0.007, 0.007, 0.008, M.side_rubber, V(0.81, 0.698, s * 0.07), [0, 0, 0], 14));
  });
  g.add(rod(V(0.79, 0.775, 0), V(0.815, 0.775, 0), 0.003, M.steel, 8)); g.add(cyl(0.006, 0.006, 0.006, M.black, V(0.787, 0.775, 0), [0, 0, Math.PI / 2], 12));   // Leuchtweiten-Einstellschraube
}; }
// LED-Rücklicht (4) mit Gehäuse, Gummilagern (1/2), Kennzeichenleuchte (5) mit Glas, Blinker mit Gehäuse und Gummifuß
{ const old = B.tail; B.tail = g => { old(g); const M = mats();
  const ledM = std(0xff2030, 0, 0.3, { emissive: 0xff1020, emissiveIntensity: 2.2 });
  g.add(rbox(0.04, 0.034, 0.1, M.black, V(-0.8, 0.945, 0), null, 0.01));                                              // Rücklichtgehäuse
  g.add(rbox(0.006, 0.007, 0.07, ledM, V(-0.842, 0.952, 0), null, 0.003));   // LED-Leiste hinter dem Glas
  [-1, 1].forEach(s => { g.add(cyl(0.006, 0.006, 0.006, M.side_rubber, V(-0.8, 0.965, s * 0.04), [0, 0, 0], 12)); place(g, 'button', 6, V(-0.8, 0.97, s * 0.04), YAX, M.black); });
  g.add(rbox(0.012, 0.01, 0.016, M.black, V(-0.775, 0.93, 0.03), null, 0.002)); g.add(pipe([V(-0.775, 0.925, 0.03), V(-0.76, 0.9, 0.04), V(-0.74, 0.86, 0.05)], 0.0025, M.black, false, 10, 6));
  // Kennzeichenleuchte: Gehäuse mit klarem Glas nach unten aufs Schild
  g.add(rbox(0.026, 0.016, 0.05, M.black, V(-0.962, 0.8, 0), [0, 0, -0.55], 0.004));
  g.add(rbox(0.018, 0.003, 0.036, M.led, V(-0.968, 0.791, 0), [0, 0, -0.55], 0.001));
  [-1, 1].forEach(s => place(g, 'button', 4, V(-0.955, 0.81, s * 0.018), V(0.5, 0.86, 0).normalize(), M.black));
  // Blinker: schwarzes Gehäuse hinter dem Glas, Gummifuß am Halter
  [-1, 1].forEach(s => {
    g.add(mk(new THREE.SphereGeometry(1, 16, 12, 0, TAU, 0, Math.PI / 2), M.black, V(-0.942, 0.852, s * 0.12), [0, 0, -Math.PI / 2], [0.0125, 0.012, 0.0165]));
    g.add(cyl(0.009, 0.011, 0.012, M.side_rubber, V(-0.94, 0.852, s * 0.046), [Math.PI / 2, 0, 0], 14));
  });
}; }

// ===================== Fußrastenanlage nach Teilekatalog F__2100: Klappgelenke mit Stift (8/5) und Splint, Fersenschutz (6/13), Schaltgestänge, Gummi am Schalthebel =====================
{ const old = B.pegs; B.pegs = g => { old(g); const M = mats();
  const hinge = (x, y, z0, s, len) => {        // Gabelkopf am Träger, Stift in Längsrichtung, Scheibe + Splint
    g.add(rbox(0.032, 0.022, len, M.alu, V(x, y, s * (z0 + len / 2)), null, 0.005));
    g.add(rod(V(x - 0.02, y, s * (z0 + len * 0.6)), V(x + 0.02, y, s * (z0 + len * 0.6)), 0.0032, M.steel, 10));
    g.add(cyl(0.006, 0.006, 0.0015, M.steel, V(x + 0.0172, y, s * (z0 + len * 0.6)), [0, 0, Math.PI / 2], 14));
    g.add(mk(new THREE.TorusGeometry(0.0028, 0.0008, 6, 12), M.steel, V(x + 0.021, y, s * (z0 + len * 0.6)), [0, Math.PI / 2, 0]));
    g.add(hex(0.0045, 0.003, M.bolt, V(x - 0.0175, y, s * (z0 + len * 0.6)), 'x'));
  };
  [-1, 1].forEach(s => {
    hinge(ANCH.peg.x, ANCH.peg.y, 0.174, s, 0.018);          // Fahrer
    hinge(-0.375, 0.51, 0.148, s, 0.014);         // Sozius
    g.add(rbox(0.012, 0.012, 0.003, M.steel, V(-0.362, 0.512, s * 0.163), null, 0.001));    // Rastenplatte „Klick“ (14)
    // Fersenschutz schwarz, Kegelkopfschrauben 6×12 (21)
    g.add(plate([[-0.215, 0.43], [-0.205, 0.5], [-0.17, 0.52], [-0.15, 0.49], [-0.16, 0.43], [-0.19, 0.415]], 0.003, M.matte, V(0, 0, s * 0.1795), null, 0.001));
    [[-0.19, 0.505], [-0.172, 0.44]].forEach(([x, y]) => place(g, 'button', 6, V(x, y, s * 0.181), V(0, 0, s), M.black));
  });
  // Schalthebel: Lagerbolzen (o4, 22 N·m), Gummi an der Schaltraste, Gestänge mit Kugelgelenken zum Schaltwellenhebel
  place(g, 'hex', 8, V(-0.215, 0.425, -0.205), V(0, 0, -1));
  g.add(rod(V(-0.08, 0.36, -0.212), V(-0.08, 0.36, -0.236), 0.0085, M.side_rubber, 14));
  g.add(sweep([V(-0.215, 0.425, -0.195), V(-0.213, 0.445, -0.193), V(-0.21, 0.462, -0.19)], [{ w: 0.004, h: 0.008 }, { w: 0.004, h: 0.007 }, { w: 0.004, h: 0.006 }], M.alu, { nu: 8, nv: 8 }));
  const a = V(-0.205, 0.462, -0.186), b = V(-0.072, 0.47, -0.172);
  [a, b].forEach(p => { g.add(mk(new THREE.SphereGeometry(0.0055, 12, 10), M.steel, p)); g.add(hex(0.0045, 0.004, M.bolt, p.clone().add(V(0, 0, -0.006)), 'z')); });
  g.add(rod(a.clone().lerp(b, 0.06), b.clone().lerp(a, 0.06), 0.0035, M.steel, 10));
  [0.18, 0.82].forEach(t => g.add(hex(0.0055, 0.004, M.bolt, a.clone().lerp(b, t), 'x')));          // Kontermuttern
  g.add(sweep([b, V(-0.068, 0.45, -0.17), V(-0.065, 0.43, -0.168)], [{ w: 0.004, h: 0.01 }, { w: 0.004, h: 0.011 }, { w: 0.004, h: 0.012 }], M.black, { nu: 8, nv: 8 }));   // Schaltwellenhebel
  g.add(cyl(0.007, 0.007, 0.014, M.steel, V(-0.065, 0.43, -0.162), [Math.PI / 2, 0, 0], 14)); place(g, 'hex', 6, V(-0.058, 0.43, -0.169), V(0, 0, -1));
}; }

// ===================== Schwinge nach Teilekatalog F__2300: Lagerstaubdichtungen (27/28), Schwingenlagermutter 22 mm (20) mit Scheibe (22), Kettengleitstück (11) mit Schrauben, Kettengehäuse-Befestigung (18), Kontermuttern der Kettenspanner (21) =====================
{ const old = B.swing; B.swing = g => { old(g); const M = mats();
  [-1, 1].forEach(s => g.add(mk(new THREE.TorusGeometry(0.026, 0.0035, 8, 28), M.side_rubber, V(PIV.x, PIV.y, s * 0.146))));
  g.add(cyl(0.022, 0.022, 0.003, M.steel, V(PIV.x, PIV.y, 0.1565), [Math.PI / 2, 0, 0], 28));                     // Scheibe 23×37
  g.add(mk(new THREE.SphereGeometry(0.011, 16, 10, 0, TAU, 0, Math.PI / 2), M.bolt, V(PIV.x, PIV.y, 0.162), [Math.PI / 2, 0, 0]));   // U-Mutter 22 mm
  g.add(hex(0.017, 0.006, M.bolt, V(PIV.x, PIV.y, -0.158)));                                                        // Schraubenkopf Schwingenachse
  // Kettengleitstück: oberes und unteres Gleitstück am linken Arm, schwarz
  g.add(sweep([V(-0.16, 0.452, -0.131), V(-0.25, 0.438, -0.131), V(-0.34, 0.418, -0.131)], [{ w: 0.018, h: 0.007 }, { w: 0.018, h: 0.007 }, { w: 0.018, h: 0.006 }], M.black, { nu: 16, nv: 10 }));
  g.add(sweep([V(-0.16, 0.37, -0.131), V(-0.25, 0.36, -0.131), V(-0.32, 0.346, -0.131)], [{ w: 0.018, h: 0.006 }, { w: 0.018, h: 0.006 }, { w: 0.018, h: 0.005 }], M.black, { nu: 16, nv: 10 }));
  g.add(rbox(0.05, 0.09, 0.006, M.black, V(-0.18, 0.41, -0.152), [0, 0, -0.12], 0.002));                         // Seitenteil des Gleitstücks
  [[-0.2, 0.44], [-0.29, 0.43], [-0.17, 0.375]].forEach(([x, y]) => place(g, 'socket', 6, V(x, y, -0.156), V(0, 0, -1)));   // Schrauben 9 N·m, Gewinde gesichert
  // Kettengehäuse (oben, 3): Laschen mit Spezialschrauben 6×16 (18), 12 N·m
  [[-0.4, 0.425], [-0.585, 0.385]].forEach(([x, y]) => { g.add(rbox(0.02, 0.004, 0.03, M.satin, V(x, y + 0.005, -0.125), null, 0.001)); place(g, 'hex', 6, V(x, y + 0.009, -0.125), YAX); });
  // Kettenspanner: Kontermutter 8 mm (21) und Scheibe
  [-1, 1].forEach(s => { g.add(hex(0.0068, 0.005, M.bolt, V(RA.x + 0.077, RA.y, s * 0.14), 'x')); g.add(cyl(0.008, 0.008, 0.0015, M.steel, V(RA.x + 0.0735, RA.y, s * 0.14), [0, 0, Math.PI / 2], 16)); });
}; }

// ===================== Konturen: Seitenverkleidung mit echter Luftauslass-Vertiefung, Lamellen und Kantenwulst =====================
const spWZ = tab([[0.04, 0.2], [0.2, 0.222], [0.45, 0.22], [0.65, 0.198], [0.76, 0.165], [0.86, 0.122], [0.895, 0.113], [0.93, 0.1]]);   // Front breiter (Foto)   // vorn spitz in die Kanzel einlaufend
const spZ = (px, py) => { const v = (py - SPY0) / (SPY1 - SPY0); return spWZ(px) - (py > 0.72 ? (py - 0.72) ** 1.5 * 1.5 : 0) + (py < 0.45 ? 0.028 * Math.sin(Math.PI * Math.min(1, (0.45 - py) / 0.2)) * Math.exp(-(((px - 0.12) / 0.2) ** 2)) : 0) + 0.008 * Math.sin(Math.PI * v); };
function polyAt(pts, t) {   // Punkt auf Polylinie nach Bogenlänge, t in [0,1]
  const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; }
  let r = t * tot; for (let i = 0; i < L.length; i++) { if (r <= L[i] || i === L.length - 1) { const f = Math.min(1, r / L[i]); return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)]; } r -= L[i]; }
}
['sideL', 'sideR'].forEach((k, i) => { const s = i ? 1 : -1, old = B[k]; B[k] = g => { old(g); const M = mats();
  const D = 0.016, dark = std(0x0c0d0f, 0.2, 0.7, { side: THREE.DoubleSide });
  const ring = SP_VENT.concat([SP_VENT[0]]), pos = [];
  // Seitenwände der Vertiefung
  for (let e = 0; e < SP_VENT.length; e++) for (let k2 = 0; k2 < 8; k2++) {
    const a = polyAt([ring[e], ring[e + 1]], k2 / 8), b = polyAt([ring[e], ring[e + 1]], (k2 + 1) / 8);
    const A0 = [a[0], a[1], s * spZ(a[0], a[1])], A1 = [a[0], a[1], s * (spZ(a[0], a[1]) - D)], B0 = [b[0], b[1], s * spZ(b[0], b[1])], B1 = [b[0], b[1], s * (spZ(b[0], b[1]) - D)];
    pos.push(...A0, ...B0, ...B1, ...A0, ...B1, ...A1);
  }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wg.computeVertexNormals(); wg.userData.wfix = true;
  g.add(new THREE.Mesh(wg, dark));
  // Boden der Vertiefung, der Panelwölbung folgend
  const bg = new THREE.ShapeGeometry(new THREE.Shape(SP_VENT.map(([x, y]) => new THREE.Vector2(x, y))), 1), bp = bg.attributes.position;
  for (let j = 0; j < bp.count; j++) bp.setZ(j, s * (spZ(bp.getX(j), bp.getY(j)) - D)); bg.computeVertexNormals(); bg.userData.wfix = true;
  g.add(new THREE.Mesh(bg, dark));
  // Lamellen entlang des Pfeils
  const outer = [[0.88, 0.7], [0.76, 0.64], [0.62, 0.57], [0.5, 0.47], [0.4, 0.36]], inner = [[0.66, 0.748], [0.56, 0.64], [0.46, 0.5], [0.4, 0.36]];
  [].forEach(f => {   /* Lamellen entfallen beim schmalen Keil */
    const pts = []; for (let t = 0.04; t <= 0.8; t += 0.076) { const o = polyAt(outer, t), n = polyAt(inner, t), px = lerp(n[0], o[0], f), py = lerp(n[1], o[1], f); pts.push(V(px, py, s * (spZ(px, py) - D * 0.5))); }
    g.add(sweep(pts, [{ w: D * 0.48, h: 0.0016 }, { w: D * 0.48, h: 0.0016 }], M.matte, { nu: 30, nv: 6 }));
  });
  // Kantenwulst: Materialstärke an Außenkontur und Auslasskante
  const lip = (poly, r) => g.add(pipe(poly.map(([x, y]) => V(x, y, s * (spZ(x, y) - 0.0012))), r, M.black, true, 320, 6));
  lip(SP_OUT, 0.0028); lip(SP_VENT, 0.0024);
}; });
// Innenumschlag der Seitenverkleidung an der Vorderkante: die Schale biegt organisch nach innen zur Front statt als dünnes Blech zu enden
['sideL', 'sideR'].forEach((k, i) => { const s = i ? 1 : -1, old = B[k]; B[k] = g => { old(g); const M = mats();
  const edge = [[0.865, 0.69], [0.8, 0.685], [0.662, 0.678], [0.542, 0.578], [0.438, 0.478], [0.382, 0.378]];
  g.add(surf((u, v) => { const [px, py] = polyAt(edge, u), z0 = spZ(px, py), c = Math.sin(v * Math.PI / 2); return V(px - 0.045 * v * v, py + 0.004 * v, s * (z0 - 0.002 - 0.032 * c)); }, 40, 8, std(0x111214, 0.3, 0.55, { side: THREE.DoubleSide })));
}; });

// ===================== Bodenfreiheit nach SPECS.groundClearance: Auspuff-Unterseite und untere Verkleidung weich anheben =====================
const EXH = { low: null, top: 0.36 };
{ const old = B.headers; B.headers = g => { old(g); EXH.low = lowestY(g); liftBelow(g, EXH.low, ANCH.clearance, EXH.top); }; }
{ const old = B.muffler; B.muffler = g => { old(g); if (EXH.low !== null) liftBelow(g, EXH.low, ANCH.clearance, EXH.top, -0.3); }; }   // nur Verbindungsrohr, Topf bleibt unverformt
{ const old = B.belly; B.belly = g => { old(g); liftBelow(g, lowestY(g), ANCH.clearance + 0.005, 0.32); }; }

// ===================== Frontkanzel neu: Schale aus berechneten Kanten =====================
// Oberseite = Kuppel unter der Scheibe, an der Scheibenvorderkante exakt deren Bogen (aus screenSections, also aus ANCH.screenTop);
// Flanke = Fläche der Seitenverkleidung (spZ) 4 mm darunter; Bug läuft in einen senkrechten Grat aus;
// Scheinwerfer und Ram-Air-Schlitz sind echte Aussparungen mit Wand und vertieftem Boden.
const NOSE_SX = 0.82, NOSE_X0 = 0.6, noseX = x => NOSE_X0 + NOSE_SX * (x - NOSE_X0);   // Skalierung der Nasengruppe (siehe oben)
const KZ = { xT: 0.935, yT: 0.752, yTb: 0.688, xR: 0.6, A0: 0.62, rN: 0.06, shoulder: 0.75, lap: 0.012 };                     // Bugspitze oben/unten, Schalenende hinten, Scheibenwinkel
function screenEdge() {   // Scheibe in Endkoordinaten, nach x absteigend: [x, y Unterkante, z Unterkante, y Scheitel]
  const SS = screenSections(), p = SS[0].p, sy = se(Math.sin(KZ.A0), 2 / p), cz = se(Math.cos(KZ.A0), 2 / p), E = [];
  for (let i = 0; i <= 48; i++) { const q = sec(SS, i / 48); E.push([noseX(q.x), q.y + q.t * sy, q.w * cz, q.y + q.t]); }
  return { E, p, sy, cz, arc: a => { const q = SS[0], c = Math.cos(a), si = Math.sin(a); return V(noseX(q.x), q.y + q.t * se(si, 2 / p), q.w * se(c, 2 / p)); } };
}
const ipol = (E, x) => { if (x >= E[0][0]) return E[0]; for (let i = 1; i < E.length; i++) if (x >= E[i][0]) { const t = (x - E[i][0]) / (E[i - 1][0] - E[i][0]); return E[i].map((v, k) => lerp(v, E[i - 1][k], t)); } return E[E.length - 1]; };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Fläche mit Maske: Vierecke, deren Mitte maskiert ist, entfallen (Aussparungen)
function surfM(fn, nu, nv, mat, mask) {
  const pos = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = fn(i / nu, j / nv); pos.push(p.x, p.y, p.z); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (mask && mask((i + 0.5) / nu, (j + 0.5) / nv)) continue; const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return mk(geo, mat);
}
// Seitenverkleidung als Umriss (SP_OUT): Oberkante je x, und ob ein Punkt (x, y) mindestens lap innerhalb liegt
const SP_TOP = tab([[0.5, 0.79], [0.58, 0.803], [0.74, 0.8], [0.84, 0.76], [0.89, 0.73], [0.95, 0.73]]);
function underPanel(x, y, lap) {
  let inside = false, d = Infinity;
  for (let i = 0, j = SP_OUT.length - 1; i < SP_OUT.length; j = i++) {
    const [xi, yi] = SP_OUT[i], [xj, yj] = SP_OUT[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    const ex = xj - xi, ey = yj - yi, t = Math.max(0, Math.min(1, ((x - xi) * ex + (y - yi) * ey) / (ex * ex + ey * ey))); d = Math.min(d, Math.hypot(x - xi - t * ex, y - yi - t * ey));
  }
  return inside && d > lap;
}
function kanzel() {
  const SE = screenEdge(), { E, arc } = SE, xSF = E[0][0], eF = E[0], VE = 0.3, e = 2 / SE.p;
  const taper = x => { const d = (x - (KZ.xT - KZ.rN)) / KZ.rN; return d <= 0 ? 1 : Math.sqrt(Math.max(0, 1 - d * d)); };   // Bug in der Draufsicht rund (Foto): Ellipsenbogen mit Radius KZ.rN
  const top = x => {                                       // Kante Kuppel/Flanke = Scheibenunterkante; vor der Scheibe zur Bugspitze
    if (x <= xSF) { const q = ipol(E, x); return V(x, q[1] - 0.002, q[2] + 0.006); }
    const t = (x - xSF) / (KZ.xT - xSF); return V(x, lerp(eF[1] - 0.002, KZ.yT, t ** 0.9), (eF[2] + 0.006) * taper(x));   // Front bleibt breit, rundet erst vor der Spitze ab (Foto)
  };
  const apex = x => {                                      // Kuppelscheitel: an der Scheibenvorderkante = Scheibenbogen, darunter flacher, vorn in die Spitze
    if (x <= xSF) { const q = ipol(E, x), lam = lerp(0.22, 1, sstep(KZ.xR + 0.04, xSF, x)); return q[1] - 0.002 + lam * (q[3] - q[1]); }
    const t = (x - xSF) / (KZ.xT - xSF); return top(x).y + (eF[3] - eF[1]) * (1 - t) ** 1.4;
  };
  const bot = tab([[0.6, 0.665], [0.7, 0.652], [0.8, 0.652], [0.88, 0.665], [0.935, KZ.yTb]]);   // Unterkante
  const P = (u, v, s, off = 0) => {                        // u: hinten→Bug, v: Scheitel→Scheibenkante (0..VE)→Unterkante (1)
    const x = lerp(KZ.xR, KZ.xT, u), T = top(x);
    if (v < VE) { const a = lerp(Math.PI / 2, KZ.A0, v / VE), fz = se(Math.cos(a), e) / SE.cz, fy = (se(Math.sin(a), e) - SE.sy) / (1 - SE.sy);
      return V(x, T.y + (apex(x) - T.y) * fy, s * T.z * fz); }
    const w = (v - VE) / (1 - VE), y = lerp(T.y, bot(x), w);
    const pt = SP_TOP(x), sh = y > 0.72 ? (y - 0.72) ** 1.5 * KZ.shoulder * sstep(pt + 0.004, pt + 0.05, y) : 0;   // Schulter: oberhalb der Naht weniger eingezogen als die Seitenverkleidung
    let z = (spZ(Math.min(x, 0.92), y) - 0.003 + sh) * taper(x);              // 3 mm unter der Seitenverkleidung: deren glatte Kante bildet die Naht
    z = lerp(T.z, z, sstep(0, 0.32, w)) - 0.022 * sstep(0.82, 1, w) * taper(x);
    return V(x, y, s * Math.max(0, z + off));
  };
  const N = (u, v, s) => { const du = P(Math.min(1, u + 0.004), v, s).sub(P(Math.max(0, u - 0.004), v, s)), dv = P(u, Math.min(1, v + 0.004), s).sub(P(u, Math.max(0, v - 0.004), s)); const n = du.cross(dv).normalize(); if (n.z * s < 0) n.negate(); return n; };
  const fl = v => (v - VE) / (1 - VE), sv = w => VE + w * (1 - VE);
  // Scheinwerferauge schräg nach hinten oben auslaufend; Ram-Air-Schlitz in der Bugspitze (w = Flankenkoordinate)
  const eye = (u, v) => { const w = fl(v); if (u < 0.71 || u > 0.97) return false; const f = (u - 0.71) / 0.26; return w > lerp(0.13, 0.3, f) && w < lerp(0.24, 0.62, f ** 0.8); };
  const ram = (u, v) => { const w = fl(v); return u > 0.9 && w > 0.68 && w < 0.9; };
  return { P, N, eye, ram, top, bot, arc, xSF, sv };
}
{ const old = B.nose; B.nose = g => { old(g); if (NOSE_V2) return; const M = mats(), K = kanzel();
  const shell = M.gloss.clone(); shell.side = THREE.DoubleSide;
  const dark = std(0x0b0c0e, 0.2, 0.75, { side: THREE.DoubleSide }), refl = M.refl.clone(); refl.side = THREE.DoubleSide;
  const lens = M.lens.clone(); lens.side = THREE.DoubleSide; lens.opacity = 0.22;
  // Punkt auf der Schale aus Weltkoordinaten (x, y) der Flanke, Abstand off entlang der Normale
  const at = (s, x, y, off) => { const u = (x - KZ.xR) / (KZ.xT - KZ.xR), T = K.top(x), w = Math.min(1, Math.max(0, (T.y - y) / (T.y - K.bot(x)))), v = K.sv(w); return K.P(u, v, s).addScaledVector(K.N(u, v, s), off); };
  // Scheinwerfer nach Frontfoto: bilden vorn die Unterkante der Kanzel, laufen dreieckig nach hinten oben aus und enden über der Seitenverkleidung
  const panelTop = tab([[0.74, 0.8], [0.84, 0.76], [0.89, 0.73], [0.935, 0.73]]);          // Oberkante Seitenverkleidung (SP_OUT)
  const L = { x0: 0.775, x1: KZ.xT - 0.0004 };   // vorn bis an den Mittelgrat (Foto: Leuchten treffen sich fast)
  const yU = x => K.top(x).y - lerp(0.012, 0.006, (x - 0.775) / 0.16);   // Oberkante Glas: groß wie Serie, bis knapp unter die Scheibenkante
  const yL = x => x < 0.89 ? Math.max(panelTop(x) + 0.006, lerp(0.808, 0.736, (x - 0.775) / 0.115)) : lerp(0.736, KZ.yTb + 0.004, ((x - 0.89) / (L.x1 - 0.89)) ** 0.8);   // Unterkante: über der Seitenverkleidung, vorn bis zur Kanzelunterkante
  const lamp = (s, f, t, off, m = 0) => { const x = lerp(L.x0, L.x1, lerp(m * 0.5, 1 - m * 0.2, f)), a = yL(x), b = yU(x), d = (b - a) * m * 0.5; return at(s, x, lerp(a + d, b - d, t), off); };
  [-1, 1].forEach(s => {
    g.add(surfM((u, v) => K.P(u, v, s), 120, 80, shell, (u, v) => { if (v <= K.sv(0)) return false; const p = K.P(u, v, 1); return underPanel(p.x, p.y, KZ.lap); }));   // nur wo keine Seitenverkleidung liegt
    // Kantenschutz an Unter- und Hinterkante, Dichtgummi an der Scheibenunterkante
    g.add(pipe(Array.from({ length: 30 }, (_, k) => K.P(k / 29, 1, s)), 0.0025, dark, false, 60, 6));
    g.add(pipe(Array.from({ length: 16 }, (_, k) => K.P(0, k / 15, s)), 0.0025, dark, false, 32, 6));
    g.add(pipe(Array.from({ length: 30 }, (_, k) => { const T = K.top(lerp(KZ.xR, K.xSF, k / 29)); return T.setZ(s * T.z); }), 0.003, dark, false, 60, 6));
  });
  g.add(pipe(Array.from({ length: 24 }, (_, k) => K.arc(lerp(Math.PI - KZ.A0, KZ.A0, k / 23)).add(V(0.002, -0.001, 0))), 0.003, dark, false, 48, 6));   // Dichtgummi Scheibenvorderkante
}; }

// ===================== Innenverkleidung der Seitenteile: schließt den Blick von vorn in den Hohlraum =====================
// setzt am Ende des Umbugs an (gleiche Kante, gleiche Formel), läuft 11 cm nach hinten und 1,5 cm weiter nach innen; vorn unten bleibt Lenkeinschlag frei
['sideL', 'sideR'].forEach((k, i) => { const s = i ? 1 : -1, old = B[k]; B[k] = g => { old(g); const M = mats();
  const edge = [[0.865, 0.69], [0.8, 0.685], [0.662, 0.678], [0.542, 0.578], [0.438, 0.478], [0.382, 0.378]];
  const liner = std(0x15161a, 0.15, 0.8, { side: THREE.DoubleSide });
  const A = u => { const [px, py] = polyAt(edge, u), z0 = spZ(px, py); return V(px - 0.045, py + 0.004, z0 - 0.034); };
  g.add(surf((u, v) => { const a = A(u), d = 0.11 * (1 - 0.7 * sstep(0.2, 0.5, u)), dz = 0.015 * (1 - sstep(0.2, 0.5, u)); return V(a.x - d * v, a.y + 0.006 * v, s * (a.z - dz * Math.sin(v * Math.PI / 2))); }, 40, 10, liner));
  // Hinterkante der Innenverkleidung mit Gummirand
  g.add(pipe(Array.from({ length: 20 }, (_, k) => { const u = k / 19, a = A(u), d = 0.11 * (1 - 0.7 * sstep(0.2, 0.5, u)), dz = 0.015 * (1 - sstep(0.2, 0.5, u)); return V(a.x - d, a.y + 0.006, s * (a.z - dz)); }), 0.002, M.side_rubber || liner, false, 40, 6));
}; });

// ===================== Ölwanne / Vorschalldämpfer: kein Durchdringen =====================
// Wannenboden auf SUMP_LOW angehoben (Wanne gestaucht); Krümmer darunter in das Band Bodenfreiheit … SUMP_LOW − 5 mm gestaucht
const SUMP_LOW = 0.205;
function remapY(g, f) {
  g.updateMatrixWorld(true); const v = new THREE.Vector3();
  g.traverse(o => { if (!o.isMesh) return; o.geometry = o.geometry.clone(); const p = o.geometry.attributes.position, M = o.matrixWorld, Mi = M.clone().invert();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); const y = f(v); if (y !== v.y) { v.y = y; v.applyMatrix4(Mi); p.setXYZ(i, v.x, v.y, v.z); } }
    p.needsUpdate = true; o.geometry.computeVertexNormals(); o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere(); });
}
{ const old = B.sump; B.sump = g => { old(g); const lo = lowestY(g); liftBelow(g, lo, SUMP_LOW, 0.27); }; }
{ const old = B.headers; B.headers = g => { old(g);
  g.updateMatrixWorld(true); const v = new THREE.Vector3(); let ym = -Infinity;
  g.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (v.x > -0.13 && v.x < 0.16 && Math.abs(v.z) < 0.135 && v.y < 0.26) ym = Math.max(ym, v.y); } });
  const c = ANCH.clearance, top = SUMP_LOW - 0.005, hi = 0.3;
  if (ym > top) remapY(g, p => (p.y >= hi || p.y <= c) ? p.y : (p.y <= ym ? c + (p.y - c) * (top - c) / (ym - c) : top + (p.y - ym) * (hi - top) / (hi - ym)));
}; }

// ===================== Kühler: oben schmaler, damit die Seitenkästen zwischen die Rahmenträger passen =====================
function remapZ(g, f) {
  g.updateMatrixWorld(true); const v = new THREE.Vector3();
  g.traverse(o => { if (!o.isMesh) return; o.geometry = o.geometry.clone(); const p = o.geometry.attributes.position, M = o.matrixWorld, Mi = M.clone().invert();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); v.z = f(v); v.applyMatrix4(Mi); p.setXYZ(i, v.x, v.y, v.z); }
    p.needsUpdate = true; o.geometry.computeVertexNormals(); o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere(); });
}
{ const old = B.rad; B.rad = g => { old(g); remapZ(g, p => p.z * lerp(1, 0.62, sstep(0.56, 0.72, p.y))); }; }
{ const old = B.fans; if (old) B.fans = g => { old(g); remapZ(g, p => p.z * lerp(1, 0.62, sstep(0.56, 0.72, p.y))); }; }

// ===================== Rahmenheck folgt der Heckschale (tailSections) statt eigener Koordinaten =====================
// Oberholm: vorn am Rahmen (fester Aufnahmepunkt), ab Sitzende 35 % der Schalenhöhe über deren Unterkante, seitlich 55 % der Schalenbreite
const RAIL = [[-0.36, 0.79, 0.104], [-0.42, 0.8, 0.1], [-0.5, 0.82, 0.09], [-0.58, 0.85, 0.078], [-0.66, 0.872, 0.064], [-0.72, 0.895, 0.052], [-0.765, 0.905, 0.036]];   // Mitte des freien Innenraums der Heckschale, 5 mm Luft
function railAt(f) { const t = Math.min(1, Math.max(0, f)) * (RAIL.length - 1), i = Math.min(RAIL.length - 2, Math.floor(t)), k = t - i, a = RAIL[i], b = RAIL[i + 1]; return V(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)); }
B.subframe = g => {
  const M = mats(), C = M.matte, F = RAIL.map((_, i) => i / (RAIL.length - 1));   // im Innenraum der Heckschale, endet vor dem Rücklicht
  [-1, 1].forEach(s => {
    const top = [V(-0.1, 0.665, s * 0.115), ...F.map(f => { const r = railAt(f); return r.setZ(s * r.z); })];
    const W = top.map((_, i) => ({ w: lerp(0.016, 0.011, i / (top.length - 1)), h: lerp(0.02, 0.013, i / (top.length - 1)) }));
    g.add(sweep(top, W, C, { nu: 50, nv: 20, p: 6 }));                                                                                 // Oberholm
    const m = V(-0.29, 0.748, s * 0.107);   // Knoten am Oberholm vor der Heckschale
    g.add(sweep([V(-0.12, 0.6, s * 0.128), V(-0.2, 0.645, s * 0.12), V(-0.27, 0.715, s * 0.111), m], [{ w: 0.012, h: 0.016 }, { w: 0.012, h: 0.015 }, { w: 0.011, h: 0.014 }, { w: 0.011, h: 0.013 }], C, { nu: 24, nv: 16, p: 6 }));   // Strebe
    place(g, 'hex', 10, V(-0.1, 0.665, s * 0.136), V(0, 0, s)); place(g, "hex", 10, V(-0.12, 0.6, s * 0.141), V(0, 0, s));
    [0.3, 0.62].forEach(f => { const r = railAt(f); place(g, 'socket', 6, V(r.x, r.y + 0.013, s * r.z), YAX); });                        // Verkleidungshalter
  });
  const e = railAt(1); g.add(sweep([V(e.x, e.y, -e.z), V(e.x - 0.018, e.y + 0.002, 0), V(e.x, e.y, e.z)], [{ w: 0.009, h: 0.009 }, { w: 0.009, h: 0.009 }], C, { nu: 20, nv: 14, p: 6 }));   // hinterer Bügel
  [0.25, 0.6].forEach(f => { const r = railAt(f); g.add(rbox(0.035, 0.018, 2 * r.z, C, V(r.x, r.y, 0), null, 0.006)); });               // Querträger
  g.add(rbox(0.11, 0.006, 0.09, C, V(-0.24, 0.672, 0), null, 0.002));                                                         // Batteriefach-Boden
  [-1, 1].forEach(s => g.add(rbox(0.11, 0.035, 0.004, C, V(-0.24, 0.692, s * 0.041), null, 0.0015)));
};

// ===================== Ram-Air: mittiger Einlass unter den Scheinwerfern, Kanal unter der unteren Gabelbrücke, links/rechts am Lenkkopf vorbei in den Rahmen =====================
B.ramair = g => {
  const M = mats();
  g.add(sweep([V(0.932, 0.671, 0), V(0.87, 0.672, 0), V(0.8, 0.676, 0), V(0.725, 0.679, 0)], [{ w: 0.046, h: 0.012 }, { w: 0.05, h: 0.012 }, { w: 0.05, h: 0.011 }, { w: 0.05, h: 0.011 }], M.satin, { nu: 30, nv: 24, p: 4 }));   // Einlassmündung
  g.add(rbox(0.004, 0.02, 0.088, M.black, V(0.93, 0.671, 0), null, 0.002));                                                                                              // Einlassgitter
  [-1, 1].forEach(s => {
    g.add(sweep([V(0.75, 0.677, s * 0.022), V(0.69, 0.683, s * 0.05), V(0.6, 0.692, s * 0.056), V(0.53, 0.696, s * 0.057), V(0.475, 0.697, s * 0.057)],
      [{ w: 0.018, h: 0.011 }, { w: 0.016, h: 0.014 }, { w: 0.015, h: 0.015 }, { w: 0.015, h: 0.015 }, { w: 0.015, h: 0.015 }], M.satin, { nu: 40, nv: 20, p: 4 }));
    g.add(mk(new THREE.TorusGeometry(0.016, 0.003, 6, 20), M.side_rubber, V(0.478, 0.697, s * 0.057), [0, Math.PI / 2, 0]));                                      // Dichtgummi am Rahmeneinlass
  });
};
// Querhalter und Hupenhalter in der Kanzel über bzw. neben den Kanal setzen
function fitBoxY(g, test, y0, y1) {
  g.updateMatrixWorld(true);
  g.traverse(o => { if (!o.isMesh) return; const b = new THREE.Box3().setFromObject(o); if (!test(b)) return; remapY(o, p => y0 + (p.y - b.min.y) * (y1 - y0) / Math.max(1e-6, b.max.y - b.min.y)); });
}
{ const old = B.nose; B.nose = g => { old(g);
  fitBoxY(g, b => b.min.x > 0.785 && b.max.x < 0.815 && b.min.y > 0.66 && b.max.y < 0.72 && b.max.z - b.min.z > 0.09, 0.69, 0.716);
  fitBoxY(g, b => b.min.x > 0.775 && b.max.x < 0.795 && b.min.y > 0.63 && b.max.y < 0.68, 0.637, 0.662);
}; }

// Leitungen an Drosselklappen/oberen Einspritzdüsen enden vor der Sitzbank (nicht unter ihr)
['tb', 'inj2'].forEach(k => { const old = B[k]; if (!old) return; B[k] = g => { old(g);
  g.updateMatrixWorld(true); const v = new THREE.Vector3();
  g.traverse(o => { if (!o.isMesh || o.geometry.type !== 'TubeGeometry') return; o.geometry = o.geometry.clone(); const p = o.geometry.attributes.position, M = o.matrixWorld, Mi = M.clone().invert(); let ch = false;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); if (v.x < -0.02) { v.x = -0.02 + (v.x + 0.02) * 0.2; v.applyMatrix4(Mi); p.setXYZ(i, v.x, v.y, v.z); ch = true; } }
    if (ch) { p.needsUpdate = true; o.geometry.computeVertexNormals(); o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere(); } });
}; });

// ===================== Schalldämpfer wie Serie (Referenzbilder): kurzer, gebürsteter Edelstahltopf rechts unter der Schwinge =====================
B.muffler = g => {
  const M = mats(), z = 0.205, th = 0.44, d = V(-Math.cos(th), Math.sin(th), 0), n0 = V(Math.sin(th), Math.cos(th), 0), p0 = V(-0.16, 0.29, z), L = 0.25, p1 = p0.clone().addScaledVector(d, L);
  const steel = std(0xc3c6ca, 0.88, 0.3), dark = std(0x1a1b1e, 0.4, 0.5);
  // Verbindungsrohr vom Vorschalldämpfer unter dem Motor
  g.add(pipe([V(-0.2, 0.2, 0.06), V(-0.15, 0.225, 0.14), p0.clone().addScaledVector(d, -0.02), p0.clone().addScaledVector(d, 0.03)], 0.026, M.matte, false, 30, 16));
  g.add(mk(new THREE.TorusGeometry(0.028, 0.006, 8, 24), M.steel, V(-0.2, 0.2, 0.06), [0, Math.PI / 2, 0]));
  // Topf: oben flach, unten gerundet, nach hinten höher werdend
  const sec = (t, w, hT, hB, p) => { const c = p0.clone().addScaledVector(d, t); return { x: c.x, y: c.y, w, t: hT, b: hB, p, z }; };
  g.add(loft([sec(L, 0.04, 0.05, 0.044, 2.6), sec(L - 0.015, 0.046, 0.058, 0.05, 2.8), sec(0.05, 0.046, 0.052, 0.046, 2.8), sec(0.0, 0.03, 0.03, 0.03, 2.2)], steel, { nu: 30, nv: 40 }));
  // schräg angeschnittene Endkappe (schwarz) mit Auslassrohr
  const cap = loft([sec(L, 0.04, 0.05, 0.044, 2.6), sec(L + 0.012, 0.036, 0.046, 0.04, 2.6), sec(L + 0.02, 0.026, 0.034, 0.03, 2.4)], dark, { nu: 8, nv: 40 }); g.add(cap);
  g.add(cyl(0.016, 0.016, 0.04, std(0x2a2b2e, 0.8, 0.35), p1.clone().addScaledVector(d, 0.035).addScaledVector(n0, -0.012), [0, 0, Math.PI / 2 - th], 20));
  { const ins = cyl(0.0145, 0.0145, 0.041, std(0x050505, 0, 0.9), p1.clone().addScaledVector(d, 0.035).addScaledVector(n0, -0.012), [0, 0, Math.PI / 2 - th], 20); ins.material.side = THREE.BackSide; g.add(ins); }
  // Hitzeschutzblech außen, schwarz, mit zwei Schrauben
  g.add(surf((u, v) => { const c = p0.clone().addScaledVector(d, lerp(0.07, 0.2, u)).addScaledVector(n0, lerp(-0.02, 0.035, v)); return V(c.x, c.y, z + 0.049 + 0.004 * Math.sin(Math.PI * v)); }, 10, 6, M.matte));
  [0.1, 0.17].forEach(t => place(g, 'socket', 6, p0.clone().addScaledVector(d, t).addScaledVector(n0, 0.008).add(V(0, 0, 0.054)), V(0, 0, 1), M.bolt));
  // Halteschelle mit Lasche zum Fußrastenträger
  const cpos = p0.clone().addScaledVector(d, 0.2);
  g.add(sweep([cpos.clone().addScaledVector(n0, 0.05), V(cpos.x + 0.01, 0.4, z - 0.005), V(cpos.x + 0.02, 0.43, z - 0.012)], [{ w: 0.012, h: 0.004 }, { w: 0.012, h: 0.004 }], M.matte, { nu: 12, nv: 8 }));
};

// ===================== Scheinwerfer groß wie Serie (Referenzbilder): Glasfläche direkt im Schalenparameterraum, reicht bis in die Kuppel =====================
// u: Kanzel hinten→Bug, v: Scheitel (0) → Scheibenkante (0.3) → Unterkante (1). Zwischen den Leuchten bleibt der schwarze Mittelkeil mit Ram-Air-Schlitz.
{ const old = B.nose; B.nose = g => {
  old(g); if (NOSE_V2) return;   // Vorgänger liefert Schale und Dichtgummis, die alten kleinen Leuchten sind entfernt
  const M = mats(), K = kanzel();
  const dark = std(0x0b0c0e, 0.2, 0.75, { side: THREE.DoubleSide }), refl = M.refl.clone(); refl.side = THREE.DoubleSide;
  const lens = M.lens.clone(); lens.side = THREE.DoubleSide; lens.opacity = 0.22;
  const U0 = 0.6, U1 = 0.972, vT = f => lerp(0.27, 0.2, f ** 0.7), vB = f => lerp(0.36, 0.74, f ** 0.9);
  const lamp = (s, f, t, off, m = 0) => { const ff = lerp(m * 0.4, 1 - m * 0.15, f), u = lerp(U0, U1, ff), a = vT(ff), b = vB(ff), d = (b - a) * m * 0.5, v = lerp(a + d, b - d, t); return K.P(u, v, s).addScaledVector(K.N(u, v, s), off); };
  [-1, 1].forEach(s => {
    g.add(surf((f, t) => lamp(s, f, t, 0.0012), 40, 18, dark));
    g.add(surf((f, t) => lamp(s, f, t, 0.0024, 0.1), 40, 18, refl));
    [[0.72, 0.45, 0.03], [0.38, 0.5, 0.022]].forEach(([f, t, r]) => { const u = lerp(U0, U1, f), v = lerp(vT(f), vB(f), t), n = K.N(u, v, s), p = K.P(u, v, s).addScaledVector(n, 0.0024);
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n);
      const ring = mk(new THREE.CylinderGeometry(r, r * 1.08, 0.004, 32, 1, true), dark, p.clone().addScaledVector(n, 0.001)); ring.quaternion.copy(q); g.add(ring);
      const proj = mk(new THREE.SphereGeometry(r * 0.92, 28, 12, 0, TAU, 0, Math.PI / 2), M.chrome, p); proj.quaternion.copy(q); proj.scale.set(1, 0.35, 1); g.add(proj);
      const core = mk(new THREE.SphereGeometry(r * 0.45, 16, 10, 0, TAU, 0, Math.PI / 2), M.lens, p.clone().addScaledVector(n, r * 0.25)); core.quaternion.copy(q); core.scale.set(1, 0.5, 1); g.add(core); });
    g.add(surf((f, t) => lamp(s, f, t, 0.006), 40, 18, lens));
    g.add(pipe([...Array.from({ length: 28 }, (_, k) => lamp(s, k / 27, 0, 0.005)), ...Array.from({ length: 28 }, (_, k) => lamp(s, 1 - k / 27, 1, 0.005))], 0.0016, M.chrome, true, 112, 6));
  });
}; }

// ===================== Front nach Referenzbildern kürzer: Kanzel, Seitenverkleidungen und Ram-Air-Kanal nach hinten gestaucht =====================
// Vermessen am Seitenbild (Radstand 1410 mm ≙ ~500 px/m): Kanzelspitze ~9 cm vor der Vorderachse (vorher 23 cm), Seitenverkleidung oben vorn
// bei ~0,72 m (vorher 0,87 m). Vor FW.x0 wird die Längsrichtung mit Faktor FW.s gestaucht, weicher Übergang über FW.w.
// Alle Teile dieser Gruppen (auch innenliegende Halter, Scheinwerfereinsätze, Schrauben) wandern gemeinsam, Normalen werden mittransformiert.
export const FW = { x0: 0.5, w: 0.08, s: 0.642 };
export const warpX = x => { if (x <= FW.x0) return x; const t = Math.min(1, (x - FW.x0) / FW.w), G = x >= FW.x0 + FW.w ? x - FW.x0 - FW.w / 2 : FW.w * (t ** 3 - t ** 4 / 2); return x - (1 - FW.s) * G; };
const warpD = x => x <= FW.x0 ? 1 : 1 - (1 - FW.s) * sstep(FW.x0, FW.x0 + FW.w, x);
function warpGroup(g) {
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), list = [];
  g.traverse(o => { if (o.isMesh && !o.isInstancedMesh) list.push(o); });
  list.forEach(o => {
    const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), geo = o.geometry.clone(); geo.applyMatrix4(m);
    if (m.determinant() < 0 && geo.index) { const a = geo.index.array; for (let i = 0; i + 2 < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } }
    else if (m.determinant() < 0) { const P = geo.attributes.position, N = geo.attributes.normal; for (let i = 0; i + 2 < P.count; i += 3) for (const at of [P, N].filter(Boolean)) for (let c = 0; c < at.itemSize; c++) { const v = at.getComponent(i + 1, c); at.setComponent(i + 1, c, at.getComponent(i + 2, c)); at.setComponent(i + 2, c, v); } }
    const P = geo.attributes.position, N = geo.attributes.normal;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i); if (N) { const d = warpD(x), nx = N.getX(i) / d, ny = N.getY(i), nz = N.getZ(i), l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(i, nx / l, ny / l, nz / l); } P.setX(i, warpX(x)); }
    P.needsUpdate = true; if (N) N.needsUpdate = true; geo.computeBoundingBox(); geo.computeBoundingSphere();
    o.geometry = geo; o.parent.remove(o); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); g.add(o);
  });
  // leere Zwischengruppen entfernen
  [...g.children].filter(c => !c.isMesh && c.children.length === 0).forEach(c => g.remove(c));
}
['nose', 'sideL', 'sideR', 'ramair'].forEach(k => { const old = B[k]; if (!old) return; B[k] = g => { old(g); warpGroup(g); }; });

// ===================== Kanzel neu nach Referenzbildern (Seiten- und Frontansicht vermessen), Endkoordinaten nach dem Stauchen =====================
// Schale als Catmull-Rom-Fläche über ein Stützpunktraster: Zeilen unten→Scheibenkante, Spalten hinten→Mittellinie.
// Scheinwerfer = Feld zwischen Spalte 1–3 und Zeile 1–2: außen/hinten hoch, innen/vorn tief (wie Serie), dazwischen der schwarze Mittelkeil.
// Die Scheibe sitzt auf der obersten Zeile und läuft vorn als V bis zur Nasenspitze.
const NOSE_V2 = true;
const warpInv = x => { if (x <= FW.x0) return x; let a = x, b = x / FW.s + 0.2; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (warpX(m) < x) a = m; else b = m; } return (a + b) / 2; };
const COWL = [   // [x, y, z] je Seite (z ≥ 0), Endkoordinaten in m
  [[0.585, 0.700, 0.215], [0.640, 0.690, 0.200], [0.700, 0.672, 0.140], [0.735, 0.676, 0.065], [0.748, 0.682, 0]],   // Unterkante / Kinn
  [[0.600, 0.770, 0.225], [0.647, 0.748, 0.168], [0.700, 0.722, 0.100], [0.738, 0.703, 0.031], [0.752, 0.700, 0]],   // Scheinwerfer unten
  [[0.595, 0.875, 0.205], [0.639, 0.860, 0.190], [0.715, 0.818, 0.130], [0.785, 0.772, 0.062], [0.795, 0.770, 0]],   // Scheinwerfer oben / Nasenspitze
  [[0.585, 0.915, 0.135], [0.630, 0.895, 0.130], [0.700, 0.855, 0.085], [0.760, 0.815, 0.035], [0.778, 0.800, 0]]];  // Scheibenkante
const crPt = (P, U) => { const n = P.length, i = Math.max(0, Math.min(n - 2, Math.floor(U))), t = U - i, g = k => k < 0 ? P[0].map((v, c) => 2 * v - P[1][c]) : k >= n ? P[n - 1].map((v, c) => 2 * v - P[n - 2][c]) : P[k];
  const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2), t2 = t * t, t3 = t2 * t;
  return p1.map((_, c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)); };
const cowlRaw = (U, V) => crPt(COWL.map(row => crPt(row, U)), V);
function cowlP(U, V, s) {   // Punkt der Schale; unter der Seitenverkleidung bleibt sie 4 mm innen
  let [x, y, z] = cowlRaw(U, V); const xp = warpInv(x);
  if (xp < 0.92 && underPanel(xp, y, 0)) z = Math.min(z, spZ(xp, y) - 0.004);
  return V3(x, y, s * Math.max(0, z));
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function cowlN(U, V, s) { const e = 0.01, a = cowlP(Math.min(4, U + e), V, s).sub(cowlP(Math.max(0, U - e), V, s)), b = cowlP(U, Math.min(3, V + e), s).sub(cowlP(U, Math.max(0, V - e), s)); const n = a.cross(b).normalize(); const p = cowlP(U, V, s); if (n.dot(p.clone().sub(V3(0.6, 0.78, 0))) < 0) n.negate(); return n; }
const SCR_CREST = [[0.55, ANCH.screenTop, 0], [0.6, 1.075, 0], [0.665, 0.985, 0], [0.725, 0.89, 0], COWL[3][4]];
const inLamp = (U, V) => U > 1 && U < 3 && V > 1 && V < 2;
{ const old = B.nose; B.nose = g => { old(g); if (!NOSE_V2) return; const M = mats();
  const shell = M.gloss.clone(); shell.side = THREE.DoubleSide;
  const dark = std(0x0b0c0e, 0.2, 0.75, { side: THREE.DoubleSide }), refl = std(0xd2d6dc, 0.9, 0.22, { side: THREE.DoubleSide, emissive: 0x3a3e44 });   // verchromter Reflektor
  const lens = M.lens.clone(); lens.side = THREE.DoubleSide; lens.opacity = 0.2;
  [-1, 1].forEach(s => {
    // Außenschale (ohne Scheinwerferfeld)
    g.add(surfM((u, v) => cowlP(4 * u, 3 * v, s), 96, 72, shell, (u, v) => inLamp(4 * u, 3 * v)));
    // Scheinwerfer: Reflektor 12 mm vertieft, Seitenwände, Klarglas bündig, Chromrand
    const LP = (f, t, off) => { const U = 1 + 2 * f, Vv = 1 + t; return cowlP(U, Vv, s).addScaledVector(cowlN(U, Vv, s), off); };
    g.add(surf((f, t) => LP(f, t, -0.012), 40, 20, refl));
    const ring = []; for (let k = 0; k <= 40; k++) ring.push([k / 40, 0]); for (let k = 0; k <= 20; k++) ring.push([1, k / 20]); for (let k = 40; k >= 0; k--) ring.push([k / 40, 1]); for (let k = 20; k >= 0; k--) ring.push([0, k / 20]);
    g.add(surf((i, d) => { const q = ring[Math.min(ring.length - 1, Math.round(i * (ring.length - 1)))]; return LP(q[0], q[1], -0.012 * d); }, ring.length - 1, 2, dark));
    g.add(surf((f, t) => LP(f, t, 0.0015), 40, 20, lens));
    g.add(pipe(ring.map(([f, t]) => LP(f, t, 0.0015)), 0.0017, M.chrome, true, 240, 6));
    // zwei Projektoren je Seite (Abblend-/Fernlicht), nach vorn gerichtet
    [[0.28, 0.52, 0.03], [0.6, 0.55, 0.019]].forEach(([f, t, r]) => {
      const U = 1 + 2 * f, Vv = 1 + t, n = cowlN(U, Vv, s), d = n.clone().add(V3(1.2, 0, 0)).normalize(), p = cowlP(U, Vv, s).addScaledVector(n, -0.009);
      const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d);
      const cup = mk(new THREE.CylinderGeometry(r * 1.15, r * 1.2, 0.006, 32, 1, true), dark, p.clone()); cup.quaternion.copy(q); g.add(cup);
      const pr = mk(new THREE.SphereGeometry(r, 28, 12, 0, TAU, 0, Math.PI / 2), M.chrome, p.clone()); pr.quaternion.copy(q); pr.scale.set(1, 0.3, 1); g.add(pr);
      const core = mk(new THREE.SphereGeometry(r * 0.55, 20, 10, 0, TAU, 0, Math.PI / 2), M.lens, p.clone().addScaledVector(d, 0.002)); core.quaternion.copy(q); core.scale.set(1, 0.6, 1); g.add(core);
    });
    // Standlicht: LED-Leiste entlang der oberen Glaskante
    g.add(pipe(Array.from({ length: 16 }, (_, k) => LP(0.08 + 0.8 * k / 15, 0.9, -0.006)), 0.0018, M.led || M.chrome, false, 30, 6));
    // Scheibe: von der Kante (Zeile 3) bogenförmig zur Mittellinie, vorn als V bis zur Nasenspitze
    const SP = (u, w) => { const U = 4 * u, E = cowlP(U, 3, s), C = crPt(SCR_CREST, U), a = w * Math.PI / 2, k = Math.sin(a); return V3(lerp(E.x, C[0], k) + 0.002, E.y + (C[1] - E.y) * k + 0.003 * Math.cos(a), E.z * Math.cos(a)); };
    g.add(surf((u, w) => SP(u, w), 48, 24, M.screen));
    g.add(pipe(Array.from({ length: 40 }, (_, k) => cowlP(4 * k / 39, 3, s).add(V3(0.001, 0.002, 0))), 0.0026, M.side_rubber || dark, false, 80, 6));   // Dichtgummi Scheibenkante
    [0.5, 1.5, 2.5, 3.3].forEach(U => { const u = U / 4, p = SP(u, 0.06), n = SP(u, 0.06).sub(V3(0.62, 0.9, 0)).normalize(); place(g, 'button', 5, p, n, M.chrome); });   // Scheibenschrauben
    // Kantenschutz unten und hinten
    g.add(pipe(Array.from({ length: 30 }, (_, k) => cowlP(4 * k / 29, 0, s)), 0.0024, dark, false, 60, 6));
    g.add(pipe(Array.from({ length: 16 }, (_, k) => cowlP(0, 3 * k / 15, s)), 0.0024, dark, false, 32, 6));
  });
}; }
// Nach dem Stauchen: Ram-Air-Mund endet hinter dem Kinn der neuen Kanzel; Innenverkleidungen der Seitenteile bleiben außerhalb der Bremsleitungen
{ const fix = (k, f) => { const old = B[k]; B[k] = g => { old(g); g.traverse(o => { if (!o.isMesh) return; const P = o.geometry.attributes.position; let ch = false; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = f(x, y, z); if (r) { P.setXYZ(i, r[0], r[1], r[2]); ch = true; } } if (ch) { P.needsUpdate = true; o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere(); } }); }; };
  fix('ramair', (x, y, z) => x > 0.685 ? [0.685 + (x - 0.685) * 0.05, y, z] : null);
  ['sideL', 'sideR'].forEach(k => fix(k, (x, y, z) => x > 0.55 && y > 0.45 && y < 0.72 && Math.abs(z) < 0.125 ? [x, y, Math.sign(z || 1) * 0.125] : null));
}

// ===================== Bugspoiler: seitliche schwarze Flanke wie Serie (Keil unter dem Motor, hinten spitz) =====================
{ const oldB = B.belly; B.belly = g => { oldB(g); const M = mats();
  const top = tab([[-0.14, 0.255], [-0.08, 0.29], [0.274, 0.3]]), bot = tab([[-0.14, 0.245], [-0.06, 0.19], [0.065, 0.172], [0.274, 0.163]]);
  [-1, 1].forEach(s => g.add(surf((u, v) => { const x = lerp(-0.14, 0.274, u), y = lerp(bot(x), top(x), v), w = lerp(0.18, 0.198, v); return V(x, y, s * w); }, 40, 8, M.gloss)));
}; }

// ===================== Seitenabdeckung unter der Sitzbank (schwarz) wie Serie: schließt die Fläche zwischen Sitz, Rahmenheck und Schwinge =====================
{ const old = B.tail; B.tail = g => { old(g); const M = mats();
  [-1, 1].forEach(s => g.add(plate([[-0.44, 0.785], [-0.15, 0.79], [-0.125, 0.62], [-0.2, 0.565], [-0.44, 0.685]], 0.005, M.satin, V(0, 0, s * 0.132), null, 0.002)));
}; }

// Werkzeugkasten für fein.js
export const H = { mats, mk, rbox, cyl, zc, hex, rod, pipe, surf, sec, loft, sweep, plate, lathe, boltRing, fk, E, C1, CYL, RAKE, crank, cyU, lerp, sstep, tire };
