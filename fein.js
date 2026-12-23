// Feinschliff der Baugruppen, die beim Zerlegen sichtbar werden: Motor, Rahmen, Gabelbrücke, Zündschloss, Kettenspanner, Bremse hinten.
// Vorlagen: Werkstatthandbuch Kap. 8–14 und Fotos des eigenen Motorrads (Gabelbrücke, Zündschloss, Kettenspanner, Tankdeckel).
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { ANCH } from './geo.js';
import { DETAIL as B, H, place } from './detail.js';

const { mats, mk, rbox, cyl, zc, hex, rod, pipe, sweep, lathe, surf, sec, fk, E, lerp, sstep, C1, CYL, RAKE, crank, tire } = H;
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, HP = Math.PI / 2, { RA, PIV } = ANCH;
const std = (color, metalness, roughness, o = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...o });
const se = (c, e) => Math.sign(c) * Math.abs(c) ** e;

// ---------- Oberflächen ----------
export function canvasTex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
let X = null;
function mat2() {   // Gussflächen mit feiner Körnung, neutral dunkel wie am Motorrad
  if (X) return X;
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const grain = canvasTex(128, 128, (x, w, h) => { const im = x.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = 118 + rnd() * 30 + rnd() * 30; im.data.set([v, v, v, 255], i * 4); } x.putImageData(im, 0, 0); }, false);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(28, 28);
  const cast = (c, m, r, b = 0.5) => std(c, m, r, { bumpMap: grain, bumpScale: b });
  return X = { eng: cast(0x4d4e50, 0.55, 0.58), cover: cast(0x3b3c3e, 0.5, 0.42, 0.3), edge: std(0x6a6b6e, 0.8, 0.36), frame: cast(0x222326, 0.55, 0.42, 0.25), weld: std(0x2c2e31, 0.7, 0.35),
    silver: cast(0xb2aca3, 0.85, 0.42), nut: std(0xcfcdc6, 1, 0.22), cap: std(0x6c6a61, 0.85, 0.36), plastic: cast(0x17181a, 0.05, 0.62, 0.4), key: std(0xa8745a, 0.9, 0.35), dark: std(0x0a0a0b, 0.1, 0.9), alu: cast(0xa9a7a3, 0.9, 0.4, 0.3) };
}

// ---------- Formhelfer ----------
// Vieleck mit gerundeten Ecken
export function rpoly(P, r = 0.01, S = new THREE.Shape()) {
  const n = P.length;
  for (let i = 0; i < n; i++) {
    const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(b[2] ?? r, la * 0.48, lc * 0.48);
    const p = [b[0] + (a[0] - b[0]) / la * q, b[1] + (a[1] - b[1]) / la * q], e = [b[0] + (c[0] - b[0]) / lc * q, b[1] + (c[1] - b[1]) / lc * q];
    i ? S.lineTo(p[0], p[1]) : S.moveTo(p[0], p[1]); S.quadraticCurveTo(b[0], b[1], e[0], e[1]);
  }
  S.closePath(); return S;
}
// konvexe Hülle um Kreise [x, y, r] – ergibt die weichen Umrisse von Gehäusedeckeln
export function hull(C, n = 48) {
  const P = C.flatMap(([x, y, r]) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r])).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = Q => { const h = []; Q.forEach(p => { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 1e-12) h.pop(); h.push(p); }); h.pop(); return h; };
  return [...half(P), ...half([...P].reverse())];
}
const shapeOf = P => P instanceof THREE.Shape ? P : new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x, y)));
// Platte in der xy-Ebene von z0 bis z1 mit gebrochener Kante
export function slab(P, z0, z1, mat, { b = 0.003, holes = [], cs = 10 } = {}) {
  const s = shapeOf(P).clone(); holes.forEach(h => { const q = new THREE.Path(); q.curves = shapeOf(h).curves; s.holes.push(q); });
  const t = Math.abs(z1 - z0), a = Math.min(z0, z1); b = Math.min(b, t * 0.45);
  let g = new THREE.ExtrudeGeometry(s, { depth: t - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: cs }); g.translate(0, 0, a + b);
  return mk(toCreasedNormals(g, 0.7), mat);
}
// gleichmäßig verteilte Punkte auf einem Umriss
function along(P, n, off = 0) {
  const L = P.map((p, i) => { const q = P[(i + 1) % P.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), T = L.reduce((a, b) => a + b, 0), o = [];
  for (let k = 0; k < n; k++) { let d = ((k + off) / n * T) % T, i = 0; while (d > L[i]) { d -= L[i]; i++; } const a = P[i], b = P[(i + 1) % P.length], t = d / L[i]; o.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); }
  return o;
}
// Drehteil auf einer Seitenfläche: s = +1 rechts, −1 links; Profil [Radius, Höhe nach außen]
const dome = (P, mat, x, y, z, s, seg = 72) => lathe(P, mat, V(x, y, z), seg, [s * HP, 0, 0]);
const tilted = (t, off = 0) => { const g = new THREE.Group(); g.position.copy(fk(t, off)); g.rotation.z = RAKE; return g; };   // x vorn, y Lenkachse, z rechts

// ===================== Motor =====================
B.case = g => {
  const M = mats(), Q = mat2(), front = z => z, add = (...m) => g.add(...m);
  // Unterhälfte und Oberhälfte; links hinten zurückgesetzt, dort sitzt das Ritzel frei
  add(slab(rpoly([[-0.05, 0.398], [0.168, 0.398, 0.004], [0.173, 0.345], [0.158, 0.272], [0.118, 0.238], [-0.05, 0.236]], 0.018), -0.15, 0.15, Q.eng, { b: 0.008 }));
  add(slab(rpoly([[-0.19, 0.398, 0.004], [-0.02, 0.398], [-0.02, 0.236], [-0.11, 0.236], [-0.172, 0.262], [-0.19, 0.32]], 0.02), -0.092, 0.15, Q.eng, { b: 0.008 }));
  add(slab(rpoly([[-0.05, 0.402], [0.168, 0.402, 0.004], [0.169, 0.424], [0.104, 0.45], [0.0, 0.503], [-0.05, 0.503]], 0.014), -0.15, 0.15, Q.eng, { b: 0.008 }));
  add(slab(rpoly([[-0.19, 0.402, 0.004], [-0.02, 0.402], [0.002, 0.488], [-0.016, 0.54], [-0.05, 0.56], [-0.145, 0.556], [-0.182, 0.518]], 0.022), -0.092, 0.15, Q.eng, { b: 0.008 }));
  // Gehäusetrennung mit Flansch und Dichtfuge
  [[0.217, 0.308, 0.0625, 0], [0.155, 0.25, -0.1155, 0.029]].forEach(([w, d, x, z]) => { add(rbox(w, 0.013, d, Q.eng, V(x, 0.4, z), null, 0.003)); add(rbox(w + 0.0008, 0.0012, d + 0.0008, Q.dark, V(x, 0.4, z), null, 0.0004)); });
  [[0.108, -1], [0.158, -1], [0.158, 1], [-0.176, 1], [-0.176, -1]].forEach(([x, s]) => { const z = s > 0 ? 0.15 : x < -0.05 ? -0.092 : -0.15; add(cyl(0.0085, 0.0085, 0.034, Q.eng, V(x, 0.4, z), null, 20)); place(g, 'hex', 7, V(x, 0.417, z), V(0, 1, 0)); });
  // Versteifungsrippen vorn und links
  [-0.132, -0.095, -0.058, 0.058, 0.095, 0.132].forEach(z => add(rbox(0.012, 0.1, 0.0045, Q.eng, V(0.166, 0.33, z), [0, 0, -0.17], 0.002)));
  [-0.42, -0.12, 0.14].forEach(a => add(rbox(0.034, 0.0045, 0.007, Q.eng, V(crank.x + Math.cos(a) * 0.112, crank.y + Math.sin(a) * 0.112, -0.15), [0, 0, a], 0.002)));
  add(rod(V(0.142, 0.3, -0.146), V(0.142, 0.3, -0.156), 0.013, Q.eng, 24)); place(g, 'socket', 10, V(0.142, 0.3, -0.156), V(0, 0, -1));   // Verschlussschraube Ölkanal
  // Aufhängungsaugen hinten oben/unten
  add(zc(0.0185, 0.24, Q.eng, V(-0.155, 0.55, 0.004), 28)); add(zc(0.0185, 0.224, Q.eng, V(-0.16, 0.31, 0.02), 28));
  [[0.55, -0.116], [0.55, 0.124], [0.31, 0.132]].forEach(([y, z]) => add(zc(0.012, 0.002, M.steel, V(y > 0.5 ? -0.155 : -0.16, y, z), 24)));
  // Entlüftungsdeckel oben auf dem Getriebe mit Schlauchstutzen
  add(rbox(0.1, 0.016, 0.1, Q.cover, V(-0.098, 0.564, 0.07), [0, 0, 0.03], 0.006));
  [[-0.14, 0.028], [-0.056, 0.028], [-0.14, 0.112], [-0.056, 0.112]].forEach(([x, z]) => place(g, 'hex', 6, V(x, 0.572, z), V(0, 1, 0)));
  add(rod(V(-0.1, 0.57, 0.07), V(-0.1, 0.592, 0.07), 0.009, Q.edge, 20));
  // Ausgangswelle: Lagersitz, Simmerring; Schaltwelle mit Hebel; Neutralschalter
  add(dome([[0.034, 0], [0.034, 0.004], [0.027, 0.006], [0.027, 0.003], [0, 0.003]], Q.eng, C1.x, C1.y, -0.091, -1, 48)); add(dome([[0.0265, 0], [0.0265, 0.0045], [0.017, 0.0045], [0.015, 0.002]], M.rubber, C1.x, C1.y, -0.093, -1, 40)); add(zc(0.0125, 0.024, M.steel, V(C1.x, C1.y, -0.1), 28));
  const sh = V(-0.1, 0.3); add(dome([[0.015, 0], [0.015, 0.005], [0.009, 0.006]], Q.eng, sh.x, sh.y, -0.091, -1, 32)); add(rod(V(sh.x, sh.y, -0.09), V(sh.x, sh.y, -0.203), 0.006, M.steel, 18));
  add(slab(hull([[sh.x, sh.y, 0.011], [-0.112, 0.352, 0.007]], 24), -0.192, -0.199, Q.alu, { b: 0.0012 })); place(g, 'hex', 6, V(-0.112, 0.352, -0.199), V(0, 0, -1)); add(rod(V(-0.112, 0.352, -0.203), V(-0.15, 0.39, -0.203), 0.0032, M.steel, 10));
  add(rod(V(-0.15, 0.275, -0.09), V(-0.15, 0.275, -0.102), 0.009, M.black, 20)); add(pipe([V(-0.15, 0.275, -0.102), V(-0.166, 0.268, -0.106), V(-0.182, 0.262, -0.08), V(-0.194, 0.3, -0.05)], 0.0022, M.hose, false, 20, 6));
};
B.block = g => {
  const M = mats(), Q = mat2(), L = new THREE.Group(); L.position.copy(crank); L.rotation.z = -CYL; g.add(L); const Z4 = [-0.12, -0.04, 0.04, 0.12];   // L: x nach vorn, y Zylinderachse
  L.add(slab(rpoly([[-0.055, 0.05], [0.055, 0.05], [0.055, 0.2, 0.003], [-0.055, 0.2, 0.003]], 0.01), -0.155, 0.146, Q.eng, { b: 0.006 }));
  Z4.forEach(z => L.add(mk(new THREE.CylinderGeometry(0.04, 0.041, 0.118, 36), Q.eng, V(0.0225, 0.128, z)), mk(new THREE.CylinderGeometry(0.04, 0.04, 0.112, 36), Q.eng, V(-0.0225, 0.13, z))));   // Kühlmantel
  L.add(rbox(0.124, 0.011, 0.318, Q.eng, V(0, 0.1935, 0), null, 0.003), rbox(0.1245, 0.0016, 0.336, M.steel, V(0, 0.2, 0.008), null, 0.0006));                                       // Deckfläche, Kopfdichtung
  L.add(rbox(0.12, 0.006, 0.3, Q.eng, V(0.003, 0.125, -0.004), null, 0.002));                                                                                         // umlaufende Rippe
  L.add(slab(rpoly([[-0.05, 0.045], [0.044, 0.045], [0.05, 0.2, 0.004], [-0.056, 0.2, 0.004]], 0.012), 0.14, 0.17, Q.eng, { b: 0.006 }));                                      // Steuerkettenschacht
  L.add(slab(rpoly([[-0.032, 0.07], [0.026, 0.07], [0.032, 0.18], [-0.038, 0.18]], 0.01), 0.168, 0.1735, Q.eng, { b: 0.002 }));
  [-0.026, 0.026].forEach(x => L.add(mk(new THREE.CylinderGeometry(0.0135, 0.0135, 0.004, 28), Q.edge, V(x, 0.13, -0.1555), [HP, 0, 0])));                                 // Froststopfen
  [[0.04, 0.074], [-0.04, 0.074]].forEach(([x, y]) => [-1, 1].forEach(s => { L.add(cyl(0.0095, 0.0095, 0.02, Q.eng, V(x, y, s * 0.149), null, 20)); place(L, 'hex', 7, V(x, y + 0.01, s * 0.151), V(0, 1, 0)); }));
  g.add(rod(E(0.12, 0.05, -0.12), E(0.12, 0.085, -0.12), 0.009, Q.edge, 20)); g.add(pipe([E(0.12, 0.082, -0.12), E(0.1, 0.12, -0.14), E(0.04, 0.15, -0.13)], 0.0115, M.hose, false, 24, 12));   // Kühlmittelanschluss
  g.add(rod(E(0.1, 0.05, 0), E(0.1, 0.068, 0), 0.012, M.black, 24)); place(g, 'hex', 8, E(0.1, 0.068, 0), E(0, 1).sub(crank));                                          // Klopfsensor
  g.add(rbox(0.01, 0.07, 0.03, Q.alu, E(0.155, 0.062, 0.12), [0, 0, -CYL], 0.004)); g.add(rod(E(0.155, 0.062, 0.12), E(0.155, 0.1, 0.12), 0.012, Q.alu, 24));                // Steuerkettenspanner
  place(g, 'hex', 12, E(0.155, 0.1, 0.12), E(0, 1).sub(crank)); [0.13, 0.18].forEach(t => place(g, 'hex', 6, E(t, 0.067, 0.12), E(0, 1).sub(crank)));
};
const RC = hull([[-0.043, 0.38, 0.08], [0.06, 0.386, 0.058], [0.07, 0.342, 0.045]]);   // rechter Kurbelgehäusedeckel
const inset = (C, d) => hull(C.map(([x, y, r]) => [x, y, r - d]));
B.clutch = g => {
  const M = mats(), Q = mat2(), c = [-0.043, 0.38], CI = [[-0.043, 0.38, 0.08], [0.06, 0.386, 0.058], [0.07, 0.342, 0.045]];
  g.add(slab(RC, 0.147, 0.158, Q.cover, { b: 0.0025 }), slab(inset(CI, -0.0006), 0.1465, 0.148, Q.dark, { b: 0 }), slab(inset(CI, 0.0095), 0.157, 0.17, Q.cover, { b: 0.005 }));
  g.add(dome([[0.066, 0], [0.066, 0.012], [0.063, 0.02], [0.056, 0.025], [0.05, 0.0262], [0.0485, 0.0248], [0.0465, 0.0262], [0.0445, 0.0285], [0, 0.0295]], Q.cover, c[0], c[1], 0.168, 1));
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; g.add(rbox(0.013, 0.003, 0.012, Q.cover, V(c[0] + Math.cos(a) * 0.0605, c[1] + Math.sin(a) * 0.0605, 0.187), [0, 0, a], 0.001)); }
  g.add(dome([[0.034, 0], [0.034, 0.006], [0.03, 0.01], [0.024, 0.0108], [0.022, 0.0098], [0, 0.0104]], Q.cover, 0.072, 0.383, 0.169, 1, 56)); g.add(dome([[0.0135, 0], [0.0135, 0.003], [0.012, 0.004], [0, 0.004]], Q.edge, 0.072, 0.383, 0.179, 1, 32)); g.add(rbox(0.016, 0.0028, 0.002, Q.dark, V(0.072, 0.383, 0.1832), [0, 0, 0.4], 0.0006));
  along(inset(CI, 0.0055), 13, 0.35).forEach(([x, y]) => { g.add(zc(0.0085, 0.013, Q.cover, V(x, y, 0.154), 20)); place(g, 'hex', 6, V(x, y, 0.1605), V(0, 0, 1)); });
  // Öleinfüllverschluss mit Griffrand
  const o = V(0.012, 0.458, 0.163); g.add(zc(0.0165, 0.012, M.black, o, 32)); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; g.add(zc(0.0022, 0.011, M.black, V(o.x + Math.cos(a) * 0.0165, o.y + Math.sin(a) * 0.0165, o.z), 8)); } g.add(rbox(0.02, 0.005, 0.005, M.black, o.clone().add(V(0, 0, 0.007)), [0, 0, 0.5], 0.001));
  // Ausrückwelle, Ausrückhebel und Kupplungszug
  const h = V(-0.07, 0.462, 0.166); g.add(rod(h, h.clone().add(V(0, 0.022, 0)), 0.009, Q.cover, 24)); g.add(rod(h, h.clone().add(V(0, 0.034, 0)), 0.005, M.steel, 16));
  g.add(sweep([h.clone().add(V(0, 0.031, 0)), h.clone().add(V(0.02, 0.031, 0.006)), h.clone().add(V(0.042, 0.032, 0.004))], [{ w: 0.007, h: 0.0024 }, { w: 0.006, h: 0.0024 }, { w: 0.0045, h: 0.0024 }], Q.alu, { nu: 14, nv: 12 }));
  g.add(pipe([h.clone().add(V(0.042, 0.032, 0.004)), V(0.0, 0.5, 0.168), V(0.05, 0.525, 0.166), V(0.11, 0.6, 0.152), V(0.2, 0.7, 0.13)], 0.0032, M.hose, false, 40, 8));
  g.add(rbox(0.012, 0.02, 0.004, M.steel, V(0.018, 0.5, 0.163), [0, 0, 0.3], 0.001));
};
B.alt = g => {
  const M = mats(), Q = mat2(), c = [crank.x, crank.y], n = 9, P = [];
  for (let i = 0; i < 180; i++) { const a = i / 180 * TAU, k = Math.max(0, Math.cos((a - 0.2) * n)) ** 6; P.push([c[0] + Math.cos(a) * (0.0755 + 0.0085 * k), c[1] + Math.sin(a) * (0.0755 + 0.0085 * k)]); }   // Umriss mit Schraubenaugen
  g.add(slab(P, -0.148, -0.16, Q.cover, { b: 0.002 }), slab(P.map(([x, y]) => [c[0] + (x - c[0]) * 1.008, c[1] + (y - c[1]) * 1.008]), -0.1465, -0.148, Q.dark, { b: 0 }));
  g.add(dome([[0.0715, 0], [0.0715, 0.012], [0.068, 0.0195], [0.06, 0.0235], [0.052, 0.0245], [0.0505, 0.023], [0.049, 0.0245], [0.047, 0.0275], [0.026, 0.0285], [0.0245, 0.027], [0, 0.027]], Q.cover, c[0], c[1], -0.158, -1, 96));
  g.add(dome([[0.017, 0], [0.017, 0.0035], [0.0155, 0.0045], [0, 0.0045]], Q.edge, c[0], c[1], -0.1845, -1, 40)); g.add(rbox(0.021, 0.0032, 0.002, Q.dark, V(c[0], c[1], -0.1893), [0, 0, 0.6], 0.0008));   // Kurbelwellen-Verschlusskappe
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2 / 1, x = c[0] + Math.cos(a) * 0.0765, y = c[1] + Math.sin(a) * 0.0765; if (i) place(g, 'hex', 6, V(x, y, -0.16), V(0, 0, -1)); g.add(rbox(0.016, 0.003, 0.01, Q.cover, V(c[0] + Math.cos(a + 0.35) * 0.0635, c[1] + Math.sin(a + 0.35) * 0.0635, -0.178), [0, 0, a + 0.35], 0.001)); }
  g.add(rbox(0.02, 0.014, 0.012, M.rubber, V(-0.03, 0.46, -0.151), [0, 0, 0.75], 0.004));   // Kabeltülle, Leitung zum 3-poligen und 2-poligen Stecker
  g.add(pipe([V(-0.034, 0.464, -0.15), V(-0.05, 0.49, -0.138), V(-0.055, 0.53, -0.118), V(-0.03, 0.585, -0.108)], 0.0045, M.hose, false, 26, 10)); g.add(rbox(0.018, 0.026, 0.014, M.black, V(-0.026, 0.598, -0.107), [0, 0, -0.5], 0.003)); g.add(rbox(0.012, 0.018, 0.01, std(0x8f1f1c, 0, 0.6), V(-0.044, 0.598, -0.113), [0, 0, -0.3], 0.002));
};
B.scov = g => {   // Ritzelabdeckung
  const M = mats(), Q = mat2(), S = [[-0.057, 0.337], [-0.069, 0.415], [-0.115, 0.313]];
  g.add(slab(hull([[C1.x, C1.y, 0.047], ...S.map(p => [...p, 0.0085])]), -0.1245, -0.13, Q.plastic, { b: 0.0015 }));
  g.add(slab(rpoly([[-0.117, 0.325], [-0.118, 0.412], [-0.088, 0.417], [-0.073, 0.396], [-0.071, 0.345], [-0.09, 0.322]], 0.012), -0.129, -0.152, Q.plastic, { b: 0.006 }));
  [0.348, 0.362, 0.376, 0.39].forEach(y => g.add(rbox(0.03, 0.0045, 0.002, Q.dark, V(-0.094, y, -0.1522), [0, 0, 0.12], 0.0008)));
  S.forEach(([x, y]) => { g.add(rod(V(x, y, -0.092), V(x, y, -0.126), 0.0055, Q.edge, 16)); place(g, 'hex', 6, V(x, y, -0.13), V(0, 0, -1)); });
};
B.pump = g => {   // Wasserpumpe links vorn unten, Thermostatdeckel am Zylinderkopf
  const M = mats(), Q = mat2(), c = [0.08, 0.28];
  g.add(slab(hull([[c[0], c[1], 0.036], [c[0] - 0.036, c[1] + 0.012, 0.0085], [c[0] + 0.03, c[1] + 0.026, 0.0085], [c[0] + 0.012, c[1] - 0.037, 0.0085], [c[0] - 0.026, c[1] - 0.03, 0.0085]]), -0.148, -0.158, Q.cover, { b: 0.002 }));
  g.add(dome([[0.033, 0], [0.033, 0.012], [0.029, 0.02], [0.02, 0.0235], [0.0185, 0.03], [0.0165, 0.031], [0, 0.031]], Q.cover, c[0], c[1], -0.157, -1, 56));
  [[0.03, 0.026], [-0.026, -0.03]].forEach(([x, y]) => place(g, 'hex', 6, V(c[0] + x, c[1] + y, -0.158), V(0, 0, -1)));
  g.add(rod(V(0.088, 0.283, -0.17), V(0.124, 0.294, -0.171), 0.0135, Q.cover, 28)); g.add(rod(V(0.121, 0.293, -0.171), V(0.126, 0.2945, -0.171), 0.0148, Q.cover, 28));   // Stutzen zum Kühler
  g.add(rod(V(0.074, 0.262, -0.168), V(0.036, 0.248, -0.168), 0.011, Q.cover, 24));                                                                              // Druckstutzen
  g.add(pipe([V(0.044, 0.251, -0.168), V(0.01, 0.243, -0.168), V(-0.03, 0.262, -0.16)], 0.0128, M.hose, false, 24, 14));
                                                                                                      // Ablassschraube
  const t = E(0.24, 0.07, -0.16), n = E(0.24, 0.07, -0.18); g.add(rod(t, n, 0.02, Q.cover, 32)); g.add(rod(n, E(0.24, 0.075, -0.186), 0.02, Q.cover, 32, 0.013)); g.add(pipe([E(0.24, 0.074, -0.182), E(0.243, 0.09, -0.19), E(0.25, 0.112, -0.186)], 0.012, Q.cover, false, 16, 16));
  [-1, 1].forEach(s => place(g, 'hex', 6, E(0.24 + s * 0.022, 0.07, -0.178), V(0, 0, -1)));
};

// ===================== Rahmen =====================
function spar(pts, S, mat, side, { nu = 96, nv = 60, p = 5, d = 0.0045 } = {}) {   // Holm mit eingezogener Außenfläche
  const cv = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  return surf((u, v) => {
    const c = cv.getPointAt(u), t = cv.getTangentAt(u), n = V(-t.y, t.x, 0).normalize(), s = sec(S, u), a = v * TAU, e = 2 / p, co = Math.cos(a), h = se(Math.sin(a), e); let w = s.w * se(co, e);
    if (co * side > 0) w -= side * d * (1 - sstep(0.62, 0.86, Math.abs(h))) * sstep(0.24, 0.3, u) * (1 - sstep(0.76, 0.86, u));
    return c.clone().addScaledVector(n, s.h * h).add(V(0, 0, w));
  }, nu, nv, mat);
}
function weld(pts, S, u, mat, p = 5) {   // Schweißraupe quer um den Holm
  const cv = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5), c = cv.getPointAt(u), t = cv.getTangentAt(u), n = V(-t.y, t.x, 0).normalize(), s = sec(S, u), P = [];
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; P.push(c.clone().addScaledVector(n, (s.h + 0.0005) * se(Math.sin(a), 2 / p)).add(V(0, 0, (s.w + 0.0005) * se(Math.cos(a), 2 / p)))); }
  const C = new THREE.CatmullRomCurve3(P, true), N = 220, R = 8;
  return surf((q, v) => { const o = C.getPointAt(q % 1), r = 0.0034 * (0.86 + 0.14 * Math.abs(Math.sin(q * Math.PI * 62))), dir = o.clone().sub(c); dir.addScaledVector(t, -dir.dot(t)).normalize(); const a = v * TAU; return o.addScaledVector(dir, Math.cos(a) * r).addScaledVector(t, Math.sin(a) * r * 1.5); }, N, R, mat);
}
B.frameMain = g => {
  const M = mats(), Q = mat2();
  [-1, 1].forEach(s => {
    const P = [fk(0.56, 0.08, s * 0.055), V(0.33, 0.78, s * 0.156), V(0.18, 0.745, s * 0.19), V(0.02, 0.7, s * 0.193), V(-0.07, 0.66, s * 0.18), V(-0.135, 0.6, s * 0.158)];   // Innenmaß 0,17: Zylinderkopf und Airbox passen dazwischen
    const S = [{ w: 0.022, h: 0.045 }, { w: 0.018, h: 0.056 }, { w: 0.0165, h: 0.058 }, { w: 0.0165, h: 0.056 }, { w: 0.0165, h: 0.052 }, { w: 0.012, h: 0.04 }];
    g.add(spar(P, S, Q.frame, s)); g.add(weld(P, S, 0.25, Q.weld), weld(P, S, 0.78, Q.weld));
    // Schwingenlagerplatte: Grundplatte, darauf Rand mit zwei Taschen
    const O = rpoly([[-0.065, 0.706], [-0.14, 0.684], [-0.205, 0.625], [-0.226, 0.52], [-0.222, 0.36], [-0.206, 0.285], [-0.16, 0.268], [-0.126, 0.292], [-0.12, 0.38], [-0.122, 0.47], [-0.11, 0.545], [-0.068, 0.592], [-0.03, 0.62]], 0.02);
    const T1 = rpoly([[-0.09, 0.665], [-0.14, 0.658], [-0.19, 0.61], [-0.21, 0.52], [-0.206, 0.475], [-0.15, 0.468], [-0.136, 0.5], [-0.126, 0.56], [-0.085, 0.612]], 0.012), T2 = rpoly([[-0.208, 0.372], [-0.195, 0.292], [-0.16, 0.281], [-0.138, 0.302], [-0.134, 0.366], [-0.16, 0.378]], 0.01);
    g.add(slab(O, s * 0.134, s * 0.16, Q.frame, { b: 0.004 }), slab(O, s * 0.156, s * 0.169, Q.frame, { b: 0.003, holes: [T1, T2] }));
    [[-0.208, 0.6, -0.12, 0.5]].forEach(([x0, y0, x1, y1]) => g.add(rod(V(-0.2, 0.545, s * 0.161), V(-0.12, 0.61, s * 0.161), 0.0045, Q.frame, 10), rod(V(-0.2, 0.545, s * 0.161), V(-0.135, 0.49, s * 0.161), 0.0045, Q.frame, 10)));   // Rippen in der Tasche
    g.add(dome([[0.0285, 0], [0.0285, 0.007], [0.0265, 0.009], [0.02, 0.009]], Q.frame, PIV.x, PIV.y, s * 0.165, s, 48)); place(g, s > 0 ? 'nut' : 'hex', 18, V(PIV.x, PIV.y, s * 0.174), V(0, 0, s));   // Schwingenachse
    [[-0.155, 0.55], [-0.16, 0.31]].forEach(([x, y]) => g.add(dome([[0.0175, 0], [0.0175, 0.009], [0.0165, 0.01], [0, 0.01]], Q.frame, x, y, s * 0.158, s, 36))); place(g, 'hex', 12, V(-0.16, 0.31, s * 0.169), V(0, 0, s));
    // vordere Motoraufhängung: Strebe vom Steuerkopf und Halteplatte
    g.add(sweep([fk(0.5, 0.07, s * 0.05), V(0.36, 0.62, s * 0.1), V(0.262, 0.553, s * 0.126)], [{ w: 0.016, h: 0.03 }, { w: 0.015, h: 0.025 }, { w: 0.013, h: 0.022 }], Q.frame, { nu: 30, nv: 24, p: 4 }));
    g.add(slab(hull([[0.2, 0.52, 0.021], [0.262, 0.56, 0.026], [0.256, 0.522, 0.018]]), s * 0.124, s * 0.138, Q.frame, { b: 0.003 })); [[0.2, 0.52, 0.014], [0.256, 0.53, 0.012]].forEach(([x, y, r]) => g.add(zc(r, 0.004, Q.edge, V(x, y, s * 0.1395), 28))); place(g, 'hex', 10, V(0.256, 0.53, s * 0.1415), V(0, 0, s));
    g.add(rbox(0.036, 0.05, 0.018, Q.frame, V(-0.187, 0.3, s * 0.05), null, 0.006));                                                                  // Aufnahme Umlenkhebel
    g.add(rbox(0.03, 0.02, 0.012, Q.frame, V(0.31, 0.836, s * 0.128), [0, 0, 0.12], 0.004)); place(g, 'hex', 6, V(0.31, 0.847, s * 0.128), V(-0.2, 1, 0));           // Tankhalter vorn
  });
  // Steuerkopf: Gusskörper mit Lagerringen und Streben
  g.add(rod(fk(0.465, ANCH.offset), fk(0.612, ANCH.offset), 0.034, Q.frame, 48)); [0.468, 0.606].forEach(t => g.add(rod(fk(t, ANCH.offset), fk(t + 0.012, ANCH.offset), 0.0385, Q.frame, 48)));
  g.add(rbox(0.088, 0.115, 0.125, Q.frame, fk(0.54, 0.08), [0, 0, RAKE], 0.022)); [-0.03, 0.03].forEach(z => g.add(rbox(0.006, 0.1, 0.006, Q.weld, fk(0.54, 0.124, z), [0, 0, RAKE], 0.002)));
  place(g, 'hex', 8, fk(0.56, 0.126, 0), V(-1, -0.4, 0).normalize());
  // Querrohre: Federbeinaufnahme oben, Umlenkung unten
  g.add(rod(V(-0.122, 0.64, -0.15), V(-0.122, 0.64, 0.15), 0.018, Q.frame, 32)); g.add(rod(V(-0.195, 0.283, -0.14), V(-0.195, 0.283, 0.14), 0.011, Q.frame, 24));
  [-0.022, 0.022].forEach(z => g.add(slab(hull([[-0.122, 0.64, 0.022], [-0.16, 0.628, 0.016]]), z - 0.004, z + 0.004, Q.frame, { b: 0.001 }))); place(g, 'hex', 10, V(-0.16, 0.628, 0.026), V(0, 0, 1));
};

// ===================== Gabelbrücke, Gabelschrauben, Lenkungsdämpfer (Foto Cockpit) =====================
const flat = m => { m.geometry.rotateX(HP); return m; };   // Umriss (x vorn, y rechts) waagrecht legen; Dicke zeigt nach unten
B.ytop = g => {
  const M = mats(), Q = mat2(), L = tilted(0.64); g.add(L);
  const arc = (a0, a1, r, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [Math.cos(a) * r, 0.105 + Math.sin(a) * r]; });
  const half = [[0.03, 0], [0.029, 0.03], [0.026, 0.058], ...arc(-0.78, 3.7, 0.0405), [-0.05, 0.052], [-0.064, 0.026], [-0.066, 0]], mir = P => P.map(([x, y]) => [x, -y]).reverse();
  const O = rpoly([...half, ...mir(half).slice(1, -1)], 0.004), W = [[0.009, 0.02, 0.005], [0.006, 0.062, 0.006], [-0.017, 0.064, 0.006], [-0.004, 0.022, 0.004]], T = [[-0.024, 0.032, 0.004], [-0.031, 0.062, 0.005], [-0.05, 0.043, 0.005], [-0.046, 0.034, 0.004]];
  const win = [rpoly(W, 0.005), rpoly(mir(W), 0.005)], tas = [rpoly(T, 0.005), rpoly(mir(T), 0.005)], bore = [1, -1].map(s => hull([[0, s * 0.105, 0.0285]], 40)), stem = hull([[-ANCH.offset, 0, 0.0115]], 28);
  L.add(flat(slab(O, 0.0, 0.012, Q.silver, { b: 0.002, holes: [...win, ...bore, stem] })), flat(slab(O, -0.009, 0.002, Q.silver, { b: 0.0025, holes: [...win, ...tas, ...bore, stem] })));
  [-1, 1].forEach(s => {
    L.add(lathe([[0.0288, -0.02], [0.0395, -0.02], [0.041, -0.018], [0.041, 0.009], [0.039, 0.011], [0.0288, 0.011], [0.0288, -0.02]], Q.silver, V(0, 0, s * 0.105), 56, [0, 0, 0]));   // Klemmring
    L.add(rbox(0.016, 0.03, 0.003, Q.dark, V(0.038, -0.004, s * 0.092), [0, s * 0.35, 0], 0.0008));                                                                                 // Klemmspalt
    L.add(rod(V(0.046, 0.0, s * 0.078), V(0.05, 0.0, s * 0.108), 0.0085, Q.silver, 24)); place(L, 'socket', 8, V(0.0505, 0.0, s * 0.11), V(0.13, 0, s)); L.add(rod(V(0.0455, 0, s * 0.074), V(0.046, 0, s * 0.08), 0.0045, M.bolt, 12));

  });
  // Steuerkopfmutter, hohl
  L.add(flat(slab(hull([[-ANCH.offset, 0, 0.0235]], 6), -0.021, -0.009, Q.nut, { b: 0.0015, holes: [stem] }))); L.add(cyl(0.0118, 0.0118, 0.012, Q.dark, V(-ANCH.offset, 0.006, 0), null, 28)); L.add(lathe([[0.0235, 0], [0.0255, 0], [0.0255, 0.002], [0.0235, 0.002]], Q.nut, V(-ANCH.offset, 0.009, 0), 40, [0, 0, 0]));
  L.add(rbox(0.018, 0.0012, 0.026, M.black, V(0.004, 0.0092, 0), null, 0.0005));                                                                                                // Typenschild
  L.add(rod(V(-0.056, -0.008, 0.02), V(-0.056, -0.026, 0.02), 0.0055, M.steel, 14));                                                                                                // Gelenk des HESD-Arms
};
// Gabelschraube wie am Motorrad: großer mattgrauer Deckel mit Ringnut, Sechskant und Einstellern
export function forkCap() {
  const Q = mat2(), M = mats(), g = new THREE.Group();
  g.add(lathe([[0.0272, 0], [0.0272, 0.0055], [0.0258, 0.0072], [0.0215, 0.0076], [0.0205, 0.0062], [0.0192, 0.0062], [0.0182, 0.0078], [0, 0.0082]], Q.cap, null, 56, [0, 0, 0]));
  g.add(cyl(0.0105, 0.0108, 0.0042, Q.cap, V(0, 0.01, 0), null, 6)); g.add(cyl(0.0048, 0.0052, 0.0035, Q.nut, V(0, 0.0135, 0), null, 24)); g.add(rbox(0.0075, 0.0008, 0.0012, Q.dark, V(0, 0.0153, 0), null, 0.0003)); return g;
}
['forkL', 'forkR'].forEach((k, i) => { const old = B[k], s = i ? 1 : -1; B[k] = g => { old(g); const M = mats(), rm = []; g.traverse(o => { if (o.isMesh && (o.material === M.gold || o.material === M.alu)) { const p = o.position; if (p.y > 0.88) rm.push(o); } }); rm.forEach(o => o.removeFromParent()); const c = forkCap(), L = tilted(0.665); L.position.z = s * 0.105; L.add(c); g.add(L); }; });
B.hesd = g => {   // hinter dem Steuerkopf am Rahmen verschraubt, zwei Arme zur oberen Gabelbrücke (14-34)
  const M = mats(), Q = mat2(), L = tilted(0.622, 0.092); g.add(L);
  L.add(slab(hull([[-0.012, 0, 0.03], [0.018, 0, 0.02]]), -0.03, 0.03, Q.cover, { b: 0.006 })); L.children[0].rotation.x = 0;
  L.add(cyl(0.02, 0.022, 0.012, Q.cover, V(0.006, 0.03, 0), null, 40)); L.add(rod(V(-0.012, 0.002, -0.028), V(-0.012, 0.002, -0.058), 0.0165, M.black, 32)); L.add(rbox(0.014, 0.012, 0.02, M.black, V(-0.012, 0.018, -0.048), null, 0.003));   // Linearmagnetventil mit 2-poligem Stecker
  L.add(rbox(0.05, 0.005, 0.095, Q.cover, V(-0.004, -0.024, 0), null, 0.002)); [-0.04, 0.04].forEach(z => place(L, 'hex', 6, V(0.004, -0.021, z), V(0, 1, 0)));
  L.add(flat(slab(hull([[0.006, 0, 0.009], [0.014, 0.034, 0.0065]], 24), -0.04, -0.036, Q.alu, { b: 0.001 }))); place(L, 'nut', 8, V(0.006, 0.04, 0), V(0, 1, 0)); L.add(cyl(0.0055, 0.0055, 0.012, M.steel, V(0.014, 0.035, 0.034), null, 20));
  L.add(flat(slab(hull([[0.014, 0.034, 0.0065], [0.036, 0.02, 0.006]], 24), -0.034, -0.03, Q.alu, { b: 0.001 })));
  L.add(pipe([V(-0.012, 0.018, -0.058), V(-0.03, 0.01, -0.064), V(-0.045, -0.02, -0.05)], 0.0025, M.hose, false, 14, 6));
};

// ===================== Hebel und Hauptbremszylinder =====================
{ const old = B.bars; B.bars = g => { old(g); const M = mats(), Q = mat2(), rm = []; g.children.forEach(o => { if (o.isMesh && o.material === M.alu && o.geometry.type === 'BufferGeometry') rm.push(o); }); rm.forEach(o => o.removeFromParent());
  const a = fk(0.6), lev = std(0xc6c8ca, 0.95, 0.24);
  [-1, 1].forEach(s => { const P = [[0.012, 0.012, 0.176], [0.034, 0.02, 0.2], [0.034, 0.018, 0.24], [0.018, 0.006, 0.29], [0.004, -0.004, 0.334]].map(([x, y, z]) => V(a.x + x, a.y + y, s * z));
    g.add(sweep(P, [{ w: 0.0052, h: 0.0062 }, { w: 0.0055, h: 0.0078 }, { w: 0.0046, h: 0.0072 }, { w: 0.0042, h: 0.006 }, { w: 0.0048, h: 0.0058 }], lev, { nu: 44, nv: 18, p: 2.6 })); g.add(mk(new THREE.SphereGeometry(0.0082, 24, 16), lev, P[4]));
    g.add(slab(hull([[a.x + 0.012, 0.176, 0.0085], [a.x - 0.012, 0.168, 0.011]], 24), 0, 0.012, Q.plastic, { b: 0.002 })); const h = g.children[g.children.length - 1]; h.geometry.rotateX(HP); h.position.y = a.y + 0.018; if (s < 0) h.scale.z = -1;
    g.add(cyl(0.0055, 0.0055, 0.018, M.bolt, V(a.x + 0.012, a.y + 0.012, s * 0.176), null, 6));
    if (s > 0) { g.add(cyl(0.0085, 0.0085, 0.009, M.black, V(a.x + 0.026, a.y + 0.03, 0.196), null, 24)); } else g.add(rod(V(a.x + 0.004, a.y + 0.012, -0.166), V(a.x - 0.002, a.y + 0.006, -0.14), 0.0062, Q.edge, 18)); }); }; }   // Einsteller: rechts Rastrad, links Kupplungszug
export function masterCyl() {   // Hauptbremszylinder mit Behälter wie im Referenzbild
  const M = mats(), Q = mat2(), g = new THREE.Group(), a = fk(0.6), R = V(0.4815, 0.9946, 0.165);
  g.add(rod(V(a.x + 0.006, a.y + 0.018, 0.128), V(a.x + 0.006, a.y + 0.018, 0.186), 0.0115, Q.plastic, 32), rbox(0.03, 0.026, 0.04, Q.plastic, V(a.x - 0.004, a.y + 0.014, 0.164), null, 0.006)); g.add(rod(V(a.x + 0.006, a.y + 0.018, 0.12), V(a.x + 0.006, a.y + 0.018, 0.13), 0.0085, M.bolt, 6), cyl(0.0075, 0.0075, 0.01, M.steel, V(a.x + 0.006, a.y + 0.032, 0.136), null, 24));
  g.add(pipe([V(a.x + 0.008, a.y + 0.03, 0.168), V(a.x + 0.012, a.y + 0.055, 0.167), V(R.x - 0.002, R.y - 0.045, R.z), V(R.x, R.y - 0.022, R.z)], 0.0062, M.hose, false, 26, 14)); g.add(rod(V(a.x + 0.012, a.y + 0.016, 0.158), V(R.x + 0.008, R.y - 0.03, R.z - 0.004), 0.003, M.black, 10));
  const T = new THREE.Group(); T.position.copy(R); T.rotation.z = -0.06; g.add(T); const pot = new THREE.MeshPhysicalMaterial({ color: 0xb3a68c, roughness: 0.32, clearcoat: 0.6 });
  T.add(lathe([[0, -0.0235], [0.022, -0.0235], [0.025, -0.02], [0.0268, 0.021], [0, 0.021]], pot, null, 56, [0, 0, 0])); T.add(lathe([[0, 0.036], [0.0245, 0.036], [0.028, 0.0335], [0.0285, 0.021], [0.0255, 0.02]], M.black, null, 56, [0, 0, 0]));
  for (let i = 0; i < 28; i++) { const q = i / 28 * TAU; T.add(rbox(0.0016, 0.01, 0.0022, M.black, V(Math.cos(q) * 0.0283, 0.0275, Math.sin(q) * 0.0283), [0, -q, 0], 0.0005)); }
  T.add(rbox(0.0008, 0.0012, 0.016, Q.dark, V(-0.0262, 0.008, 0), null, 0.0002), rbox(0.0008, 0.0012, 0.016, Q.dark, V(-0.0252, -0.012, 0), null, 0.0002)); return g;   // obere und untere Marke
}
B.mcf = g => g.add(masterCyl());

// ===================== Zündschloss und Kombiinstrument =====================
function arcText(x, t, a, r, size, inward) {   // Text auf einem Kreisbogen; a = Winkel ab vorn im Uhrzeigersinn
  x.font = `600 ${size}px Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = [...t].map(c => x.measureText(c).width + size * 0.1), W = w.reduce((p, c) => p + c, 0); let q = -W / 2;
  [...t].forEach((c, i) => { const m = (q + w[i] / 2) / r; q += w[i]; const b = a + (inward ? -m : m); x.save(); x.rotate(b); x.translate(0, -r); if (inward) x.rotate(Math.PI); x.fillText(c, 0, 0); x.restore(); });
}
let TI = null, TC = null;
export function ignition() {   // Ursprung = Schlossmitte, y = Schlossachse, x = vorn
  const Q = mat2(), M = mats(), g = new THREE.Group(), D = Math.PI / 180;
  TI ||= canvasTex(512, 512, (x, w) => { x.fillStyle = '#101113'; x.fillRect(0, 0, w, w); x.translate(w / 2, w / 2); x.strokeStyle = '#2a2b2e'; x.lineWidth = 5; [242, 146].forEach(r => { x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); }); x.fillStyle = '#e6e6e4';
    arcText(x, 'IGNITION', 78 * D, 194, 44); arcText(x, 'ON', 0, 194, 44); arcText(x, 'OFF', -44 * D, 194, 44); arcText(x, 'PUSH', -92 * D, 194, 30, true); arcText(x, 'LOCK', -134 * D, 194, 40, true); [0, -44, -134].forEach(a => { x.save(); x.rotate(a * D); x.beginPath(); x.arc(0, -160, 5, 0, TAU); x.fill(); x.restore(); }); });
  const top = (r, tx, y) => { const c = new THREE.CircleGeometry(r, 56); c.rotateZ(-HP); c.rotateX(-HP); return mk(c, tx, V(0, y, 0)); };
  g.add(lathe([[0.0, -0.034], [0.0215, -0.034], [0.0225, -0.012], [0.0285, -0.008], [0.0285, 0.004], [0.0262, 0.0075], [0.0235, 0.0075], [0.0228, 0.0055], [0, 0.0055]], Q.plastic, null, 64, [0, 0, 0]));
  g.add(top(0.0228, std(0xffffff, 0.05, 0.35, { map: TI }), 0.0059)); g.add(lathe([[0.0095, 0.0055], [0.0125, 0.0058], [0.0122, 0.0082], [0.0095, 0.0082]], Q.dark, null, 48, [0, 0, 0])); g.add(cyl(0.0098, 0.0098, 0.004, Q.key, V(0, 0.0068, 0), null, 40)); g.add(rbox(0.0032, 0.0008, 0.0098, Q.dark, V(0, 0.0087, 0), null, 0.0003));
  [[-0.7], [0.75]].forEach(([a]) => g.add(rbox(0.012, 0.012, 0.014, Q.plastic, V(-Math.sin(a) * 0.004, -0.002, Math.sign(a) * 0.0295), null, 0.003)));                  // seitliche Laschen
  // Schild H·I·S·S vorn
  const tag = canvasTex(256, 72, (x, w, h) => { x.fillStyle = '#141517'; x.fillRect(0, 0, w, h); x.strokeStyle = '#3a3b3e'; x.lineWidth = 3; x.strokeRect(5, 5, w - 10, h - 10); x.fillStyle = '#c9c9c7'; x.font = '900 44px Arial Black, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('H·I·S·S', w / 2, h / 2 + 3); });
  g.add(rbox(0.021, 0.013, 0.05, Q.plastic, V(0.035, 0.0005, 0), [0, 0, 0.12], 0.004)); const p = new THREE.PlaneGeometry(0.04, 0.0115); p.rotateZ(-HP); p.rotateX(-HP); const t = mk(p, std(0xffffff, 0.1, 0.45, { map: tag }), V(0.0352, 0.0075, 0)); t.rotation.z = 0.12; g.add(t); return g;
}
export function cluster() {   // Kombiinstrument: Anzeige zeigt nach hinten (−x), Ursprung = Mitte der Scheibe
  const Q = mat2(), g = new THREE.Group();
  TC ||= canvasTex(1024, 512, (x, w, h) => {
    x.fillStyle = '#0c0d0f'; x.fillRect(0, 0, w, h); const cx = w * 0.655, cy = h * 0.53, R = h * 0.42;
    x.fillStyle = '#131417'; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill(); x.lineWidth = 7; x.strokeStyle = '#8b8e93'; x.stroke();
    const A = v => (135 + v / 15 * 250) * Math.PI / 180; x.lineWidth = 22; x.strokeStyle = '#c4122f'; x.beginPath(); x.arc(cx, cy, R * 0.89, A(13), A(15)); x.stroke();
    for (let i = 0; i <= 75; i++) { const a = A(i / 5), b = i % 5 ? 0.9 : 0.82; x.strokeStyle = '#f1f1ee'; x.lineWidth = i % 5 ? 2.5 : 6; x.beginPath(); x.moveTo(cx + Math.cos(a) * R * b, cy + Math.sin(a) * R * b); x.lineTo(cx + Math.cos(a) * R * 0.96, cy + Math.sin(a) * R * 0.96); x.stroke(); }
    x.fillStyle = '#f1f1ee'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 700 34px Arial, sans-serif'; for (let i = 0; i <= 15; i++) { const a = A(i); x.fillText(String(i), cx + Math.cos(a) * R * 0.68, cy + Math.sin(a) * R * 0.68); }
    x.font = '600 19px Arial, sans-serif'; x.fillText('x1000 r/min', cx, cy + R * 0.42);
    const a = A(0); x.strokeStyle = '#ff5a2a'; x.lineWidth = 8; x.beginPath(); x.moveTo(cx - Math.cos(a) * 24, cy - Math.sin(a) * 24); x.lineTo(cx + Math.cos(a) * R * 0.8, cy + Math.sin(a) * R * 0.8); x.stroke(); x.fillStyle = '#1d1e21'; x.beginPath(); x.arc(cx, cy, 26, 0, TAU); x.fill();
    const L = (X0, Y0, W0, H0) => { x.fillStyle = '#9aa69a'; x.beginPath(); x.roundRect(X0, Y0, W0, H0, 12); x.fill(); };
    L(w * 0.07, h * 0.24, w * 0.3, h * 0.34); L(w * 0.07, h * 0.62, w * 0.3, h * 0.22); x.fillStyle = '#1b201c'; x.textAlign = 'right'; x.font = '700 118px "Courier New", monospace'; x.fillText('0', w * 0.27, h * 0.43); x.font = '600 24px Arial, sans-serif'; x.fillText('km/h', w * 0.355, h * 0.53); x.font = '700 38px "Courier New", monospace'; x.fillText('12:00', w * 0.355, h * 0.69); x.fillText('--- °C', w * 0.355, h * 0.785);
    [['#1c5e2c', 'N'], ['#23467e', '≡'], ['#7a5a12', 'FI'], ['#7a1a1a', '●'], ['#7a5a12', 'ABS']].forEach(([c, t], i) => { const px = w * (0.09 + i * 0.066); x.fillStyle = c; x.beginPath(); x.roundRect(px, h * 0.09, 50, 34, 8); x.fill(); x.fillStyle = '#d9dad6'; x.textAlign = 'center'; x.font = '700 18px Arial, sans-serif'; x.fillText(t, px + 25, h * 0.09 + 18); });
    x.fillStyle = '#6b1414'; x.beginPath(); x.arc(w * 0.93, h * 0.14, 20, 0, TAU); x.fill();
  });
  const O = rpoly([[-0.1, -0.045], [0.088, -0.05], [0.104, 0.0], [0.085, 0.052], [-0.085, 0.05], [-0.106, 0.006]], 0.018), body = slab(O, -0.032, 0.0, Q.plastic, { b: 0.006 }), rim = slab(O, -0.004, 0.005, Q.plastic, { b: 0.002, holes: [rpoly([[-0.094, -0.039], [0.082, -0.044], [0.097, 0.0], [0.08, 0.046], [-0.08, 0.044], [-0.1, 0.006]], 0.016)] });
  const FG = new THREE.ShapeGeometry(rpoly([[-0.095, -0.04], [0.083, -0.045], [0.098, 0.0], [0.081, 0.047], [-0.081, 0.045], [-0.101, 0.006]], 0.016), 8); { const p = FG.attributes.position, u = FG.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 0.2 + 0.5, p.getY(i) / 0.1 + 0.5); }
  const f = mk(FG, std(0xffffff, 0, 0.35, { map: TC, emissive: 0xffffff, emissiveMap: TC, emissiveIntensity: 0.18 }), V(0, 0, 0.0006)), gl = mk(FG, new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transparent: true, opacity: 0.08, clearcoat: 1, depthWrite: false }), V(0, 0, 0.0035));
  const R = new THREE.Group(); R.add(body, rim, f, gl); [[-0.112, 0.02], [0.108, 0.02]].forEach(([x, y]) => R.add(mk(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 20), mats().rubber, V(x, y, -0.02), [HP, 0, 0]))); R.rotation.y = -HP; g.add(R); return g;
}
B.dash = g => {
  const i = ignition(), L = tilted(0.655, -0.057); L.add(i); g.add(L);
  const c = cluster(); c.position.set(0.585 - Math.cos(0.75) * 0.021, 0.93 + Math.sin(0.75) * 0.021, 0); c.rotation.z = -0.75; g.add(c);
};

// ===================== Kettenspanner mit Aufkleber (Foto), Bremse hinten, Batterie, ABS =====================
{ const old = B.swing; B.swing = g => { old(g); const M = mats(), Q = mat2(), rm = [];
  g.traverse(o => { if (!o.isMesh) return; const b = new THREE.Box3().setFromObject(o); if (b.max.x < RA.x + 0.1 && b.min.x > RA.x - 0.05 && Math.abs((b.min.z + b.max.z) / 2) > 0.13 && b.max.y < RA.y + 0.05 && b.min.y > RA.y - 0.05) rm.push(o); }); rm.forEach(o => o.removeFromParent());   // einfacher Spanner entfällt
  TS ||= canvasTex(384, 88, (x, w, h) => { x.fillStyle = '#c9ced1'; x.fillRect(0, 0, w, h); x.fillStyle = '#25a3b5'; x.fillRect(w * 0.42, 22, w * 0.15, h - 24); x.fillStyle = '#101113'; x.fillRect(16, 8, w * 0.41 - 16, 6); x.fillRect(w * 0.405, 8, 6, h - 12); x.fillRect(w * 0.575, 14, 6, h - 18); x.fillRect(w * 0.575, 14, w * 0.37, 6); x.textAlign = 'center'; x.font = '700 48px Arial Narrow, Arial, sans-serif'; x.fillText('NEW', w * 0.23, 66); x.font = '700 25px Arial Narrow, Arial, sans-serif'; x.fillText('REPLACE', w * 0.76, 48); x.fillText('CHAIN', w * 0.74, 74); });
  [-1, 1].forEach(s => {
    const z = s * 0.1475, e = [RA.x + 0.028, RA.y + 0.002];
    const O = rpoly([[-0.052, -0.036], [0.075, -0.034], [0.086, 0.0], [0.082, 0.052], [-0.03, 0.036], [-0.058, 0.02]], 0.014), W = rpoly([[-0.05, -0.0175], [0.056, -0.0175], [0.062, 0.0], [0.056, 0.0185], [-0.05, 0.0185]], 0.007);
    const put = m => { m.position.x += e[0]; m.position.y += e[1]; g.add(m); return m; };
    put(slab(O, s * 0.128, s * 0.149, M.satin, { b: 0.003, holes: [W] })); put(slab(W, s * 0.126, s * 0.131, Q.dark, { b: 0.0005 }));
    // Spannerblock mit Seitenstegen und Scheibe, Einstellschraube mit Kontermutter
    const bx = RA.x - e[0]; put(slab(rpoly([[bx - 0.019, -0.0165], [bx + 0.019, -0.0165], [bx + 0.019, 0.0165], [bx - 0.019, 0.0165]], 0.002), s * 0.131, s * 0.145, Q.alu, { b: 0.001 }));
    [-1, 1].forEach(k => put(slab(rpoly([[bx + k * 0.0205 - 0.0025, -0.017], [bx + k * 0.0205 + 0.0025, -0.017], [bx + k * 0.0205 + 0.0025, 0.017], [bx + k * 0.0205 - 0.0025, 0.017]], 0.001), s * 0.131, s * 0.1525, Q.alu, { b: 0.0008 })));
    g.add(dome([[0.0125, 0], [0.0165, 0], [0.0165, 0.0035], [0.0125, 0.0035]], M.steel, RA.x, RA.y, s * 0.145, s, 40));
    const y = RA.y, X0 = RA.x + 0.023; g.add(rod(V(X0, y, s * 0.139), V(X0 + 0.04, y, s * 0.139), 0.0036, M.steel, 16)); for (let i = 0; i < 9; i++) { const t = mk(new THREE.TorusGeometry(0.0037, 0.0005, 5, 16), M.steel, V(X0 + 0.009 + i * 0.0024, y, s * 0.139), [0, HP, 0]); g.add(t); }
    g.add(hex(0.0068, 0.006, M.bolt, V(X0 + 0.004, y, s * 0.139), 'x'), hex(0.0068, 0.0055, M.bolt, V(X0 + 0.036, y, s * 0.139), 'x'), cyl(0.0085, 0.0085, 0.002, M.bolt, V(X0 + 0.04, y, s * 0.139), [0, 0, HP], 20));
    for (let i = 0; i < 9; i++) g.add(rbox(0.0008, i % 4 ? 0.004 : 0.006, 0.0008, M.stripe, V(RA.x - 0.018 + i * 0.005, RA.y - 0.021, s * 0.1492), null, 0.0002));   // Teilstriche
    const st = mk(new THREE.PlaneGeometry(0.05, 0.0115), std(0xffffff, 0.35, 0.35, { map: TS }), V(RA.x + 0.012, RA.y + 0.0275, s * 0.1496)); if (s < 0) st.rotation.y = Math.PI; st.rotation.z = s < 0 ? -0.0 : 0; g.add(st);
  });
}; }
let TS = null, TB = null;
B.abs = g => {   // ABS-Modulator mit Pumpenmotor, Ventilblock, Steuergerät und Bremsleitungen
  const M = mats(), Q = mat2(), c = V(-0.46, 0.655);
  g.add(rbox(0.05, 0.075, 0.09, Q.alu, c, null, 0.003)); g.add(rbox(0.04, 0.082, 0.096, Q.plastic, c.clone().add(V(-0.043, 0, 0)), null, 0.006)); g.add(cyl(0.024, 0.024, 0.045, M.black, c.clone().add(V(0.046, -0.008, 0.0)), [0, 0, HP], 40)); g.add(cyl(0.0255, 0.0255, 0.006, Q.edge, c.clone().add(V(0.027, -0.008, 0)), [0, 0, HP], 40));
  g.add(rbox(0.026, 0.02, 0.05, M.black, c.clone().add(V(-0.066, 0.018, 0)), null, 0.004)); g.add(pipe([c.clone().add(V(-0.078, 0.018, 0)), c.clone().add(V(-0.092, 0.012, 0.012)), c.clone().add(V(-0.08, -0.035, 0.04))], 0.006, M.hose, false, 18, 10));
  [-0.033, -0.012, 0.012, 0.033].forEach((z, i) => { const p = c.clone().add(V(0.008, 0.0375, z)), a = Math.sign(z); g.add(cyl(0.0058, 0.0058, 0.012, M.steel, p.clone().add(V(0, 0.006, 0)), null, 6)); g.add(pipe([p.clone().add(V(0, 0.01, 0)), p.clone().add(V(0.004, 0.024, 0)), p.clone().add(V(0.03, 0.03, a * 0.004)), p.clone().add(V(0.07, 0.02 - i % 2 * 0.006, a * 0.014)), V(-0.33, 0.655, z * 1.9), V(-0.29, 0.61, z * 2.3)], 0.0024, M.steel, false, 44, 8)); });
  g.add(rbox(0.075, 0.003, 0.11, M.steel, c.clone().add(V(-0.005, -0.041, 0)), null, 0.001)); [-1, 1].forEach(s => { g.add(cyl(0.009, 0.009, 0.008, M.rubber, c.clone().add(V(0.0, -0.036, s * 0.05)), null, 20)); place(g, 'hex', 6, c.clone().add(V(0, -0.031, s * 0.05)), V(0, 1, 0)); });
  g.add(rbox(0.1, 0.006, 0.104, Q.plastic, V(-0.47, 0.712, 0), null, 0.003)); [-0.03, 0, 0.03].forEach(z => g.add(rbox(0.09, 0.003, 0.004, Q.plastic, V(-0.47, 0.7155, z), null, 0.001)));   // Abdeckung
};
// Tankdeckel (Foto): schwarze Mulde mit Kerben, grauer Klappdeckel mit Schlossklappe und Schrauben; y zeigt nach oben, x nach vorn
export function fuelCap() {
  const Q = mat2(), M = mats(), g = new THREE.Group(), grey = std(0x8d8e8e, 0.5, 0.48);
  g.add(lathe([[0.034, 0.002], [0.044, 0.0012], [0.048, 0.0045], [0.0525, 0.0052], [0.0545, 0.003], [0.055, -0.012]], Q.plastic, null, 96, [0, 0, 0])); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.2; g.add(rbox(0.007, 0.0035, 0.012, Q.plastic, V(Math.cos(a) * 0.0455, 0.0024, Math.sin(a) * 0.0455), [0, -a, 0], 0.0012)); }
  g.add(lathe([[0, 0.0072], [0.0375, 0.0072], [0.0395, 0.0062], [0.0402, 0.004], [0.0402, 0]], grey, null, 96, [0, 0, 0])); g.add(lathe([[0.0288, 0.0071], [0.0296, 0.0078], [0.0304, 0.0071]], grey, null, 96, [0, 0, 0]));
  const F = flat(slab(rpoly([[0.017, -0.012, 0.004], [0.017, 0.012, 0.004], [0.004, 0.0175, 0.004], [-0.0165, 0.0105, 0.005], [-0.0165, -0.0105, 0.005], [0.004, -0.0175, 0.004]], 0.004), -0.0098, -0.0068, grey, { b: 0.001 })); g.add(F);
  g.add(cyl(0.0022, 0.0022, 0.026, grey, V(0.019, 0.0082, 0), [HP, 0, 0], 16)); g.add(lathe([[0.0078, 0.0098], [0.0085, 0.0104], [0.0092, 0.0098]], grey, V(-0.001, 0, 0), 40, [0, 0, 0]));
  [0.35, 1.45, 2.6, 3.7, 4.85, 5.95].forEach(a => { const p = V(Math.cos(a) * 0.0345, 0.0074, Math.sin(a) * 0.0345); g.add(cyl(0.0034, 0.0034, 0.0024, Q.nut, p, null, 24)); g.add(cyl(0.0017, 0.0017, 0.0004, Q.dark, p.clone().add(V(0, 0.0013, 0)), null, 6)); });
  return g;
}
// Aufkleber für den Tank: HISS-Raute vorn, Tankpad hinten (Fotos)
export const decalHiss = () => canvasTex(512, 300, (x, w, h) => {
  const R = (p, r) => { x.beginPath(); p.forEach(([a, b], i) => { const c = p[(i + 1) % 4], m = [(a + c[0]) / 2, (b + c[1]) / 2]; i ? x.arcTo(a, b, m[0], m[1], r) : x.moveTo((p[3][0] + a) / 2, (p[3][1] + b) / 2) || x.arcTo(a, b, m[0], m[1], r); }); x.closePath(); };
  const P = k => [[w / 2, h / 2 - h * 0.49 * k], [w / 2 + w * 0.49 * k, h / 2], [w / 2, h / 2 + h * 0.49 * k], [w / 2 - w * 0.49 * k, h / 2]];
  x.fillStyle = '#f4f2ee'; R(P(1), 34); x.fill(); x.strokeStyle = '#b5121f'; x.lineWidth = 6; R(P(0.93), 30); x.stroke(); x.fillStyle = '#c8101f'; R(P(0.66), 6); x.fill();
  x.fillStyle = '#f4f2ee'; x.fillRect(w * 0.17, h * 0.41, w * 0.66, h * 0.19); x.fillStyle = '#151515'; x.beginPath(); x.roundRect(w * 0.45, h * 0.2, w * 0.1, h * 0.17, 10); x.fill(); x.beginPath(); x.moveTo(w * 0.47, h * 0.62); x.lineTo(w * 0.53, h * 0.62); x.lineTo(w * 0.52, h * 0.78); x.lineTo(w * 0.48, h * 0.78); x.fill();
  x.fillStyle = '#f0a81c'; x.beginPath(); [[0.6, 0.26], [0.47, 0.42], [0.54, 0.42], [0.43, 0.7], [0.58, 0.5], [0.51, 0.5]].forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a * w, b * h)); x.fill();
  x.fillStyle = '#151515'; x.font = '900 50px Arial Black, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('H·I·S·S', w / 2, h * 0.51);
  x.fillStyle = '#b5121f'; x.font = '700 25px Arial, sans-serif'; [['Honda', 0.29, 0.255, -1], ['Ignition', 0.71, 0.255, 1], ['Security', 0.29, 0.755, 1], ['System', 0.71, 0.755, -1]].forEach(([t, a, b, s]) => { x.save(); x.translate(a * w, b * h); x.rotate(s * Math.atan2(h, w)); x.fillText(t, 0, 0); x.restore(); });
});
export const decalPad = () => canvasTex(256, 512, (x, w, h) => {
  const V4 = (y, b, t) => [[0.06, y], [0.5, y + 0.075], [0.94, y], [0.9, y + b], [0.5, y + b + 0.085], [0.1, y + b]]; x.fillStyle = '#17181a'; x.strokeStyle = '#3b3d41'; x.lineWidth = 5; x.lineJoin = 'round';
  const D = P => { x.beginPath(); P.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a * w, b * h)); x.closePath(); x.fill(); x.stroke(); };
  D([[0.06, 0.02], [0.94, 0.02], [0.93, 0.155], [0.5, 0.235], [0.07, 0.155]]); [0.2, 0.42, 0.64].forEach(y => D(V4(y, 0.16))); x.fillStyle = '#c9cacb'; x.font = 'italic 900 48px Arial Black, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('HRC', w / 2, h * 0.1);
});
B.calR = g => {   // oberhalb der Achse, am Halter auf der Hinterachse
  const M = mats(), Q = mat2(), L = new THREE.Group(); L.position.set(RA.x, RA.y, 0); L.rotation.z = 0.04; g.add(L); const z = 0.088;   // L: y = nach außen
  L.add(slab(rpoly([[-0.034, 0.088], [0.036, 0.09], [0.043, 0.118], [0.03, 0.146], [-0.026, 0.146], [-0.04, 0.12]], 0.012), z + 0.008, z + 0.03, M.cal, { b: 0.005 }));      // Außenhälfte
  L.add(slab(rpoly([[-0.03, 0.09], [0.032, 0.09], [0.038, 0.118], [0.028, 0.144], [-0.024, 0.144], [-0.034, 0.12]], 0.012), z - 0.026, z - 0.008, M.cal, { b: 0.004 }));   // Kolbengehäuse innen
  L.add(rbox(0.05, 0.022, 0.05, M.cal, V(0.002, 0.137, z + 0.002), null, 0.006)); [-0.014, 0.014].forEach(x => L.add(rbox(0.004, 0.03, 0.004, M.cal, V(x, 0.12, z + 0.0305), null, 0.0015)));
  L.add(mk(new THREE.CylinderGeometry(0.02, 0.022, 0.012, 40), M.cal, V(0.001, 0.115, z - 0.03), [HP, 0, 0]));
  [[-0.004, 0.006], [-0.004, -0.0075]].forEach(([a, dz]) => L.add(rbox(0.05, 0.03, 0.0045, M.steel, V(0, 0.095, z + dz + Math.sign(dz) * 0.001), null, 0.001)));              // Beläge
  // Halter: Auge auf der Achse, Arm zum Sattel, Führungsstifte mit Gummibalg
  L.add(slab(hull([[0, 0, 0.022], [0.03, 0.062, 0.013], [-0.028, 0.068, 0.012]]), z + 0.0065, z + 0.0125, Q.alu, { b: 0.0015, holes: [hull([[0, 0, 0.0128]], 32), hull([[0.003, 0.043, 0.0085]], 24)] }));
  [[0.043, 0.1], [-0.041, 0.106]].forEach(([x, y]) => { L.add(slab(hull([[x, y, 0.0085], [x * 0.72, y - 0.036, 0.009]], 24), z + 0.004, z + 0.0125, Q.alu, { b: 0.001 })); L.add(mk(new THREE.CylinderGeometry(0.006, 0.0068, 0.016, 20), M.rubber, V(x, y, z + 0.018), [HP, 0, 0])); });
  L.add(rod(V(-0.03, 0.142, z + 0.022), V(-0.036, 0.158, z + 0.022), 0.0036, M.steel, 14), cyl(0.0048, 0.0042, 0.009, M.rubber, V(-0.0375, 0.162, z + 0.022), [0, 0, 0.35], 16));   // Entlüfter mit Kappe
  L.add(cyl(0.0085, 0.0085, 0.006, M.steel, V(0.024, 0.148, z + 0.016), null, 24)); place(L, 'hex', 8, V(0.024, 0.151, z + 0.016), V(0, 1, 0));                       // Hohlschraube
};
{ const old = B.mcr; B.mcr = g => { old(g); const M = mats(), rm = []; g.traverse(o => { if (o.isMesh && o.geometry.type === 'TubeGeometry') { const b = new THREE.Box3().setFromObject(o); if (b.min.x < RA.x + 0.12) rm.push(o); } }); rm.forEach(o => o.removeFromParent());
  g.add(pipe([V(-0.2, 0.3, 0.15), V(-0.24, 0.36, 0.152), V(-0.34, 0.41, 0.153), V(-0.5, 0.405, 0.153), V(-0.61, 0.43, 0.14), V(-0.655, 0.462, 0.112), V(RA.x + 0.024, RA.y + 0.152, 0.104)], 0.0038, M.hose, false, 70, 8)); }; }
B.battery = g => {   // YTZ-Bauform: dunkles Gehäuse, zwei Polecken mit Schraube, rote Kappe am Pluspol
  const M = mats(), Q = mat2(), c = V(-0.24, 0.718), P = Q.plastic; TB ||= canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#17191d'; x.fillRect(0, 0, w, h); x.fillStyle = '#d9b233'; x.fillRect(0, h * 0.2, w, 8); x.fillRect(0, h * 0.78, w, 8); x.fillStyle = '#eceded'; x.textAlign = 'center'; x.font = '800 74px Arial, sans-serif'; x.fillText('12 V', w / 2, h * 0.53); x.font = '600 30px Arial, sans-serif'; x.fillText('MF-Batterie · Kap. 17', w / 2, h * 0.7); });
  g.add(rbox(0.11, 0.078, 0.07, P, c, null, 0.004)); g.add(rbox(0.112, 0.012, 0.072, Q.dark, c.clone().add(V(0, 0.03, 0)), null, 0.002));
  [-1, 1].forEach(s => { const f = mk(new THREE.PlaneGeometry(0.094, 0.047), std(0xffffff, 0.05, 0.45, { map: TB }), c.clone().add(V(0, -0.008, s * 0.0354))); if (s < 0) f.rotation.y = Math.PI; g.add(f); });
  [-1, 1].forEach(s => { const p = c.clone().add(V(0.041, 0.042, s * 0.022)); g.add(rbox(0.016, 0.012, 0.016, M.steel, p, null, 0.0015)); place(g, 'hex', 6, p.clone().add(V(0, 0.006, 0)), V(0, 1, 0)); g.add(rbox(0.02, 0.0035, 0.012, M.steel, p.clone().add(V(0.008, 0.0075, 0)), null, 0.001));
    g.add(pipe([p.clone().add(V(0.016, 0.0075, 0)), p.clone().add(V(0.034, 0.01, s * 0.006)), p.clone().add(V(0.045, -0.01, s * 0.016)), p.clone().add(V(0.042, -0.05, s * 0.022))], 0.0042, s > 0 ? M.red2 || (M.red2 = std(0xa3161c, 0, 0.6)) : M.hose, false, 24, 10)); if (s > 0) g.add(rbox(0.026, 0.02, 0.024, M.red2, p.clone().add(V(0.002, 0.01, 0.002)), null, 0.005)); });
  g.add(rbox(0.014, 0.006, 0.09, M.rubber, c.clone().add(V(-0.02, 0.041, 0)), null, 0.002));   // Halteband
};
