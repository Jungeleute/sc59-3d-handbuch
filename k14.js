// Kapitel 14 – Vorderrad/Aufhängung/Lenkung: Werkbank-Modelle und Arbeitsschritte (Werkstatthandbuch Seiten 14-1 bis 14-42)
import * as THREE from 'three';
import { MAT, V, mk, box, cyl, zcyl, between, tube, disc, tire, rim } from './model.js';

const ringY = (r, t, x, y, z, mat) => { const a = r - t * 1.6, b = r + t * 1.6, h = t * 1.1; return mk(new THREE.LatheGeometry([new THREE.Vector2(a, -h), new THREE.Vector2(b, -h), new THREE.Vector2(b, h), new THREE.Vector2(a, h), new THREE.Vector2(a, -h)], 40), mat, V(x, y, z)); };
const sleeve = (r, h, x, y, mat) => mk(new THREE.CylinderGeometry(r, r, h, 40, 1, true), mat, V(x, y, 0));
const hexY = (r, h, x, y, z, mat) => cyl(r, r, h, mat, V(x, y, z), null, 6);
const seal = std => new THREE.MeshStandardMaterial({ color: std, metalness: 0.1, roughness: 0.7 });
const M = { seal: seal(0x3a2a22), dust: seal(0x151515), copper: MAT.copper, ghost: new THREE.MeshStandardMaterial({ color: 0x5c6269, metalness: 0.8, roughness: 0.4, transparent: true, opacity: 0.28 }) };

export const TOOLS14 = [
  ['Lagerauszieherschaft', '07GGD-0010100'], ['Lagerauszieherkopf, 25 mm', '07746-0050800'], ['Eintreibwerkzeug', '07749-0010000'],
  ['Vorsatz, 42 × 47 mm', '07746-0010300'], ['Führung, 25 mm', '07746-0040600'], ['Eintreibwerkzeug für Gabeldichtring', '07YMD-MCF0100'],
  ['Gabeldämpferhalter', '07YMB-MCF0101'], ['Federhülsenhalter', '070MF-MBZC110'], ['Dämpferstangenhalter', '070MF-MBZC120'], ['Halteplatte', '070MF-MBZC130'],
  ['Steuerkopfschaft-Steckschlüssel', '07HMA-MR70100'], ['Treibervorsatz (2 Stück)', '07NMF-MT70120'], ['Treiberschaft, komplett', '07946-KM90301'],
  ['Lagerauszieher', '07NMF-MT70110'], ['Montageständer', '07946-KM90600'], ['Vorsatz, 35,2 mm ID', '07947-KA20200'], ['Prüfspitze (HESD-Prüfung)', '07ZAJ-RDJA110']
];
export const TROUBLE14 = [
  ['Lenkung schwergängig', ['HESD defekt', 'Einstellmutter am Steuerkopfschaft zu fest angezogen', 'Steuerkopflager ausgeschlagen oder beschädigt', 'Steuerkopfschaft verbogen', 'Zu geringer Reifendruck']],
  ['Zieht zu einer Seite oder hält die Spur nicht', ['HESD defekt', 'Steuerkopflager beschädigt oder locker', 'Gabel verbogen', 'Achse verbogen', 'Rahmen verzogen', 'Radlager ausgeschlagen oder beschädigt', 'Drehlager der Schwinge verschlissen oder beschädigt']],
  ['Vorderrad flattert', ['Felge verbogen', 'Vorderradlager ausgeschlagen oder beschädigt', 'Reifen defekt', 'Unwucht in Vorderreifen und -rad']],
  ['Vorderrad dreht schwergängig', ['Vorderradlager defekt', 'Vorderachse verbogen', 'Vorderradbremse schleift']],
  ['Zu weiche Federung', ['Zu wenig Flüssigkeit in der Gabel', 'Falsche Gabelölviskosität', 'Gabelfedern ermüdet', 'Zu geringer Reifendruck']],
  ['Zu harte Federung', ['Gabelrohre verbogen', 'Zu viel Flüssigkeit in der Gabel', 'Falsche Gabelölviskosität', 'Gabelölkanal verstopft']],
  ['Geräusche in der Vorderradaufhängung', ['Zu wenig Flüssigkeit in der Gabel', 'Gabelbefestigungen locker']]
];
export const HESD14 = {
  test: ['Motorrad aufbocken, sodass das Vorderrad frei ist. Lenker vorher mehrmals schnell nach rechts und links bewegen, um die minimale Dämpfung zu spüren – immer schnell und mit gleicher Kraft.',
    'Seitenständer ausklappen (Seitenständerschalter AUS).', 'Einen beliebigen Gang einlegen.', 'Gasgriff voll aufdrehen.',
    'Zündung einschalten und 1–3 beibehalten: Die HESD-Warnleuchte blinkt, das System schaltet 10 Sekunden in den Funktionstest (maximale Dämpfung).',
    'Ändert sich die Dämpfungskraft im Funktionstest überhaupt nicht: HESD austauschen (Seite 14-34).'],
  pre: 'Vorher HESD ausbauen und prüfen: Steuerkopflager-Vorspannung (14-42), Steuerkopflager (14-39), mechanische Verbindung HESD–Lenkung. Bei einem aktiven, von der MIL gemeldeten Fehler ist der Funktionstest nicht verfügbar.',
  dtc: [['DTC 11-1 / MIL 11×', 'Störung im VSS (Geschwindigkeitssensor) oder Stromkreis; schlechter Kontakt am VSS-Stecker', 'Motor läuft normal, HESD ohne Funktion, minimale Dämpfung', 'Seite 6-26 / 6-49'],
    ['DTC 51-1 / MIL 51×', 'Störung im HESD-Linearmagnetventil oder Stromkreis; schlechter Kontakt am Magnetventilstecker', 'Motor läuft normal, HESD ohne Funktion, minimale Dämpfung', 'Seite 14-8 / 14-9']],
  check: ['Zündung aus, 33-poligen ECM-Stecker (grau) abziehen; Widerstand zwischen B8 und B10 kabelseitig messen (Prüfspitze 07ZAJ-RDJA110). Soll 10–15 Ω (20 °C) → weiter mit 3, sonst 2.',
    'HESD ausbauen (14-34) und Widerstand direkt am 2-poligen Linearmagnetventil messen. 10–15 Ω → Unterbrechung im weiß/grünen oder weiß/blauen Kabel; sonst Linearmagnetventil defekt.',
    'Durchgang B8–Masse und B10–Masse prüfen. Durchgang → Kurzschluss im weiß/grünen oder weiß/blauen Kabel; kein Durchgang → bekannt gutes ECM einbauen und erneut prüfen (Schlüsselregistrierung Seite 21-6).']
};

// ---------- Werkbank-Bausätze ----------
// Teil: [id, Name, build(g), ex[x,y,z], {tags, d, t (Drehmoment-IDs), s (Daten)}]
function wheelKit() {
  const C = V(0, 0.36, 0), ph = 2.45, cp = V(Math.cos(ph) * 0.137, 0.36 + Math.sin(ph) * 0.137);
  const ringPts = (r, z, n) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + 0.26; return V(Math.cos(a) * r, 0.36 + Math.sin(a) * r, z); });
  return [
    ['tire', 'Reifen 120/70ZR17', g => g.add(tire(C, 0.216, 0.302, 0.122, MAT.rubber)), [-0.9, 0, 0], { d: 'Nur als TUBELESS gekennzeichnete Reifen und Ventile auf Felgen mit Kennzeichnung TUBELESS TIRE APPLICABLE verwenden. Auswuchtmarkierung (Farbtupfer) neben das Ventil, Drehrichtungspfeile beachten.', s: [['Luftdruck kalt', '250 kPa'], ['Mindestprofil', '1,5 mm']] }],
    ['rim', 'Felge & Radnabe', g => rim(g, C, 0.09), [0, 0, 0], { d: 'Gussrad; dient als Bezug, bleibt stehen.', s: [['Felgenschlag radial / axial', 'max. 2,0 mm'], ['Auswuchtgewicht', 'max. 60 g']] }],
    ['discL', 'Bremsscheibe links', g => { g.add(disc(0.16, 0.118, 18, MAT.steel, C, -0.082)); g.add(disc(0.118, 0.06, 0, MAT.gun, C, -0.082, 0.004)); }, [0, 0, -0.3], { d: 'Richtungspfeil zeigt in Drehrichtung.', s: [['Stärke', '4,4–4,6 mm (min. 3,5)'], ['Schlag', 'max. 0,30 mm']] }],
    ['discR', 'Bremsscheibe rechts', g => { g.add(disc(0.16, 0.118, 18, MAT.steel, C, 0.082)); g.add(disc(0.118, 0.06, 0, MAT.gun, C, 0.082, 0.004)); }, [0, 0, 0.3], { d: 'Richtungspfeil zeigt in Drehrichtung.', s: [['Stärke', '4,4–4,6 mm (min. 3,5)'], ['Schlag', 'max. 0,30 mm']] }],
    ['boltsL', 'Bremsscheibenschrauben links (6)', g => ringPts(0.09, -0.09, 6).forEach(p => g.add(zcyl(0.0065, 0.008, MAT.steel, p, 6))), [0, 0, -0.38], { tags: ['aloc'], t: ['v2'], d: 'ALOC-Schrauben: immer neue verwenden, über Kreuz in zwei bis drei Durchgängen anziehen.' }],
    ['boltsR', 'Bremsscheibenschrauben rechts (6)', g => ringPts(0.09, 0.09, 6).forEach(p => g.add(zcyl(0.0065, 0.008, MAT.steel, p, 6))), [0, 0, 0.38], { tags: ['aloc'], t: ['v2'], d: 'ALOC-Schrauben: immer neue verwenden.' }],
    ['sealL', 'Staubdichtring links', g => g.add(mk(new THREE.TorusGeometry(0.026, 0.006, 10, 40), M.dust, V(0, 0.36, -0.048))), [0, 0, -0.2], { tags: ['new', 'grease'], d: 'Neu verwenden, Lippen fetten.' }],
    ['sealR', 'Staubdichtring rechts', g => g.add(mk(new THREE.TorusGeometry(0.026, 0.006, 10, 40), M.dust, V(0, 0.36, 0.048))), [0, 0, 0.2], { tags: ['new', 'grease'], d: 'Neu verwenden, Lippen fetten.' }],
    ['bearL', 'Radlager links (6005)', g => { g.add(zcyl(0.0235, 0.012, MAT.steel, V(0, 0.36, -0.036))); g.add(zcyl(0.0135, 0.0125, MAT.gun, V(0, 0.36, -0.036))); }, [0, 0, -0.13], { tags: ['new'], d: 'Rillenkugellager 6005 (25 × 47 × 12 mm). Paarweise erneuern; ausgebaute Lager nie wiederverwenden. Markierte Seite nach außen (oben beim Eintreiben).' }],
    ['bearR', 'Radlager rechts (6005)', g => { g.add(zcyl(0.0235, 0.012, MAT.steel, V(0, 0.36, 0.036))); g.add(zcyl(0.0135, 0.0125, MAT.gun, V(0, 0.36, 0.036))); }, [0, 0, 0.13], { tags: ['new'], d: 'Wird zuerst eingetrieben (bis zum Aufsitzen).' }],
    ['spacer', 'Distanzhülse (innen)', g => g.add(zcyl(0.016, 0.058, MAT.alu, V(0, 0.36, 0))), [0, 0.24, 0], { d: 'Sitzt zwischen den Radlagern.' }],
    ['sideL', 'Seitliche Distanzhülse links', g => g.add(zcyl(0.02, 0.028, MAT.alu, V(0, 0.36, -0.066))), [0, 0, -0.47], {}],
    ['sideR', 'Seitliche Distanzhülse rechts', g => g.add(zcyl(0.02, 0.028, MAT.alu, V(0, 0.36, 0.066))), [0, 0, 0.47], {}],
    ['axle', 'Vorderachse', g => { g.add(zcyl(0.0125, 0.27, MAT.steel, V(0, 0.36, -0.005))); g.add(zcyl(0.018, 0.012, MAT.steel, V(0, 0.36, -0.146), 6)); }, [0, 0, -0.75], { tags: ['grease'], d: 'Von links einschieben, dünn fetten.', s: [['Schlag (halber Messuhrwert)', 'max. 0,2 mm']] }],
    ['bolt', 'Achsbolzen', g => { g.add(zcyl(0.016, 0.012, MAT.steel, V(0, 0.36, 0.142), 6)); g.add(zcyl(0.008, 0.03, MAT.steel, V(0, 0.36, 0.122))); }, [0, 0, 0.66], { t: ['v3'], d: 'Rechts in die Achse geschraubt; Achse beim Anziehen festhalten.' }],
    ['holderL', 'Achshalter links (Gabelrohr)', g => { g.add(box(0.07, 0.075, 0.045, MAT.black, V(-0.005, 0.355, -0.105))); g.add(between(V(-0.02, 0.39, -0.105), V(-0.2, 0.81, -0.105), 0.0215, MAT.gold)); }, [0.05, 0.3, -0.3], { t: ['v4'], d: 'Linke Achshalter-Klemmschrauben werden erst nach dem Durchfedern der Gabel angezogen.' }],
    ['holderR', 'Achshalter rechts (Gabelrohr)', g => { g.add(box(0.07, 0.075, 0.045, MAT.black, V(-0.005, 0.355, 0.105))); g.add(between(V(-0.02, 0.39, 0.105), V(-0.2, 0.81, 0.105), 0.0215, MAT.gold)); }, [0.05, 0.3, 0.3], { t: ['v4'], d: 'Rechte Klemmschrauben nach dem Achsbolzen anziehen.' }],
    ['calL', 'Bremssattel links', g => g.add(box(0.045, 0.125, 0.052, MAT.gold, V(cp.x, cp.y, -0.085), [0, 0, ph])), [-0.12, 0.22, -0.22], { tags: ['aloc'], t: ['b6'], d: 'Mit Draht aufhängen, Bremsschlauch nicht verdrehen; Bremshebel bei ausgebautem Sattel nicht betätigen.' }],
    ['calR', 'Bremssattel rechts', g => g.add(box(0.045, 0.125, 0.052, MAT.gold, V(cp.x, cp.y, 0.085), [0, 0, ph])), [-0.12, 0.22, 0.22], { tags: ['aloc'], t: ['b6'], d: 'Halteschrauben sind ALOC – neue verwenden.' }]
  ];
}
function forkKit() {
  const P = [];
  const add = (id, n, b, ex, o = {}) => P.push([id, n, b, ex, o]);
  add('gr', 'Gabelrohr mit Achshalter', g => { g.add(cyl(0.0215, 0.0215, 0.47, MAT.gold, V(0, 0.315, 0))); g.add(box(0.07, 0.08, 0.055, MAT.black, V(0.005, 0.065, 0))); g.add(box(0.03, 0.06, 0.02, MAT.black, V(-0.04, 0.1, 0.03))); }, [-0.48, 0, 0], { d: 'Inneres Rohr mit Achshalter und Bremssattelaufnahme.', s: [['Rohrschlag (halber Messuhrwert)', 'max. 0,20 mm']] });
  add('inbus', 'Gabeldämpfer-Inbusschraube + Dichtring', g => { g.add(cyl(0.007, 0.007, 0.022, MAT.steel, V(0, 0.016, 0))); g.add(ringY(0.009, 0.0018, 0, 0.026, 0, MAT.copper)); }, [-0.48, -0.06, 0], { tags: ['new'], t: ['v5'], d: 'Dichtring immer erneuern. Gegenhalten mit Gabeldämpferhalter 07YMB-MCF0101.' });
  const col = [['staub', 'Staubdichtring', 0.365, g => g.add(ringY(0.026, 0.0065, 0, 0.365, 0, M.dust)), { tags: ['new', 'fork'], d: 'Neu, Lippen mit Gabelflüssigkeit bestreichen.' }],
    ['sring', 'Anschlagring (Öldichtring-Sicherung)', 0.376, g => g.add(ringY(0.025, 0.0022, 0, 0.376, 0, MAT.steel)), { d: 'Sitzt in der Tauchrohrnut; beim Entfernen die Gleitfläche des Gabelrohrs nicht beschädigen.' }],
    ['oeld', 'Öldichtring', 0.388, g => g.add(ringY(0.026, 0.0065, 0, 0.388, 0, M.seal)), { tags: ['new', 'fork'], d: 'Neu, markierte Seite zum Achshalter. Mit Eintreibwerkzeug 07YMD-MCF0100 eintreiben.' }],
    ['stuetz', 'Stützring', 0.402, g => g.add(ringY(0.026, 0.0028, 0, 0.402, 0, MAT.steel)), { d: 'Ersetzen, wenn an den Prüfpunkten verzogen.' }],
    ['gl', 'Gleithülse (Tauchrohr)', 0.418, g => g.add(sleeve(0.0275, 0.016, 0, 0.418, M.copper)), { d: 'Ersetzen bei starken Riefen oder wenn das Kupfer auf mehr als ¾ der Fläche durch die Teflonschicht sichtbar ist.' }],
    ['grgl', 'Gabelrohr-Gleithülse', 0.535, g => g.add(sleeve(0.0222, 0.016, 0, 0.535, M.copper)), { d: 'Passfläche entgraten, Beschichtung nicht beschädigen.' }]];
  col.forEach(([id, n, y, b, o], i) => add(id, n, b, [-0.32, 0.18 + i * 0.085 - y, 0], o));
  add('tr', 'Tauchrohr', g => { g.add(cyl(0.029, 0.029, 0.5, MAT.black, V(0, 0.61, 0))); g.add(cyl(0.031, 0.031, 0.05, MAT.black, V(0, 0.385, 0))); }, [-0.17, 0.04, 0], { d: 'Äußeres, oberes Rohr – in den Gabelbrücken geklemmt.' });
  add('anschl', 'Anschlagring (Lenker)', g => g.add(ringY(0.0295, 0.0022, 0, 0.835, 0, MAT.steel)), [-0.17, 0.2, 0], { d: 'Lenkeranschlag am oberen Tauchrohrende.' });
  add('damp', 'Gabeldämpfereinsatz', g => { g.add(cyl(0.012, 0.012, 0.44, MAT.gun, V(0, 0.28, 0))); g.add(cyl(0.005, 0.005, 0.34, MAT.steel, V(0, 0.67, 0))); g.add(cyl(0.014, 0.014, 0.03, MAT.black, V(0, 0.07, 0))); }, [0.065, 0.04, 0], { d: 'Patrone mit hydraulischem Anschlag. Bei Schäden an zugehörigen Teilen komplett ersetzen.' });
  add('smut', 'Sicherungsmutter (Dämpferstange)', g => g.add(hexY(0.008, 0.008, 0, 0.812, 0, MAT.steel)), [0.38, -0.42, 0], { t: ['v16'], d: 'Abstand Mutterende bis Ende Dämpferstange: 10,9 mm.' });
  add('feder', 'Gabelfeder', g => { const pts = []; for (let i = 0; i <= 300; i++) { const t = i / 300, a = t * Math.PI * 2 * 26; pts.push(V(Math.cos(a) * 0.017, 0.505 + 0.235 * t, Math.sin(a) * 0.017)); } g.add(tube(pts, 0.0032, MAT.steel, false, 900)); }, [0.14, -0.2, 0], { d: 'Konisches Ende nach oben einsetzen.', s: [['Ungespannte Länge', '234,0 mm (Grenze 229,3)']] });
  add('fh', 'Federhülse', g => g.add(cyl(0.0145, 0.0145, 0.06, MAT.alu, V(0, 0.77, 0))), [0.26, -0.33, 0], { d: 'Bohrungen beim Ansetzen des Federhülsenhalters nicht beschädigen.' });
  add('fsa', 'Federsitzanschlag', g => g.add(cyl(0.01, 0.01, 0.01, MAT.steel, V(0, 0.803, 0))), [0.38, -0.34, 0], {});
  add('oring', 'O-Ring (Gabelschraube)', g => g.add(ringY(0.0215, 0.0018, 0, 0.845, 0, M.dust)), [0.38, -0.25, 0], { tags: ['new', 'fork'], d: 'Neu, mit Gabelflüssigkeit bestreichen.' });
  add('gs', 'Gabelschraube mit Zugstufeneinsteller', g => { g.add(hexY(0.024, 0.024, 0, 0.865, 0, MAT.gold)); g.add(cyl(0.021, 0.021, 0.018, MAT.gold, V(0, 0.844, 0))); g.add(cyl(0.004, 0.004, 0.012, MAT.alu, V(0, 0.882, 0))); }, [0.48, -0.3, 0], { t: ['v6'], d: 'Beim Einbau den Zugstufeneinsteller gegen den Uhrzeigersinn ganz weich stellen. In der Gabel erst nach dem Einbau in die Brücken festziehen.' });
  add('huelsen', 'Hülsen (Einstellerkappen)', g => [-0.009, 0.009].forEach(z => g.add(cyl(0.005, 0.005, 0.01, MAT.black, V(0, 0.885, z)))), [0.48, -0.15, 0], {});
  return P;
}
function stemKit() {
  const y0 = 0.4, P = [], add = (id, n, b, ex, o = {}) => P.push([id, n, b, ex, o]);
  add('bridgeLow', 'Steuerkopfschaft mit unterer Gabelbrücke', g => { g.add(box(0.075, 0.045, 0.27, MAT.alu, V(0.0, y0 + 0.2, 0))); g.add(cyl(0.0145, 0.0145, 0.46, MAT.steel, V(-0.02, y0 + 0.43, 0))); [-1, 1].forEach(s => g.add(ringY(0.03, 0.006, 0.0, y0 + 0.2, s * 0.105, MAT.alu))); }, [0, -0.36, 0], { d: 'Steuerkopfschaft nicht verbiegen; Gewinde schützen.' });
  add('hose', 'Bremsschlauchhalter', g => g.add(box(0.02, 0.03, 0.03, MAT.black, V(0.05, y0 + 0.2, 0))), [0.16, -0.45, 0], { t: ['v17'], d: 'Bremsschlauch vorschriftsmäßig verlegen (Seite 1-20).' });
  const lo = [['sealLo', 'Unterer Staubdichtring', 0.232, 0.0055, M.dust, ['new', 'grease']], ['innerLo', 'Unterer Innenring', 0.243, 0.004, MAT.steel, ['grease']], ['bearLo', 'Unteres Lager', 0.254, 0.006, MAT.chain, ['grease']], ['outerLo', 'Unterer Außenring', 0.267, 0.0035, MAT.steel, ['grease']]];
  lo.forEach(([id, n, y, t, m, tags], i) => add(id, n, g => g.add(ringY(0.028, t, -0.02, y0 + y, 0, m)), [0, (0.56 - (3 - i) * 0.065) - (y0 + y), 0], { tags, d: 'Lager und Laufringe stets paarweise erneuern und mit vorgeschriebenem Fett (Seite 1-18) schmieren.' }));
  add('head', 'Steuerkopfrohr (Rahmen)', g => g.add(cyl(0.04, 0.04, 0.19, M.ghost, V(-0.02, y0 + 0.37, 0))), [0, 0, 0], { d: 'Teil des Rahmens – bleibt stehen. Einbauflächen der Außenringe vor dem Einpressen entgraten.' });
  const up = [['outerUp', 'Oberer Außenring', 0.47, 0.0035, MAT.steel, ['grease']], ['bearUp', 'Oberes Lager', 0.482, 0.006, MAT.chain, ['grease']], ['innerUp', 'Oberer Innenring', 0.494, 0.004, MAT.steel, ['grease']], ['sealUp', 'Oberer Staubdichtring', 0.505, 0.0055, M.dust, ['new', 'grease']]];
  up.forEach(([id, n, y, t, m, tags], i) => add(id, n, g => g.add(ringY(0.028, t, -0.02, y0 + y, 0, m)), [0, 0.08 + i * 0.055, 0], { tags, d: 'Paarweise erneuern, mit vorgeschriebenem Fett schmieren.' }));
  add('adj', 'Einstellmutter', g => g.add(cyl(0.026, 0.026, 0.012, MAT.gun, V(-0.02, y0 + 0.52, 0), null, 8)), [0, 0.32, 0], { tags: ['grease'], d: 'Gewinde fetten. Vorläufig 37 N·m mit Steckschlüssel 07HMA-MR70100, Lager setzen, erneut 37 N·m.' });
  add('washer', 'Sicherungsblech', g => g.add(ringY(0.022, 0.0015, -0.02, y0 + 0.531, 0, MAT.steel)), [0, 0.38, 0], { tags: ['new'], d: 'Immer neu. Zwei gegenüberliegende Nasen in die Nuten der Einstellmutter, die übrigen in die Kontermutter biegen.' });
  add('lock', 'Sicherungsmutter (Kontermutter)', g => g.add(cyl(0.024, 0.024, 0.01, MAT.gun, V(-0.02, y0 + 0.542, 0), null, 8)), [0, 0.44, 0], { d: 'Handfest, dann bei gehaltener Einstellmutter ca. ¼ Umdrehung (90°) weiter, bis Nuten und Nasen fluchten.' });
  add('bridgeTop', 'Obere Gabelbrücke', g => { g.add(box(0.07, 0.024, 0.28, MAT.alu, V(0.0, y0 + 0.64, 0))); [-1, 1].forEach(s => g.add(ringY(0.03, 0.006, 0.0, y0 + 0.64, s * 0.105, MAT.alu))); }, [0, 0.54, 0], { t: ['v8'] });
  add('stemNut', 'Steuerkopfschaftmutter + Abdeckung', g => { g.add(hexY(0.02, 0.014, -0.02, y0 + 0.66, 0, MAT.steel)); g.add(cyl(0.018, 0.018, 0.008, MAT.black, V(-0.02, y0 + 0.672, 0))); }, [0, 0.63, 0], { t: ['v12'] });
  return P;
}
function barKit() {
  const P = [], add = (id, n, b, ex, o = {}) => P.push([id, n, b, ex, o]), Y = 0.62;
  add('forks', 'Gabelholme (oben)', g => [-1, 1].forEach(s => g.add(cyl(0.029, 0.029, 0.26, MAT.black, V(0, Y - 0.12, s * 0.105)))), [0, 0, 0], { d: 'Bezug – bleibt stehen.' });
  add('bridge', 'Obere Gabelbrücke', g => g.add(box(0.075, 0.024, 0.29, MAT.alu, V(-0.01, Y + 0.02, 0))), [0, 0.2, 0], { t: ['v8'], d: 'Bohrungen auf die Anschläge am Lenker ausrichten. Kabel von Wegfahrsperrenempfänger und Zündschalter bleiben angeschlossen.' });
  add('nut', 'Steuerkopfschaftmutter + Abdeckung', g => { g.add(hexY(0.02, 0.014, -0.03, Y + 0.04, 0, MAT.steel)); g.add(cyl(0.018, 0.018, 0.008, MAT.black, V(-0.03, Y + 0.052, 0))); }, [0, 0.32, 0], { t: ['v12'] });
  [-1, 1].forEach(s => {
    const L = s < 0, side = L ? 'links' : 'rechts', a = V(0, Y - 0.03, s * 0.105), b = V(-0.07, Y - 0.05, s * 0.33);
    add(L ? 'barL' : 'barR', 'Lenkerstummel ' + side, g => { g.add(between(a, b, 0.011, MAT.alu)); g.add(ringY(0.031, 0.008, 0, Y - 0.03, s * 0.105, MAT.alu)); }, [0, -0.16, s * 0.06], { t: ['v7'] });
    add(L ? 'wL' : 'wR', 'Lenkergewicht ' + side, g => g.add(cyl(0.017, 0.017, 0.026, MAT.alu, V(-0.072, Y - 0.05, s * 0.345), [Math.PI / 2, 0, 0])), [0, 0, s * 0.24], { tags: ['aloc'], t: ['v1'], d: 'Neue Schraube verwenden. Zum Austausch: Haltenase herunterdrücken, Lenkergewicht und Innengewicht trennen, neuen Haltering (nicht wiederverwenden) setzen.' });
    add(L ? 'gripL' : 'throttle', L ? 'Griff links' : 'Gasgriff', g => g.add(between(V(-0.05, Y - 0.045, s * 0.225), V(-0.07, Y - 0.05, s * 0.33), 0.017, L ? MAT.rubber : MAT.black)), [0, 0, s * 0.16], L ? { tags: ['bond'], d: 'Innenseite und gesäubertes Lenkerende mit Honda Bond A o. gleichwertigem Kleber bestreichen, nach 3–5 Min aufschieben und drehen. Vor Benutzung 1 Stunde trocknen lassen.' } : { tags: ['grease'], d: 'Gaszugnut am Gasgriff fetten.' });
    add(L ? 'swL' : 'swR', 'Lenkerschalter ' + side, g => g.add(box(0.04, 0.045, 0.05, MAT.black, V(-0.04, Y - 0.04, s * 0.19))), [0, 0.1, s * 0.1], L ? { d: 'Stift in die Bohrung im Lenkerrohr; zuerst vordere, dann hintere Schraube festziehen.' } : { t: ['e7'], d: 'Führungsstift in die Bohrung; zuerst vordere, dann hintere Schraube.' });
  });
  add('tc', 'Gaszuggehäuse', g => g.add(box(0.03, 0.035, 0.03, MAT.black, V(-0.045, Y - 0.04, 0.218))), [0.1, -0.05, 0.12], { d: 'Stift in die Bohrung am Lenker; zuerst obere, dann untere Schraube.' });
  add('clutch', 'Kupplungshebelhalterung', g => { g.add(box(0.035, 0.03, 0.03, MAT.black, V(-0.025, Y - 0.04, -0.16))); g.add(between(V(-0.01, Y - 0.04, -0.17), V(0.05, Y - 0.075, -0.3), 0.006, MAT.alu, 8)); }, [0.05, -0.18, -0.05], { t: ['e8'], d: 'Stanzmarkierungen an Lenker und Halterung ausrichten, Klemmschraube gut festziehen.' });
  add('mc', 'Hauptbremszylinder + Behälter', g => { g.add(box(0.07, 0.03, 0.035, MAT.black, V(-0.025, Y - 0.035, 0.16))); g.add(cyl(0.017, 0.017, 0.04, MAT.glass, V(-0.04, Y + 0.03, 0.17))); g.add(between(V(-0.0, Y - 0.04, 0.18), V(0.05, Y - 0.07, 0.31), 0.006, MAT.alu, 8)); }, [0.08, 0.2, 0.1], { t: ['b4'], d: 'Behälter aufrecht halten, damit keine Luft ins System gelangt. Gehäusekante auf die Stanzmarkierung am Lenker.' });
  add('mch', 'Hauptbremszylinderhalter', g => g.add(box(0.02, 0.035, 0.03, MAT.gun, V(-0.0, Y - 0.04, 0.16))), [0.14, -0.1, 0.06], { t: ['b5'], d: 'Markierung „UP“ nach oben; zuerst obere, dann untere Schraube.' });
  add('hesd', 'Lenkungsdämpfer HESD', g => { g.add(box(0.06, 0.04, 0.1, MAT.gun, V(-0.11, Y - 0.06, 0))); g.add(box(0.02, 0.02, 0.03, MAT.blue, V(-0.11, Y - 0.06, -0.06))); }, [-0.25, -0.12, 0], { tags: ['aloc'], t: ['v14'], d: 'Am Rahmen verschraubt, neue Schrauben. Elektrisch: 2-poliger Stecker (braun), Linearmagnetventil 10–15 Ω.' });
  add('arm', 'Zweiter Arm mit Scheibe & Mutter', g => { g.add(between(V(-0.1, Y - 0.04, 0.03), V(-0.035, Y + 0.025, 0.06), 0.005, MAT.steel, 8)); g.add(hexY(0.007, 0.006, -0.035, Y + 0.035, 0.06, MAT.steel)); }, [-0.14, 0.14, 0.08], { tags: ['unut'], t: ['v15'], d: 'Scheibe an der Verbindung anbringen, Arm mit der oberen Brücke verbinden.' });
  add('cover', 'Abdeckung Lenkungsdämpfer', g => g.add(box(0.09, 0.008, 0.12, MAT.black, V(-0.1, Y - 0.025, 0))), [-0.12, 0.3, 0], { d: 'Lasche nicht beschädigen; Schraube gut festziehen.' });
  add('tarm', 'Drehmomentarm', g => g.add(box(0.04, 0.008, 0.015, MAT.steel, V(0.0, Y - 0.02, 0.075))), [0.05, 0.05, 0.22], { tags: ['unut'], t: ['v18'], d: 'Einbauhöhe (Sollwert) 1,3 mm laut Abbildung.' });
  return P;
}

const ALL = 'all';
export const KITS = [
  { id: 'wheel', n: 'Vorderrad', pages: '14-17 bis 14-23', fit: [0, 0.36, 0, 1.9], parts: wheelKit(), steps: [
    ['Ausbau', '14-17', 'Bremssättel abbauen', 'Schrauben herausdrehen, beide Bremssättel abnehmen und mit Draht aufhängen, sodass das Gewicht nicht am Schlauch hängt. Schlauch nicht verdrehen; Bremshebel bei ausgebautem Sattel nicht betätigen.', 'calL calR', 'calL calR', ['b6']],
    ['Ausbau', '14-18', 'Achsbolzen heraus, rechte Klemmung lösen', 'Achsbolzen herausdrehen und die Achshalterschrauben auf der rechten Seite lösen.', 'bolt holderR', 'calL calR bolt', []],
    ['Ausbau', '14-18', 'Achse ziehen, Rad abnehmen', 'Motorrad sicher aufbocken (Vorderrad frei). Linke Achshalterschrauben lösen, Achse herausziehen und Vorderrad abnehmen.', 'axle holderL', 'calL calR bolt axle holderL holderR', []],
    ['Ausbau', '14-18', 'Seitliche Distanzhülsen entnehmen', 'Die Distanzhülsen rechts und links aus dem Rad nehmen.', 'sideL sideR', 'calL calR bolt axle holderL holderR sideL sideR', []],
    ['Inspektion', '14-18', 'Achse prüfen', 'Achse in Prismen legen und den Schlag mit der Messuhr messen. Der tatsächliche Schlag ist die Hälfte des Ablesewerts.', 'axle', 'calL calR bolt axle holderL holderR sideL sideR', [], [['Verschleißgrenze Achsschlag', '0,2 mm']]],
    ['Inspektion', '14-19', 'Radlager prüfen', 'Innenring jedes Lagers mit dem Finger drehen: muss gleichmäßig und geräuscharm laufen. Außenring muss straff in der Nabe sitzen. Lager sonst paarweise erneuern.', 'bearL bearR', 'calL calR bolt axle holderL holderR sideL sideR', []],
    ['Inspektion', '14-19', 'Felgenschlag messen', 'Rad in einen Zentrierständer setzen, von Hand drehen und mit der Messuhr ablesen (tatsächlicher Schlag = halber Ablesewert).', 'rim', 'calL calR bolt axle holderL holderR sideL sideR', [], [['Grenze radial', '2,0 mm'], ['Grenze axial', '2,0 mm']]],
    ['Inspektion', '14-19', 'Auswuchten', 'Auswuchtmarkierung (Farbtupfer) des Reifens neben das Ventil; Drehrichtungsmarkierungen an Rad und Reifen beachten. Staubdichtringe abnehmen, Rad mit Reifen und Scheiben in den Prüfstand, mehrmals andrehen und den schwersten Punkt mit Kreide markieren. Gewichte gegenüber, am höchsten Punkt der Felge anbringen.', 'tire rim', 'calL calR bolt axle holderL holderR sideL sideR sealL sealR', [], [['Ausgleichsgewicht', 'max. 60 g']]],
    ['Zerlegen', '14-20', 'Bremsscheiben und Staubdichtringe ab', 'Schrauben herausdrehen und die Bremsscheiben abnehmen. Die Staubdichtringe entfernen.', 'discL discR boltsL boltsR sealL sealR', 'calL calR bolt axle holderL holderR sideL sideR sealL sealR discL discR boltsL boltsR tire', []],
    ['Zerlegen', '14-20', 'Radlager auspressen', 'Lagerauszieherkopf ins Lager setzen, von der anderen Seite den Lagerauszieherschaft ansetzen und das Lager herausdrücken. Distanzhülse entnehmen und das zweite Lager ausdrücken.', 'bearL bearR spacer', 'calL calR bolt axle holderL holderR sideL sideR sealL sealR discL discR boltsL boltsR tire bearL bearR spacer', [], null, [['Lagerauszieherkopf, 25 mm', '07746-0050800'], ['Lagerauszieherschaft', '07GGD-0010100']]],
    ['Zusammenbau', '14-21', 'Rechtes Lager eintreiben', 'Neues rechtes Lager mit der Markierung nach oben gerade bis zum Aufsitzen eintreiben, nicht verkanten. Ausgebaute Lager nie wiederverwenden.', 'bearR', 'calL calR bolt axle holderL holderR sideL sideR sealL sealR discL discR boltsL boltsR tire bearL spacer', [], null, [['Eintreibwerkzeug', '07749-0010000'], ['Vorsatz, 42 × 47 mm', '07746-0010300'], ['Führung, 25 mm', '07746-0040600']]],
    ['Zusammenbau', '14-21', 'Distanzhülse und linkes Lager', 'Distanzhülse einsetzen, dann neues linkes Lager (markierte Seite oben) ohne Verkanten bis zum Anschlag an der Distanzhülse eintreiben.', 'spacer bearL', 'calL calR bolt axle holderL holderR sideL sideR sealL sealR discL discR boltsL boltsR tire', [], null, [['Eintreibwerkzeug', '07749-0010000'], ['Vorsatz, 42 × 47 mm', '07746-0010300'], ['Führung, 25 mm', '07746-0040600']]],
    ['Zusammenbau', '14-21', 'Bremsscheiben montieren', 'Scheiben so auflegen, dass der Pfeil in Drehrichtung zeigt (Richtungsmarkierung am Rad prüfen). Neue Schrauben über Kreuz in zwei bis drei Durchgängen anziehen.', 'discL discR boltsL boltsR', 'calL calR bolt axle holderL holderR sideL sideR sealL sealR', ['v2']],
    ['Zusammenbau', '14-21', 'Staubdichtringe einsetzen', 'Lippen der neuen Staubdichtringe fetten und die Dichtringe in die Radnabe setzen.', 'sealL sealR', 'calL calR bolt axle holderL holderR sideL sideR', []],
    ['Einbau', '14-22', 'Rad einsetzen, Achse einschieben', 'Seitliche Distanzhülsen einsetzen, Rad zwischen die Gabelbeine bauen. Achse dünn fetten und von links einschieben.', 'sideL sideR axle', 'calL calR bolt', []],
    ['Einbau', '14-22', 'Achsbolzen und rechte Klemmung', 'Achse halten und den Achsbolzen anziehen, dann die rechten Achshalterschrauben.', 'bolt holderR', 'calL calR', ['v3', 'v4']],
    ['Einbau', '14-22', 'Bremssättel montieren', 'Beide Bremssättel ansetzen und mit neuen Halteschrauben anziehen.', 'calL calR', '', ['b6']],
    ['Einbau', '14-23', 'Durchfedern, linke Klemmung', 'Bremsfunktion mit dem Hebel prüfen. Bei gezogener Vorderradbremse die Gabel mehrmals einfedern, damit sich die Achse setzt. Dann die linken Achshalterschrauben anziehen.', 'holderL', '', ['v4']]
  ] },
  { id: 'fork', n: 'Gabelholm', pages: '14-23 bis 14-34', fit: [0, 0.48, 0, 1.75], parts: forkKit(), steps: [
    ['Ausbau', '14-23', 'Vorderrad und Schutzblech ab', 'Vorderrad (Seite 14-17) und Vorderradschutzblech (Seite 3-18) abbauen.', ALL, '', ['r11']],
    ['Ausbau', '14-23', 'Klemmungen lösen', 'Lenkerklemmschraube und Klemmschraube der oberen Gabelbrücke lösen. Für das spätere Zerlegen die Gabelschraube lösen, aber noch nicht herausdrehen.', 'gs', '', ['v7', 'v8']],
    ['Ausbau', '14-23', 'Gabelholm herausziehen', 'Holm festhalten, Klemmschrauben der unteren Gabelbrücke lösen und das Rohr aus Lenker und Gabelbrücken ziehen. Bremsflüssigkeitsbehälter aufrecht halten.', ALL, '', ['v9']],
    ['Zerlegen', '14-24', 'Einsteller auf weich stellen', 'Vorspannungs-, Zug- und Druckstufeneinsteller gegen den Uhrzeigersinn auf die weichste Stellung drehen – Anzahl der Umdrehungen ab Ausgangsposition notieren.', 'gs', '', []],
    ['Zerlegen', '14-24', 'Gabelschraube vom Tauchrohr', 'Hülsen herausnehmen, Anschlagring des Lenkers entfernen. Gabelschraube aus dem Tauchrohr drehen, Tauchrohr langsam herunterdrücken und auf der Staubdichtung des Achshalters absetzen (Rohr nicht verkratzen).', 'huelsen anschl gs tr', 'huelsen anschl', []],
    ['Zerlegen', '14-25', 'Gabelschraube vom Dämpfer', 'Federhülsenhalter auf die Bohrungen der Federhülse setzen, Hülse zusammendrücken und die Halteplatte zwischen Sicherungsmutter und Federsitzanschlag einsetzen. Gabelschraube festhalten, Sicherungsmutter lösen und Gabelschraube herausdrehen.', 'gs smut oring', 'huelsen anschl gs oring', [], null, [['Federhülsenhalter', '070MF-MBZC110'], ['Halteplatte', '070MF-MBZC130']]],
    ['Zerlegen', '14-25', 'Feder ausbauen', 'Halteplatte und Federhülsenhalter abnehmen. Federsitzanschlag, Federhülse und Gabelfeder abbauen.', 'fsa fh feder', 'huelsen anschl gs oring fsa fh feder', []],
    ['Zerlegen', '14-26', 'Gabelöl ablassen', 'Gabelflüssigkeit durch mehrmaliges Pumpen des Gabelrohrs entleeren, dann den Dämpfer durch Pumpen der Dämpferstange entleeren.', 'tr gr damp', 'huelsen anschl gs oring fsa fh feder', []],
    ['Zerlegen', '14-26', 'Dämpfereinsatz ausbauen', 'Achshalter in einen gepolsterten Schraubstock spannen, Dämpfer mit dem Spezialwerkzeug fixieren und die Inbusschraube samt Dichtring herausdrehen. Kompletten Dämpfereinsatz herausnehmen.', 'damp inbus', 'huelsen anschl gs oring fsa fh feder damp inbus smut', [], null, [['Gabeldämpferhalter', '07YMB-MCF0101']]],
    ['Zerlegen', '14-26', 'Staubdichtring und Anschlagring ab', 'Staubdichtring entfernen, dann den Anschlagring des Öldichtrings – dabei das Gabelrohr nicht beschädigen.', 'staub sring', 'huelsen anschl gs oring fsa fh feder damp inbus smut staub sring', []],
    ['Zerlegen', '14-27', 'Rohre trennen', 'Gabelrohr herausziehen, bis die Gleithülse leichten Widerstand gibt. Dann ein- und ausbewegen und leicht auf die Hülse klopfen, bis sich die Rohre trennen. Abbauen: Gabelrohr-Gleithülse, Gleithülse, Stützring, Öldichtung, Anschlagring, Staubdichtung.', 'gr tr grgl gl stuetz oeld', ALL, []],
    ['Inspektion', '14-27', 'Gabelfeder messen', 'Ungespannte Länge der Gabelfeder messen.', 'feder', ALL, [], [['Sollwert', '234,0 mm'], ['Verschleißgrenze', '229,3 mm']]],
    ['Inspektion', '14-28', 'Rohre und Dämpfer prüfen', 'Rohre auf Verformung, Riefen und Verschleiß prüfen; Dämpfer auf Verbiegung, hydraulischen Anschlag auf Verschleiß. Gabelrohr in Prismen legen und Schlag messen (halber Ablesewert). Bei Schäden Dämpfereinsatz komplett ersetzen.', 'gr tr damp', ALL, [], [['Grenze Rohrschlag', '0,20 mm']]],
    ['Inspektion', '14-28', 'Gleithülsen und Stützring prüfen', 'Hülsen mit starken Riefen oder Kratzern ersetzen, ebenso wenn das Kupfer auf mehr als ¾ der Fläche durch die Teflonschicht kommt. Stützring ersetzen, wenn er an den Prüfpunkten verzogen ist.', 'gl grgl stuetz', ALL, []],
    ['Zusammenbau', '14-29', 'Dichtringe auf das Gabelrohr', 'Alle Teile mit nicht entzündlichem Lösungsmittel reinigen und trockenblasen. Kante und Nut des Gabelrohrs mit Klebeband abdecken. Lippen von neuem Staub- und Öldichtring mit Gabelöl bestreichen. Staubdichtring, Sicherungsring und Öldichtring (markierte Seite zum Achshalter) aufschieben.', 'staub sring oeld', 'huelsen anschl gs oring fsa fh feder damp inbus smut stuetz gl grgl tr', []],
    ['Zusammenbau', '14-29', 'Gleithülsen, Rohre zusammenstecken', 'Stützring, Gleithülse und Gabelrohr-Gleithülse montieren (Passfläche entgraten, Beschichtung nicht beschädigen). Gabelrohr in das Tauchrohr schieben.', 'stuetz gl grgl tr', 'huelsen anschl gs oring fsa fh feder damp inbus smut', []],
    ['Zusammenbau', '14-30', 'Öldichtring eintreiben', 'Öldichtring mit dem Spezialwerkzeug eintreiben, Anschlagring in die Tauchrohrnut einlegen, Staubdichtring einschieben. Gleitfläche des Gabelrohrs nicht beschädigen.', 'oeld sring staub', 'huelsen anschl gs oring fsa fh feder damp inbus smut', [], null, [['Eintreibwerkzeug für Gabeldichtring', '07YMD-MCF0100']]],
    ['Zusammenbau', '14-31', 'Dämpfereinsatz einbauen', 'Kompletten Gabeldämpfer ins Tauchrohr schieben. Inbusschraube mit neuem Dichtring einschrauben, Achshalter gepolstert einspannen, Dämpfer gegenhalten und anziehen.', 'damp inbus', 'huelsen anschl gs oring fsa fh feder', ['v5'], null, [['Gabeldämpferhalter', '07YMB-MCF0101']]],
    ['Zusammenbau', '14-31', 'Gabelöl einfüllen und entlüften', 'Öl einfüllen. Entlüften: 1. Holm ausziehen, Standrohr oben zuhalten, langsam zusammendrücken. 2. Hand weg, langsam strecken – 2–3-mal. 3. Dämpferstange 8–10-mal langsam pumpen. Rohr auf der Staubdichtung absetzen, 5 Minuten warten, Ölstand ab Oberkante messen – in beiden Holmen gleich.', 'tr damp', 'huelsen anschl gs oring fsa fh feder', [], [['Gabelöl', 'Honda ULTRA CUSHION OIL SS-47 (10W)'], ['Füllmenge', '517 ± 2,5 cm³'], ['Ölstand', '93 mm']]],
    ['Zusammenbau', '14-32', 'Feder und Federhülse', 'Feder mit dem konischen Ende nach oben einsetzen. Dämpfer ganz herausziehen, Dämpferstangenhalter aufsetzen. Federhülse und Federsitzanschlag aufstecken, Federhülse mit dem Halter zusammendrücken und die Halteplatte einsetzen. Abstand Sicherungsmutter bis Ende Dämpferstange prüfen.', 'feder fh fsa smut', 'huelsen anschl gs oring', [], [['Sollwert Mutter bis Stangenende', '10,9 mm']], [['Dämpferstangenhalter', '070MF-MBZC120'], ['Federhülsenhalter', '070MF-MBZC110'], ['Halteplatte', '070MF-MBZC130']]],
    ['Zusammenbau', '14-32', 'Gabelschraube auf den Dämpfer', 'Zugstufeneinsteller gegen den Uhrzeigersinn ganz weich stellen. Neuen O-Ring mit Gabelöl bestreichen und aufziehen. Gabelschraube auf den Dämpfer schrauben, festhalten und Sicherungsmutter anziehen. Halteplatte und Federhülsenhalter abnehmen.', 'gs oring smut', 'huelsen anschl', ['v16']],
    ['Zusammenbau', '14-33', 'Gabelschraube ins Tauchrohr', 'Gabelschraube ins Tauchrohr schrauben (erst nach dem Einbau festziehen). Anschlagring des Lenkers anbringen, Hülsen fest einsetzen.', 'gs anschl huelsen', '', []],
    ['Einbau', '14-33', 'Holm einbauen', 'Einsteller auf die notierte Position zurückdrehen. Holm durch untere Brücke, Lenker und obere Brücke schieben, sodass das Rohrende bündig mit der Oberseite der oberen Brücke ist. Untere Klemmschrauben anziehen.', ALL, '', ['v9']],
    ['Einbau', '14-34', 'Gabelschraube und Klemmungen', 'Gabelschraube (falls gelöst), obere Klemmschraube und Lenkerklemmschraube anziehen. Schutzblech (3-18) und Vorderrad (14-22) einbauen.', 'gs', '', ['v6', 'v8', 'v7']]
  ] },
  { id: 'stem', n: 'Steuerkopf', pages: '14-36 bis 14-42', fit: [0, 0.75, 0, 1.9], parts: stemKit(), steps: [
    ['Ausbau', '14-36', 'Gabel, Lenker und obere Brücke ab', 'Gabel (Seite 14-23) und Lenker mit oberer Brücke (Seite 14-10) abbauen.', 'bridgeTop stemNut', 'bridgeTop stemNut', []],
    ['Ausbau', '14-36', 'Bremsschlauchhalter ab', 'Schraube herausdrehen und den Bremsschlauchhalter abnehmen.', 'hose', 'bridgeTop stemNut hose', []],
    ['Ausbau', '14-36', 'Sicherungsmutter und Blech ab', 'Nasen des Sicherungsblechs geradebiegen, Sicherungsmutter und Sicherungsblech entfernen.', 'lock washer', 'bridgeTop stemNut hose lock washer', []],
    ['Ausbau', '14-36', 'Einstellmutter ab', 'Einstellmutter des Steuerkopflagers mit dem Spezialwerkzeug ausbauen.', 'adj', 'bridgeTop stemNut hose lock washer adj', [], null, [['Steuerkopfschaft-Steckschlüssel', '07HMA-MR70100']]],
    ['Ausbau', '14-36', 'Schaft und Lager ausbauen', 'Abbauen: Staubdichtung, oberer Lagerinnenring, oberes Lager, Steuerkopfschaft, unteres Lager.', 'sealUp innerUp bearUp bridgeLow bearLo', 'bridgeTop stemNut hose lock washer adj sealUp innerUp bearUp bridgeLow bearLo innerLo sealLo', []],
    ['Lager tauschen', '14-37', 'Außenringe auspressen', 'Lager und Laufringe stets paarweise erneuern. Werkzeuge wie abgebildet am Steuerkopf anbauen (größerer ID des Montageständers zum jeweiligen Vorsatz), Lagerauszieher auf die Nuten ausrichten, Mutter B leicht anziehen, Treiberschaft halten und Mutter A drehen, bis der Außenring herauskommt. Unten genauso.', 'outerUp outerLo', 'bridgeTop stemNut hose lock washer adj sealUp innerUp bearUp bridgeLow bearLo innerLo sealLo outerUp outerLo', [], null, [['Treibervorsatz (2 Stück)', '07NMF-MT70120'], ['Treiberschaft, komplett', '07946-KM90301'], ['Lagerauszieher', '07NMF-MT70110'], ['Montageständer', '07946-KM90600']]],
    ['Lager tauschen', '14-38', 'Neue Außenringe einziehen', 'Grate an den Einbauflächen entfernen. Neue Außenringe oben und unten mit den Spezialwerkzeugen einziehen (Mutter A), bis sie aufsitzen.', 'outerUp outerLo', 'bridgeTop stemNut hose lock washer adj sealUp innerUp bearUp bridgeLow bearLo innerLo sealLo', [], null, [['Treibervorsatz (2 Stück)', '07NMF-MT70120'], ['Treiberschaft, komplett', '07946-KM90301'], ['Montageständer', '07946-KM90600']]],
    ['Lager tauschen', '14-39', 'Unteren Innenring tauschen', 'Schaftmutter vorübergehend aufdrehen (Gewindeschutz). Unteren Innenring mit einem Meißel abnehmen, ohne den Schaft zu beschädigen; Staubdichtring entfernen. Neuen Staubdichtring gefettet aufschieben, neuen Innenring mit Vorsatz und Hydraulikpresse aufpressen.', 'innerLo sealLo', 'bridgeTop stemNut hose lock washer adj sealUp innerUp bearUp bearLo', [], null, [['Vorsatz, 35,2 mm ID', '07947-KA20200']]],
    ['Einbau', '14-40', 'Lager fetten, Schaft einsetzen', 'Lager und Lagerringe mit vorgeschriebenem Fett (Seite 1-18) schmieren. Unteres Lager auf den Schaft, Schaft ins Steuerkopfrohr einführen, oberes Lager, Innenring und Staubdichtring montieren.', 'bearLo bearUp innerUp sealUp bridgeLow', 'bridgeTop stemNut hose lock washer adj', []],
    ['Einbau', '14-40', 'Einstellmutter vorläufig anziehen', 'Gewinde der Einstellmutter fetten und vorläufig anziehen.', 'adj', 'bridgeTop stemNut hose lock washer', [['Einstellmutter (vorläufig)', '37 N·m (3,8 kgf·m)']], null, [['Steuerkopfschaft-Steckschlüssel', '07HMA-MR70100']]],
    ['Einbau', '14-41', 'Lager setzen, nachziehen', 'Steuerkopfschaft fünfmal von Anschlag zu Anschlag nach rechts und links drehen. Einstellmutter erneut anziehen. Prüfen, dass der Schaft ruckfrei dreht und weder zu viel noch zu wenig Spiel hat.', 'adj bridgeLow', 'bridgeTop stemNut hose lock washer', [['Einstellmutter (nachziehen)', '37 N·m (3,8 kgf·m)']]],
    ['Einbau', '14-41', 'Neues Sicherungsblech', 'Neues Sicherungsblech aufsetzen, Nasen auf die Nuten der Einstellmutter ausrichten und zwei gegenüberliegende Nasen nach unten in die Nuten biegen.', 'washer', 'bridgeTop stemNut hose lock', []],
    ['Einbau', '14-41', 'Kontermutter anziehen', 'Kontermutter handfest aufsetzen. Einstellmutter halten und die Kontermutter ca. ¼ Umdrehung (90°) weiterdrehen, bis ihre Nuten mit den Nasen fluchten. Nasen in die Nuten der Kontermutter drücken.', 'lock', 'bridgeTop stemNut hose', [['Kontermutter', 'handfest + ca. 90°']]],
    ['Einbau', '14-42', 'Schlauchhalter, Lenker, Gabel', 'Bremsschlauchhalter anbringen (Schlauch nach Seite 1-20 verlegen). Lenker (14-13) und Gabel (14-33) einbauen. Schaft mehrmals nach rechts und links bewegen: ruckfrei und spielfrei?', 'hose bridgeTop stemNut', '', ['v17', 'v12']],
    ['Einbau', '14-42', 'Lagervorspannung messen', 'Motorrad aufbocken (Vorderrad frei), Lenkung geradeaus. Zweiten Arm des HESD lösen (14-34), keine Züge/Kabel im Weg. Federwaage am Standrohr einhängen und messen. Abweichung: Einstellmutter nachstellen (14-36).', 'bridgeLow', '', [], [['Steuerkopflager-Vorspannung', '12–17 N (1,2–1,7 kgf)']]]
  ] },
  { id: 'bar', n: 'Lenker & HESD', pages: '14-10 bis 14-17, 14-34/35', fit: [0, 0.6, 0, 1.3], parts: barKit(), steps: [
    ['Ausbau', '14-10', 'Rechte Seite: Gewicht, Bremszylinder', 'Schraube heraus, rechtes Lenkergewicht ab. Stecker des Bremslichtschalters abziehen. Schrauben, Halter und Hauptbremszylinder abnehmen – Behälter aufrecht halten, damit keine Luft ins System gelangt.', 'wR mc mch', 'wR mc mch', []],
    ['Ausbau', '14-11', 'Rechter Schalter, Gaszuggehäuse', 'Schrauben herausdrehen, rechten Lenkerschalter abnehmen und das Gaszuggehäuse trennen.', 'swR tc', 'wR mc mch swR tc', []],
    ['Ausbau', '14-11', 'Linke Seite: Gewicht, Griff, Schalter', 'Linkes Lenkergewicht und Griff abnehmen, Kupplungsschalterstecker abziehen, linkes Schaltergehäuse abnehmen.', 'wL gripL swL', 'wR mc mch swR tc wL gripL swL', []],
    ['Ausbau', '14-12', 'Dämpferabdeckung und zweiter Arm', 'Klemmschraube der Kupplungshebelhalterung lösen. Abdeckung des Lenkungsdämpfers abnehmen (Lasche nicht beschädigen). Mutter abschrauben, zweiten Arm samt Scheibe von der oberen Brücke abnehmen.', 'cover arm', 'wR mc mch swR tc wL gripL swL cover arm', []],
    ['Ausbau', '14-12', 'Klemmschrauben lösen', 'Klemmschrauben an der oberen Gabelbrücke und am Lenker lösen.', 'bridge barL barR', 'wR mc mch swR tc wL gripL swL cover arm', []],
    ['Ausbau', '14-13', 'Obere Brücke und Lenker ab', 'Abdeckung, Steuerkopfschaftmutter und obere Brücke abnehmen – Stecker von Wegfahrsperrenempfänger und Zündschalter angeschlossen lassen. Lenker von den Gabelrohren ziehen, Kupplungshebelhalterung und Gasgriff abnehmen.', 'bridge nut barL barR', 'wR mc mch swR tc wL gripL swL cover arm bridge nut barL barR clutch throttle', []],
    ['Einbau', '14-13', 'Lenker montieren', 'Kupplungshebelhalterung an den linken Lenker, linken Lenker ans linke Gabelrohr. Gaszugnut am Gasgriff fetten, Gasgriff auf den rechten Lenker schieben, rechten Lenker montieren.', 'barL barR clutch throttle', 'wR mc mch swR tc wL gripL swL cover arm bridge nut', []],
    ['Einbau', '14-14', 'Obere Brücke festziehen', 'Bohrungen der oberen Brücke auf die Anschläge am Lenker ausrichten, Brücke aufsetzen. Schaftmutter anziehen, Abdeckung anbringen, dann obere Klemmschrauben und Lenkerklemmschrauben anziehen.', 'bridge nut barL barR', 'wR mc mch swR tc wL gripL swL cover arm', ['v12', 'v8', 'v7']],
    ['Einbau', '14-14', 'Zweiter Arm und Abdeckung', 'Scheibe an die Verbindung des zweiten Arms, Arm mit der oberen Brücke verbinden, Mutter anziehen. Abdeckung montieren (Lasche nicht beschädigen) und Schraube gut festziehen.', 'arm cover', 'wR mc mch swR tc wL gripL swL', ['v15']],
    ['Einbau', '14-15', 'Kupplungshalterung, linker Schalter', 'Stanzmarkierungen am Lenker und an der Kupplungshebelhalterung ausrichten, Klemmschraube festziehen. Linkes Schaltergehäuse: Stift in die Bohrung, erst vordere, dann hintere Schraube. Kupplungsschalterstecker einstecken.', 'clutch swL', 'wR mc mch swR tc wL gripL', ['e8']],
    ['Einbau', '14-15', 'Griff kleben, linkes Gewicht', 'Innenseite des Griffs und gesäubertes Lenkerende mit Honda Bond A o. gleichwertig bestreichen, nach 3–5 Minuten aufschieben und drehen; vor Benutzung 1 Stunde trocknen lassen. Linkes Lenkergewicht mit neuer Schraube anziehen.', 'gripL wL', 'wR mc mch swR tc', ['v1']],
    ['Einbau', '14-16', 'Gaszuggehäuse, rechter Schalter', 'Gaszuggehäuse: Stift in die Bohrung, erst obere, dann untere Schraube. Rechtes Schaltergehäuse: Führungsstift in die Bohrung, erst vordere, dann hintere Schraube.', 'tc swR', 'wR mc mch', ['e7']],
    ['Einbau', '14-16', 'Bremszylinder, rechtes Gewicht', 'Hauptbremszylinder ansetzen, Gehäusekante auf die Stanzmarkierung. Halter mit „UP“ nach oben, erst obere, dann untere Schraube. Bremslichtschalterstecker anschließen. Rechtes Lenkergewicht mit neuer Schraube.', 'mc mch wR', '', ['b5', 'v1']],
    ['Lenkergewicht', '14-17', 'Lenkergewicht zerlegen', 'Linken Griff und Gasgriff abziehen. Haltenase mit Schraubendreher oder Körner herunterdrücken; zum leichteren Ausbau Gewicht und Schraube vorübergehend montieren und Schmiermittel durchs Halteloch sprühen. Lenkergewicht und Innengewicht trennen – Haltering nicht wiederverwenden.', 'wL wR', 'gripL throttle wL wR', []],
    ['Lenkergewicht', '14-17', 'Lenkergewicht montieren', 'Neuen Haltering ans Innengewicht. Griffe anbauen. Vorsprünge und Nuten ausrichten, Lenkergewicht ans Innengewicht setzen, neue Schraube einsetzen. Gewicht in den Lenker setzen und drehen, bis die Nase des Halterings in die Bohrung einhakt.', 'wL wR', '', ['v1']],
    ['HESD', '14-34', 'HESD ausbauen', 'Luftfiltergehäuse ausbauen (6-74). Zündung aus, 2-poligen HESD-Stecker (braun) abziehen. Mutter abschrauben, zweiten Arm von der oberen Brücke, Scheibe abnehmen. Schrauben heraus und HESD aus dem Rahmen nehmen.', 'hesd arm cover', 'cover arm hesd', []],
    ['HESD', '14-35', 'HESD einbauen', 'Falls ausgebaut: Drehmomentarm in vorgegebener Höhe (1,3 mm) montieren. HESD mit neuen Schrauben am Rahmen anziehen. Scheibe, zweiter Arm, Mutter. Stecker fest anschließen, Luftfiltergehäuse einbauen (6-75).', 'hesd arm tarm', '', ['v18', 'v14', 'v15'], [['Höhe Drehmomentarm', '1,3 mm']]]
  ] }
];
// Schritte in Objekte umwandeln
KITS.forEach(k => { k.steps = k.steps.map(([ph, p, t, x, hl, off, tq, spec, tools]) => ({ ph, p, t, x, hl: hl === ALL ? ALL : hl.split(' ').filter(Boolean), off: off === ALL ? ALL : off.split(' ').filter(Boolean), tq: tq || [], spec: spec || [], tools: tools || [] })); });

const DIR14 = { wheel: [1.15, 0.45, 1.25], fork: [0.28, 0.18, 1], stem: [0.75, 0.3, 1], bar: [-0.9, 0.85, 0.75] };
KITS.forEach(k => { k.ch = 14; k.dir = DIR14[k.id]; k.d = k.d || ''; });

// Werkbank-Modell erst beim ersten Öffnen aufbauen
export function buildKit(k, scene, envMap) {
  if (k.g) return k;
  k.g = new THREE.Group(); k.g.visible = false; scene.add(k.g);
  k.P = k.parts.map(([id, n, build, ex, o]) => {
    const g = new THREE.Group(); build(g); k.g.add(g);
    const p = { id, n, g, ex, k: 0, tk: 0, tags: o.tags || [], d: o.d || '', t: o.t || [], s: o.s || [], kit: k, meshes: [] };
    g.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); if (envMap && m.material.isMeshStandardMaterial) m.material.envMap = envMap; m.userData.kp = p; m.userData.base = { o: m.material.opacity, t: m.material.transparent, e: m.material.emissive.clone(), ei: m.material.emissiveIntensity }; p.meshes.push(m); } });
    return p;
  });
  k.PI = Object.fromEntries(k.P.map(p => [p.id, p]));
  return k;
}
export const TAGINFO = { new: ['Neuteil', 'aloc'], grease: ['Fetten', 'oil'], oil: ['Ölen', 'oil'], fork: ['Gabelöl', 'oil'], aloc: ['ALOC – neu', 'aloc'], unut: ['U-Mutter', 'unut'], bond: ['Kleber', 'loc'], loc: ['Gewindesicherung', 'loc'] };
// Bauteil am Motorrad → passende Werkbänke
export const KIT_FOR = { tireF: ['wheel'], rimF: ['wheel'], axleF: ['wheel'], spacerF: ['wheel'], discFL: ['wheel', 'calf'], discFR: ['wheel', 'calf'], calFL: ['calf'], calFR: ['calf'], mcf: ['mcfr'], lines: ['mcfr'],
  forkL: ['fork'], forkR: ['fork'], ytop: ['stem'], ybot: ['stem'], bars: ['bar'], hesd: ['bar'],
  tireR: ['rwheel'], rimR: ['rwheel'], axleR: ['rwheel'], sprocket: ['rwheel'], discR: ['rwheel', 'calr'], swing: ['rsus'], shock: ['rsus'], link: ['rsus'], calR: ['calr'], mcr: ['mcrr'], pegs: ['mcrr'],
  clutch: ['clutch', 'stcl'], alt: ['alt'], sump: ['oilp'], pump: ['kuehl'], rad: ['rad'], fans: ['rad'], head: ['head'], vcover: ['head'], plugs: ['head'], case: ['gearbox', 'crank'], block: ['crank'], pinion: ['gearbox'], tb: ['tb'], inj2: ['tb'], tank: ['fpump'] };
