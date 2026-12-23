// Gemeinsame, berechnete Geometrie-Grundlage der CBR1000RR (SC59, 2008).
// Maßeinheit in SPECS: Millimeter und Grad (wie im Werkstatthandbuch). Ausgabe (ANCH): Meter.
// Koordinaten: x = Fahrtrichtung, y = oben, z = rechts; Ursprung = Boden, Mitte Radstand, Fahrzeugmitte.
import * as THREE from 'three';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const RAD = Math.PI / 180, mm = v => v / 1000;

// ---------- 1. Hauptmaße aus dem Werkstatthandbuch (Technische Daten) ----------
export const SPECS = {
  wheelbase: 1410,          // Radstand
  length: 2080,             // Gesamtlänge (Serie, mit langem Kennzeichenhalter)
  width: 685,               // Gesamtbreite
  height: 1130,             // Gesamthöhe (Oberkante Windschild)
  seatHeight: 820,          // Sitzhöhe
  pegHeight: 396,           // Bodenabstand der Fußrasten
  groundClearance: 130,     // Bodenfreiheit
  rake: 23 + 18 / 60,       // Lenkkopfwinkel 23° 18′
  trail: 96.3,              // Nachlauf
  cylTilt: 27.6,            // Zylinderbank aus der Vertikalen
  rimDiameter: 17 * 25.4,   // 17-Zoll-Felgen vorn und hinten
  tireF: { width: 120, aspect: 0.70 },   // 120/70ZR17
  tireR: { width: 190, aspect: 0.50 },   // 190/50ZR17
  travelF: 110, travelR: 138,            // Achsfederweg
};

// ---------- Konstruktionsmaße, die NICHT im Handbuch stehen ----------
// Sie sind bewusst an einer Stelle gesammelt und als Referenz markiert; nachmessen und hier eintragen.
export const REF = {
  headT: 600,               // Lenkkopfmitte, gemessen entlang der Lenkachse ab Vorderachse
  pivot: [-150, 420],       // Schwingendrehpunkt (x, y)
  crank: [20, 400],         // Kurbelwellenmitte (x, y)
  seatFrontX: -165,         // Tank/Sitz-Übergang (x), Ende der Tankschale (Referenzbild)
  seatFrontRise: 14,        // Sitzfläche am Tank liegt so viel über der Sitzhöhe
  pegX: -240,               // Fahrer-Fußraste (x)
  pegR: 9.5,                // Radius Fußraste
  seatRearX: -450,          // Ende Fahrersitz / Beginn Soziusabdeckung (x), nach Referenz-Seitenbild
  tailTipX: -858,           // Heckspitze mit Rücklicht (x)
  screenBaseY: 781,         // Unterkante der Windschild-Wölbung im höchsten Schnitt
  mirrorReach: 145,         // Länge Spiegelgehäuse quer zur Fahrtrichtung
  barEndLen: 30,            // Lenkerendgewicht
  barEndScrew: 5,           // Kopfhöhe der Lenkerendschraube (v1)
};

// ---------- 2. Berechnete Ankerpunkte ----------
const rimR = mm(SPECS.rimDiameter / 2);
const RF = rimR + mm(SPECS.tireF.width * SPECS.tireF.aspect);
const RR = rimR + mm(SPECS.tireR.width * SPECS.tireR.aspect);
const rake = SPECS.rake * RAD;
const U = V(-Math.sin(rake), Math.cos(rake));            // Lenkachse nach oben
const NB = V(-Math.cos(rake), -Math.sin(rake));          // senkrecht zur Lenkachse, nach hinten
const FA = V(mm(SPECS.wheelbase / 2), RF);               // Vorderachse
const RA = V(-mm(SPECS.wheelbase / 2), RR);              // Hinterachse
// Gabelversatz aus Nachlauf: Achse liegt um "offset" vor der Lenkachse
const offset = RF * Math.sin(rake) - mm(SPECS.trail) * Math.cos(rake);
const steerGround = V(FA.x + mm(SPECS.trail), 0);         // Durchstoßpunkt der Lenkachse am Boden
const steerAt = t => FA.clone().addScaledVector(U, t).addScaledVector(NB, offset);   // Punkt auf der Lenkachse
const HEAD = steerAt(mm(REF.headT));
const PIV = V(mm(REF.pivot[0]), mm(REF.pivot[1]));
const swing = PIV.clone().sub(RA);
const CYL = SPECS.cylTilt * RAD;

export const ANCH = {
  rimR, RF, RR, FA, RA, U, NB, RAKE: rake, CYL, offset, steerGround, steerAt, HEAD, PIV,
  swingLen: swing.length(), swingAngle: Math.atan2(swing.y, swing.x) / RAD,
  crank: V(mm(REF.crank[0]), mm(REF.crank[1])),
  seatFront: V(mm(REF.seatFrontX), mm(SPECS.seatHeight + REF.seatFrontRise)),   // Tank/Sitz-Übergang (Oberkante Sitzfläche)
  seatH: mm(SPECS.seatHeight),                                         // tiefster Punkt der Sitzfläche
  seatRear: V(mm(REF.seatRearX), 0),                                  // y folgt aus der Sitzkontur
  tailTip: V(mm(REF.tailTipX), 0),
  screenTop: mm(SPECS.height),
  halfWidth: mm(SPECS.width / 2),
  mirrorZ: mm(SPECS.width / 2 - REF.mirrorReach),                    // Innenkante Spiegelgehäuse
  barEndZ: mm(SPECS.width / 2 - REF.barEndScrew - REF.barEndLen / 2),   // Mitte Lenkerendgewicht, Schraubenkopf endet auf halber Gesamtbreite
  peg: V(mm(REF.pegX), mm(SPECS.pegHeight + REF.pegR)),               // Mitte Fahrerraste; Unterkante liegt auf SPECS.pegHeight
  pegR: mm(REF.pegR),
  clearance: mm(SPECS.groundClearance),
};
// Prüfung: der Nachlauf aus Lenkachse und Achse muss wieder SPECS.trail ergeben
ANCH.trailCheck = (() => { const p = steerAt(0), t = -p.y / U.y; return (p.x + U.x * t - FA.x) * 1000; })();

// ---------- 3. Werkzeuge, die Konturen an die Ankerpunkte binden ----------
// Weiche Höhen-Anpassung: hebt Geometrie unterhalb yTop so an, dass der tiefste Punkt auf yLow' = target liegt; oberhalb yTop bleibt alles unverändert.
export function liftBelow(g, low, target, yTop, xMin = -Infinity) {
  const d = target - low; if (d <= 0) return 0;
  g.updateMatrixWorld(true); const v = new THREE.Vector3();
  g.traverse(o => {
    if (!o.isMesh) return; o.geometry = o.geometry.clone(); const p = o.geometry.attributes.position, M = o.matrixWorld, Mi = M.clone().invert();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); if (v.y < yTop && v.x > xMin) { v.y += d * Math.min(1, (yTop - v.y) / (yTop - low)); v.applyMatrix4(Mi); p.setXYZ(i, v.x, v.y, v.z); } }
    p.needsUpdate = true; o.geometry.computeVertexNormals(); o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere();
  });
  return d;
}
export function lowestY(g) { g.updateMatrixWorld(true); return new THREE.Box3().setFromObject(g).min.y; }

// Messung des fertigen Modells gegen SPECS (Abweichung in mm)
export function checkSpecs(root, partOf) {
  root.updateMatrixWorld(true);
  const all = []; root.traverse(o => { if (o.isMesh && o.visible) all.push(o); });
  const box = new THREE.Box3(); all.forEach(m => box.expandByObject(m));
  let low = Infinity; all.forEach(m => { const p = partOf(m); if (/tire|rim|disc|stand|axle|cal|spacer/.test(p)) return; const b = new THREE.Box3().setFromObject(m); if (b.max.x < -0.55 || b.min.x > 0.55) return; low = Math.min(low, b.min.y); });
  const row = (n, soll, ist) => ({ Maß: n, Soll: soll, Ist: Math.round(ist), Abweichung: Math.round(ist - soll) });
  // Sitzhöhe: tiefster Punkt der Sitzfläche (senkrecht von oben gemessen); Fußrastenhöhe: Unterkante der Fahrerraste
  const rc = new THREE.Raycaster(), seatMs = all.filter(m => partOf(m) === 'seat'); let seat = Infinity;
  for (let x = ANCH.seatFront.x; x >= ANCH.seatRear.x; x -= 0.01) { rc.set(V(x, 2, 0), V(0, -1, 0)); const h = rc.intersectObjects(seatMs, false)[0]; if (h) seat = Math.min(seat, h.point.y); }
  let peg = Infinity; all.filter(m => partOf(m) === 'pegs').forEach(m => { const b = new THREE.Box3().setFromObject(m), c = b.getCenter(V(0, 0)); if (Math.abs(c.x - ANCH.peg.x) < 0.012 && Math.abs(c.y - ANCH.peg.y) < 0.012 && Math.abs(c.z) > 0.19) peg = Math.min(peg, b.min.y); });
  return [
    row('Sitzhöhe', SPECS.seatHeight, seat * 1000),
    row('Bodenabstand Fußrasten', SPECS.pegHeight, peg * 1000),
    row('Radstand', SPECS.wheelbase, (FA.x - RA.x) * 1000),
    row('Gesamthöhe', SPECS.height, box.max.y * 1000),
    row('Gesamtbreite', SPECS.width, (box.max.z - box.min.z) * 1000),
    row('Bodenfreiheit', SPECS.groundClearance, low * 1000),
    row('Nachlauf', SPECS.trail, ANCH.trailCheck),
  ];
}
