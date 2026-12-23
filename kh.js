// Geometrie-Helfer für die Werkbänke. Drehteile liegen standardmäßig auf der z-Achse (rechts = +z), "y"-Varianten stehen senkrecht.
import * as THREE from 'three';
export const V = (x, y, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const sm = (c, m, r, o = {}) => new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r, ...o });
export const K = {
  cast: sm(0xa3a8ae, 0.85, 0.42), castD: sm(0x37383a, 0.5, 0.5), alu: sm(0xbcc1c6, 0.92, 0.26), steel: sm(0xd2d5d9, 1, 0.2), dark: sm(0x5c5d60, 0.9, 0.34),
  blk: sm(0x1c1c1e, 0.35, 0.48), plast: sm(0x17181a, 0.05, 0.62), rub: sm(0x141414, 0, 0.85, { side: THREE.DoubleSide }), seal: sm(0x4a2f22, 0, 0.65), bronze: sm(0xb98a48, 0.9, 0.34), fric: sm(0x5a4532, 0.05, 0.9),
  fricB: sm(0x3f5470, 0.05, 0.85), gold: sm(0xc9a24c, 0.95, 0.27), blue: sm(0x2b6cc4, 0.2, 0.45), red: sm(0xc4122f, 0.3, 0.4), gask: sm(0x59796b, 0.1, 0.8), cop: sm(0xc07a3e, 0.9, 0.3),
  mag: sm(0x4a4d52, 0.7, 0.5), white: sm(0xe9e8e2, 0, 0.5), foam: sm(0x2c2c2c, 0, 0.95), paper: sm(0xd9b36a, 0, 0.9), pink: sm(0xd98aa5, 0.3, 0.5), grey: sm(0x8e9196, 0.7, 0.4), yel: sm(0xe0b52c, 0.3, 0.45),
  glass: sm(0xdfe5e8, 0, 0.25, { transparent: true, opacity: 0.55 }), ghost: sm(0x7c838b, 0.7, 0.4, { transparent: true, opacity: 0.24, depthWrite: false })
};
export const mesh = (geo, mat, x = 0, y = 0, z = 0, rot) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (rot) m.rotation.set(...rot); m.castShadow = m.receiveShadow = true; return m; };
// Drehkörper mit scharfen Kanten: Punkte [Radius, Höhe] von innen unten über außen nach innen oben
const lath = (pts, seg) => { const q = []; pts.forEach(([r, h], i) => { q.push(new THREE.Vector2(r, h)); if (i && i < pts.length - 1) q.push(new THREE.Vector2(r, h)); }); return new THREE.LatheGeometry(q, seg); };
export const rz = (pts, mat, x = 0, y = 0, z = 0, seg = 64) => mesh(lath(pts, seg), mat, x, y, z, [Math.PI / 2, 0, 0]);
export const ry = (pts, mat, x = 0, y = 0, z = 0, seg = 64) => mesh(lath(pts, seg), mat, x, y, z);
const ringPts = (R, r, w) => { const h = w / 2, c = Math.min(w, R - r) * 0.12; return [[r, -h], [R - c, -h], [R, -h + c], [R, h - c], [R - c, h], [r, h], [r, -h]]; };
export const tz = (R, r, w, mat, x = 0, y = 0, z = 0, seg = 64) => rz(ringPts(R, r, w), mat, x, y, z, seg);
export const ty = (R, r, w, mat, x = 0, y = 0, z = 0, seg = 64) => ry(ringPts(R, r, w), mat, x, y, z, seg);
export const cz = (r, w, mat, x = 0, y = 0, z = 0, seg = 48) => { const h = w / 2, c = Math.min(w, r) * 0.1; return rz([[0, -h], [r - c, -h], [r, -h + c], [r, h - c], [r - c, h], [0, h]], mat, x, y, z, seg); };
export const cy = (r, w, mat, x = 0, y = 0, z = 0, seg = 48) => { const h = w / 2, c = Math.min(w, r) * 0.1; return ry([[0, -h], [r - c, -h], [r, -h + c], [r, h - c], [r - c, h], [0, h]], mat, x, y, z, seg); };
export const orz = (R, t, mat, x = 0, y = 0, z = 0) => mesh(new THREE.TorusGeometry(R, t, 10, 56), mat, x, y, z);
export const ory = (R, t, mat, x = 0, y = 0, z = 0) => mesh(new THREE.TorusGeometry(R, t, 10, 56), mat, x, y, z, [Math.PI / 2, 0, 0]);
export const rodv = (a, b, r, mat, seg = 20, r2) => { const d = b.clone().sub(a), m = mesh(new THREE.CylinderGeometry(r2 ?? r, r, d.length(), seg), mat); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; };
export const pipe = (pts, r, mat, seg = 40) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5), seg, r, 12, false), mat);
// Umrisse: Punkte [x,y], optional geglättet; Löcher [x,y,r]
export function outline(pts, smooth = true, holes = []) {
  let p = pts.map(q => new THREE.Vector2(q[0], q[1])); if (smooth) p = new THREE.SplineCurve([...p, p[0]]).getPoints(pts.length * 8).slice(0, -1);
  const s = new THREE.Shape(p); holes.forEach(([x, y, r]) => { const h = new THREE.Path(); h.absarc(x, y, r, 0, TAU, true); s.holes.push(h); }); return s;
}
export const plz = (shape, th, mat, x = 0, y = 0, z = 0, bev = 0.0012, seg = 28) => { const b = Math.min(bev, th * 0.3), g = new THREE.ExtrudeGeometry(shape, { depth: th - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: seg }); g.translate(0, 0, -(th - 2 * b) / 2); return mesh(g, mat, x, y, z); };
export const ply = (shape, th, mat, x = 0, y = 0, z = 0, bev = 0.0012) => { const m = plz(shape, th, mat, x, y, z, bev); m.rotation.x = -Math.PI / 2; return m; };
export const circ = (R, holes = [], n = 64) => outline(Array.from({ length: n }, (_, i) => [Math.cos(i / n * TAU) * R, Math.sin(i / n * TAU) * R]), false, holes);
export const bx = (w, h, d, mat, x = 0, y = 0, z = 0, rot, r) => { const s = new THREE.Shape(), q = r ?? Math.min(w, h) * 0.18, a = w / 2, b = h / 2; s.moveTo(-a + q, -b); s.lineTo(a - q, -b); s.quadraticCurveTo(a, -b, a, -b + q); s.lineTo(a, b - q); s.quadraticCurveTo(a, b, a - q, b); s.lineTo(-a + q, b); s.quadraticCurveTo(-a, b, -a, b - q); s.lineTo(-a, -b + q); s.quadraticCurveTo(-a, -b, -a + q, -b); const m = plz(s, d, mat, x, y, z, Math.min(w, h, d) * 0.08, 6); if (rot) m.rotation.set(...rot); return m; };
export const polar = (n, R, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * TAU; return [Math.cos(a) * R, Math.sin(a) * R, a]; });
// Zahnrad (Achse z): n Zähne, Kopfradius R, Breite w, Bohrung, Fenster [n, Radius, r]
export function gearz(n, R, w, mat, x = 0, y = 0, z = 0, bore = 0.012, win) {
  const m = 2 * R / (n + 2), ri = R - 2.1 * m, s = new THREE.Shape(), st = TAU / n; let first = true;
  for (let i = 0; i < n; i++) [[ri, -0.36], [R - m * 0.9, -0.24], [R, -0.12], [R, 0.12], [R - m * 0.9, 0.24], [ri, 0.36]].forEach(([r, f]) => { const a = (i + f) * st; first ? s.moveTo(Math.cos(a) * r, Math.sin(a) * r) : s.lineTo(Math.cos(a) * r, Math.sin(a) * r); first = false; });
  s.closePath(); if (bore) { const h = new THREE.Path(); h.absarc(0, 0, bore, 0, TAU, true); s.holes.push(h); }
  if (win) polar(win[0], win[1]).forEach(([a, b]) => { const h = new THREE.Path(); h.absarc(a, b, win[2], 0, TAU, true); s.holes.push(h); });
  return plz(s, w, mat, x, y, z, Math.min(0.0008, w * 0.1), 20);
}
export const chainwheel = (n, R, w, mat, x, y, z, bore, win) => gearz(n, R, w, mat, x, y, z, bore, win);
// Schraube: Kopf bei p, Kopf zeigt nach dir, Schaft L in Gegenrichtung
export function bolt(d, L, p, dir = V(0, 0, 1), mat = K.steel, kind = 'hex') {
  const g = new THREE.Group(), r = d / 2000, u = dir.clone().normalize();
  if (kind === 'hex') { g.add(mesh(new THREE.CylinderGeometry(r * 1.75, r * 1.75, r * 1.5, 6), mat, 0, r * 0.95)); g.add(cy(r * 2.15, r * 0.4, mat, 0, r * 0.2)); }
  else if (kind === 'socket') { g.add(ry([[0, r * 0.7], [r * 0.85, r * 0.7], [r * 0.85, r * 1.9], [r * 1.5, r * 1.9], [r * 1.6, r * 1.75], [r * 1.6, 0], [0, 0]].reverse(), mat, 0, 0, 0, 24)); }
  else g.add(cy(r * 1.9, r * 0.9, mat, 0, r * 0.45));
  if (L) { g.add(mesh(new THREE.CylinderGeometry(r, r, L, 18), mat, 0, -L / 2)); const n = Math.min(14, Math.floor(L * 0.6 / (r * 0.38))); for (let i = 0; i < n; i++) g.add(mesh(new THREE.TorusGeometry(r, r * 0.09, 5, 18), mat, 0, -L + r * 0.2 + i * r * 0.38, 0, [Math.PI / 2, 0, 0])); }
  g.quaternion.setFromUnitVectors(V(0, 1, 0), u); g.position.copy(p); return g;
}
export const nutz = (d, x, y, z, mat = K.steel, h) => { const r = d / 2000; return plz(outline(polar(6, r * 1.95), false, [[0, 0, r]]), h || r * 1.7, mat, x, y, z, 0.0004); };
export const nuty = (d, x, y, z, mat = K.steel, h) => { const m = nutz(d, x, y, z, mat, h); m.rotation.x = Math.PI / 2; return m; };
// Kugellager / Nadellager
export function bearz(R, r, w, x = 0, y = 0, z = 0, shield = true) {
  const g = new THREE.Group(), t = (R - r) * 0.27, rm = (R + r) / 2, b = (R - r) * 0.27, n = Math.floor(TAU * rm / (b * 2.5));
  g.add(tz(R, R - t, w, K.steel)); g.add(tz(r + t, r, w, K.steel)); if (shield) g.add(tz(R - t * 0.9, r + t * 0.9, w * 0.72, K.dark)); else polar(n, rm).forEach(([a, c]) => g.add(mesh(new THREE.SphereGeometry(b, 14, 10), K.steel, a, c)));
  g.position.set(x, y, z); return g;
}
export function needz(R, r, w, x = 0, y = 0, z = 0) {
  const g = new THREE.Group(), q = (R - r) * 0.42, n = Math.floor(TAU * (r + q) / (q * 2.7)); g.add(tz(R, R - (R - r) * 0.22, w, K.dark));
  polar(n, r + q).forEach(([a, c]) => g.add(mesh(new THREE.CylinderGeometry(q, q, w * 0.84, 8), K.steel, a, c, 0, [Math.PI / 2, 0, 0]))); g.position.set(x, y, z); return g;
}
export function spr(a, b, r, turns, wire, mat = K.steel, r2 = r) {
  const n = Math.ceil(turns * 18), d = b.clone().sub(a), u = d.clone().normalize(), s = Math.abs(u.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), e1 = s.clone().cross(u).normalize(), e2 = u.clone().cross(e1), pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n, w = t * turns * TAU, q = r + (r2 - r) * t; pts.push(a.clone().addScaledVector(d, t).addScaledVector(e1, Math.cos(w) * q).addScaledVector(e2, Math.sin(w) * q)); }
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, wire, 8, false), mat);
}
// Sicherungsring (offen) in der xy-Ebene
export const snapz = (R, t, x = 0, y = 0, z = 0, mat = K.dark) => { const m = mesh(new THREE.TorusGeometry(R, t, 8, 48, TAU * 0.9), mat, x, y, z); m.rotation.z = 0.3; return m; };
export const many = (g, list) => list.forEach(o => g.add(o));
export const at = (g, x, y, z, rot) => { g.position.set(x, y, z); if (rot) g.rotation.set(...rot); return g; };
export const grp = (...o) => { const g = new THREE.Group(); o.flat().forEach(q => g.add(q)); return g; };

// Bausatz-Definition: parts-Funktion + Schritte [Phase, Seite, Titel, Text, Bewegungen, Drehmomente, Werte, Werkzeuge]
// Bewegungen: "-id" ausbauen, "+id" einbauen, "id" nur hervorheben, "-*" alles zerlegen, "+*" alles zusammen
export function defKit(o) {
  const P = []; o.parts((id, n, build, ex, opt = {}) => P.push([id, n, build, ex, opt]));
  const ids = P.map(p => p[0]), off = new Set();
  const steps = o.steps.map(([ph, p, t, x, mv = '', tq, spec, tools]) => {
    const hl = []; mv.split(/\s+/).filter(Boolean).forEach(k => {
      const c = k[0], id = /[-+]/.test(c) ? k.slice(1) : k; if (id === '*') { ids.forEach(i => c === '-' ? off.add(i) : off.delete(i)); return; }
      if (!ids.includes(id)) console.warn('Werkbank', o.id, 'unbekanntes Teil', id, t); if (c === '-') off.add(id); else if (c === '+') off.delete(id); hl.push(id);
    });
    return { ph, p, t, x, hl, off: [...off], tq: tq || [], spec: spec || [], tools: tools || [] };
  });
  return { id: o.id, n: o.n, ch: o.ch, pages: o.pages, dir: o.dir || [0.9, 0.4, 1], d: o.d || '', parts: P, steps };
}
