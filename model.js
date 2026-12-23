// Schematisches 3D-Modell der CBR1000RR (SC59). Einheiten: Meter. x = Fahrtrichtung, y = oben, z = rechts.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { DETAIL, tire, rim, disc, place, fixWinding } from './detail.js';
import './fein.js';
import { T as TQ } from './data.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
import { ANCH, SPECS, liftBelow, lowestY } from "./geo.js";
const { RAKE, CYL } = ANCH;   // aus SPECS berechnet (geo.js)
const U = ANCH.U.clone();          // Gabelachse nach oben
const NB = ANCH.NB.clone();        // senkrecht dazu, nach hinten
const FA = ANCH.FA.clone(), RA = ANCH.RA.clone(), PIV = ANCH.PIV.clone();
const fk = (t, off = 0, z = 0) => FA.clone().addScaledVector(U, t).addScaledVector(NB, off).setZ(z);

const std = (c, m, r, extra = {}) => new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r, ...extra });
export const MAT = {
  red: std(0xc4122f, 0.25, 0.32), white: std(0xeeeeec, 0.1, 0.35), black: std(0x1a1c1f, 0.3, 0.55),
  matt: std(0x26282c, 0.2, 0.8), alu: std(0xa7adb4, 0.9, 0.3), gun: std(0x5c6269, 0.85, 0.38),
  steel: std(0xd3d6da, 1, 0.22), rubber: std(0x141414, 0, 0.92), gold: std(0xc8a04a, 0.95, 0.28),
  eng: std(0x2e3135, 0.7, 0.45), cover: std(0x3a3e44, 0.85, 0.3), ti: std(0x8d9299, 0.95, 0.28),
  chain: std(0x7a7d82, 0.9, 0.35), rad: std(0x202224, 0.5, 0.7), wheel: std(0x3b4048, 0.75, 0.32), spring: std(0xd8202c, 0.3, 0.4),
  glass: new THREE.MeshPhysicalMaterial({ color: 0x8fa3b0, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.35, transmission: 0.2 }),
  lamp: std(0xffffff, 0, 0.1, { emissive: 0xdde8ff, emissiveIntensity: 0.9 }),
  tail: std(0xff2030, 0, 0.3, { emissive: 0xff1020, emissiveIntensity: 0.8 }),
  copper: std(0xb87333, 0.9, 0.35), batt: std(0x2b2f36, 0.1, 0.7), blue: std(0x1f6fd1, 0.2, 0.5)
};

// ---------- Geometrie-Helfer ----------
function mk(geo, mat, pos, rot, scl) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.copy(pos);
  if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
  if (scl) m.scale.set(scl[0], scl[1], scl[2]);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
const box = (w, h, d, mat, pos, rot, r) => mk(new RoundedBoxGeometry(w, h, d, 3, r ?? Math.min(w, h, d) * 0.25), mat, pos, rot);
const cyl = (r1, r2, h, mat, pos, rot, seg = 24) => mk(new THREE.CylinderGeometry(r1, r2, h, seg), mat, pos, rot);
const zcyl = (r, h, mat, pos, seg = 32) => cyl(r, r, h, mat, pos, [Math.PI / 2, 0, 0], seg);
function between(a, b, r, mat, seg = 16, r2) {
  const d = b.clone().sub(a), m = mk(new THREE.CylinderGeometry(r2 ?? r, r, d.length(), seg), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return m;
}
const tube = (pts, r, mat, closed = false, seg = 64) =>
  mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'catmullrom', 0.5), seg, r, 10, closed), mat);
function beam(pts, w, h, mat) {
  const s = new THREE.Shape(); s.moveTo(-h / 2, -w / 2); s.lineTo(h / 2, -w / 2); s.lineTo(h / 2, w / 2); s.lineTo(-h / 2, w / 2); s.closePath();
  return mk(new THREE.ExtrudeGeometry(s, { steps: 48, bevelEnabled: false, extrudePath: new THREE.CatmullRomCurve3(pts) }), mat);
}
function profile(pts, depth, mat, z, bevel = 0.006) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 24 });
  g.translate(0, 0, -depth / 2);
  return mk(g, mat, V(0, 0, z));
}
const ell = (c, s, mat, seg = 40, opts) => {
  const g = opts ? new THREE.SphereGeometry(1, seg, seg / 2, ...opts) : new THREE.SphereGeometry(1, seg, seg / 2);
  return mk(g, mat, c, null, s);
};
function discOld(R, r, holes, mat, c, z, th = 0.005) {
  const s = new THREE.Shape(); s.absarc(0, 0, R, 0, Math.PI * 2, false);
  const h = new THREE.Path(); h.absarc(0, 0, r, 0, Math.PI * 2, true); s.holes.push(h);
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < holes; i++) {
    const a = (i + ring * 0.5) / holes * Math.PI * 2, rr = r + (R - r) * (0.35 + ring * 0.3);
    const p = new THREE.Path(); p.absarc(Math.cos(a) * rr, Math.sin(a) * rr, 0.0035, 0, Math.PI * 2, true); s.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false, curveSegments: 48 }); g.translate(0, 0, -th / 2);
  return mk(g, mat, V(c.x, c.y, z));
}
function sprocket(teeth, R, mat, c, z, th = 0.006) {
  const s = new THREE.Shape(), n = teeth * 2;
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, rr = i % 2 ? R - 0.007 : R; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(rr, 0); }
  const h = new THREE.Path(); h.absarc(0, 0, R * 0.32, 0, Math.PI * 2, true); s.holes.push(h);
  if (R > 0.06) for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, p = new THREE.Path(); p.absarc(Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62, R * 0.17, 0, Math.PI * 2, true); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }); g.translate(0, 0, -th / 2);
  return mk(g, mat, V(c.x, c.y, z));
}
function tireOld(c, rimR, R, w, mat) {
  const h = R - rimR, a = h * 0.55, b = w / 2, cx = rimR + h * 0.45, pts = [];
  for (let i = 0; i <= 40; i++) { const t = -2.25 + 4.5 * i / 40; pts.push(new THREE.Vector2(cx + a * Math.cos(t), b * Math.sin(t))); }
  const g = new THREE.LatheGeometry(pts, 72);
  return mk(g, mat, c, [Math.PI / 2, 0, 0]);
}
function rimOld(g, c, w, spokes = 6) {
  [-1, 1].forEach(s => g.add(mk(new THREE.TorusGeometry(0.214, 0.007, 10, 72), MAT.wheel, V(c.x, c.y, s * w / 2))));
  g.add(mk(new THREE.CylinderGeometry(0.207, 0.207, w, 72, 1, true), MAT.wheel, V(c.x, c.y), [Math.PI / 2, 0, 0]));
  g.add(zcyl(0.048, w * 0.9, MAT.wheel, V(c.x, c.y)));
  for (let i = 0; i < spokes; i++) {
    const a = i / spokes * Math.PI * 2, tw = (i % 2 ? 0.12 : -0.12);
    const p1 = V(c.x + Math.cos(a) * 0.045, c.y + Math.sin(a) * 0.045), p2 = V(c.x + Math.cos(a + tw) * 0.205, c.y + Math.sin(a + tw) * 0.205);
    const m = between(p1, p2, 0.011, MAT.wheel, 8); m.scale.set(1.6, 1, 0.9); g.add(m);
  }
}
const ring = (c, r, z, n) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, z]; });

// ---------- Baugruppen & Teile ----------
export const ASM = [
  { id: 'vr', n: 'Vorderrad', sec: '14', ex: [0.6, 0, 0], d: 'Gussrad 17″ mit Radialreifen, Steckachse und zwei schwimmend gelagerten Bremsscheiben.' },
  { id: 'fork', n: 'Gabel & Lenkung', sec: '14', ex: [0.4, 0.35, 0], d: 'Upside-down-Teleskopgabel (Federweg 110 mm), Gabelbrücken, Lenkerstummel und elektronischer Lenkungsdämpfer HESD.' },
  { id: 'bf', n: 'Bremse vorn', sec: '16', ex: [0.7, 0.15, 0], d: 'Hydraulische Zweischeibenbremse mit Radialsätteln, Kombi-ABS (C-ABS). Bremsflüssigkeit DOT 4.' },
  { id: 'hr', n: 'Hinterrad', sec: '15', ex: [-0.6, 0, 0], d: 'Gussrad 17″, Reifen 190/50, Kettenrad 42 Zähne, Steckachse mit U-Mutter.' },
  { id: 'hs', n: 'Schwinge & Federbein', sec: '15', ex: [-0.3, -0.12, 0], d: 'Aluminium-Schwinge mit Unit-Pro-Link-Umlenkung, Federweg 138 mm, Antriebskette 525.' },
  { id: 'bh', n: 'Bremse hinten', sec: '16', ex: [-0.45, -0.1, 0.35], d: 'Hydraulische Einscheibenbremse, Fußbremspedal rechts, ABS-geregelt.' },
  { id: 'eng', n: 'Motor', sec: '8–13', ex: [0, -0.08, 0], d: 'Flüssigkeitsgekühlter Reihenvierzylinder, 999 cm³, DOHC 16V, Zylinderbank 27,6° nach vorn geneigt, 6-Gang-Getriebe.' },
  { id: 'exh', n: 'Abgasanlage', sec: '3', ex: [0.05, -0.12, 0.6], d: '4-in-2-in-1-Krümmer mit Lambdasonde, kurzer Schalldämpfer rechts unter dem Motor mit Abgassteuerventil (EGCA).' },
  { id: 'cool', n: 'Kühlsystem', sec: '7', ex: [0.4, 0.05, 0], d: 'Gebogener Kühler mit zwei Lüftern, Wasserpumpe links am Motor, Thermostat.' },
  { id: 'fuel', n: 'Kraftstoff & Ansaugung', sec: '6', ex: [0, 0.6, 0], d: 'Tank 17,7 l mit Pumpe, Luftfilterkasten, Drosselklappengehäuse 46 mm mit primären und sekundären Einspritzventilen (PGM-FI).' },
  { id: 'frame', n: 'Rahmen', sec: '3', ex: [0, 0.32, 0], d: 'Aluminium-Brückenrahmen (Diamond), angeschraubtes Rahmenheck, Fußrastenanlage, Seitenständer.' },
  { id: 'body', n: 'Verkleidung & Sitz', sec: '3', ex: [0, 0.18, 0], d: 'Frontverkleidung mit Scheibe und Scheinwerfern, Seiten- und Unterverkleidung, Sitzbank und Heck.' },
  { id: 'el', n: 'Elektrik & Instrumente', sec: '17–21', ex: [0, 0.4, -0.45], d: 'Batterie, Kombiinstrument, Zündschloss mit Wegfahrsperre HISS, ABS-Modulatoren, Beleuchtung.' }
];
export const PARTS = [];
const asmGroups = {};
function P(a, id, n, build, info = {}) {
  const g = new THREE.Group(); g.name = id; (DETAIL[id] || build)(g);
  if (info.f && info.f.length) {
    const c = new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3());
    info.f.forEach(([tid, x, y, z]) => {
      const row = TQ.find(r => r[0] === tid), d = Math.min(14, Math.max(4, parseFloat(row && row[4]) || 6)), p = new THREE.Vector3(x, y, z), v = p.clone().sub(c);
      const ax = ['x', 'y', 'z'].reduce((a, k) => Math.abs(v[k]) > Math.abs(v[a]) ? k : a, 'x'), dir = new THREE.Vector3(); dir[ax] = Math.sign(v[ax]) || 1;
      if (row && /Zündkerze|Ölfilter|sonde|Patrone|Sensor\b|Schalter\b|Reifen/.test(row[2])) return;
      // auf die Bauteiloberfläche setzen: erst entlang der Hauptrichtung, sonst nächste Fläche in 6 Richtungen; ohne Fläche keine Schraube
      g.updateMatrixWorld(true); const targets = []; g.traverse(o => { if (o.isMesh) targets.push(o); }); const rc = new THREE.Raycaster();
      rc.set(p.clone().addScaledVector(dir, 0.08), dir.clone().negate()); rc.far = 0.16; let h = rc.intersectObjects(targets, false)[0]; if (h) h.rd = dir.clone().negate();
      if (!h) { let best = null; [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].forEach(a => { rc.set(p, new THREE.Vector3(...a)); rc.far = 0.06; const q = rc.intersectObjects(targets, false)[0]; if (q && (!best || q.distance < best.distance)) { best = q; q.rd = new THREE.Vector3(...a); } }); h = best; }
      if (!h) return;
      const nrm = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : dir.clone(); if (nrm.dot(h.rd) > 0) nrm.negate();
      place(g, /U-Mutter|mutter/i.test(row ? row[2] : '') ? 'nut' : 'hex', d, h.point, nrm);
    });
  }
  fixWinding(g);   // nach innen zeigende Flächen umdrehen
  PARTS.push({ id, a, n, g, ex: info.ex || [0, 0, 0], d: info.d || '', s: info.s || [], t: info.t || [], notes: info.notes || [], f: info.f || [] });
  asmGroups[a].add(g);
}

export function buildBike(scene) {
  const root = new THREE.Group(); scene.add(root);
  ASM.forEach(a => { const g = new THREE.Group(); g.name = a.id; asmGroups[a.id] = g; a.g = g; root.add(g); });

  // ===== Vorderrad =====
  P('vr', 'tireF', 'Reifen vorn', g => g.add(tire(FA, ANCH.rimR, ANCH.RF, SPECS.tireF.width / 1000, MAT.rubber)), {
    ex: [0, 0, -0.62], d: 'Schlauchloser Radialreifen vorn.',
    s: [['Größe', '120/70ZR17 M/C (58W)'], ['Bridgestone', 'BT015F RADIAL F'], ['Dunlop', 'Qualifier PTK'], ['Luftdruck kalt – nur Fahrer', '250 kPa (2,50 kgf/cm²)'], ['Luftdruck kalt – mit Sozius', '250 kPa (2,50 kgf/cm²)'], ['Mindest-Profiltiefe', '–', '1,5 mm']],
    notes: ['Wartungsplan: Räder/Reifen alle 12.000 km bzw. 12 Monate prüfen (Seite 4-38).'] });
  P('vr', 'rimF', 'Felge & Nabe vorn', g => rim(g, FA, 0.09), {
    d: 'Aluminium-Gussrad 17″ mit Radlagern beidseitig.',
    s: [['Felgenschlag radial', '–', '2,0 mm'], ['Felgenschlag axial', '–', '2,0 mm'], ['Radausgleichsgewicht', '–', 'max. 60 g']] });
  P('vr', 'axleF', 'Vorderachse', g => { g.add(zcyl(0.011, 0.25, MAT.steel, FA)); g.add(zcyl(0.017, 0.012, MAT.steel, V(FA.x, FA.y, 0.13))); }, {
    ex: [0, 0, 0.55], d: 'Steckachse, in den Achshaltern der Gabelholme geklemmt.', t: ['v3', 'v4'],
    s: [['Achsschlag', '–', '0,2 mm']], f: [['v3', FA.x, FA.y, 0.14], ['v4', FA.x - 0.02, FA.y - 0.035, 0.105], ['v4', FA.x - 0.02, FA.y - 0.035, -0.105]],
    });
  P('vr', 'spacerF', 'Distanzbuchsen & Radlager vorn', g => [-1, 1].forEach(s => g.add(zcyl(0.02, 0.03, MAT.alu, V(FA.x, FA.y, s * 0.06)))), {
    ex: [0, 0.18, 0.28], d: 'Seitliche Distanzbuchsen mit Staubdichtungen.', notes: ['Staubdichtlippen am Vorderrad fetten (Schmierstellen-Tabelle Rahmen, Seite 1-19).'] });

  // ===== Gabel & Lenkung =====
  [-1, 1].forEach(s => {
    P('fork', s < 0 ? 'forkL' : 'forkR', s < 0 ? 'Gabelholm links' : 'Gabelholm rechts', g => {
      g.add(between(fk(-0.02, 0, s * 0.105), fk(0.30, 0, s * 0.105), 0.022, MAT.gold, 20));
      g.add(between(fk(0.25, 0, s * 0.105), fk(0.665, 0, s * 0.105), 0.029, MAT.black, 20));
      g.add(box(0.07, 0.07, 0.05, MAT.black, fk(0.0, 0.005, s * 0.105), [0, 0, RAKE]));
      g.add(cyl(0.022, 0.022, 0.012, MAT.gold, fk(0.672, 0, s * 0.105), [0, 0, RAKE]));
    }, {
      ex: [0, 0.05, s * 0.3], d: 'Upside-down-Gabelholm mit Patronendämpfung; Vorspannung, Zug- und Druckstufe einstellbar.',
      t: ['v5', 'v6', 'v13', 'v16'],
      s: [['Feder, ungespannte Länge', '234,0 mm', '229,3 mm'], ['Rohrschlag', '–', '0,20 mm'], ['Gabelöl', 'Honda ULTRA CUSHION OIL SS-47 (10W) o. gleichw.'], ['Ölstand', '93 mm'], ['Ölmenge', '517 ± 2,5 cm³'], ['Vorspannung Grundeinstellung', '6 Umdrehungen von Minimum'], ['Zugstufe Grundeinstellung', '2 ¼ Umdrehungen von ganz hart'], ['Druckstufe Grundeinstellung', '2 Umdrehungen von ganz hart']],
      f: [['v6', ...fk(0.68, 0, s * 0.105).toArray()], ['v5', ...fk(-0.03, 0.01, s * 0.105).toArray()]]
    });
  });
  P('fork', 'ytop', 'Obere Gabelbrücke', g => {
    g.add(box(0.07, 0.022, 0.29, MAT.alu, fk(0.64, 0.015), [0, 0, RAKE]));
    g.add(cyl(0.02, 0.02, 0.012, MAT.steel, fk(0.655, ANCH.offset), [0, 0, RAKE]));
  }, {
    ex: [-0.06, 0.2, 0], d: 'Obere Gabelbrücke mit Klemmschrauben und Steuerkopfschaftmutter.', t: ['v8', 'v12', 'v10', 'v11'],
    f: [['v12', ...fk(0.665, ANCH.offset).toArray()], ['v8', ...fk(0.64, -0.03, 0.15).toArray()], ['v8', ...fk(0.64, -0.03, -0.15).toArray()]],
    notes: ['Steuerkopfschaft-Einstellmutter und Sicherungsmutter: Verfahren und Werte siehe Seite 14-40.'] });
  P('fork', 'ybot', 'Untere Gabelbrücke & Steuerkopflager', g => {
    g.add(box(0.08, 0.035, 0.29, MAT.alu, fk(0.52, 0.02), [0, 0, RAKE]));
    g.add(between(fk(0.5, ANCH.offset), fk(0.65, ANCH.offset), 0.013, MAT.steel, 12));
  }, {
    ex: [0.05, -0.08, 0], d: 'Untere Gabelbrücke mit Steuerkopfschaft und Kegelrollenlagern.', t: ['v9'],
    s: [['Steuerkopflager-Vorspannung', '12–17 N (1,2–1,7 kgf)'], ['Lenkkopfwinkel', '23° 18′'], ['Nachlauf', '96,3 mm']],
    f: [['v9', ...fk(0.52, -0.03, 0.15).toArray()], ['v9', ...fk(0.52, -0.03, -0.15).toArray()]],
    notes: ['Gleitfläche des Steuerkopflagers, Staubdichtlippen und Gewinde der Einstellmutter schmieren (Schmierstellen-Tabelle Rahmen, Seite 1-19).', 'Wartungsplan: Steuerkopflager bei 1.000 km, dann alle 12.000 km prüfen (Seite 4-39).'] });
  P('fork', 'bars', 'Lenkerstummel & Griffe', g => {
    [-1, 1].forEach(s => {
      const a = fk(0.6, 0, s * 0.105), b = V(a.x - 0.07, a.y - 0.02, s * 0.33);
      g.add(between(a, b, 0.011, MAT.alu, 12));
      g.add(between(V(a.x - 0.05, a.y - 0.015, s * 0.22), b, 0.017, MAT.rubber, 16));
      g.add(cyl(0.017, 0.017, 0.025, MAT.alu, V(b.x, b.y, s * 0.345), [Math.PI / 2, 0, 0]));
      g.add(box(0.03, 0.035, 0.05, MAT.black, V(a.x - 0.04, a.y + 0.0, s * 0.19)));
      g.add(between(V(a.x - 0.0, a.y - 0.005, s * 0.2), V(a.x + 0.05, a.y - 0.035, s * 0.31), 0.006, MAT.alu, 8));
    });
  }, {
    ex: [0, 0.15, 0], d: 'Lenkerstummel unterhalb der oberen Gabelbrücke, Gasgriff rechts, Kupplungshebel links.', t: ['v7', 'v1', 'e7', 'f14', 'e8'],
    s: [['Gasgriffspiel', '2–5 mm'], ['Kupplungshebelspiel', '10–20 mm']],
    f: [['v1', ...fk(0.6, 0.07, ANCH.barEndZ + 0.015).toArray()], ['v1', ...fk(0.6, 0.07, -ANCH.barEndZ - 0.015).toArray()], ['v7', ...fk(0.6, 0.0, 0.14).toArray()], ['v7', ...fk(0.6, 0.0, -0.14).toArray()]],
    notes: ['Gleitfläche des Gasgriffs und Gelenkschraube des Kupplungshebels fetten (Schmierstellen-Tabelle Rahmen, Seite 1-19).'] });
  P('fork', 'hesd', 'Lenkungsdämpfer HESD', g => {
    g.add(box(0.07, 0.035, 0.09, MAT.gun, fk(0.67, -0.05)));
    g.add(between(fk(0.67, -0.05, 0.03), fk(0.6, -0.13, 0.03), 0.005, MAT.steel, 8));
  }, {
    ex: [0.15, 0.2, 0], d: 'Honda Electronic Steering Damper: geschwindigkeitsabhängige hydraulische Lenkungsdämpfung.', t: ['v14', 'v15', 'v18'],
    s: [['HESD-Linearmagnetventil-Widerstand (20 °C)', '10–15 Ω']], f: [['v14', ...fk(0.67, -0.05, 0.05).toArray()], ['v18', ...fk(0.6, -0.13, 0.03).toArray()]] });

  // ===== Bremse vorn =====
  [-1, 1].forEach(s => {
    P('bf', s < 0 ? 'discFL' : 'discFR', s < 0 ? 'Bremsscheibe vorn links' : 'Bremsscheibe vorn rechts', g => {
      g.add(disc(0.16, 0.118, 18, MAT.steel, FA, s * 0.082)); g.add(disc(0.118, 0.06, 0, MAT.gun, FA, s * 0.082, 0.004));
    }, {
      ex: [0, 0, s * 0.24], d: 'Schwimmend gelagerte Bremsscheibe Ø 320 mm.', t: ['v2'],
      s: [['Bremsscheibenstärke', '4,4–4,6 mm', '3,5 mm'], ['Bremsscheibenschlag', '–', '0,30 mm']], f: ring(FA, 0.09, s * 0.09, 6).map(p => ['v2', ...p]),
      notes: ['Bremsscheibenschrauben sind ALOC-Schrauben: nach dem Lösen immer durch neue ersetzen.'] });
    const ph = 2.45, cp = V(FA.x + Math.cos(ph) * 0.137, FA.y + Math.sin(ph) * 0.137);
    P('bf', s < 0 ? 'calFL' : 'calFR', s < 0 ? 'Bremssattel vorn links' : 'Bremssattel vorn rechts', g => {
      g.add(box(0.045, 0.125, 0.052, MAT.gold, V(cp.x, cp.y, s * 0.085), [0, 0, ph]));
      g.add(box(0.02, 0.09, 0.02, MAT.black, V(cp.x + Math.cos(ph) * 0.03, cp.y + Math.sin(ph) * 0.03, s * 0.105), [0, 0, ph]));
    }, {
      ex: [-0.12, 0.08, s * 0.42], d: 'Radial verschraubter Vierkolben-Bremssattel (Kolben A/B).', t: ['b6', 'b10', 'b15', 'b12'],
      s: [['Bremssattelzylinder ID A', '32,080–32,130 mm', '32,130 mm'], ['Bremssattelzylinder ID B', '30,280–30,330 mm', '30,330 mm'], ['Bremssattelkolben AD A', '31,967–32,000 mm', '31,967 mm'], ['Bremssattelkolben AD B', '30,167–30,200 mm', '30,167 mm']],
      f: [['b6', cp.x + 0.04, cp.y + 0.045, s * 0.115], ['b6', cp.x - 0.035, cp.y - 0.05, s * 0.115], ['b15', cp.x - 0.02, cp.y + 0.03, s * 0.06]],
      notes: ['Halteschrauben des Bremssattels sind ALOC-Schrauben: nicht wieder verwenden.', 'Wartungsplan: Bremsbelagverschleiß alle 6.000 km prüfen (Seite 4-28).'] });
  });
  P('bf', 'mcf', 'Hauptbremszylinder vorn', g => {
    const a = fk(0.6, 0, 0.17);
    g.add(box(0.07, 0.03, 0.035, MAT.black, V(a.x - 0.03, a.y + 0.005, 0.17), [0, 0.2, 0]));
    g.add(cyl(0.018, 0.018, 0.04, MAT.glass, V(a.x - 0.02, a.y + 0.06, 0.18)));
    g.add(between(V(a.x - 0.01, a.y - 0.0, 0.19), V(a.x + 0.05, a.y - 0.03, 0.31), 0.006, MAT.alu, 8));
  }, {
    ex: [0.05, 0.18, 0.25], d: 'Radialpumpe am rechten Lenkerstummel mit separatem Ausgleichsbehälter.', t: ['b5', 'b1', 'b2', 'b3', 'b4', 'b7'],
    s: [['Bremsflüssigkeit', 'DOT 4'], ['Hauptbremszylinder ID', '17,460–17,503 mm', '17,503 mm'], ['Hauptbremszylinderkolben AD', '17,321–17,367 mm', '17,321 mm']],
    f: [['b5', fk(0.6).x - 0.03, fk(0.6).y - 0.02, 0.17]],
    notes: ['Wartungsplan: Bremsflüssigkeit alle 6.000 km prüfen, alle 2 Jahre bzw. 18.000 km wechseln (Seite 4-27).'] });
  P('bf', 'lines', 'Bremsleitungen & ABS-Sensor vorn', g => {
    const m = fk(0.6, 0.02, 0.17);
    g.add(tube([m, fk(0.55, -0.08, 0.05), fk(0.42, -0.06, 0.0), fk(0.3, -0.05, 0.08), fk(0.15, -0.05, 0.11)], 0.004, MAT.black));
    g.add(tube([fk(0.42, -0.06, 0.0), fk(0.3, -0.05, -0.08), fk(0.15, -0.05, -0.11)], 0.004, MAT.black));
    g.add(zcyl(0.01, 0.03, MAT.blue, V(FA.x + 0.06, FA.y - 0.08, -0.1)));
  }, {
    ex: [0.12, 0.05, 0], d: 'Bremsschläuche mit 3-Wege-Anschluss; Raddrehzahlsensor für das ABS.', t: ['b12', 'b13', 'b14', 'v17'],
    notes: ['Hohlschrauben immer mit neuen Dichtscheiben montieren.', 'ABS-Fehlercodes 66/67: Raddrehzahlsensor hinten/vorn – Signalfehler (Fehlersuche, Abschnitt 23).'] });

  // ===== Hinterrad =====
  P('hr', 'tireR', 'Reifen hinten', g => g.add(tire(RA, ANCH.rimR, ANCH.RR, SPECS.tireR.width / 1000, MAT.rubber)), {
    ex: [0, 0, 0.72], d: 'Schlauchloser Radialreifen hinten.',
    s: [['Größe', '190/50ZR17 M/C (73W)'], ['Bridgestone', 'BT015R RADIAL F'], ['Dunlop', 'Qualifier NK'], ['Luftdruck kalt – nur Fahrer', '290 kPa (2,90 kgf/cm²)'], ['Luftdruck kalt – mit Sozius', '290 kPa (2,90 kgf/cm²)'], ['Mindest-Profiltiefe', '–', '2,0 mm']] });
  P('hr', 'rimR', 'Felge & Nabe hinten', g => rim(g, RA, 0.15), {
    d: 'Aluminium-Gussrad 17″ mit Kettenradträger und Ruckdämpfer.',
    s: [['Felgenschlag radial', '–', '2,0 mm'], ['Felgenschlag axial', '–', '2,0 mm'], ['Radausgleichsgewicht', '–', 'max. 60 g']],
    notes: ['O-Ring am Hinterrad und Staubdichtlippen fetten (Schmierstellen-Tabelle Rahmen).'] });
  P('hr', 'axleR', 'Hinterachse', g => { g.add(zcyl(0.012, 0.3, MAT.steel, RA)); g.add(zcyl(0.02, 0.014, MAT.steel, V(RA.x, RA.y, -0.155), 6)); }, {
    ex: [0, 0, -0.62], d: 'Steckachse mit Kettenspannern in der Schwinge.', t: ['h3'], s: [['Achsschlag', '–', '0,2 mm']],
    f: [['h3', RA.x, RA.y, -0.165]], notes: ['Hinterachsmutter ist eine U-Mutter (selbstsichernd) – bei Beschädigung erneuern.', 'Achsoberfläche mit Mehrzweckfett schmieren.'] });
  P('hr', 'sprocket', 'Kettenrad', g => { g.add(sprocket(42, 0.108, MAT.alu, RA, -0.105)); }, {
    ex: [0, 0, -0.34], d: 'Kettenrad mit 42 Zähnen, auf Kettenradträger verschraubt.', t: ['h2'],
    s: [['Zähnezahl', '42'], ['Endübersetzung', '2,625 (42/16)']], f: ring(RA, 0.055, -0.11, 6).map(p => ['h2', ...p]) });

  // ===== Schwinge & Federbein =====
  P('hs', 'swing', 'Schwinge', g => {
    g.add(beam([V(PIV.x, PIV.y, -0.12), V(-0.43, 0.39, -0.125), V(RA.x + 0.02, RA.y, -0.125)], 0.03, 0.075, MAT.alu));
    g.add(beam([V(PIV.x, PIV.y, 0.12), V(-0.40, 0.46, 0.13), V(RA.x + 0.02, RA.y, 0.125)], 0.03, 0.08, MAT.alu));
    g.add(between(V(PIV.x - 0.06, PIV.y + 0.0, -0.12), V(PIV.x - 0.06, PIV.y + 0.0, 0.12), 0.025, MAT.alu));
    g.add(zcyl(0.018, 0.3, MAT.steel, PIV));
    g.add(beam([V(-0.18, 0.47, -0.135), V(-0.40, 0.42, -0.14), V(-0.55, 0.37, -0.14)], 0.006, 0.02, MAT.black));
  }, {
    ex: [0, -0.05, 0], d: 'Aluminium-Schwinge, gelagert im Rahmen; rechts geschwungener Arm. Laut Teilekatalog (Schwinge, F__2300): Schwingenachse (7) mit U-Mutter 22 mm (20) und Scheibe 23×37 (22), Nadellager 32×42 (24/26) und Kugellager 6905 (23), Staubdichtungen (27/28/29), Kettengleitstück (11), Kettengehäuse (3), Kettenspanner mit Schrauben 8×50 (17) und Kontermuttern 8 mm (21).', t: ['h8', 'h5', 'h6', 'h7'],
    s: [['Achsfederweg hinten', '138 mm']], f: [['h8', PIV.x, PIV.y, 0.16], ['h7', -0.40, 0.43, -0.15]],
    notes: ['Schwingenlager und Staubdichtungslippen mit Mehrzweckfett fetten.', 'Kettengleitschutz: Schrauben sind ALOC – nicht wieder verwenden. Wartung alle 12.000 km (Seite 4-27).'] });
  P('hs', 'shock', 'Federbein', g => {
    const a = V(-0.27, 0.33), b = V(-0.21, 0.62);
    g.add(between(a, b, 0.022, MAT.black, 20));
    const pts = []; for (let i = 0; i <= 140; i++) { const t = i / 140, an = t * Math.PI * 2 * 9; pts.push(V(a.x + (b.x - a.x) * (0.2 + 0.6 * t) + Math.cos(an) * 0.033, a.y + (b.y - a.y) * (0.2 + 0.6 * t), Math.sin(an) * 0.033)); }
    g.add(tube(pts, 0.006, MAT.spring, false, 400));
    g.add(cyl(0.035, 0.035, 0.03, MAT.gold, V(-0.215, 0.58)));
    g.add(box(0.04, 0.05, 0.03, MAT.gold, V(-0.18, 0.58, 0.05)));
  }, {
    ex: [0.05, 0.3, 0.28], d: 'Zentralfederbein mit Ausgleichsbehälter; Federvorspannung, Zug- und Druckstufe einstellbar.', t: ['h4'],
    s: [['Federvorspannung Standard', 'Position 4'], ['Zugstufe Grundeinstellung', '2 Umdrehungen von ganz hart'], ['Druckstufe Grundeinstellung', '2 Umdrehungen von ganz hart']],
    f: [['h4', -0.21, 0.62, 0.04], ['h4', -0.27, 0.33, 0.04]],
    notes: ['Nadellager und Staubdichtungslippen im Stoßdämpfer mit Mehrzweckfett fetten.', 'Wartungsplan: Aufhängung alle 12.000 km prüfen (Seite 4-34).'] });
  P('hs', 'link', 'Umlenkhebel & Anlenkstrebe', g => {
    g.add(box(0.1, 0.035, 0.06, MAT.alu, V(-0.27, 0.31), [0, 0, 0.3]));
    [-1, 1].forEach(s => g.add(between(V(-0.23, 0.30, s * 0.035), V(-0.12, 0.33, s * 0.035), 0.009, MAT.alu, 10)));
  }, {
    ex: [0, -0.2, 0], d: 'Unit-Pro-Link-Hebelsystem zwischen Schwinge und Federbein.', t: ['h5', 'h9'],
    f: [['h9', -0.12, 0.33, 0.05], ['h5', -0.30, 0.31, 0.05]], notes: ['Nadellager in der Anlenkstrebe mit Mehrzweckfett schmieren.'] });
  const C1 = V(-0.105, 0.37), C2 = RA, r1 = 0.0407, r2 = 0.1063;
  P('hs', 'chain', 'Antriebskette', g => {
    const d = C2.clone().sub(C1), L = d.length(), ph = Math.atan2(d.y, d.x), al = Math.acos((r1 - r2) / L), pts = [];
    const arc = (c, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push(V(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, -0.11)); } };
    arc(C1, r1 + 0.004, ph + al, ph + Math.PI * 2 - al, 14); arc(C2, r2 + 0.004, ph - al, ph + al, 30);
    g.add(tube(pts, 0.006, MAT.chain, true, 300));
  }, {
    ex: [0, 0, -0.4], d: 'Endlose O-/X-Ring-Kette.', t: ['h6'],
    s: [['Kette DID', 'DID50VA11-116YB'], ['Kette RK', 'RK50HFOZ6-116LJFZ'], ['Kettendurchhang', '25–35 mm']],
    notes: ['Wartungsplan: alle 1.000 km prüfen und schmieren (Seite 4-22).'] });
  P('hs', 'pinion', 'Antriebsritzel', g => g.add(sprocket(16, 0.0407, MAT.steel, C1, -0.11)), {
    ex: [0, 0, -0.26], d: 'Ritzel mit 16 Zähnen auf der Getriebe-Abtriebswelle.', t: ['m1'], s: [['Zähnezahl', '16']], f: [['m1', C1.x, C1.y, -0.12]] });
  P('hs', 'scov', 'Ritzelabdeckung', g => g.add(zcyl(0.05, 0.01, MAT.black, V(C1.x, C1.y, -0.13), 32)), {
    ex: [0, -0.04, -0.4], d: 'Abdeckung vor dem Antriebsritzel links am Motor. Sie muss ab, bevor Ritzel, Lichtmaschinenstecker und Wasserpumpe zugänglich sind.', t: ['m1'] });

  // ===== Bremse hinten =====
  P('bh', 'discR', 'Bremsscheibe hinten', g => { g.add(disc(0.11, 0.075, 12, MAT.steel, RA, 0.088, 0.005)); g.add(disc(0.075, 0.03, 0, MAT.gun, RA, 0.088, 0.004)); }, {
    ex: [0, 0, 0.25], d: 'Feste Bremsscheibe Ø 220 mm rechts am Hinterrad.', t: ['h1'],
    s: [['Bremsscheibenstärke', '4,8–5,2 mm', '4,0 mm'], ['Bremsscheibenschlag', '–', '0,30 mm']], f: ring(RA, 0.055, 0.095, 4).map(p => ['h1', ...p]),
    notes: ['Bremsscheibenschrauben hinten: ALOC – nicht wieder verwenden.'] });
  const rc = V(RA.x + 0.039, RA.y + 0.1017);
  P('bh', 'calR', 'Bremssattel hinten', g => { g.add(box(0.075, 0.05, 0.05, MAT.black, V(rc.x, rc.y, 0.09), [0, 0, -0.5])); }, {
    ex: [0, -0.12, 0.35], d: 'Einkolben-Schwimmsattel über der Hinterachse, mit Halter auf der Achse geführt.', t: ['b11', 'b16', 'b12', 'b17', 'b18'],
    s: [['Bremssattelzylinder ID', '30,230–30,280 mm', '30,280 mm'], ['Bremssattelkolben AD', '30,082–30,115 mm', '30,082 mm']],
    f: [['b11', rc.x, rc.y, 0.12], ['b16', RA.x - 0.0452, RA.y + 0.1043, 0.12]] });
  P('bh', 'mcr', 'Hauptbremszylinder & Fußbremshebel', g => {
    g.add(cyl(0.012, 0.012, 0.08, MAT.black, V(-0.2, 0.32, 0.15), [0, 0, 0.3]));
    g.add(cyl(0.015, 0.015, 0.04, MAT.glass, V(-0.24, 0.5, 0.13)));
    g.add(between(V(-0.2, 0.36, 0.18), V(-0.07, 0.33, 0.2), 0.006, MAT.alu, 8));
    g.add(tube([V(-0.2, 0.3, 0.15), V(-0.35, 0.28, 0.14), V(-0.55, 0.28, 0.12), V(rc.x, rc.y + 0.02, 0.1)], 0.004, MAT.black));
  }, {
    ex: [0.05, -0.12, 0.3], d: 'Hauptbremszylinder an der rechten Fußrastenplatte, Ausgleichsbehälter dahinter.', t: ['b8', 'b9'],
    s: [['Bremsflüssigkeit', 'DOT 4'], ['Hauptbremszylinder ID', '14,000–14,043 mm', '14,043 mm'], ['Hauptbremszylinderkolben AD', '13,957–13,984 mm', '13,957 mm']],
    f: [['b9', -0.2, 0.36, 0.17]], notes: ['Verbindungsstift Bremspedal–Hauptbremszylinder und Fußbremshebelachse fetten.'] });

  // ===== Motor =====
  const crank = ANCH.crank.clone(), cyU = V(Math.sin(CYL), Math.cos(CYL)), cy = t => crank.clone().addScaledVector(cyU, t);
  P('eng', 'case', 'Kurbelgehäuse & Getriebe', g => {
    g.add(box(0.36, 0.24, 0.32, MAT.eng, V(-0.01, 0.35), null, 0.05));
    g.add(box(0.18, 0.12, 0.3, MAT.eng, V(-0.08, 0.5), null, 0.04));
  }, {
    d: 'Horizontal geteiltes Kurbelgehäuse mit Kurbelwelle, Ausgleichswelle und 6-Gang-Klauengetriebe.',
    t: ['g3', 'g4', 'g5', 'g6', 'g1', 'g2', 'p1', 'p2', 'p3', 'e3'],
    s: [['Bohrung × Hub', '76,0 × 55,1 mm'], ['Hubraum', '999 cm³'], ['Verdichtung', '12,3 : 1'], ['Zündfolge', '1-2-4-3'], ['Motorgewicht trocken', '62,5 kg'], ['Primärübersetzung', '1,717 (79/46)'], ['Gänge 1–6', '2,285 / 1,777 / 1,500 / 1,333 / 1,214 / 1,137']],
    f: [['g6', -0.01, 0.3, 0.165], ['g3', 0.12, 0.42, -0.165], ['g3', -0.12, 0.42, -0.165]],
    notes: ['Hauptlagerschrauben und Pleuellagerdeckelschrauben werden drehmoment- und drehwinkelgesteuert angezogen (Seiten 12-23, 13-8).', 'Kurbelgehäusepassfläche: Three Bond 1207B o. gleichwertig.'] });
  P('eng', 'block', 'Zylinderblock & Kolben', g => g.add(box(0.11, 0.14, 0.33, MAT.eng, cy(0.13), [0, 0, -CYL], 0.02)), {
    ex: [0.06, 0.12, 0], d: 'Zylinderblock mit vier Zylindern, Kolben und Pleuel.', t: ['z12'],
    s: [['Bohrung', '76,0 mm'], ['Kompression', '1.196 kPa (12,2 kgf/cm²) bei 210 min⁻¹'], ['Neigung Zylinderbank', '27,6° nach vorn']] });
  P('eng', 'head', 'Zylinderkopf & Nockenwellen', g => {
    g.add(box(0.13, 0.1, 0.34, MAT.cover, cy(0.245), [0, 0, -CYL], 0.02));
  }, {
    ex: [0.13, 0.26, 0], d: 'Vierventil-Zylinderkopf mit zwei obenliegenden, kettengetriebenen Nockenwellen (DOHC).',
    t: ['z1', 'z2', 'z5', 'z6', 'z7', 'z8', 'z9', 'z10', 'f5', 'f2'],
    s: [['Ventilspiel EIN', '0,16 ± 0,03 mm'], ['Ventilspiel AUS', '0,30 ± 0,03 mm'], ['Einlass öffnet / schließt', '21° vor OT / 43° nach UT'], ['Auslass öffnet / schließt', '41° vor UT / 14° nach OT'], ['Leerlaufdrehzahl', '1.200 ± 100 min⁻¹']],
    f: [['z1', ...cy(0.21).setZ(0.17).toArray()]],
    notes: ['Zylinderkopfmuttern: Reihenfolge und Wert siehe Seite 9-29. Gewinde und Sitzflächen schmieren (Schmierstellen-Tabelle Motor).', 'Wartungsplan: Ventilspiel alle 24.000 km prüfen (Seite 4-12).'] });
  P('eng', 'vcover', 'Zylinderkopfdeckel', g => {
    g.add(box(0.11, 0.04, 0.32, MAT.cover, cy(0.315), [0, 0, -CYL], 0.015));
    [-0.09, 0.09].forEach(z => g.add(box(0.05, 0.02, 0.05, MAT.black, cy(0.34).setZ(z), [0, 0, -CYL])));
  }, {
    ex: [0.2, 0.42, 0], d: 'Ventildeckel mit PAIR-Membranventilen (Sekundärluftsystem).', t: ['z3', 'z4', 'z11'],
    f: [['z3', ...cy(0.32).setZ(0.16).toArray()], ['z3', ...cy(0.32).setZ(-0.16).toArray()], ['z4', ...cy(0.35).setZ(0.09).toArray()]],
    notes: ['PAIR-Steuermagnetventil-Widerstand (20 °C): 23–27 Ω.'] });
  P('eng', 'plugs', 'Zündkerzen & Zündspulen', g => {
    [-0.12, -0.04, 0.04, 0.12].forEach(z => { g.add(cyl(0.012, 0.012, 0.07, MAT.black, cy(0.36).setZ(z), [0, 0, -CYL])); });
  }, {
    ex: [0.25, 0.62, 0], d: 'Iridium-Zündkerzen mit Stabzündspulen.', t: ['w1'],
    s: [['NGK', 'IMR9E-9HES'], ['DENSO', 'VUH27ES'], ['Elektrodenabstand', '0,80–0,90 mm'], ['Zündzeitpunkt (F-Markierung)', '3,3° vor OT bei Leerlauf'], ['CKP-Sensor-Spitzenspannung', 'min. 0,7 V']],
    f: [-0.12, -0.04, 0.04, 0.12].map(z => ['w1', ...cy(0.4).setZ(z).toArray()]),
    notes: ['Wartungsplan: alle 24.000 km prüfen, alle 48.000 km ersetzen (Seite 4-10).'] });
  P('eng', 'clutch', 'Kupplung & Kupplungsdeckel', g => { g.add(zcyl(0.095, 0.04, MAT.cover, V(-0.09, 0.38, 0.175), 48)); g.add(zcyl(0.04, 0.01, MAT.alu, V(-0.09, 0.38, 0.2))); }, {
    ex: [0, 0, 0.38], d: 'Mehrscheiben-Nasskupplung mit Anti-Hopping (Rückfluss-Drehmomentbegrenzer), seilzugbetätigt.', t: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'w2'],
    s: [['Kupplungshebelspiel', '10–20 mm'], ['Betätigung', 'Seilzug'], ['Kupplungsart', 'Mehrscheiben-Nasskupplung']],
    notes: ['Kupplungsnaben-Sicherungsmutter: Gewinde und Sitzfläche ölen, nach dem Anziehen verstemmen.', 'Rechter Kurbelgehäusedeckel: Dichtmittel nach Tabelle Schmier- und Dichtstellen.'] });
  P('eng', 'alt', 'Lichtmaschine & Deckel', g => { g.add(zcyl(0.08, 0.04, MAT.cover, V(0.0, 0.4, -0.175), 48)); }, {
    ex: [0, 0, -0.38], d: 'Dreiphasen-Drehstrom-Lichtmaschine links auf der Kurbelwelle.', t: ['l1', 'l2'],
    s: [['Leistung', '0,399 kW bei 5.000 min⁻¹'], ['Ladespulenwiderstand (20 °C)', '0,1–1,0 Ω']], f: [['l2', 0.095, 0.4152, -0.2]],
    notes: ['Passfläche des Lichtmaschinendeckels: Dichtmittel, Auftragsbreite 6,5 ± 1 mm.'] });
  P('eng', 'sump', 'Ölwanne & Ölfilter', g => {
    g.add(box(0.24, 0.07, 0.24, MAT.cover, V(0.02, 0.2), null, 0.02));
    g.add(cyl(0.035, 0.035, 0.07, MAT.black, V(0.17, 0.27), [0, 0, -1.0]));
  }, {
    ex: [0.05, -0.18, 0], d: 'Nasssumpf mit Ölwanne, Ölfilterpatrone vorn, Trochoiden-Ölpumpe.', t: ['w3', 'w4', 'w5', 's1', 's2', 's3', 's4', 'e1', 'e2'],
    s: [['Ölmenge nach Entleeren', '2,8 l'], ['Ölmenge nach Filterwechsel', '3,0 l'], ['Ölmenge nach Zerlegen', '3,7 l'], ['Empfohlenes Öl', 'Honda 4-Takt-Motorradöl, API SG o. höher, SAE 10W-30, JASO T903 MA'], ['Öldruck am EOP-Schalter', '590 kPa bei 6.000 min⁻¹ (80 °C)'], ['Ölpumpe Spitzenspiel', '0,15 mm', '0,20 mm'], ['Ölpumpe Gehäusespiel', '0,15–0,21 mm', '0,35 mm'], ['Ölpumpe Axialspiel', '0,04–0,09 mm', '0,17 mm']],
    f: [['w4', -0.02, 0.165, 0.0], ['w3', 0.2, 0.25, 0.0]],
    notes: ['Wartungsplan: Öl und Filter bei 1.000 km, dann alle 12.000 km bzw. 12 Monate wechseln (Seite 4-17).', 'Nicht verwenden: Öle mit „energiesparend“-Kennzeichnung im runden API-Aufkleber.'] });
  P('eng', 'starter', 'Anlasser', g => g.add(cyl(0.028, 0.028, 0.11, MAT.alu, V(-0.06, 0.6, -0.05), [Math.PI / 2, 0, 0])), {
    ex: [-0.08, 0.3, -0.2], d: 'Elektrischer Anlassermotor hinter dem Zylinderblock.', t: ['a1', 'a2', 'a3'],
    s: [['Bürstenlänge', '12,0 mm', '6,5 mm']], notes: ['Anlassermotor-Einstellschrauben: ALOC – nicht wieder verwenden.'] });

  // ===== Abgasanlage =====
  P('exh', 'headers', 'Krümmer', g => {
    [-0.12, -0.04, 0.04, 0.12].forEach((z, i) => {
      const st = cy(0.24).add(V(0.065, -0.03)).setZ(z);
      g.add(tube([st, V(st.x + 0.08, st.y - 0.06, z * 1.05), V(0.32, 0.36, z * 0.9), V(0.27, 0.2, z * 0.6), V(0.12, 0.13, z * 0.35 + 0.02), V(-0.05, 0.13, 0.05)], 0.019, MAT.ti));
    });
    g.add(tube([V(-0.05, 0.13, 0.05), V(-0.13, 0.16, 0.09), V(-0.2, 0.21, 0.12)], 0.032, MAT.ti));
    g.add(cyl(0.01, 0.01, 0.04, MAT.steel, V(0.0, 0.17, 0.06)));
  }, {
    ex: [0.12, -0.05, 0], d: 'Edelstahl-Krümmeranlage 4-in-2-in-1 mit Lambdasonde.', t: ['r10', 'r16', 'f7'],
    f: [-0.12, -0.04, 0.04, 0.12].map(z => ['r10', ...cy(0.24).add(V(0.085, -0.04)).setZ(z).toArray()]).concat([['f7', 0.0, 0.18, 0.07]]),
    notes: ['Auspuff-Flansch-Stehbolzen: Einbau siehe Seite 3-30.', 'Neue Auspuffdichtungen verwenden.'] });
  P('exh', 'muffler', 'Schalldämpfer & EGCA', g => {
    const m = cyl(0.065, 0.075, 0.34, MAT.ti, V(-0.36, 0.27, 0.15), [0, 0, Math.PI / 2 + 0.18], 6); m.scale.set(1, 1, 0.85); g.add(m);
    g.add(cyl(0.035, 0.035, 0.03, MAT.black, V(-0.545, 0.305, 0.15), [0, 0, Math.PI / 2 + 0.18]));
    g.add(box(0.12, 0.03, 0.01, MAT.black, V(-0.33, 0.33, 0.215)));
  }, {
    ex: [-0.15, 0, 0.15], d: 'Kurzer Schalldämpfer unter dem Motor rechts mit Abgassteuerventil, über Seilzug vom EGCA-Stellmotor betätigt.', t: ['r23', 'r19', 'r20', 'w7'],
    f: [['r23', -0.2, 0.22, 0.15], ['r19', -0.33, 0.33, 0.22]], notes: ['Wartungsplan: EGCA-Kabelzug alle 24.000 km prüfen (Seite 4-31).'] });

  // ===== Kühlsystem =====
  P('cool', 'rad', 'Kühler', g => {
    g.add(box(0.045, 0.32, 0.42, MAT.rad, V(0.355, 0.57), [0, 0, 0.22], 0.008));
    g.add(box(0.05, 0.33, 0.02, MAT.alu, V(0.355, 0.57, 0.215), [0, 0, 0.22], 0.005));
    g.add(box(0.05, 0.33, 0.02, MAT.alu, V(0.355, 0.57, -0.215), [0, 0, 0.22], 0.005));
    g.add(tube([V(0.33, 0.72, 0.15), V(0.25, 0.72, 0.15), V(0.2, 0.62, 0.12)], 0.012, MAT.black));
  }, {
    ex: [0.15, 0.05, 0], d: 'Gebogener Aluminium-Kühler mit Kühlerdeckel und Ausgleichsbehälter.', t: [],
    s: [['Kühlmittelmenge Kühler und Motor', '3,0 l'], ['Ausgleichsbehälter', '0,34 l'], ['Ansprechdruck Kühlerdeckel', '108–137 kPa (1,1–1,4 kgf/cm²)'], ['Frostschutzmittel', 'Ethylenglykol mit Korrosionshemmer'], ['Mischungsverhältnis', '1 : 1 mit destilliertem Wasser']],
    notes: ['Wartungsplan: Kühlmittel alle 12.000 km prüfen, alle 2 Jahre bzw. 36.000 km wechseln (Seite 4-20).'] });
  P('cool', 'fans', 'Kühlerlüfter', g => [-0.1, 0.1].forEach(z => g.add(cyl(0.075, 0.075, 0.035, MAT.black, V(0.315, 0.57, z), [0, 0, Math.PI / 2 + 0.22], 24))), {
    ex: [0.02, 0.0, 0], d: 'Zwei Elektrolüfter hinter dem Kühler.', t: ['k4', 'k5', 'k6', 'k7', 'k8'],
    f: [['k4', 0.30, 0.66, 0.1], ['k4', 0.30, 0.66, -0.1]] });
  P('cool', 'pump', 'Wasserpumpe & Thermostat', g => {
    g.add(zcyl(0.04, 0.04, MAT.cover, V(0.08, 0.28, -0.17), 32));
    g.add(tube([V(0.08, 0.28, -0.19), V(0.2, 0.3, -0.2), V(0.33, 0.42, -0.16)], 0.012, MAT.black));
    g.add(cyl(0.025, 0.025, 0.03, MAT.cover, V(-0.02, 0.62, 0.0), [0, 0, 0.3]));
  }, {
    ex: [0, -0.05, -0.32], d: 'Kreiselpumpe links am Motor, Thermostat im Kühlmittelkreislauf am Zylinderkopf.', t: ['k1', 'k2', 'k3', 'k9'],
    s: [['Thermostat beginnt zu öffnen', '80–84 °C'], ['Thermostat voll geöffnet', '95 °C'], ['Ventilhub', 'min. 8 mm']],
    f: [['k2', 0.092, 0.243, -0.2], ['k1', 0.044, 0.292, -0.2]] });

  // ===== Kraftstoff & Ansaugung =====
  P('fuel', 'tank', 'Kraftstofftank', g => {
    g.add(ell(V(0.19, 0.85), [0.21, 0.085, 0.16], MAT.red));
    g.add(cyl(0.04, 0.04, 0.012, MAT.alu, V(0.24, 0.932)));
  }, {
    ex: [0, 0.28, 0], d: 'Stahltank mit innenliegender Kraftstoffpumpe.', t: ['f8', 'f12', 'f6'],
    s: [['Tankinhalt', '17,7 l'], ['Kraftstoffdruck bei Leerlauf', '343 kPa (3,5 kgf/cm²)'], ['Pumpendurchsatz (12 V)', '167 cm³ minimum / 10 s']],
    f: [['f12', 0.24, 0.942, 0.03], ['f8', 0.42, 0.84, 0.08]], notes: ['Wartungsplan: Kraftstoffleitung alle 12.000 km prüfen (Seite 4-5).'] });
  P('fuel', 'airbox', 'Luftfiltergehäuse-Unterteil & Ansaugtrichter', g => g.add(box(0.26, 0.11, 0.27, MAT.black, V(0.17, 0.74), [0, 0, -0.1], 0.03)), {
    ex: [0, 0.1, 0], d: 'Unterteil des Luftfiltergehäuses mit vier Ansaugtrichtern über den Drosselklappen; Ansaugluft kommt über die Ram-Air-Kanäle von vorn.', t: ['f13', 'w6', 'f9', 'r5', 'r6', 'r17', 'r18'],
    s: [['Luftfilter', 'Papierfiltereinsatz'], ['IAT-Sensor-Widerstand (20 °C)', '1–4 kΩ']],
    notes: ['Wartungsplan: Luftfilter alle 18.000 km ersetzen, bei Staub öfter (Seite 4-8).'] });
  P('fuel', 'tb', 'Drosselklappengehäuse & Einspritzung', g => {
    [-0.12, -0.04, 0.04, 0.12].forEach(z => g.add(cyl(0.025, 0.025, 0.08, MAT.alu, V(0.08, 0.66, z), [0, 0, 0.7])));
    g.add(between(V(0.1, 0.7, -0.15), V(0.1, 0.7, 0.15), 0.006, MAT.steel, 8));
  }, {
    ex: [-0.06, 0.06, 0], d: 'PGM-FI mit primären (Drosselklappe) und sekundären (Airbox) Einspritzventilen.', t: ['f3', 'f4', 'f10', 'f11', 'f1'],
    s: [['Identifikationsnummer', 'GQ23A'], ['Drosselbohrung', '46 mm'], ['Leerlaufdrehzahl', '1.200 ± 100 min⁻¹'], ['Einspritzventil-Widerstand (20 °C)', '11–13 Ω (primär und sekundär)'], ['IDC-Magnetventil-Widerstand', '28–32 Ω']],
    notes: ['Wartungsplan: Gasbetätigung alle 12.000 km prüfen (Seite 4-8).'] });
  P('fuel', 'abtop', 'Luftfiltergehäuse-Oberteil', g => {}, {
    ex: [0, 0.4, 0], d: 'Deckel des Luftfiltergehäuses mit IAT-Sensor; mit 14 Schrauben am Unterteil befestigt. Trägt die sekundären Einspritzventile.', t: ['f13', 'f9'],
    s: [['IAT-Sensor-Widerstand (20 °C)', '1–4 kΩ']],
    notes: ['Schrauben über Kreuz mit nur 0,8 N·m anziehen – Kunststoffgewinde.'] });
  P('fuel', 'afilter', 'Luftfiltereinsatz', g => {}, {
    ex: [0, 0.24, 0], d: 'Viskose-Papierfiltereinsatz mit Stützgitter, liegt zwischen Unter- und Oberteil des Luftfiltergehäuses.',
    s: [['Ausführung', 'Viskose-Papierfilter (nicht reinigen)'], ['Austausch', 'alle 18.000 km, bei Staub oder Nässe öfter']],
    notes: ['Ausbau: Tank anheben, Luftfiltergehäuse-Oberteil abnehmen (14 Schrauben, 0,8 N·m), Einsatz entnehmen (Seite 4-8).'] });
  P('fuel', 'inj2', 'Sekundäre Einspritzventile & Verteiler', g => {}, {
    ex: [0, 0.55, 0], d: 'Vier sekundäre Einspritzventile im Luftfiltergehäuse-Oberteil, gespeist über den Sekundärverteiler; aktiv bei hoher Last und Drehzahl.',
    s: [['Einspritzventil-Widerstand (20 °C)', '11–13 Ω'], ['Systemdruck', '343 kPa (3,5 kgf/cm²)']],
    notes: ['Beim Ausbau neue O-Ringe und Dichtkappen verwenden (Seite 6-77).', 'Vor dem Lösen der Kraftstoffleitung den Kraftstoffdruck abbauen.'] });
  P('fuel', 'ramair', 'Ansaugluftkanäle (Ram-Air)', g => {}, {
    ex: [0.3, 0.12, 0], d: 'Zwei Luftkanäle vom Einlass unter den Scheinwerfern links und rechts am Lenkkopf vorbei zum Luftfiltergehäuse.',
    notes: ['Beim Einbau die Kanäle fest mit dem Luftfiltergehäuse verbinden (Seite 6-74).', 'Ansaugluftkanalsteuerung (IACV-Klappe) siehe Seite 6-103.'] });

  // ===== Rahmen =====
  P('frame', 'frameMain', 'Hauptrahmen', g => {
    [-1, 1].forEach(s => {
      g.add(beam([fk(0.555, 0.06, s * 0.05), V(0.33, 0.76, s * 0.15), V(0.1, 0.70, s * 0.165), V(-0.1, 0.63, s * 0.16), V(-0.16, 0.5, s * 0.15), V(-0.16, 0.34, s * 0.14)], 0.03, 0.1, MAT.gun));
      g.add(beam([fk(0.52, 0.06, s * 0.05), V(0.33, 0.6, s * 0.12), V(0.2, 0.52, s * 0.13)], 0.025, 0.05, MAT.gun));
    });
    g.add(between(fk(0.47, 0.045), fk(0.66, 0.045), 0.032, MAT.gun, 24));
    g.add(between(V(-0.12, 0.63, -0.16), V(-0.12, 0.63, 0.16), 0.018, MAT.gun));
  }, {
    d: 'Aluminium-Brückenrahmen (Diamond); der Motor ist mittragendes Element.', t: ['m2', 'm3', 'm4', 'm5', 'm6'],
    s: [['Rahmentyp', 'Diamond'], ['Radstand', '1.410 mm'], ['Lenkkopfwinkel', '23° 18′'], ['Nachlauf', '96,3 mm']],
    f: [['m2', 0.2, 0.52, 0.14], ['m5', -0.15, 0.55, 0.16], ['m6', -0.15, 0.32, 0.16], ['m3', -0.15, 0.55, -0.17]],
    notes: ['Motorbefestigung: Reihenfolge einhalten; bei Fehlern alle Elemente lösen und neu beginnen.', 'Sicherungsmutter oben mit Spezialschlüssel: angegebene Werte sind tatsächliche Drehmomente (50-cm-Drehmomentschlüssel mit Zeiger).'] });
  P('frame', 'subframe', 'Rahmenheck', g => {
    [-1, 1].forEach(s => {
      g.add(between(V(-0.12, 0.66, s * 0.1), V(-0.72, 0.86, s * 0.07), 0.012, MAT.gun, 10));
      g.add(between(V(-0.18, 0.5, s * 0.12), V(-0.5, 0.8, s * 0.08), 0.01, MAT.gun, 10));
    });
  }, {
    ex: [-0.2, 0.12, 0], d: 'Angeschraubtes Aluminium-Rahmenheck, trägt Sitz, Heck und Elektrik.', t: ['r2', 'r3', 'r4'],
    f: [['r2', -0.12, 0.66, 0.12], ['r3', -0.18, 0.5, 0.13]] });
  P('frame', 'pegs', 'Fußrastenanlage', g => {
    [-1, 1].forEach(s => {
      g.add(box(0.14, 0.1, 0.012, MAT.alu, V(-0.2, 0.44, s * 0.17), [0, 0, -0.2]));
      g.add(between(V(ANCH.peg.x, ANCH.peg.y, s * 0.17), V(ANCH.peg.x, ANCH.peg.y, s * 0.23), ANCH.pegR, MAT.alu, 10));
      g.add(box(0.12, 0.05, 0.01, MAT.alu, V(-0.42, 0.56, s * 0.14), [0, 0, 0.5]));
      g.add(between(V(-0.45, 0.53, s * 0.14), V(-0.45, 0.53, s * 0.19), 0.008, MAT.alu, 10));
    });
    g.add(between(V(-0.2, 0.42, -0.19), V(-0.08, 0.36, -0.2), 0.006, MAT.alu, 8));
  }, {
    ex: [0, -0.12, 0], d: 'Fahrer- und Soziusfußrasten, Schalthebel links. Laut Teilekatalog (Stufe, F__2100): Fußrastenhalter R/L (4/12), Fersenschutz R/L (6/13, Kegelkopfschrauben 6×12), klappbare Rasten mit Stift (8/5), Rückholfeder (7/9) und Rastenplatte (14), Soziushalter R/L (17/18), Halterschrauben Innensechskant 8×20 / 8×22.', t: ['r14', 'r15', 'o4'],
    s: [['Bodenabstand der Fußrasten', '396 mm']], f: [['r14', -0.17, 0.47, 0.18], ['r15', -0.42, 0.57, 0.15]],
    notes: ['Gleitflächen der Fußrasten mit Mehrzweckfett schmieren.'] });
  P('frame', 'stand', 'Seitenständer', g => {
    g.add(between(V(-0.06, 0.29, -0.16), V(-0.3, 0.26, -0.2), 0.011, MAT.black, 10));
  }, {
    ex: [0, -0.1, -0.25], d: 'Seitenständer links mit Seitenständerschalter (Anlasssperre).', t: ['o1', 'o2', 'o3', 'e6'],
    f: [['o2', -0.06, 0.29, -0.17]], notes: ['Wartungsplan: Seitenständer alle 12.000 km prüfen (Seite 4-34).'] });

  // ===== Verkleidung & Sitz =====
  P('body', 'nose', 'Frontverkleidung & Scheinwerfer', g => {
    g.add(ell(V(0.64, 0.78), [0.2, 0.1, 0.17], MAT.red));
    g.add(ell(V(0.53, 0.86), [0.17, 0.11, 0.14], MAT.glass, 32, [0, Math.PI * 2, 0, Math.PI / 2]));
    [-1, 1].forEach(s => {
      g.add(box(0.04, 0.035, 0.07, MAT.lamp, V(0.8, 0.765, s * 0.07), [0, s * 0.35, -0.3]));
      g.add(ell(V(0.5, 0.93, s * 0.27), [0.035, 0.028, 0.07], MAT.black));
      g.add(between(V(0.53, 0.85, s * 0.17), V(0.5, 0.92, s * 0.25), 0.006, MAT.black, 8));
    });
  }, {
    ex: [0.3, 0.12, 0], d: 'Obere Verkleidung mit Doppelscheinwerfer, Verkleidungsscheibe und Rückspiegeln.', t: ['r1', 'r12', 'r13'],
    s: [['Fernlicht', '12 V – 55 W'], ['Abblendlicht', '12 V – 55 W'], ['Standlicht', 'LED × 2'], ['Blinkleuchten', '12 V – 21 W × 4']],
    f: [['r1', 0.62, 0.9, 0.1], ['r12', 0.52, 0.86, 0.19]], notes: ['Wartungsplan: Scheinwerfereinstellung alle 12.000 km prüfen (Seite 4-30).'] });
  [-1, 1].forEach(s => P('body', s < 0 ? 'sideL' : 'sideR', s < 0 ? 'Seitenverkleidung links' : 'Seitenverkleidung rechts', g => {
    g.add(profile([[0.66, 0.72], [0.52, 0.83], [0.4, 0.79], [0.3, 0.7], [0.17, 0.63], [0.06, 0.58], [0.03, 0.46], [0.1, 0.32], [0.22, 0.27], [0.33, 0.36], [0.45, 0.5], [0.58, 0.6]], 0.012, MAT.red, s * 0.205));
    g.add(profile([[0.2, 0.42], [0.1, 0.36], [0.12, 0.33], [0.22, 0.38]], 0.01, MAT.black, s * 0.215, 0.003));
  }, { ex: [0, 0.02, s * 0.42], d: 'Mittlere Verkleidung mit Luftauslass.', t: ['r21', 'r9'] }));
  P('body', 'belly', 'Untere Verkleidung', g => [-1, 1].forEach(s => g.add(profile([[0.24, 0.27], [0.12, 0.17], [-0.12, 0.15], [-0.15, 0.22], [0.04, 0.25]], 0.01, MAT.black, s * 0.16, 0.004))), {
    ex: [0.05, -0.2, 0], d: 'Bugspoiler unter dem Motor.', t: ['r7', 'r8'] });
  P('body', 'fender', 'Vorderradschutzblech', g => {
    const m = mk(new THREE.TorusGeometry(0.33, 0.012, 8, 40, 1.45), MAT.red, V(FA.x, FA.y), [0, 0, 0.35]); m.scale.set(1, 1, 4.8); g.add(m);
  }, { ex: [0.12, 0.22, 0], d: 'Kotflügel, an den Gabelholmen verschraubt.', t: ['r11'], f: [['r11', FA.x - 0.06, FA.y + 0.24, 0.1]] });
  P('body', 'seat', 'Fahrersitz', g => g.add(box(0.33, 0.06, 0.27, MAT.matt, V(-0.15, 0.81), [0, 0, 0.08], 0.025)), {
    ex: [0, 0.3, 0], d: 'Fahrersitz, darunter Werkzeug, Batterie und Sicherungen.', t: ['r22'], s: [['Sitzhöhe', '820 mm']] });
  P('body', 'tail', 'Heck & Soziussitz', g => {
    [-1, 1].forEach(s => g.add(profile([[-0.3, 0.8], [-0.62, 0.92], [-0.8, 0.97], [-0.82, 0.93], [-0.66, 0.82], [-0.45, 0.74], [-0.3, 0.7]], 0.01, MAT.red, s * 0.1)));
    g.add(box(0.26, 0.04, 0.18, MAT.matt, V(-0.5, 0.89), [0, 0, -0.32], 0.015));
    g.add(box(0.03, 0.025, 0.12, MAT.tail, V(-0.815, 0.93), [0, 0, -0.2]));
    g.add(box(0.06, 0.12, 0.17, MAT.black, V(-0.8, 0.72), [0, 0, -0.3]));
  }, { ex: [-0.25, 0.25, 0], d: 'Heckverkleidung mit LED-Rückleuchte, Soziussitz und Kennzeichenhalter.', s: [['Brems-/Rückleuchte', 'LED'], ['Kennzeichenleuchte', '12 V – 5 W']] });

  // ===== Elektrik =====
  P('el', 'battery', 'Batterie', g => {
    g.add(box(0.11, 0.09, 0.07, MAT.batt, V(-0.3, 0.73)));
    [-0.02, 0.02].forEach((z, i) => g.add(cyl(0.006, 0.006, 0.012, i ? MAT.tail : MAT.black, V(-0.27, 0.78, z))));
  }, {
    ex: [0, 0.18, 0], d: 'Wartungsfreie Batterie unter dem Fahrersitz.',
    s: [['Typ', '12 V – 6 Ah'], ['Leckstrom', 'max. 2,0 mA'], ['Spannung voll geladen (20 °C)', '13,0–13,2 V'], ['Ladebedürftig unter', '12,4 V'], ['Ladestrom normal', '0,6 A / 5–10 h'], ['Ladestrom schnell', '3 A / 1 h'], ['Hauptsicherung', '30 A'], ['Nebensicherungen', '10 A × 4, 20 A × 4']] });
  P('el', 'dash', 'Kombiinstrument & Zündschloss', g => {
    g.add(box(0.06, 0.11, 0.2, MAT.black, fk(0.72, -0.1), [0, 0, 0.9], 0.012));
    g.add(cyl(0.022, 0.022, 0.025, MAT.alu, fk(0.66, -0.05, 0.0).add(V(0.0, 0.02))));
  }, {
    ex: [0.08, 0.22, 0], d: 'LCD-Kombiinstrument mit LED-Anzeigen; Zündschloss mit Wegfahrsperre HISS.', t: ['e4', 'e9', 'e5'],
    s: [['Instrumentenbeleuchtung', 'LED'], ['Kontrollleuchten', 'Blinker, Fernlicht, Neutral, MIL, HISS, Kraftstoff, REV, Öldruck/Kühlmitteltemperatur – LED'], ['Drehzahlmesser-Spitzenspannung', 'min. 10,5 V'], ['ECT-Sensor 50 °C / 80 °C', '6,8–7,4 kΩ / 2,1–2,7 kΩ']],
    notes: ['Zündschloss-Befestigungsschrauben: nicht wieder verwenden.'] });
  P('el', 'abs', 'ABS-Modulatoren & Steuergerät', g => {
    g.add(box(0.1, 0.08, 0.09, MAT.alu, V(-0.46, 0.66, 0.0)));
    g.add(box(0.12, 0.02, 0.1, MAT.black, V(-0.34, 0.8, 0.0)));
  }, {
    ex: [-0.12, 0.2, 0], d: 'Kombi-ABS: Modulatoren und Steuergerät im Heck (Lage schematisch). Diagnose über Fehlercodes (Abschnitt 23).',
    notes: ['DTC 66: Raddrehzahlsensor hinten – Signalfehler. DTC 67: Raddrehzahlsensor vorn – Signalfehler.'] });

  // Befestigungs-Marker vorbereiten
  return root;
}
export const TAGS = row => {
  const r = row[7], t = [];
  if (/ALOC/.test(r)) t.push(['aloc', 'ALOC – neu']);
  if (/Gewindesicherung/.test(r)) t.push(['loc', 'Gewindesicherung']);
  if (/U-Mutter/.test(r)) t.push(['unut', 'U-Mutter']);
  if (/CT-Schraube/.test(r)) t.push(['ct', 'CT-Schraube']);
  if (/ölen|Öl auf/.test(r)) t.push(['oil', 'Ölen']);
  if (/°/.test(row[5])) t.push(['ang', 'Drehwinkel']);
  if (/Nicht wieder/.test(r)) t.push(['aloc', 'Nicht wiederverwenden']);
  if (/Dichtmittel|fetten/.test(r)) t.push(['oil', /Dichtmittel/.test(r) ? 'Dichtmittel' : 'Fetten']);
  return t;
};
export { V, mk, box, cyl, zcyl, between, tube, disc, tire, rim, sprocket };
