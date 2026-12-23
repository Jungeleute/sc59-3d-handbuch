// Außenhaut nach Referenzbild: Umrisse aus der Seitenansicht (Bildpunkte), Breiten aus Front- und Heckansicht,
// Oberfläche aus dem Bild selbst. Bildmaßstab: Radstand 1410 mm = 692 px, Höhe im Bild um 5 % gestaucht.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ANCH } from './geo.js';
import { fixWinding } from './detail.js';
import { forkCap, cluster, ignition, fuelCap, masterCyl, decalHiss, decalPad } from './fein.js';

const PX = x => 0.705 + (x - 922) / 491, PY = y => (520.5 - y) / 466;     // Seitenansicht oben links
const FX = 1315, FK = 452, FY = y => (502 - y) / 440, PF = y => 502 - 440 * PY(y);                                                // Front-/Heckansicht: Mitte und px pro m
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// monotone kubische Interpolation über x
function curve(P) {
  const n = P.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => {
    if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1];
    let i = 0; while (x > P[i + 1][0]) i++;
    const h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * P[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}
// Ecken eines Umrisses leicht runden (Chaikin), Kanten bleiben erhalten
function soft(P, it = 2) {
  for (let k = 0; k < it; k++) { const o = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; o.push([lerp(a[0], b[0], 0.2), lerp(a[1], b[1], 0.2)], [lerp(a[0], b[0], 0.8), lerp(a[1], b[1], 0.8)]); }); P = o; }
  return P;
}
const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const edgeDist = (P, x, y) => { let m = 1e9; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)); m = Math.min(m, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); } return m; };

// ---------- Bildatlas: oben das Bild, unten eine Kopie für verdeckte Flächen und die linke Seite (Schriftzüge seitenrichtig) ----------
const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = new URL('./sc59-ref.webp', import.meta.url).href; });
// Koordinaten bleiben die des Originalbilds (1536 × 1024); das Bild liegt doppelt so fein vor, auf Handys genügt die einfache Auflösung
const IS = img.width / 1536, AK = matchMedia('(pointer: coarse)').matches ? 1 : IS;
const AT = 2048, AH = 1600, cv = document.createElement('canvas'); cv.width = AT * AK; cv.height = AH * AK;
const cx = cv.getContext('2d'); cx.scale(AK, AK); cx.imageSmoothingQuality = 'high';
const pathOf = (P, oy = 0) => { cx.beginPath(); P.forEach(([x, y], i) => cx[i ? 'lineTo' : 'moveTo'](x, y + oy)); cx.closePath(); };

const MUF = [[361, 335], [366, 318], [380, 307], [398, 307], [412, 314], [470, 362], [497, 383], [490, 388], [466, 386], [430, 412], [368, 360]];
const RBR = [[436, 256], [462, 268], [470, 300], [480, 312], [497, 306], [505, 313], [502, 322], [509, 336], [506, 345], [495, 344], [521, 352], [520, 362], [510, 362], [470, 346], [452, 346], [446, 338], [436, 326], [434, 316], [441, 310], [450, 316], [458, 312], [455, 298], [444, 282]];
const PBR = [[264, 200], [266, 194], [272, 194], [300, 218], [342, 187], [344, 183], [353, 187], [377, 175], [383, 171], [388, 177], [384, 184], [362, 195], [396, 196], [406, 191], [413, 197], [409, 204], [398, 203], [320, 226], [304, 234], [292, 235], [284, 226]];
const VENT = [[721, 212], [735, 199], [761, 187], [761, 194], [752, 240], [746, 290], [742, 364], [738, 330], [732, 282], [727, 245]];
{
  cx.fillStyle = '#17181a'; cx.fillRect(0, 0, AT, AH);
  cx.drawImage(img, 0, 0, 1536, 1024); cx.drawImage(img, 0, 0, 1100 * IS, 535 * IS, 0, 1024, 1100, 535);
  // rechte Seite: Bremshebel vor der schwarzen Verkleidung entfernen
  for (const oy of [0, 1024]) { cx.fillStyle = '#1d1e20'; pathOf([[798, 118], [812, 104], [840, 88], [842, 100], [820, 112], [812, 134], [798, 136]], oy); cx.fill(); cx.fillStyle = '#eeeff0'; pathOf([[785, 128], [800, 127.4], [815, 127.6], [815, 130], [800, 130], [785, 130.4]], oy); cx.fill(); }
  // Kopie: Teile, die im Bild davor liegen, mit der dunklen Fläche dahinter übermalen
  const oy = 1024;
  cx.fillStyle = '#b9bbbe'; cx.fillRect(1650, 1150, 100, 100);
  const g = cx.createLinearGradient(0, 300 + oy, 0, 420 + oy); g.addColorStop(0, '#26272a'); g.addColorStop(1, '#161719');
  cx.fillStyle = g; cx.strokeStyle = '#1d1e20'; cx.lineWidth = 5; [MUF, RBR, PBR].forEach(P => { pathOf(P, oy); cx.fill(); cx.stroke(); });
  // Schriftzüge für die linke Seite spiegeln, damit sie dort lesbar sind
  const flip = (x, y, w, h, clip) => { const t = document.createElement('canvas'); t.width = w * AK; t.height = h * AK; t.getContext('2d').drawImage(img, x * IS, y * IS, w * IS, h * IS, 0, 0, w * AK, h * AK); cx.save(); clip(); cx.clip(); cx.translate(x + w, y + oy); cx.scale(-1, 1); cx.drawImage(t, 0, 0, w, h); cx.restore(); };
  flip(628, 222, 90, 29, () => pathOf([[628, 222], [718, 222], [718, 251], [628, 251]], oy));
  flip(632, 60, 36, 37, () => { cx.beginPath(); cx.arc(650, 78.5 + oy, 16.5, 0, 7); });
  flip(568, 282, 48, 18, () => pathOf([[568, 282], [616, 282], [616, 300], [568, 300]], oy));
}
const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true;
const uvOf = (x, y) => [x / AT, 1 - y / AH];
const UNDER = 1024, DARK = [1300, 1200], SILV = [1700, 1200];   // Versatz der Kopie; Punkt in der dunklen Restfläche

// ---------- Material: zwei Bildansichten (Seite und Front/Heck), Übergang nach Flächenrichtung ----------
function photoMat({ glow = 0.3, ...o } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.45, metalness: 0, clearcoat: 0.1, clearcoatRoughness: 0.2, specularIntensity: 0.4, side: THREE.DoubleSide, envMapIntensity: 0.5, ...o });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 uvB; varying vec3 vUvB;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvUvB = uvB;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vUvB;')
      .replace('#include <map_fragment>', 'vec4 cA = texture2D(map, vMapUv); vec4 cB = texture2D(map, vUvB.xy); diffuseColor *= mix(cA, cB, smoothstep(0.35, 0.65, vUvB.z));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * ' + glow.toFixed(3) + ';');
  };
  m.customProgramCacheKey = () => 'photo' + glow;
  return m;
}
const solid = (c, r = 0.5, m = 0.1, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, metalness: m, side: THREE.DoubleSide, ...o });

// ---------- Netzbau ----------
class Buf {
  constructor() { this.p = []; this.n = []; this.u = []; this.b = []; this.i = []; }
  v(p, n, uv, b = [0, 0, 0]) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(...uv); this.b.push(...b); return this.p.length / 3 - 1; }
  geo(calc) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('uvB', new THREE.Float32BufferAttribute(this.b, 3)); g.setIndex(this.i);
    if (calc) g.computeVertexNormals(); return g;
  }
}
// Umriss P (Bildpunkte) als gewölbte Schale z = W(x, y); s = Seite (+1 rechts), lip = Randtiefe nach innen, oy = Bildversatz
function shell(P, W, { s = 1, lip = 0.012, oy = 0, cell = 7, front = null, inset = 1.4, map = null, lipC = DARK } = {}) {
  const B = new Buf(), h = 0.6, C = [P.reduce((a, p) => a + p[0], 0) / P.length, P.reduce((a, p) => a + p[1], 0) / P.length];
  const area = THREE.ShapeUtils.area(P.map(([x, y]) => new THREE.Vector2(x, y))) > 0 ? 1 : -1;
  const Wm = W, nrm = map ? (x, y) => { const e = 0.6, zx = (cowl(x + e, y) - cowl(x - e, y)) / (2 * e / 491), zy = (cowl(x, y - e) - cowl(x, y + e)) / (2 * e / 466); return V(-zx, -zy, 1).normalize(); } : (x, y) => { const zx = (W(x + h, y) - W(x - h, y)) / (2 * h / 491), zy = (W(x, y - h) - W(x, y + h)) / (2 * h / 466); return V(-zx, -zy, 1).normalize(); };
  const vert = (px, py) => {
    const [x, y] = map ? map(px, py) : [px, py], n = nrm(x, y), z = map ? cowl(x, y) : W(x, y); let ux = x, uy = y;
    if (map) return B.v(V(PX(x), PY(y), s * z), V(n.x, n.y, s * n.z), uvOf(Math.min(x, cF(y) - 6), clamp(y, 17.5, 197) + oy), frontUV(x, y, z, n));
    const d = edgeDist(P, x, y); if (d < inset) { const e = 0.8, gx = edgeDist(P, x + e, y) * (inside(P, x + e, y) ? 1 : -1) - edgeDist(P, x - e, y) * (inside(P, x - e, y) ? 1 : -1), gy = edgeDist(P, x, y + e) * (inside(P, x, y + e) ? 1 : -1) - edgeDist(P, x, y - e) * (inside(P, x, y - e) ? 1 : -1), l = Math.hypot(gx, gy) || 1; ux += gx / l * (inset - d); uy += gy / l * (inset - d); }
    const f = front ? front(x, y, z, n) : [0, 0, 0];
    return B.v(V(PX(x), PY(y), s * z), V(n.x, n.y, s * n.z), uvOf(ux, uy + oy), f);
  };
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const clip = (Q, ax, k, sg) => { const o = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], da = (a[ax] - k) * sg, db = (b[ax] - k) * sg; if (da >= 0) o.push(a); if (da >= 0 !== db >= 0) { const t = da / (da - db); o.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); } } return o; };
  for (let gx = x0; gx < x1; gx += cell) { const col = clip(clip(P, 0, gx, 1), 0, gx + cell, -1); if (col.length < 3) continue;
    for (let gy = y0; gy < y1; gy += cell) {
      let Q = clip(clip(col, 1, gy, 1), 1, gy + cell, -1); Q = Q.filter((p, i) => { const q = Q[(i + 1) % Q.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; }); if (Q.length < 3) continue;
      const v2 = Q.map(([x, y]) => new THREE.Vector2(x, y)), T = THREE.ShapeUtils.triangulateShape(v2, []), id = Q.map(([x, y]) => vert(x, y));
      T.forEach(t => { const [a, b, c] = t, ar = (Q[b][0] - Q[a][0]) * (Q[c][1] - Q[a][1]) - (Q[b][1] - Q[a][1]) * (Q[c][0] - Q[a][0]); if (Math.abs(ar) < 1e-7) return; const ccw = ar * s < 0; B.i.push(id[a], id[ccw ? b : c], id[ccw ? c : b]); });
    } }
  const face = B.i.length;
  if (lip) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L / 8));
    const n = V(area * (b[1] - a[1]), area * (b[0] - a[0]), 0).normalize();
    for (let j = 0; j < k; j++) {
      const q = [j / k, (j + 1) / k].map(t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]);
      const id = q.flatMap(([x, y]) => { const z = W(x, y), uv = uvOf(...lipC); const z1 = z >= 0 ? Math.max(0, z - lip) : z; return [B.v(V(PX(x), PY(y), s * z), n, uv), B.v(V(PX(x), PY(y), s * z1), n, uv)]; });
      const ex = PX(q[1][0]) - PX(q[0][0]), ey = PY(q[1][1]) - PY(q[0][1]), out = (-s * ey * -1) * n.x + (s * ex * -1) * n.y;   // (0,0,-s) × Kante
      out > 0 ? B.i.push(id[0], id[1], id[2], id[1], id[3], id[2]) : B.i.push(id[0], id[2], id[1], id[1], id[2], id[3]);
    }
  }
  const G = B.geo(); G.userData.face = face; return G;
}
function merge(L) { const g = new THREE.BufferGeometry(), I = []; let n = 0; const A = { position: [], normal: [], uv: [], uvB: [] }; L.forEach(q => { for (const k in A) for (const v of q.attributes[k].array) A[k].push(v); for (const i of q.index.array) I.push(i + n); n += q.attributes.position.count; }); for (const k in A) g.setAttribute(k, new THREE.Float32BufferAttribute(A[k], k === 'uv' ? 2 : 3)); g.setIndex(I); return g; }
// Körper aus Ober- und Unterkante je Spalte, oben (und wahlweise unten) zur Mitte geschlossen
function hull(top, bot, W, { s = 1, oy = 0, p = 2.6, t0 = 0, closeBot = false, lo = 1, nx = 90, ny = 44, x0, x1, ins = 1.8, insB = ins } = {}) {
  const T = curve(top), O = curve(bot), w = curve(W), B = new Buf(); x0 ??= top[0][0]; x1 ??= top[top.length - 1][0];
  const zf = t => { let k = 1; if (t > t0) k = Math.pow(Math.max(0, 1 - Math.pow((t - t0) / (1 - t0), p)), 1 / p); else if (t0 > 0) k = closeBot ? Math.pow(Math.max(0, 1 - Math.pow((t0 - t) / t0, p)), 1 / p) : lerp(lo, 1, sm(0, t0, t)); return k; };
  for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), a = T(x), b = O(x);
    for (let j = 0; j <= ny; j++) {
      const q = j / ny, t = closeBot ? 0.5 - 0.5 * Math.cos(Math.PI * q) : 1 - (1 - q) ** 2, y = lerp(b, a, t), yy = clamp(y, a + ins, Math.max(a + ins, b - insB));
      B.v(V(PX(x), PY(y), s * w(x) * zf(t)), V(0, 0, s), uvOf(clamp(x, x0 + ins, x1 - ins), yy + oy));
    } }
  const r = ny + 1; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * r + j, b = a + r; s > 0 ? B.i.push(a, b, a + 1, b, b + 1, a + 1) : B.i.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = B.geo(true), N = g.attributes.normal;   // Mittelnaht oben ohne Knick
  for (let i = 0; i <= nx; i++) for (const j of closeBot ? [0, ny] : [ny]) { const k = i * r + j, l = Math.hypot(N.getX(k), N.getY(k)) || 1; N.setXYZ(k, N.getX(k) / l, N.getY(k) / l, 0); }
  return g;
}
// Fläche quer über die Mitte zwischen den Unterkanten (z. B. Heckunterseite, Rücklicht)
function strip(path, uv, n = 14) {
  const B = new Buf(); path.forEach(([x, y, w], i) => { for (let j = 0; j <= n; j++) { const z = lerp(-w, w, j / n); B.v(V(PX(x), PY(y), z), V(0, -1, 0), uv(x, y, z, i)); } });
  const r = n + 1; for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * r + j, b = a + r; B.i.push(a, b, a + 1, b, b + 1, a + 1); }
  return B.geo(true);
}
const planar = (g, f) => { const p = g.attributes.position, u = [], b = []; for (let i = 0; i < p.count; i++) { u.push(...f(p.getX(i), p.getY(i), p.getZ(i))); b.push(0, 0, 0); } g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('uvB', new THREE.Float32BufferAttribute(b, 3)); return g; };

// ---------- Verkleidung vorn: gemeinsame Fläche für Kanzel und Seitenteile ----------
const cW = curve([[0, 0.085], [15, 0.098], [25, 0.106], [40, 0.116], [57, 0.14], [80, 0.17], [100, 0.202], [130, 0.228], [160, 0.24], [200, 0.246], [240, 0.243], [300, 0.215], [350, 0.186], [400, 0.152], [457, 0.12]]);
const cF = curve([[0, 850], [32, 880], [57, 900], [80, 920], [110, 940], [132, 955], [152, 967.5], [165, 968], [182, 963], [195, 951], [202, 938], [208, 902], [220, 881], [235, 866], [246, 851], [268, 831], [288, 813], [308, 799], [331, 788], [352, 782], [380, 779], [460, 778]]);
const cL = curve([[0, 0.06], [57, 0.075], [80, 0.1], [103, 0.125], [130, 0.18], [150, 0.225], [180, 0.255], [200, 0.25], [225, 0.2], [460, 0.2]]);
const cX = curve([[590, 0.85], [640, 0.92], [700, 0.975], [770, 1], [1000, 1]]);
const cE = curve([[186, 0], [196, 0.06], [206, 0.125], [222, 0.165], [250, 0.195], [285, 0.198], [330, 0.18], [390, 0.135], [457, 0.095]]);   // Breite der Vorderkante aus der Frontansicht
const cowl0 = (x, y) => { const d = clamp((cF(y) - x) / 491 / cL(y)); return cW(y) * cX(x) * (1 - Math.pow(1 - d, 2.2)); };
const cowl = (x, y) => { const e = Math.min(cE(y), cW(y) * 0.96) * cX(x), z = cowl0(x, y), W = cW(y) * cX(x); return e + (W - e) * z / W; };
const cowlV = (x, y) => { let z = cowl(x, y); if (inside(VENT, x, y)) z -= 0.026 * sm(0, 8, edgeDist(VENT, x, y)); return z; };
const NOSE = [[850, 128.5], [865, 120], [872, 102], [878, 92], [880, 79], [872, 67], [850, 56], [816, 46.5], [798, 38], [787, 25], [800, 15.5], [822, 25], [845, 40], [864, 47], [886, 56], [901, 57.5], [911, 69], [920, 80], [931, 96], [940, 110], [955, 132], [967, 152], [968, 165], [963, 182], [958, 192], [949, 195], [940, 202], [921, 201], [909, 187], [897, 172], [872, 150]];
const SIDE = [[600, 220], [614, 210], [640, 192], [670, 178], [700, 165], [722, 158], [746, 152], [741, 147], [735, 143.5], [752, 133], [772, 127], [800, 127.5], [850, 128.5], [872, 150], [897, 172], [909, 187], [921, 201], [900, 208], [880, 220], [865, 235], [850, 246], [830, 268], [812, 288], [798, 308], [787, 331], [781, 352], [778, 380], [777, 453], [770, 457], [735, 455], [718, 405], [702, 358], [690, 330], [680, 308], [668, 285], [655, 268], [640, 258], [612, 243]];
// Kanzel: Netz in Abständen zur Vorderkante, damit sich beide Hälften genau in der Mitte treffen
function noseGeo(s) {
  const D = []; NOSE.forEach((a, i) => { const b = NOSE[(i + 1) % NOSE.length], k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3); for (let j = 0; j < k; j++) D.push([lerp(a[0], b[0], j / k), lerp(a[1], b[1], j / k)]); });
  const Q = D.map(([x, y]) => { const d = cF(y) - x; return [d < 3 && y > 57 && y < 198 ? 0 : -Math.sqrt(Math.max(0, d)) * 8, y]; });
  const g = shell(Q, (a, y) => cowl(cF(y) - (a / 8) ** 2, y), { s, cell: 4, lip: 0, map: (a, y) => [cF(y) - (Math.min(0, a) / 8) ** 2, y] });
  const L = shell(NOSE, cowl, { s, lip: 0.007, cell: 400 }); L.setIndex([...L.index.array].slice(L.userData.face)); return merge([g, L]);
}
// Frontbild auf nach vorn gerichtete Flächen legen
const frontUV = (x, y, z, n) => { const k = n.x / Math.hypot(n.x, n.z); return [...uvOf(FX - z * FK, PF(y)), x > 878 && y > 57 ? sm(0.66, 0.84, k) * (1 - sm(0.09, 0.12, z) * sm(176, 184, y)) : 0]; };

// ---------- Teile ----------
export const SKIN = {};      // Teil-ID → Liste von Netzen
const add = (id, geo, mat, o = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = o.cast !== false; m.receiveShadow = true; if (o.order) m.renderOrder = o.order; (SKIN[id] = SKIN[id] || []).push(m); return m; };
const both = (id, f, mat) => [1, -1].forEach(s => add(id, f(s), mat));
const paint = photoMat({ clearcoat: 0.22, clearcoatRoughness: 0.1, roughness: 0.42 }), plastic = photoMat({ clearcoat: 0, roughness: 0.62, envMapIntensity: 0.4, glow: 0.4 }), metal = photoMat({ clearcoat: 0, roughness: 0.38, metalness: 0.25, envMapIntensity: 0.9 });
const black = solid(0x141517, 0.55, 0.1), gloss = solid(0x0d0e10, 0.25, 0.1, { clearcoat: 1, clearcoatRoughness: 0.08 }), core = solid(0x0b0c0d, 0.9, 0);

// Tank
const TT = [[491, 127], [493, 114], [500, 101], [520, 83.5], [545, 68.5], [565, 57.5], [585, 50.5], [605, 48.5], [630, 51], [665, 57], [700, 67], [725, 75], [740, 80], [746, 93]];
const TB = [[491, 131], [505, 156], [526, 191], [541, 196.5], [562, 183], [600, 163.5], [640, 144], [700, 119], [735, 104], [746, 96]];
const TW = [[491, 0.07], [505, 0.095], [530, 0.12], [570, 0.143], [620, 0.158], [680, 0.156], [715, 0.132], [738, 0.09], [746, 0.055]];
both('tank', s => hull(TT, TB, TW, { s, oy: s < 0 ? UNDER : 0, p: 2.3, t0: 0.38, lo: 0.8, nx: 110 }), paint);
// fertige Baugruppe aus fein.js als Hülle übernehmen, je Material ein Netz
function bake(id, g) {
  fixWinding(g); g.updateMatrixWorld(true); const T = new Map();
  g.traverse(o => { if (!o.isMesh) return; let e = o.geometry.clone().applyMatrix4(o.matrixWorld); if (e.index) e = e.toNonIndexed(); Object.keys(e.attributes).forEach(k => { if (!['position', 'normal', 'uv'].includes(k)) e.deleteAttribute(k); }); (T.get(o.material) || T.set(o.material, []).get(o.material)).push(e); });
  T.forEach((L, mat) => add(id, L.length > 1 ? mergeGeometries(L) : L[0], mat));
}

// Aufkleber auf die Tankoberfläche legen: Mittellinie abgehen, entlang der Flächennormalen projizieren
{ const T = SKIN.tank.filter(m => m.material === paint), rc = new THREE.Raycaster(); T.forEach(m => m.updateMatrixWorld(true));
  const hit = (o, d) => { rc.set(o, d); rc.far = 0.4; const h = rc.intersectObjects(T, false)[0]; return h && h.point; };
  { const a = hit(V(PX(640) + 0.045, 1.2, 0.0005), V(0, -1, 0)), b = hit(V(PX(640) - 0.045, 1.2, 0.0005), V(0, -1, 0)), m = hit(V(PX(640), 1.2, 0.0005), V(0, -1, 0)), c = fuelCap(); c.position.copy(m); c.rotation.z = Math.atan2(a.y - b.y, a.x - b.x); c.translateY(0.0008); bake('tank', c); }
  const decal = (x0, len, wid, map, nu, nv) => {
    const C = []; for (let x = x0; x > x0 - len - 0.03; x -= 0.006) { const p = hit(V(x, 1.2, 0.0005), V(0, -1, 0)); if (p) C.push(p); }
    const S = [0]; for (let i = 1; i < C.length; i++) S.push(S[i - 1] + C[i].distanceTo(C[i - 1])); if (S[S.length - 1] < len) return;
    const pos = [], uv = [], ix = [];
    for (let j = 0; j <= nv; j++) { const s = j / nv * len; let i = 1; while (i < S.length - 1 && S[i] < s) i++; const a = C[Math.max(0, i - 2)], b = C[Math.min(C.length - 1, i + 1)], t = b.clone().sub(a).normalize(), n = V(t.y, -t.x, 0), p = C[i - 1].clone().lerp(C[i], (s - S[i - 1]) / (S[i] - S[i - 1])); if (n.y < 0) n.negate();
      for (let k = 0; k <= nu; k++) { const z = (k / nu - 0.5) * wid, o = p.clone().addScaledVector(n, 0.05); o.z = z || 0.0004; const h = hit(o, n.clone().negate()) || p.clone().setZ(z); h.addScaledVector(n, 0.0007); pos.push(h.x, h.y, h.z); uv.push(k / nu, 1 - j / nv); } }
    for (let j = 0; j < nv; j++) for (let k = 0; k < nu; k++) { const a = j * (nu + 1) + k, c = a + nu + 1; ix.push(a, c, a + 1, a + 1, c, c + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    add('tank', g, solid(0xffffff, 0.45, 0.05, { map, alphaTest: 0.5, clearcoat: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }), { cast: false });
  };
  decal(0.325, 0.05, 0.085, decalHiss(), 10, 6); decal(0.0, 0.135, 0.07, decalPad(), 10, 14); }
// Sitzbank
both('seat', s => hull([[305, 97.5], [318, 96], [333, 98], [342, 98.5], [360, 106], [400, 117.5], [430, 124.5], [460, 131], [482, 136], [495, 138.4], [510, 141], [515, 145]], [[305, 101], [318, 112], [340, 127], [360, 140], [375, 144.5], [400, 147], [440, 151], [500, 156], [510, 154], [515, 147]], [[305, 0.06], [325, 0.105], [360, 0.135], [420, 0.138], [470, 0.118], [500, 0.09], [515, 0.05]], { s, oy: s < 0 ? UNDER : 0, p: 2.8 }), photoMat({ clearcoat: 0, roughness: 0.8, envMapIntensity: 0.3 }));
// Heck mit Soziussitz
const HT = [[147, 53], [165, 52.5], [187, 50.5], [215, 53.5], [240, 56], [285, 59], [318, 59], [326, 67], [329, 78], [331, 100], [345, 154]];
const HB = [[147, 55], [165, 73], [187, 92.5], [205, 104], [225, 118], [265, 133], [285, 153], [320, 175], [345, 187]];
const HW = [[147, 0.085], [165, 0.095], [187, 0.105], [240, 0.126], [290, 0.15], [330, 0.155], [345, 0.15]];
both('tail', s => hull(HT, HB, HW, { s, oy: s < 0 ? UNDER : 0, p: 3.4, t0: 0.42, lo: 0.9, ins: 3, insB: 6 }), paint);
{ const w = curve(HW), lo = curve(HB), P = []; for (let x = 147; x <= 345; x += 6) P.push([x, lo(x), w(x) * 0.9]);
  add('tail', strip(P, (x, y, z) => x < 194 ? uvOf(FX + z * FK * 0.98, 556 + (y - 53) * 1.22) : uvOf(...DARK)), photoMat({ clearcoat: 0.3, roughness: 0.35, glow: 0.75 })); }
// Kennzeichenträger mit Blinkern
both('tail', s => shell(soft([[86, 112], [105, 106.5], [130, 104.5], [150, 109], [200, 99], [235, 116], [200, 121], [175, 123], [152, 127], [135, 141], [112, 143], [110, 130], [100, 124], [87, 121]], 1), (x, y) => 0.036 + 0.03 * sm(150, 230, x), { s, oy: 0, lip: 0.07 }), plastic);
both('tail', s => shell([[89, 144], [108, 143.5], [135, 143], [138, 147], [114, 166], [84, 212], [78, 214.5], [64, 207]], () => 0.028, { s, lip: 0.03, inset: 3.5 }), plastic);
{ const g = new THREE.BoxGeometry(0.006, 0.142, 0.176), m = add('tail', g, black); m.position.set((PX(90) + PX(66)) / 2, (PY(144) + PY(207)) / 2, 0); m.rotation.z = -0.36;
  const r = add('tail', new THREE.BoxGeometry(0.008, 0.024, 0.075), solid(0x9c1218, 0.25, 0, { emissive: 0x3a0306, clearcoat: 1 })); r.position.set(PX(108) - 0.002, PY(133), 0);
  [1, -1].forEach(s => { const a = add('tail', new THREE.SphereGeometry(1, 28, 18), solid(0xd9d4cc, 0.12, 0.1, { clearcoat: 1 })); a.scale.set(0.028, 0.019, 0.042); a.position.set(PX(124), PY(118), s * 0.139); const c = add('tail', new THREE.SphereGeometry(1, 20, 14), solid(0xe07a1c, 0.3, 0)); c.scale.set(0.0285, 0.012, 0.016); c.position.set(PX(122), PY(118), s * 0.139); const b = add('tail', new THREE.CylinderGeometry(0.011, 0.015, 0.09, 16), black); b.rotation.x = Math.PI / 2; b.position.set(PX(127), PY(117), s * 0.075); }); }
// Rahmenheck mit Abdeckungen
const SUBF = [[318, 108], [345, 128], [375, 142], [440, 149], [505, 154], [527, 193], [545, 197], [505, 219], [492, 236], [486, 250], [456, 247], [420, 236], [385, 212], [345, 188], [325, 178], [300, 160], [308, 130]];
both('subframe', s => shell(SUBF, (x, y) => 0.122 + 0.012 * Math.sin(Math.PI * clamp((x - 300) / 240)) - 0.03 * sm(215, 250, y), { s, oy: UNDER, lip: 0.06 }), plastic);
// Hauptrahmen
const FRAME = [[487, 255], [490, 238], [500, 221], [520, 208], [545, 194], [562, 183], [600, 163], [640, 143], [700, 118], [745, 105], [800, 96], [806, 135], [745, 158], [700, 170], [645, 198], [615, 206], [598, 219], [570, 228], [545, 240], [533, 256], [529, 275], [535, 300], [546, 322], [553, 350], [560, 374], [556, 380], [513, 380], [508, 330], [500, 300], [490, 278]];
const fW = curve([[487, 0.15], [505, 0.172], [530, 0.182], [570, 0.178], [640, 0.162], [745, 0.128], [806, 0.09]]);
both('frameMain', s => shell(soft(FRAME, 1), (x, y) => fW(x), { s, oy: UNDER, lip: 0.035 }), plastic);
SKIN.frameMain.forEach(m => { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 0.085 * sm(0.3, 0.43, p.getX(i))); });   // vorn unter die obere Gabelbrücke führen
// Motorseite mit Deckeln
const bulge = (x, y, cx0, cy0, r, h) => h * (1 - sm(0.82, 1, Math.hypot(x - cx0, (y - cy0) * 1.05) / r));
both('clutch', s => shell([[520, 215], [598, 200], [599, 222], [610, 243], [639, 258.5], [653, 268], [666, 285], [678, 309], [688, 331], [700, 359], [716, 406], [722, 420], [560, 420], [515, 385]], (x, y) => 0.142 + Math.max(bulge(x, y, 592, 291, 52, 0.028) + bulge(x, y, 592, 291, 26, 0.006), bulge(x, y, 647, 326, 27, 0.022)), { s, oy: s < 0 ? UNDER : 0, lip: 0.05, cell: 5 }), plastic);
// Schwinge
const SW = [[212, 364], [214, 356], [240, 351], [262, 339], [290, 322], [330, 296], [365, 275], [395, 264], [440, 259], [470, 262], [500, 275], [505, 345], [440, 348], [400, 352], [365, 364], [340, 376], [300, 385], [250, 392], [214, 392]];
both('swing', s => shell(soft(SW, 1), (x, y) => 0.128 + 0.012 * (1 - sm(212, 330, x)) + 0.006 * Math.sin(Math.PI * clamp((y - 262) / 130)), { s, oy: UNDER, lip: 0.035 }), plastic);
// Hugger über dem Hinterrad
{ const B = new Buf(), RA = V(-0.705, 0.3135), n = 40, r = 13; for (let i = 0; i <= n; i++) { const a = lerp(0.18, 1.28, i / n), R = lerp(0.342, 0.325, i / n); for (let j = 0; j < r; j++) { const q = j / (r - 1) * 2 - 1; B.v(V(RA.x + Math.cos(a) * (R - 0.03 * q * q), RA.y + Math.sin(a) * (R - 0.03 * q * q), q * lerp(0.1, 0.075, i / n)), V(0, 1, 0), [0, 0]); } } for (let i = 0; i < n; i++) for (let j = 0; j < r - 1; j++) { const a = i * r + j; B.i.push(a, a + 1, a + r, a + 1, a + r + 1, a + r); } add('swing', B.geo(true), solid(0x1a1b1d, 0.5, 0.1)); }
// Fußrastenträger
both('pegs', s => shell(RBR, () => 0.197, { s, lip: 0.014, inset: 1.2, lipC: SILV }), metal);
both('pegs', s => shell(PBR, (x, y) => lerp(0.186, 0.142, clamp((x - 270) / 130)), { s, lip: 0.014, inset: 1.2, lipC: SILV }), metal);
[1, -1].forEach(s => { const alu = solid(0xb9bcc0, 0.3, 0.9); const a = add('pegs', new THREE.CylinderGeometry(0.0095, 0.0095, 0.075, 16), alu); a.rotation.x = Math.PI / 2; a.position.set(PX(456), PY(330), s * 0.235); const b = add('pegs', new THREE.CylinderGeometry(0.0085, 0.0085, 0.07, 16), alu); b.position.set(PX(281), PY(208), s * 0.197); b.rotation.z = 0.75; });
// Bugspoiler
const bW = curve([[505, 0.1], [530, 0.15], [600, 0.158], [680, 0.155], [735, 0.118], [770, 0.09]]);
both('belly', s => shell([[513, 381], [560, 377], [640, 363], [702, 356], [745, 370], [770, 455], [735, 454.5], [600, 449], [594, 440], [575, 421], [545, 402], [525, 396]], (x, y) => bW(x) * (1 - 0.42 * sm(415, 456, y)), { s, lip: 0.2, oy: 0 }), plastic);
// Verkleidung
both('nose', s => noseGeo(s), paint);
add('sideR', shell(SIDE, cowlV, { s: 1, cell: 3.2, lip: 0.05 }), paint); add('sideL', shell(SIDE, cowlV, { s: -1, cell: 3.2, lip: 0.05, oy: UNDER }), paint);

// Verkleidungsscheibe: Mittelkante aus der Seitenansicht, Rand aus Seiten- und Frontansicht
{ const cen = curve2([[822, -6.1], [834, 0.5], [858, 15], [880, 34], [901, 57]]), edg = curve2([[800, 15.5, 0.104], [822, 25, 0.114], [845, 40, 0.128], [866, 50, 0.136], [886, 57, 0.122]]);
  const B = new Buf(), nu = 30, nv = 40; for (let i = 0; i <= nu; i++) { const c = cen(i / nu), e = edg(i / nu); for (let j = 0; j <= nv; j++) { const a = (j / nv * 2 - 1) * Math.PI / 2, k = 1 - Math.cos(a); B.v(V(PX(lerp(c[0], e[0], k)), PY(lerp(c[1], e[1], k)), Math.sin(a) * e[2]), V(0, 1, 0), [0, 0]); } }
  const r = nv + 1; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * r + j; B.i.push(a, a + r, a + 1, a + 1, a + r, a + r + 1); }
  add('nose', B.geo(true), solid(0x6f757b, 0.06, 0, { transparent: true, opacity: 0.5, clearcoat: 1, depthWrite: false }), { cast: false, order: 5 }); }
function curve2(P) { const c = P[0].map((_, k) => curve(P.map((p, i) => [i / (P.length - 1), p[k]]))); return t => c.map(f => f(t)); }

// Spiegel: Gehäuse vorn aus der Frontansicht, Glas hinten
{ const M = soft([[1161, 41], [1170, 33], [1200, 28.5], [1210, 30], [1225, 44], [1222, 54], [1214, 63], [1204, 68], [1180, 64], [1167, 56]], 2), mx = 1192, my = 47;
  [1, -1].forEach(s => { const B = new Buf(), rings = 12, n = M.length, bk = PX(884);
    for (let i = 0; i <= rings; i++) { const k = i / rings; M.forEach(([x, y]) => { const px = lerp(mx, x, k), py = lerp(my, y, k), d = 0.074 * Math.pow(1 - Math.pow(k, 3.6), 0.6); B.v(V(bk + d + 0.012, FY(py), s * (FX - px) / FK), V(1, 0, 0), uvOf(px, py)); }); }
    M.forEach(([x, y]) => B.v(V(bk, FY(y), s * (FX - lerp(mx, x, 0.99)) / FK), V(0, 0, 1), uvOf(lerp(mx, x, 0.93), lerp(my, y, 0.93))));
    for (let i = 0; i <= rings; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; B.i.push(a, b, a + n, b, b + n, a + n); }
    add('nose', B.geo(true), photoMat({ clearcoat: 0.8, roughness: 0.35 }));
    const sh = new THREE.Shape(M.map(([x, y]) => new THREE.Vector2(s * (FX - lerp(mx, x, 0.93)) / FK, FY(lerp(my, y, 0.93))))), gl = add('nose', new THREE.ShapeGeometry(sh), solid(0xb8bcc0, 0.05, 0.9)); gl.rotation.y = -Math.PI / 2; gl.scale.z = 1; gl.position.x = bk - 0.0015;
    gl.geometry.applyMatrix4(new THREE.Matrix4().makeRotationY(-Math.PI / 2)); gl.rotation.y = 0; { const p = gl.geometry.attributes.position; sh.getPoints(); for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setXYZ(i, 0, p.getY(i), z); } gl.geometry.computeVertexNormals(); }
    const arm = new THREE.CatmullRomCurve3([V(PX(893), PY(50), s * 0.215), V(PX(890), PY(55), s * 0.175), V(PX(886), PY(62), s * 0.135), V(PX(884), PY(66), s * 0.11)]); add('nose', new THREE.TubeGeometry(arm, 24, 0.013, 14), black); }); }

// Schutzblech vorn: Haube über dem Rad, dazu die Flanken zum Gabelholm aus dem Bild
{ const B = new Buf(), FA = V(0.705, 0.2999), n = 60, r = 25; for (let i = 0; i <= n; i++) { const u = i / n, a = lerp(0.98, 2.62, u), R = 0.327 - 0.006 * (1 - sm(0, 0.16, u)) - 0.01 * sm(0.75, 1, u); for (let j = 0; j < r; j++) { const q = j / (r - 1) * 2 - 1, w = lerp(0.056, 0.082, sm(-0.05, 0.3, u)); const d = 0.05 * Math.pow(w / 0.078, 2) * Math.pow(Math.abs(q), 2.6); B.v(V(FA.x + Math.cos(a) * (R - d), FA.y + Math.sin(a) * (R - d), q * w), V(0, 1, 0), [0, 0]); } } for (let i = 0; i < n; i++) for (let j = 0; j < r - 1; j++) { const a = i * r + j; B.i.push(a, a + 1, a + r, a + 1, a + r + 1, a + r); } add('fender', B.geo(true), gloss);
  both('fender', s => shell([[888, 266], [935, 263], [952, 264], [929, 286], [933, 310], [939, 330], [937, 350], [926, 352], [913, 322], [900, 296]], () => 0.082, { s, lip: 0.006 }), plastic);
  both('fender', s => shell([[833, 284], [850, 262], [866, 268], [880, 300], [884, 322], [876, 328], [868, 322], [853, 296], [838, 292]], () => 0.082, { s, lip: 0.006 }), plastic); }

// Endschalldämpfer (rechts): ovaler Titantopf mit Endkappe und Auslass, Achse aus dem Bild; darunter der schwarze Vorschalldämpfer
{ const A = V(PX(388), PY(334), 0.205), E = V(PX(470), PY(394), 0.178), ax = E.clone().sub(A), L = ax.length(), d = ax.clone().normalize(), n = V(-d.y, d.x, 0), zz = d.clone().cross(n).normalize();
  const ti = solid(0xc4bdb2, 0.36, 0.85, { envMapIntensity: 1.1, emissive: 0x1c1a17 }), ti2 = solid(0xd2cdc6, 0.27, 0.9, { emissive: 0x141312 }), ring = (pts, mat, sq = 1) => { const B = new Buf(), m = 56; pts.forEach(([t, r, tilt = 0]) => { for (let j = 0; j <= m; j++) { const a = j / m * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), R = r; const P = A.clone().addScaledVector(d, t * L + tilt * c * R).addScaledVector(n, c * R).addScaledVector(zz, q * R * 0.74 * sq); B.v(P, V(0, 0, 1), [0, 0]); } }); const r = m + 1; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * r + j; B.i.push(a, a + 1, a + r, a + 1, a + r + 1, a + r); } add('muffler', B.geo(true), mat); };
  ring([[0.21, 0.0665], [0.6, 0.0665], [0.95, 0.065], [1.06, 0.048], [1.09, 0.0]], ti);
  ring([[0.195, 0.0672], [0.212, 0.0672]], solid(0x4a4642, 0.5, 0.7));
  ring([[0.012, 0.0], [0.012, 0.05], [0.0, 0.058], [-0.012, 0.0615], [-0.004, 0.0655], [0.02, 0.0668], [0.195, 0.0668]], ti2);
  const o = n.clone().multiplyScalar(0.012); A.add(o); ring([[0.03, 0.034], [-0.13, 0.0325], [-0.142, 0.0315], [-0.142, 0.0285], [-0.12, 0.027], [0.0, 0.026]], ti2, 1.25); ring([[-0.04, 0.0275], [-0.04, 0.0]], core, 1.25); A.sub(o);
  both('muffler', s => shell([[403, 431], [404, 425], [425, 410], [442, 402], [464, 386], [495, 383], [511, 380], [526, 396], [560, 421], [576, 428], [586, 433], [597, 446], [575, 447], [500, 443.5], [420, 443], [408, 440]], (x, y) => (s > 0 ? 0.225 : 0.13) * (1 - 0.3 * sm(405, 445, y)) * lerp(0.75, 1, sm(400, 440, x)) * lerp(1, 0.7, sm(540, 597, x)), { s, lip: 0.2 }), plastic); }

// Innenseite der Seitenverkleidung: schwarze Fläche von der Vorderkante zum Kühler
both('sideR', s => { const E = [[921, 201], [900, 208], [880, 220], [865, 235], [850, 246], [830, 268], [812, 288], [798, 308], [787, 331], [781, 352], [778, 380], [777, 420], [777, 453]], B = new Buf(), m = 8;
  E.forEach(([x, y]) => { const z = cowl(x, y); for (let j = 0; j <= m; j++) { const t = j / m; B.v(V(PX(x) - 0.004 - 0.16 * t * sm(200, 260, y), PY(y), s * lerp(z - 0.002, Math.max(0.05, z - 0.075), Math.pow(t, 0.6))), V(1, 0, 0), [0, 0]); } });
  const r = m + 1; for (let i = 0; i < E.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * r + j; B.i.push(a, a + 1, a + r, a + 1, a + r + 1, a + r); } return B.geo(true); }, solid(0x151618, 0.6, 0.1));

// ---------- Räder: sieben geschwungene Speichen, Zierlinie am Felgenrand, Reifen mit Profilrillen ----------
const AF = V(0.705, 0.2999), AR = V(-0.705, 0.3109), TAU = Math.PI * 2;
const rimM = solid(0x17181a, 0.34, 0.35, { clearcoat: 0.6, clearcoatRoughness: 0.15 }), pin = solid(0xb4b6b9, 0.3, 0.7), hubM = solid(0x1d1e20, 0.45, 0.4);
const spin = (P, mat, c, id, n = 96) => { const m = add(id, new THREE.LatheGeometry(P.map(a => new THREE.Vector2(...a)), n), mat); m.rotation.x = Math.PI / 2; m.position.copy(c); return m; };
function tyre(id, c, R, w, rows) {
  const W = 1024, H = 512, k = document.createElement('canvas'); k.width = W; k.height = H; const g = k.getContext('2d');
  g.fillStyle = '#39393a'; g.fillRect(0, 0, W, H); g.fillStyle = '#424243'; g.fillRect(0, 0, W, 96); g.fillRect(0, H - 96, W, 96);
  g.fillStyle = '#2b2b2c'; [92, H - 96, 24, H - 28].forEach(y => g.fillRect(0, y, W, 4));
  g.strokeStyle = '#121213'; g.lineCap = 'round';
  for (let i = -1; i <= rows; i++) for (const s of [1, -1]) { const x = (i + (s > 0 ? 0 : 0.5)) * W / rows, y = v => H / 2 - s * v; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y(8)); g.bezierCurveTo(x + 60, y(50), x + 120, y(90), x + 230, y(152)); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(x + 95, y(40)); g.bezierCurveTo(x + 130, y(80), x + 190, y(110), x + 280, y(138)); g.stroke(); }
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(4, 1); t.anisotropy = 8;
  const P = [], r0 = 0.214, hw = w / 2, n = 40; for (let i = 0; i <= n; i++) { const a = (i / n * 2 - 1), q = Math.abs(a), z = Math.sign(a) * (q < 0.62 ? hw * Math.sin(q / 0.62 * Math.PI / 2) : lerp(hw, hw * 0.76, Math.pow((q - 0.62) / 0.38, 1.6))), r = q < 0.62 ? R - (hw * (w > 0.15 ? 0.62 : 0.72)) * (1 - Math.cos(q / 0.62 * Math.PI / 2)) : lerp(R - hw * (w > 0.15 ? 0.62 : 0.72), r0, (q - 0.62) / 0.38); P.push([r, z]); }
  spin(P, solid(0xffffff, 0.78, 0, { map: t, envMapIntensity: 0.6, emissive: 0x0b0b0c }), c, id, 128);
}
function wheel(id, c, hw, a0, sp) {
  spin([[0.196, -hw + 0.012], [0.206, -hw], [0.217, -hw - 0.005], [0.219, -hw - 0.01], [0.211, -hw - 0.012], [0.2, -hw - 0.002], [0.189, -hw + 0.022], [0.183, -hw * 0.4], [0.183, hw * 0.4], [0.189, hw - 0.022], [0.2, hw + 0.002], [0.211, hw + 0.012], [0.219, hw + 0.01], [0.217, hw + 0.005], [0.206, hw], [0.196, hw - 0.012], [0.196, -hw + 0.012]], rimM, c, id);
  [1, -1].forEach(s => { const t = add(id, new THREE.TorusGeometry(0.2105, 0.0011, 8, 128), pin); t.position.set(c.x, c.y, s * (hw + 0.0125)); const u = add(id, new THREE.TorusGeometry(0.2015, 0.0007, 8, 128), pin); u.position.set(c.x, c.y, s * (hw + 0.0045)); });
  spin([[0.018, -hw * 0.8], [0.038, -hw * 0.8], [0.046, -hw * 0.5], [0.048, 0], [0.046, hw * 0.5], [0.038, hw * 0.8], [0.018, hw * 0.8]], hubM, c, id, 40);
  for (let i = 0; i < 7; i++) {   // Speiche: an der Nabe breit, in der Mitte schlank, am Felgenrand ausgestellt
    const a = a0 + i / 7 * TAU, sh = new THREE.Shape(), L = [], Rr = [], N = 18;
    for (let j = 0; j <= N; j++) { const q = j / N, r = lerp(0.036, 0.187, q), th = -0.16 * sp * q, h = lerp(0.0125, 0.0058, sm(0, 0.55, q)) + 0.017 * Math.pow(sm(0.72, 1, q), 2), u = [Math.cos(th), Math.sin(th)]; L.push([u[0] * r - u[1] * h, u[1] * r + u[0] * h]); Rr.push([u[0] * r + u[1] * h, u[1] * r - u[0] * h]); }
    [...L, ...Rr.reverse()].forEach((p, j) => sh[j ? 'lineTo' : 'moveTo'](...p));
    const d = 0.026, g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.0032, bevelSegments: 3 }); g.translate(0, 0, -d / 2); const m = add(id, g, rimM); m.position.copy(c); m.rotation.z = a;
  }
  const v = add(id, new THREE.CylinderGeometry(0.0028, 0.0028, 0.03, 10), pin); v.position.set(c.x - 0.03, c.y - 0.17, 0.004); v.rotation.z = 0.15;
}
tyre('tireF', AF, 0.2999, 0.12, 3); tyre('tireR', AR, 0.3109, 0.19, 3);
wheel('rimF', AF, 0.044, 0.94, 1); wheel('rimR', AR, 0.076, 1.62, 1);
// Bremsscheiben: sauberer Bildausschnitt, rundum gespiegelt fortgesetzt
function brake(id, c, z, s, r0, r1, [px, py], k, mid, half, reps) {
  const g = new THREE.RingGeometry(r0, r1, 180, 6), p = g.attributes.position, u = [], b = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y); let a = Math.atan2(y, x); const seg = Math.PI / reps, q = ((a - mid) % (2 * seg) + 2 * seg) % (2 * seg), f = q < seg ? q : 2 * seg - q; a = mid - half + f / seg * 2 * half; u.push(...uvOf(px + Math.cos(a) * r * k, py - Math.sin(a) * r * k * 0.97)); b.push(0, 0, 0); }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('uvB', new THREE.Float32BufferAttribute(b, 3)); const m = add(id, g, photoMat({ clearcoat: 0, roughness: 0.35, metalness: 0.35, envMapIntensity: 0.9, glow: 0.35 })); m.position.set(c.x, c.y, z + s * 0.0024);
  const e = add(id, new THREE.CylinderGeometry(r1, r1, 0.0044, 128, 1, true), solid(0x9a9c9e, 0.35, 0.85)); e.rotation.x = Math.PI / 2; e.position.set(c.x, c.y, z);
  const n = add(id, new THREE.RingGeometry(r0, r1, 96), solid(0x8e9092, 0.4, 0.7)); n.position.set(c.x, c.y, z - s * 0.0024);
}
[1, -1].forEach(s => brake(s > 0 ? 'discFR' : 'discFL', AF, s * 0.081, s, 0.034, 0.155, [922.5, 382.5], 466, -Math.PI / 2, 0.72, 4));
brake('discR', AR, 0.098, 1, 0.05, 0.119, [230, 373.5], 491, 3.72, 0.7, 4);

// ---------- Gabelholme, Bremssättel ----------
{ const at = (y, z) => V(0.705 - (PY(y) - ANCH.FA.y) * Math.tan(ANCH.RAKE), PY(y), z), dir = at(100, 0).sub(at(300, 0)).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir);
  const tube = (id, ya, yb, r, z, mat, photo) => { const A = at(ya, z), E = at(yb, z), g = new THREE.CylinderGeometry(r, r, A.distanceTo(E), 32, 12); const m = add(id, g, mat); m.quaternion.copy(q); m.position.copy(A).lerp(E, 0.5);
    if (photo) { m.updateMatrix(); const p = g.attributes.position, u = []; const v = V(0, 0); for (let i = 0; i < p.count; i++) { v.set(p.getX(i) * 0.8, p.getY(i), 0).applyMatrix4(m.matrix); u.push(...uvOf(922 + (v.x - 0.705) * 491, 520.5 - v.y * 466)); } g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('uvB', new THREE.Float32BufferAttribute(new Float32Array(p.count * 3), 3)); } };
  [1, -1].forEach(s => { const id = s > 0 ? 'forkR' : 'forkL', z = s * 0.105, cap = forkCap(); cap.position.copy(at(99, z)); cap.rotation.z = ANCH.RAKE; bake(id, cap);
    tube(id, 99, 262, 0.0265, z, black); tube(id, 256, 279, 0.0285, z, gloss); tube(id, 262, 340, 0.0205, z, solid(0xd6d8da, 0.16, 0.95)); tube(id, 334, 376, 0.0265, z, black); tube(id, 331, 337, 0.0275, z, gloss);
    const h = add(id, new THREE.CylinderGeometry(0.03, 0.03, 0.05, 40), black); h.rotation.x = Math.PI / 2; h.position.set(AF.x, AF.y, z); const n = add(id, new THREE.CylinderGeometry(0.0135, 0.0135, 0.054, 24), pin); n.rotation.x = Math.PI / 2; n.position.set(AF.x, AF.y, z);
    const cal = s > 0 ? 'calFR' : 'calFL';
    add(cal, shell(soft([[834, 387], [840, 361], [843, 347], [852, 331], [872, 331], [884, 339], [885, 349], [880, 356], [880, 380], [874, 396], [862, 400], [843, 396]], 1), (x, y) => 0.112 + 0.02 * Math.sin(Math.PI * clamp((x - 832) / 54)), { s, lip: 0.075, cell: 5 }), plastic);
    add(cal, shell([[876, 352], [893, 350], [905, 356], [912, 372], [908, 385], [890, 390], [874, 398], [878, 380], [894, 372], [890, 362], [878, 366]], () => 0.108, { s, lip: 0.02 }), plastic); });
  add('calR', shell(soft([[213, 312], [221, 305], [246, 302], [257, 312], [260, 327], [249, 336], [224, 339], [214, 328]], 1), (x, y) => 0.118 + 0.012 * Math.sin(Math.PI * clamp((x - 213) / 47)), { s: 1, lip: 0.055, cell: 5 }), plastic); }

// ---------- Cockpit: Innenverkleidung, Instrument, Bremsflüssigkeitsbehälter, Hebel ----------
{ const B = new Buf(), E = [[806, 41], [825, 50], [850, 58], [870, 68], [878, 80], [876, 93], [870, 104], [862, 120], [846, 128], [815, 128]], m = 16;   // schließt die Kanzel nach hinten
  E.forEach(([x, y], i) => { const z = cowl(x, y) - 0.004; for (let j = 0; j <= m; j++) { const t = j / m * 2 - 1, dp = 0.055 * (1 - t * t) * sm(0, 3, i); B.v(V(PX(x) + dp, PY(y), t * z), V(-1, 0, 0), [0, 0]); } });
  const r = m + 1; for (let i = 0; i < E.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * r + j; B.i.push(a, a + 1, a + r, a + 1, a + r + 1, a + r); } add('dash', B.geo(true), solid(0x131416, 0.65, 0.05));
  const c = V(PX(858), PY(84)), kl = cluster(), ig = ignition(); kl.position.copy(c).add(V(-0.022, 0.004)); kl.rotation.z = -0.62; bake('dash', kl);
  ig.position.set(0.705 - 0.655 * Math.sin(ANCH.RAKE) + 0.057 * Math.cos(ANCH.RAKE), ANCH.FA.y + 0.655 * Math.cos(ANCH.RAKE) + 0.057 * Math.sin(ANCH.RAKE), 0); ig.rotation.z = ANCH.RAKE; bake('dash', ig);
  bake('mcf', masterCyl()); }

// Kühlernetz hinter der Gabel
{ const k = document.createElement('canvas'); k.width = k.height = 256; const g = k.getContext('2d'); g.fillStyle = '#0d0e10'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 16) { g.fillStyle = '#2b2d31'; g.fillRect(0, y, 256, 6); g.fillStyle = '#1b1d20'; for (let x = 0; x < 256; x += 8) g.fillRect(x, y + 7, 3, 8); }
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 4); t.anisotropy = 8;
  const B = new Buf(); for (let i = 0; i <= 12; i++) for (let j = 0; j <= 16; j++) { const v = i / 12, q = j / 8 - 1; B.v(V(0.375 - 0.075 * v - 0.04 * q * q, 0.36 + 0.37 * v, q * lerp(0.15, 0.17, sm(0, 0.5, v)) * lerp(1, 0.75, sm(0.6, 1, v))), V(1, 0, 0), [j / 16, v]); }
  for (let i = 0; i < 12; i++) for (let j = 0; j < 16; j++) { const a = i * 17 + j; B.i.push(a, a + 17, a + 1, a + 1, a + 17, a + 18); } add('rad', B.geo(true), solid(0xffffff, 0.6, 0.2, { map: t })); }

// dunkler Kern: schließt den Durchblick zwischen den Schalen
{ const sh = [[430, 235], [470, 175], [560, 175], [740, 112], [800, 130], [790, 230], [745, 440], [600, 442], [520, 400], [470, 330]]; { const m = add('case', new THREE.PlaneGeometry(0.2, 0.42), core, { cast: false }); m.rotation.y = -Math.PI / 2; m.position.set(PX(452), 0.62, 0); } both('case', s => shell(sh, () => 0.085, { s, oy: 0, lip: 0 }), core); }
export const REPLACE = ['tank', 'seat', 'tail', 'nose', 'sideL', 'sideR', 'belly', 'fender', 'muffler', 'tireF', 'tireR', 'rimF', 'rimR', 'discFL', 'discFR', 'discR'];   // ersetzen das bisherige Teil auch in der Einzelansicht
export const KEEP = ['axleF', 'spacerF', 'ytop', 'ybot', 'bars', 'axleR', 'sprocket', 'chain', 'stand'];
