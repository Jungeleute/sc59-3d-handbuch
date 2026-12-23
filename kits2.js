// Werkbänke Fahrwerk und Bremsen – Werkstatthandbuch Kapitel 15 und 16
import * as THREE from 'three';
import { V, K, TAU, mesh, rz, ry, tz, ty, cz, cy, orz, ory, rodv, pipe, outline, plz, ply, circ, bx, polar, gearz, bolt, nutz, bearz, needz, spr, snapz, many, at, grp, defKit } from './kh.js';
import { tire, rim, disc, DETAIL, D } from './detail.js';

const L = V(0, 0, -1), R = V(0, 0, 1), UP = V(0, 1, 0), DN = V(0, -1, 0), NEU = 'Immer erneuern.', H = 0.4, C = V(0, H, 0);
const bz = (g, n, R0, z, d, len, dir, kind, a0 = 0, mat) => polar(n, R0, a0).forEach(([x, y]) => g.add(bolt(d, len, V(x, H + y, z), dir, mat, kind)));

const rwheel = defKit({
  id: 'rwheel', n: 'Hinterrad', ch: 15, pages: '15-6 bis 15-13', dir: [0.75, 0.4, -1.15], d: 'Rad, Ruckdämpfer, Kettenradflansch, drei Radlager, Kettenrad und Bremsscheibe.',
  parts: a => {
    a('tire', 'Reifen 190/50ZR17', g => g.add(tire(C, 0.216, 0.316, 0.185, D.rubber)), [-0.95, 0, 0], { d: 'Nur schlauchlose Reifen (TUBELESS). Auswuchtmarkierung neben das Ventil, Drehrichtungspfeil beachten.', s: [['Luftdruck kalt', '290 kPa'], ['Mindestprofil', '2,0 mm']] });
    a('rim', 'Felge mit Radnabe', g => { rim(g, C, 0.155); g.add(tz(0.044, 0.0265, 0.1, K.blk, 0, H, 0)); }, [0, 0, 0], { d: 'Bezug – bleibt stehen.', s: [['Felgenschlag radial / axial', 'max. 2,0 mm']] });
    a('damp', 'Ruckdämpfer (Gummi, 5 Paar)', g => polar(5, 0.052, 0.3).forEach(([x, y, w]) => { const m = bx(0.036, 0.046, 0.028, K.rub, x, H + y, -0.062, [0, 0, w], 0.008); g.add(m); }), [0, 0, -0.15], { d: 'Bei Beschädigung oder Verschleiß alle zusammen ersetzen.' });
    a('oring', 'O-Ring der Nabe', g => g.add(orz(0.038, 0.0018, K.rub, 0, H, -0.079)), [0, 0, -0.24], { tags: ['new', 'grease'], d: 'Neuen O-Ring fetten und in die Nut der Nabe setzen.' });
    a('flange', 'Kettenradflansch', g => { g.add(tz(0.076, 0.028, 0.012, K.blk, 0, H, -0.088)); g.add(tz(0.038, 0.028, 0.034, K.blk, 0, H, -0.1)); polar(5, 0.052, 0.93).forEach(([x, y, w]) => g.add(bx(0.04, 0.009, 0.028, K.blk, x, H + y, -0.072, [0, 0, w]))); polar(6, 0.064).forEach(([x, y]) => g.add(rodv(V(x, H + y, -0.09), V(x, H + y, -0.128), 0.005, K.steel))); }, [0, 0, -0.32], { d: 'Trägt das Kettenrad, greift mit Rippen in die Ruckdämpfer.' });
    a('bearF', 'Flanschlager (28 × 56 × 15)', g => g.add(bearz(0.028, 0.0135, 0.015, 0, H, -0.1)), [0, 0, -0.4], { tags: ['new'], d: 'Ausgebaute Lager nie wiederverwenden. Drehmarkierung nach außen eintreiben.' });
    a('sealL', 'Staubdichtring links', g => { g.add(tz(0.029, 0.02, 0.007, K.rub, 0, H, -0.113)); g.add(orz(0.0205, 0.0014, K.rub, 0, H, -0.115)); }, [0, 0, -0.45], { tags: ['new', 'grease'], d: 'Lippe fetten.' });
    a('sprocket', 'Kettenrad 42 Zähne', g => { g.add(gearz(42, 0.107, 0.006, K.dark, 0, H, -0.112, 0.045, [6, 0.064, 0.0052])); }, [0, 0, -0.42], { d: 'Verschlissenes Kettenrad immer zusammen mit Antriebskette und Ritzel ersetzen.' });
    a('nuts', 'Kettenradmuttern (6)', g => polar(6, 0.064).forEach(([x, y]) => g.add(nutz(10, x, H + y, -0.121))), [0, 0, -0.52], { tags: ['unut'], t: ['h2'], d: 'Über Kreuz in zwei bis drei Durchgängen anziehen.' });
    a('collarL', 'Seitliche Distanzhülse links', g => { g.add(tz(0.02, 0.0112, 0.03, K.alu, 0, H, -0.13)); g.add(tz(0.026, 0.0112, 0.004, K.alu, 0, H, -0.146)); }, [0, 0, -0.58], {});
    a('plateL', 'Achsplatte links', g => g.add(plz(outline([[-0.035, -0.02], [0.03, -0.02], [0.03, 0.02], [-0.035, 0.02]], false, [[0, 0, 0.0112]]), 0.008, K.alu, 0, H, -0.156)), [0, 0, -0.66], { d: 'Wird mit der Achse von links herausgezogen; Markierung für den Kettendurchhang.' });
    a('axle', 'Hinterachse', g => { g.add(cz(0.011, 0.35, K.steel, 0, H, 0.01)); g.add(plz(outline(polar(6, 0.019), false), 0.013, K.steel, 0, H, -0.168)); }, [0, 0, -0.95], { tags: ['grease'], d: 'Von links einschieben, dünn fetten.', s: [['Schlag', 'max. 0,2 mm']] });
    a('bearL', 'Radlager links (6005)', g => g.add(bearz(0.0235, 0.0125, 0.012, 0, H, -0.044)), [0, 0, -0.1], { tags: ['new'], d: 'Wird als letztes Lager eingetrieben, bis es die Distanzhülse berührt.' });
    a('spacer', 'Distanzhülse innen', g => g.add(tz(0.016, 0.0115, 0.076, K.alu, 0, H, 0)), [0, 0.33, 0], { d: 'Zwischen den Radlagern – nicht vergessen.' });
    a('bearR', 'Radlager rechts (6205)', g => g.add(bearz(0.026, 0.0125, 0.015, 0, H, 0.045)), [0, 0, 0.12], { tags: ['new'], d: 'Wird zuerst senkrecht eingetrieben, bis es ganz sitzt. Drehmarkierung nach außen.' });
    a('disc', 'Bremsscheibe hinten', g => g.add(disc(0.11, 0.062, 14, D.disc, C, 0.082)), [0, 0, 0.26], { d: 'Markierung nach außen.', s: [['Stärke', 'min. 4,0 mm'], ['Schlag', 'max. 0,30 mm']] });
    a('dbolt', 'Bremsscheibenschrauben (4)', g => bz(g, 4, 0.069, 0.086, 8, 0.02, R, 'button', 0.4), [0, 0, 0.36], { tags: ['aloc'], t: ['h1'], d: 'ALOC-Schrauben: ' + NEU });
    a('sealR', 'Staubdichtring rechts', g => { g.add(tz(0.028, 0.02, 0.007, K.rub, 0, H, 0.06)); g.add(orz(0.0205, 0.0014, K.rub, 0, H, 0.062)); }, [0, 0, 0.21], { tags: ['new', 'grease'], d: 'Lippe fetten.' });
    a('collarR', 'Seitliche Distanzhülse rechts', g => { g.add(tz(0.02, 0.0112, 0.03, K.alu, 0, H, 0.082)); g.add(tz(0.026, 0.0112, 0.004, K.alu, 0, H, 0.098)); }, [0, 0, 0.36], {});
    a('brk', 'Bremssattel mit Halterung', g => { g.add(plz(outline([[-0.026, -0.026], [0.03, -0.024], [0.045, 0.03], [0.03, 0.1], [-0.02, 0.105], [-0.03, 0.03]], true, [[0, 0, 0.0115]]), 0.012, K.blk, 0, H, 0.108)); g.add(bx(0.075, 0.042, 0.05, K.castD, 0.008, H + 0.098, 0.09, [0, 0, 0.2], 0.012)); g.add(bolt(10, 0.02, V(0.03, H + 0.075, 0.116), R)); }, [0.02, 0.1, 0.5], { d: 'Führung der Halterung auf die Schiene der Schwinge setzen. Bremspedal bei ausgebautem Rad nicht betätigen.' });
    a('plateR', 'Achsplatte und Scheibe rechts', g => { g.add(plz(outline([[-0.035, -0.02], [0.03, -0.02], [0.03, 0.02], [-0.035, 0.02]], false, [[0, 0, 0.0112]]), 0.008, K.alu, 0, H, 0.158)); g.add(tz(0.02, 0.0112, 0.003, K.steel, 0, H, 0.165)); }, [0, 0, 0.62], {});
    a('nut', 'Hinterachsmutter', g => { g.add(nutz(22, 0, H, 0.176, K.steel, 0.016)); g.add(tz(0.024, 0.0112, 0.003, K.steel, 0, H, 0.169)); }, [0, 0, 0.72], { tags: ['unut'], t: ['h3'] });
  },
  steps: [
    ['Ausbau', '15-6', 'Achsmutter und Scheibe', 'Motorrad sicher aufbocken, Hinterrad vom Boden. Antriebskette lockern (4-23). Hinterachsmutter, Scheibe und Achsplatte abnehmen.', '-nut -plateR'],
    ['Ausbau', '15-6', 'Achse herausziehen', 'Rad nach vorn schieben und die Kette vom Kettenrad nehmen. Rad abstützen, Achse mit linker Achsplatte nach links herausziehen.', '-axle -plateL'],
    ['Ausbau', '15-6', 'Bremssattelhalter und Distanzhülsen', 'Bremssattelhalterung vom Rad trennen und abstützen, Bremsschlauch nicht verdrehen. Bremspedal jetzt nicht betätigen. Seitliche Distanzhülsen abnehmen.', '-brk -collarL -collarR'],
    ['Inspektion', '15-7', 'Achse, Lager und Felge prüfen', 'Achse in V-Blöcke legen und Schlag messen. Lagerinnenringe von Hand drehen: müssen leicht und ruhig laufen, Außenringe fest sitzen. Felge auf dem Zentrierständer prüfen.', 'axle bearL bearR bearF rim', [], [['Achsschlag', 'max. 0,2 mm'], ['Felgenschlag', 'max. 2,0 mm']]],
    ['Zerlegen', '15-8', 'Kettenrad abnehmen', 'Muttern über Kreuz lösen, Kettenrad abnehmen.', '-nuts -sprocket'],
    ['Zerlegen', '15-8', 'Flansch und Ruckdämpfer', 'Kettenradflansch aus der Nabe ziehen, linken Staubdichtring entfernen. Ruckdämpfer und O-Ring herausnehmen.', '-sealL -flange -bearF -damp -oring'],
    ['Zerlegen', '15-8', 'Bremsscheibe', 'Schrauben und Bremsscheibe entfernen, rechten Staubdichtring herausnehmen.', '-dbolt -disc -sealR'],
    ['Zerlegen', '15-9', 'Radlager austreiben', 'Auszieherkopf ins Lager setzen, von der Gegenseite mit dem Schaft das Lager austreiben. Distanzhülse entnehmen, zweites Lager austreiben. Flanschlager austreiben.', '-bearR -spacer -bearL', [], [], [['Lagerauszieherkopf, 25 mm', '07746-0050800'], ['Lagerauszieherschaft', '07GGD-0010100']]],
    ['Zusammenbau', '15-10', 'Radlager eintreiben', 'Neue Lager fetten. Zuerst das rechte Lager (6205) senkrecht eintreiben, bis es ganz sitzt; Drehmarkierung nach außen. Distanzhülse einsetzen, dann das linke Lager (6005).', '+bearR +spacer +bearL', [], [], [['Eintreibwerkzeug', '07749-0010000'], ['Vorsatz 52 × 55 mm', '07746-0010400'], ['Vorsatz 42 × 47 mm', '07746-0010300'], ['Führung 25 mm', '07746-0040600']]],
    ['Zusammenbau', '15-11', 'Ruckdämpfer, O-Ring, Flansch', 'Flanschlager eintreiben, Ruckdämpfer in die Nabe setzen. Neuen O-Ring fetten und in die Nut legen, Flansch einschieben, neuen Staubdichtring eindrücken.', '+damp +oring +flange +bearF +sealL'],
    ['Zusammenbau', '15-12', 'Kettenrad und Bremsscheibe', 'Kettenrad montieren, Muttern über Kreuz anziehen. Bremsscheibe entfetten, neue ALOC-Schrauben über Kreuz anziehen. Rechten Staubdichtring fetten und einsetzen.', '+sprocket +nuts +disc +dbolt +sealR', ['h2', 'h1']],
    ['Einbau', '15-13', 'Rad einsetzen', 'Distanzhülsen einsetzen. Halterung auf die Schwingenschiene, Rad in die Schwinge, Scheibe zwischen die Beläge führen – Beläge nicht beschädigen. Kette auflegen.', '+collarL +collarR +brk'],
    ['Einbau', '15-13', 'Achse und Mutter', 'Achse mit linker Platte von links einschieben, rechte Platte, Scheibe und Mutter montieren. Kettendurchhang einstellen (4-23), Achsmutter anziehen. Bremse mehrmals betätigen.', '+axle +plateL +plateR +nut', ['h3'], [['Kettendurchhang', '25–35 mm']]]
  ]
});

const rsus = defKit({
  id: 'rsus', n: 'Schwinge, Federbein, Umlenkung', ch: 15, pages: '15-13 bis 15-24', dir: [0.85, 0.5, 1], d: 'Schwinge mit Lagerung, Federbein und Unit-Pro-Link-Hebelei.',
  parts: a => {
    const z = 0.12, px = -0.15, py = 0.42, sc = V(-0.2, 0.56), u = V(0.18, 1).normalize();
    a('swing', 'Schwinge', g => {
      [-1, 1].forEach(s => { const m = plz(outline([[-0.115, 0.385], [-0.105, 0.455], [-0.2, 0.5], [-0.34, 0.545], [-0.5, 0.49], [-0.62, 0.4], [-0.74, 0.345], [-0.745, 0.285], [-0.6, 0.305], [-0.47, 0.36], [-0.33, 0.4], [-0.2, 0.385]], true, [[px, py, 0.022], [-0.705, 0.311, 0.012]]), 0.034, D.satin, 0, 0, s * 0.125, 0.006); g.add(m); g.add(bx(0.07, 0.034, 0.006, K.alu, -0.705, 0.311, s * 0.145)); });
      g.add(bx(0.085, 0.09, 0.22, D.satin, -0.27, 0.45, 0, null, 0.02)); g.add(tz(0.032, 0.0235, 0.26, D.satin, px, py, 0)); [-1, 1].forEach(s => g.add(bx(0.03, 0.07, 0.014, D.satin, -0.27, 0.385, s * 0.03, null, 0.01)));
    }, [-0.12, 0, 0], { d: 'Aluminium-Schwinge. Auf Risse und Verzug prüfen.' });
    a('pivot', 'Schwingenlagerbolzen', g => { g.add(cz(0.011, 0.33, K.steel, px, py, 0)); g.add(plz(outline(polar(6, 0.018), false), 0.012, K.steel, px, py, 0.17)); }, [0, 0, 0.55], { tags: ['grease'], d: 'Dünn fetten.' });
    a('pnut', 'Schwingenlagermutter', g => g.add(nutz(22, px, py, -0.165, K.steel, 0.016)), [0, 0, -0.42], { tags: ['unut'], t: ['h8'] });
    a('colL', 'Lagerhülse links', g => g.add(tz(0.016, 0.0112, 0.045, K.steel, px, py, -0.125)), [0, 0, -0.33], { tags: ['grease'] });
    a('colR', 'Lagerhülse rechts', g => g.add(tz(0.016, 0.0112, 0.03, K.steel, px, py, 0.135)), [0, 0, 0.42], { tags: ['grease'] });
    a('dsL', 'Staubdichtringe links', g => { g.add(tz(0.023, 0.016, 0.006, K.rub, px, py, -0.142)); g.add(tz(0.023, 0.016, 0.006, K.rub, px, py, -0.1)); }, [0, 0, -0.26], { tags: ['new', 'grease'] });
    a('dsR', 'Staubdichtringe rechts', g => { g.add(tz(0.023, 0.016, 0.006, K.rub, px, py, 0.144)); g.add(tz(0.023, 0.016, 0.006, K.rub, px, py, 0.082)); }, [0, 0, 0.35], { tags: ['new', 'grease'] });
    a('nL', 'Nadellager links', g => g.add(needz(0.0232, 0.0162, 0.03, px, py, -0.122)), [0, 0, -0.19], { tags: ['new', 'grease'], d: 'Einpresstiefe 6,0–7,0 mm ab Außenkante.', s: [['Einpresstiefe', '6,0–7,0 mm']] });
    a('nR', 'Nadellager rechts', g => g.add(needz(0.0232, 0.0162, 0.026, px, py, 0.1)), [0, 0, 0.17], { tags: ['new', 'grease'] });
    a('bR', 'Kugellager rechts', g => g.add(bearz(0.0232, 0.0112, 0.012, px, py, 0.122)), [0, 0, 0.23], { tags: ['new'], d: 'Mit Sicherungsring gehalten.' });
    a('sR', 'Sicherungsring', g => g.add(snapz(0.0225, 0.001, px, py, 0.13)), [0, 0, 0.29], { d: 'Muss rundum in der Nut sitzen.' });
    a('sp', 'Distanzhülse', g => g.add(tz(0.015, 0.0112, 0.17, K.alu, px, py, 0)), [0.3, 0, 0], {});
    a('shock', 'Hinterradstoßdämpfer', g => {
      const b = V(-0.245, 0.35), t = V(-0.19, 0.66), at2 = q => b.clone().lerp(t, q);
      g.add(rodv(at2(0.02), at2(0.32), 0.0068, K.steel)); g.add(rodv(at2(0.3), at2(0.9), 0.021, K.gold, 32)); g.add(rodv(at2(0.86), at2(0.97), 0.025, K.alu, 32));
      g.add(spr(at2(0.12), at2(0.8), 0.033, 6.6, 0.0058, K.red)); g.add(rodv(at2(0.08), at2(0.12), 0.04, K.alu, 32)); g.add(rodv(at2(0.8), at2(0.86), 0.04, K.alu, 32)); g.add(rodv(at2(0.72), at2(0.8), 0.03, K.blk, 32));
      g.add(rodv(at2(0.92).add(V(0.045, 0)), at2(0.6).add(V(0.055, 0)), 0.019, K.gold, 32)); g.add(bx(0.05, 0.03, 0.03, K.alu, at2(0.93).x + 0.02, at2(0.93).y, 0));
      g.add(tz(0.017, 0.009, 0.032, K.alu, t.x, t.y, 0)); g.add(bx(0.034, 0.03, 0.036, K.alu, b.x, b.y + 0.012, 0)); g.add(cz(0.006, 0.01, K.blue, at2(0.93).x + 0.03, at2(0.93).y, -0.018));
    }, [0.02, 0.38, 0], { d: 'Einbau mit dem Druckstufeneinsteller nach links. Stickstoffgefüllt – nicht zerlegen; vor der Entsorgung Stickstoff ablassen (15-17).', s: [['Vorspannung', '10 Stufen, Standard 4'], ['Druckstufe', 'Standard 2 Umdr. von hart'], ['Zugstufe', 'Standard 2 Umdr. von hart']] });
    a('ub', 'Obere Dämpferschraube und Mutter', g => { g.add(bolt(10, 0.07, V(-0.19, 0.66, 0.036), R)); g.add(nutz(10, -0.19, 0.66, -0.03)); }, [0.02, 0.38, 0.22], { tags: ['unut'], t: ['h4'] });
    a('lb', 'Untere Dämpferschraube und Mutter', g => { g.add(bolt(10, 0.07, V(-0.245, 0.35, 0.036), R)); g.add(nutz(10, -0.245, 0.35, -0.03)); }, [0, 0, 0.32], { tags: ['unut'], t: ['h4'] });
    a('sph', 'Gelenklager oben mit Anschlagring', g => { g.add(tz(0.0145, 0.0075, 0.016, K.steel, -0.19, 0.66, 0)); g.add(snapz(0.0145, 0.0008, -0.19, 0.66, 0.01)); [-1, 1].forEach(s => g.add(tz(0.0145, 0.009, 0.004, K.rub, -0.19, 0.66, s * 0.015))); }, [0.02, 0.38, -0.2], { tags: ['new'], d: 'Linker Staubdichtring ist größer als der rechte.' });
    a('link', 'Umlenkhebel (Verbindungsarm)', g => { const s = outline([[-0.29, 0.335], [-0.245, 0.33], [-0.2, 0.31], [-0.19, 0.335], [-0.235, 0.37], [-0.275, 0.4], [-0.292, 0.385]], true, [[-0.27, 0.382, 0.008], [-0.245, 0.35, 0.006], [-0.203, 0.322, 0.007]]); [-1, 1].forEach(k => g.add(plz(s, 0.01, K.alu, 0, 0, k * 0.027, 0.003))); g.add(tz(0.013, 0.0085, 0.05, K.alu, -0.27, 0.382, 0)); }, [0, -0.2, 0], { d: 'Gelenke mit Molybdändisulfidfett schmieren.' });
    a('lbolt', 'Schraube Umlenkhebel–Schwinge', g => { g.add(bolt(10, 0.085, V(-0.27, 0.382, 0.044), R)); g.add(nutz(10, -0.27, 0.382, -0.04)); }, [0, -0.2, 0.26], { tags: ['unut'], t: ['h5'] });
    a('rod', 'Anlenkstrebe', g => { g.add(plz(outline([[-0.215, 0.31], [-0.19, 0.306], [-0.075, 0.33], [-0.06, 0.345], [-0.075, 0.36], [-0.19, 0.336], [-0.215, 0.334]], true, [[-0.203, 0.322, 0.008], [-0.076, 0.345, 0.008]]), 0.024, K.alu, 0, 0, 0, 0.004)); }, [0.12, -0.24, 0], {});
    a('rbolt', 'Schrauben der Anlenkstrebe', g => [[-0.203, 0.322], [-0.076, 0.345]].forEach(([x, y]) => { g.add(bolt(10, 0.075, V(x, y, 0.038), R)); g.add(nutz(10, x, y, -0.036)); }), [0.12, -0.24, 0.26], { tags: ['unut'], t: ['h9'] });
    a('ln', 'Nadellager der Hebelei', g => [[-0.27, 0.382], [-0.203, 0.322], [-0.076, 0.345]].forEach(([x, y]) => { g.add(needz(0.0125, 0.0085, 0.02, x, y, 0)); g.add(tz(0.0083, 0.0052, 0.04, K.steel, x, y, 0)); }), [0.06, -0.24, -0.2], { tags: ['new', 'grease'], d: 'Einpresstiefe Hebel 5,2–5,7 mm, Schwingenseite 5,5–6,0 mm, unteres Dämpferlager 7,5–8,0 mm. MoS₂-Fett.' });
    a('slider', 'Kettengleitschutz', g => { g.add(plz(outline([[-0.1, 0.45], [-0.2, 0.51], [-0.34, 0.556], [-0.37, 0.548], [-0.34, 0.538], [-0.2, 0.488], [-0.12, 0.44], [-0.11, 0.395], [-0.095, 0.4]], true), 0.02, K.rub, 0, 0, -0.152, 0.003)); }, [0, 0.06, -0.24], { tags: ['aloc'], t: ['h7'], d: 'Bei Erreichen der Verschleißanzeige ersetzen.' });
    a('ccase', 'Antriebskettengehäuse', g => g.add(plz(outline([[-0.36, 0.565], [-0.5, 0.52], [-0.6, 0.455], [-0.6, 0.435], [-0.5, 0.49], [-0.36, 0.545]], true), 0.03, K.plast, 0, 0, -0.16, 0.002)), [0, 0.16, -0.28], { t: ['h6'] });
  },
  steps: [
    ['Federbein', '15-14', 'Vorbereitung', 'Schalldämpfer ausbauen (3-24). Motorrad so abstützen, dass das Hinterrad entlastet ist; Kraftstofftank anheben.', 'shock'],
    ['Federbein', '15-14', 'Schrauben entfernen', 'Untere Dämpferschraube und die Schraube Umlenkhebel–Schwinge ausbauen, dann die obere Dämpferschraube.', '-lb -lbolt -ub', ['h4', 'h5']],
    ['Federbein', '15-14', 'Federbein herausnehmen', 'Stoßdämpfer nach unten beziehungsweise oben aus der Schwinge herausnehmen.', '-shock -sph'],
    ['Federbein', '15-15', 'Prüfen, Gelenklager wechseln', 'Dämpferstange, Dämpfer (Ölaustritt) und Feder prüfen. Oberes Gelenklager: Staubdichtringe und Anschlagring entfernen, Lager auspressen. Unteres Nadellager auf 7,5–8,0 mm einpressen.', 'shock sph', [], [['Tiefe unteres Nadellager', '7,5–8,0 mm']], [['Treibwerkzeug für Lager', '07GMD-KT80100']]],
    ['Umlenkung', '15-13', 'Hebelei ausbauen', 'Schrauben der Anlenkstrebe und des Umlenkhebels herausdrehen, Hebel und Strebe abnehmen.', '-rbolt -rod -link'],
    ['Umlenkung', '15-14', 'Lager der Hebelei', 'Hülsen und Staubdichtringe herausnehmen, Nadellager auf Verschleiß prüfen. Neue Lager mit der Markierung nach außen einpressen, MoS₂-Fett verwenden.', '-ln', [], [['Einpresstiefe Umlenkhebel', '5,2–5,7 mm'], ['Einpresstiefe Schwinge', '5,5–6,0 mm']]],
    ['Schwinge', '15-18', 'Vorarbeiten Schwinge', 'Hinterrad und Stoßdämpfer ausbauen, Radabdeckung C abnehmen, Bremsschlauchhalter lösen. Kettengehäuse abnehmen.', '-ccase', ['b17']],
    ['Schwinge', '15-18', 'Schwinge ausbauen', 'Schwingenlagermutter abschrauben, Lagerbolzen herausziehen und die Schwinge nach hinten herausnehmen.', '-pnut -pivot -swing'],
    ['Schwinge', '15-19', 'Schwinge zerlegen', 'Kettengleitschutz abschrauben. Lagerhülsen und Staubdichtringe entfernen, Distanzhülse herausnehmen.', '-slider -colL -colR -dsL -dsR -sp'],
    ['Schwinge', '15-20', 'Schwingenlager wechseln', 'Sicherungsring entfernen. Rechts Kugellager und Nadellager, links Nadellager auspressen. Neue Lager fetten und einpressen.', '-sR -bR -nR -nL', [], [['Tiefe linkes Nadellager', '6,0–7,0 mm']]],
    ['Zusammenbau', '15-22', 'Lager und Hülsen', 'Lager, Sicherungsring, Distanzhülse, neue Staubdichtringe und Lagerhülsen montieren. Gleitschutz mit neuen Schrauben befestigen.', '+nL +nR +bR +sR +sp +dsL +dsR +colL +colR +slider', ['h7']],
    ['Zusammenbau', '15-23', 'Schwinge einbauen', 'Schwinge zwischen Rahmen und Motor einsetzen, Lagerbolzen dünn fetten, von rechts einschieben, Mutter anziehen. Kettengehäuse montieren.', '+swing +pivot +pnut +ccase', ['h8', 'h6']],
    ['Zusammenbau', '15-14', 'Hebelei und Federbein', 'Strebe und Umlenkhebel montieren. Stoßdämpfer mit dem Druckstufeneinsteller nach links einsetzen. Alle Schrauben erst lose, dann auf Drehmoment anziehen.', '+ln +link +rod +rbolt +shock +sph +ub +lb +lbolt', ['h4', 'h5', 'h9']]
  ]
});

const S0 = V(0, H, 0);
const calf = defKit({
  id: 'calf', n: 'Bremssattel vorn', ch: 16, pages: '16-8 bis 16-10, 16-27 bis 16-29', dir: [0.85, 0.42, 1], d: 'Radial verschraubter Vierkolben-Sattel mit Belägen, Kolben und Dichtungen.',
  parts: a => {
    const px = [[-0.024, 0.01605, 'A'], [0.026, 0.0151, 'B']], out = [[-0.06, -0.018], [-0.04, -0.03], [0.04, -0.03], [0.062, -0.018], [0.066, 0.006], [0.05, 0.03], [0.02, 0.034], [-0.02, 0.034], [-0.05, 0.03], [-0.064, 0.006]];
    const half = (g, s) => { g.add(plz(outline(out, true, px.map(([x, , ]) => [x, 0, 0.0172])), 0.018, K.castD, 0, H, s * 0.021, 0.003)); g.add(plz(outline(out.map(([x, y]) => [x * 0.96, y * 0.94])), 0.009, K.castD, 0, H, s * 0.034, 0.004)); px.forEach(([x]) => g.add(cz(0.019, 0.008, K.castD, x, H, s * 0.041))); g.add(bx(0.1, 0.012, 0.014, K.castD, 0, H + 0.036, s * 0.013, null, 0.004)); };
    a('body', 'Sattelkörper', g => { half(g, 1); [-0.048, 0.05].forEach(x => { g.add(bx(0.016, 0.05, 0.03, K.castD, x, H, 0, null, 0.004)); }); }, [0, 0, 0], { d: 'Bezug – bleibt stehen. Zylinder auf Riefen prüfen.', s: [['Zylinder A', 'max. 32,130 mm'], ['Zylinder B', 'max. 30,330 mm']] });
    a('body2', 'Innere Sattelhälfte', g => { half(g, -1); }, [0, 0, -0.34], { d: 'Nur zur Darstellung getrennt gezeigt – das Handbuch beschreibt kein Teilen des Sattels.' });
    [[1, 'außen'], [-1, 'innen']].forEach(([s, n], i) => {
      a('ps' + i, 'Kolbendichtringe ' + n, g => px.forEach(([x, r]) => g.add(tz(r + 0.0022, r, 0.0028, K.seal, x, H, s * 0.02))), [0, 0, s > 0 ? -0.055 : -0.285], { tags: ['new'], d: 'Mit neuer Bremsflüssigkeit DOT 4 bestreichen, in die hintere Nut.' });
      a('ds' + i, 'Staubdichtringe ' + n, g => px.forEach(([x, r]) => g.add(tz(r + 0.0022, r, 0.0022, K.rub, x, H, s * 0.0145))), [0, 0, s > 0 ? -0.08 : -0.26], { tags: ['new'], d: 'Mit Silikonfett bestreichen, in die vordere Nut.' });
      a('pi' + i, 'Kolben ' + n + ' (A groß, B klein)', g => px.forEach(([x, r]) => g.add(rz([[0, -0.012], [r, -0.012], [r, 0.012], [r - 0.004, 0.012], [r - 0.004, -0.007], [0, -0.007], [0, -0.012]], K.alu, x, H, s * 0.021 * 1))), [0, 0, s > 0 ? -0.12 : -0.22], { d: 'Öffnung zur Belagseite einsetzen.', s: [['Kolben A', 'min. 31,967 mm'], ['Kolben B', 'min. 30,167 mm']] });
      a('pad' + i, 'Bremsbelag ' + n, g => { g.add(plz(outline([[-0.045, -0.02], [0.045, -0.02], [0.047, 0.016], [0.015, 0.03], [0.008, 0.036], [-0.008, 0.036], [-0.015, 0.03], [-0.047, 0.016]], false, [[0, 0.03, 0.0028]]), 0.0045, K.dark, 0, H + 0.002, s * 0.0085)); g.add(plz(outline([[-0.042, -0.018], [0.042, -0.018], [0.044, 0.014], [-0.044, 0.014]], false), 0.0045, K.fric, 0, H + 0.001, s * 0.0038)); g.add(bx(0.0016, 0.03, 0.001, K.blk, 0, H, s * 0.0014)); }, [0, 0.13, s * 0.03], { d: 'Beläge immer paarweise ersetzen. Verschleißgrenze: Nut.', t: [] });
    });
    a('spring', 'Belagfeder', g => { g.add(plz(outline([[-0.03, 0.036], [0.03, 0.036], [0.034, 0.04], [0.012, 0.044], [-0.012, 0.044], [-0.034, 0.04]], true), 0.02, K.steel, 0, H, 0, 0.0004)); }, [0, 0.24, 0], { d: 'Lage beachten: Pfeil in Drehrichtung.' });
    a('pin', 'Belagstifte (2)', g => [-0.012, 0.012].forEach(x => g.add(bolt(6, 0.06, V(x, H + 0.03, 0.044), R, K.steel, 'socket'))), [0, 0.0, 0.2], { t: ['b10'], d: 'Vor dem Abnehmen des Sattels lösen.' });
    a('bolts', 'Sattelschrauben (2)', g => [-0.075, 0.078].forEach(x => { g.add(tz(0.012, 0.0055, 0.03, K.castD, x, H, 0)); g.add(bolt(10, 0.055, V(x, H, 0.02), R)); }), [0, 0, 0.3], { tags: ['aloc'], t: ['b6'], d: NEU });
    a('bleed', 'Entlüftungsventil mit Kappe', g => { g.add(rodv(V(0.055, H + 0.028, 0.03), V(0.066, H + 0.055, 0.03), 0.004, K.steel)); g.add(rodv(V(0.064, H + 0.05, 0.03), V(0.071, H + 0.067, 0.03), 0.0052, K.rub)); }, [0.09, 0.08, 0.04], { t: ['b15'] });
    a('hose', 'Bremsschlauch, Hohlschraube, Dichtscheiben', g => { g.add(bolt(10, 0.022, V(-0.055, H + 0.03, 0.055), R)); [0.036, 0.05].forEach(z => g.add(tz(0.0085, 0.005, 0.0016, K.cop, -0.055, H + 0.03, z))); g.add(tz(0.0105, 0.0052, 0.011, K.steel, -0.055, H + 0.03, 0.043)); g.add(pipe([V(-0.063, H + 0.035, 0.043), V(-0.09, H + 0.06, 0.05), V(-0.1, H + 0.12, 0.05)], 0.005, K.rub)); }, [-0.08, 0.06, 0.16], { tags: ['new'], t: ['b12'], d: 'Dichtscheiben immer erneuern, Schlauchanschluss am Anschlag anlegen.' });
  },
  steps: [
    ['Beläge', '16-8', 'Belagstifte lösen', 'Kein Fett oder Bremsflüssigkeit auf Beläge und Scheibe bringen. Belagstifte lösen, solange der Sattel noch montiert ist.', 'pin', ['b10']],
    ['Beläge', '16-8', 'Sattel abnehmen', 'Sattelschrauben entfernen, Sattel von der Scheibe ziehen. Schrauben nicht wiederverwenden.', '-bolts'],
    ['Beläge', '16-9', 'Beläge herausnehmen', 'Kolben vorsichtig ganz zurückdrücken – vorher Flüssigkeitsstand im Behälter prüfen. Belagstifte herausdrehen, Beläge und Feder entnehmen.', '-pin -pad0 -pad1 -spring'],
    ['Beläge', '16-9', 'Neue Beläge einsetzen', 'Feder lagerichtig einsetzen, neue Beläge, Stifte einschrauben. Nur Belagwechsel: Sattel mit neuen Schrauben montieren, Stifte festziehen, Bremshebel betätigen, bis die Beläge anliegen.', '+spring +pad0 +pad1 +pin +bolts', ['b6', 'b10']],
    ['Zerlegen', '16-27', 'Schlauch lösen, Sattel abnehmen', 'Bremsflüssigkeit ablassen (16-6). Hohlschraube und Dichtscheiben entfernen, Beläge ausbauen.', '-hose -bolts -pin -pad0 -pad1 -spring'],
    ['Zerlegen', '16-27', 'Kolben ausblasen', 'Lappen zwischen die Kolben legen. Stoßweise Druckluft in den Flüssigkeitseinlass blasen – kein hoher Druck, Düse nicht zu nah an die Öffnung. Finger fernhalten, Kolben für den Zusammenbau markieren.', '-pi0 -pi1 -body2'],
    ['Zerlegen', '16-28', 'Dichtringe herausnehmen', 'Staub- und Kolbendichtringe mit einem weichen Werkzeug eindrücken und herausheben, Bohrungen nicht verkratzen. Nuten mit sauberer Bremsflüssigkeit reinigen.', '-ds0 -ds1 -ps0 -ps1 -bleed'],
    ['Inspektion', '16-28', 'Zylinder und Kolben messen', 'Bohrungen und Kolben auf Riefen prüfen und vermessen.', 'body pi0 pi1', [], [['Zylinder A / B', 'max. 32,130 / 30,330 mm'], ['Kolben A / B', 'min. 31,967 / 30,167 mm']]],
    ['Zusammenbau', '16-29', 'Neue Dichtungen und Kolben', 'Neue Kolbendichtringe mit DOT 4, neue Staubdichtringe mit Silikonfett bestreichen und einsetzen. Kolben mit Bremsflüssigkeit benetzen, Öffnung zu den Belägen.', '+ps0 +ps1 +ds0 +ds1 +pi0 +pi1 +body2 +bleed', ['b15']],
    ['Zusammenbau', '16-29', 'Beläge, Sattel, Schlauch', 'Belagfeder und Beläge einsetzen, Sattel mit neuen Schrauben montieren. Schlauch mit neuen Dichtscheiben anschließen. System befüllen und entlüften (16-7).', '+spring +pad0 +pad1 +pin +bolts +hose', ['b6', 'b10', 'b12']]
  ]
});

const mcfr = defKit({
  id: 'mcfr', n: 'Hauptbremszylinder vorn', ch: 16, pages: '16-12 bis 16-17', dir: [0.7, 0.5, 1], d: 'Handbremspumpe mit Kolben, Feder, Hebel und Ausgleichsbehälter.',
  parts: a => {
    a('body', 'Zylindergehäuse', g => { g.add(tz(0.0145, 0.00875, 0.075, K.castD, 0, H, 0)); g.add(cz(0.0145, 0.008, K.castD, 0, H, -0.041)); g.add(bx(0.036, 0.03, 0.03, K.castD, -0.022, H, 0.006, null, 0.006)); g.add(bx(0.03, 0.012, 0.03, K.castD, 0.012, H + 0.012, 0.045, null, 0.004)); g.add(bx(0.03, 0.012, 0.03, K.castD, 0.012, H - 0.012, 0.045, null, 0.004)); g.add(cy(0.008, 0.018, K.castD, 0, H + 0.018, -0.02)); }, [0, 0, 0], { d: 'Bezug – bleibt stehen.', s: [['Zylinderbohrung', 'max. 17,503 mm']] });
    a('sg', 'Federführung', g => g.add(cz(0.0055, 0.012, K.plast, 0, H, -0.028)), [0, 0, 0.1], {});
    a('spring', 'Feder', g => g.add(spr(V(0, H, -0.03), V(0, H, 0.004), 0.006, 7, 0.0009, K.steel)), [0, 0, 0.12], {});
    a('piston', 'Kolben mit Manschetten', g => { g.add(cz(0.0072, 0.034, K.alu, 0, H, 0.02)); g.add(cz(0.0086, 0.004, K.alu, 0, H, 0.01)); g.add(cz(0.0086, 0.004, K.alu, 0, H, 0.032)); g.add(rz([[0.004, -0.003], [0.0088, -0.003], [0.0074, 0.003], [0.004, 0.003], [0.004, -0.003]], K.rub, 0, H, 0.006)); g.add(orz(0.0076, 0.0013, K.rub, 0, H, 0.027)); }, [0, 0, 0.15], { tags: ['new'], d: 'Manschetten und Kolben als Satz ersetzen, mit Bremsflüssigkeit bestreichen.', s: [['Kolben', 'min. 17,321 mm']] });
    a('snap', 'Sicherungsring', g => g.add(snapz(0.0085, 0.0007, 0, H, 0.036)), [0, 0, 0.2], { d: 'Gestanzte Kante zur Druckstange, muss fest in der Nut sitzen.' });
    a('boot', 'Staubmanschette', g => g.add(rz([[0.004, 0.012], [0.0055, 0.006], [0.0075, 0.007], [0.006, 0.002], [0.0095, 0.002], [0.0095, -0.003], [0.004, -0.003], [0.004, 0.012]], K.rub, 0, H, 0.042)), [0, 0, 0.22], { tags: ['new'], d: 'Innen mit Silikonfett bestreichen.' });
    a('rod', 'Druckstange', g => { g.add(cz(0.003, 0.03, K.steel, 0, H, 0.052)); g.add(mesh(new THREE.SphereGeometry(0.0045, 18, 12), K.steel, 0, H, 0.068)); }, [0, 0, 0.27], { tags: ['grease'], d: 'Enden mit Silikonfett bestreichen.' });
    a('lever', 'Bremshebel', g => { g.add(plz(outline([[0.026, 0.05], [0.026, 0.07], [0.0, 0.078], [-0.012, 0.072], [-0.004, 0.06], [0.008, 0.045]].map(([x, y]) => [x, y]), true), 0.012, K.alu)); const m = g.children[0]; m.rotation.x = Math.PI / 2; m.position.set(0, H, 0); g.add(pipe([V(0.014, H, 0.066), V(0.03, H, 0.09), V(0.034, H, 0.14), V(0.024, H, 0.19), V(0.03, H, 0.215)], 0.0062, K.alu)); g.add(mesh(new THREE.SphereGeometry(0.0085, 18, 14), K.alu, 0.031, H, 0.218)); g.add(cy(0.008, 0.012, K.alu, 0.012, H, 0.074)); }, [0.09, 0, 0.18], { d: 'Hebelweite mit dem Einsteller anpassen, Pfeil mit der Nummer fluchten.' });
    a('pivot', 'Hebelgelenkbolzen und Mutter', g => { g.add(bolt(6, 0.044, V(0.014, H + 0.019, 0.048), UP)); const n = nutz(6, 0, 0, 0); n.rotation.x = Math.PI / 2; n.position.set(0.014, H - 0.022, 0.048); g.add(n); }, [0.05, 0.13, 0.16], { tags: ['grease'], t: ['b2', 'b3'], d: 'Gleitfläche mit Silikonfett bestreichen.' });
    a('switch', 'Bremslichtschalter', g => { g.add(bx(0.026, 0.009, 0.016, K.plast, 0.012, H - 0.024, 0.03)); g.add(bolt(4, 0.008, V(0.004, H - 0.029, 0.03), DN)); }, [0.02, -0.12, 0.02], { t: ['b4'] });
    a('holder', 'Klemmhalter mit Schrauben', g => { g.add(plz(outline([[-0.058, -0.022], [-0.046, -0.022], [-0.05, -0.012], [-0.054, 0], [-0.05, 0.012], [-0.046, 0.022], [-0.058, 0.022], [-0.064, 0.01], [-0.064, -0.01]], true), 0.024, K.castD, 0, H, 0.006, 0.002)); [-0.017, 0.017].forEach(y => g.add(bolt(6, 0.03, V(-0.06, H + y, 0.006), V(-1, 0, 0), K.steel, 'socket'))); }, [-0.16, 0, 0], { t: ['b5'], d: '„UP“ nach oben; erst obere, dann untere Schraube anziehen.' });
    a('hose', 'Hohlschraube und Dichtscheiben', g => { g.add(bolt(10, 0.02, V(0, H, -0.062), L)); [-0.047, -0.059].forEach(z => g.add(tz(0.0085, 0.005, 0.0016, K.cop, 0, H, z))); g.add(tz(0.0105, 0.0052, 0.01, K.steel, 0, H, -0.053)); g.add(pipe([V(0.009, H, -0.053), V(0.04, H - 0.01, -0.056), V(0.06, H - 0.06, -0.05)], 0.005, K.rub)); }, [0, 0, -0.14], { tags: ['new'], t: ['b12'], d: 'Neue Dichtscheiben verwenden.' });
    a('res', 'Ausgleichsbehälter', g => { g.add(ty(0.026, 0.023, 0.034, K.white, 0, H + 0.075, -0.02)); g.add(cy(0.024, 0.003, K.white, 0, H + 0.0575, -0.02)); g.add(pipe([V(0, H + 0.028, -0.02), V(0, H + 0.045, -0.02), V(0, H + 0.058, -0.02)], 0.0055, K.rub)); }, [0, 0.1, 0], { t: ['b7'], d: 'Füllstand bis zur oberen Markierung, DOT 4 aus versiegeltem Behälter.' });
    a('dia', 'Membran', g => g.add(ry([[0, 0.002], [0.014, 0.002], [0.016, 0.008], [0.026, 0.008], [0.026, 0.0105], [0.014, 0.0105], [0.012, 0.0045], [0, 0.0045]], K.rub, 0, H + 0.086, -0.02)), [0, 0.15, 0], {});
    a('sp', 'Membranplatte', g => g.add(ty(0.024, 0.004, 0.002, K.plast, 0, H + 0.099, -0.02)), [0, 0.18, 0], {});
    a('cap', 'Deckel und Halteplatte', g => { g.add(ry([[0, 0.012], [0.026, 0.012], [0.0285, 0.009], [0.0285, -0.004], [0.027, -0.004], [0.027, 0.007], [0, 0.007]].reverse(), K.blk, 0, H + 0.1, -0.02)); g.add(bx(0.012, 0.016, 0.004, K.steel, 0.032, H + 0.1, -0.02)); g.add(bolt(4, 0.01, V(0.032, H + 0.1, -0.017), R)); }, [0, 0.22, 0], { t: ['b1'] });
  },
  steps: [
    ['Ausbau', '16-12', 'Behälter öffnen, Flüssigkeit ablassen', 'Bremsflüssigkeit ablassen (16-6). Lackierte, Kunststoff- und Gummiteile mit Lappen schützen. Halteplatte, Deckel, Membranplatte und Membran abnehmen.', '-cap -sp -dia', ['b1']],
    ['Ausbau', '16-12', 'Schlauch, Schalter, Halter', 'Hohlschraube und Dichtscheiben entfernen, Schalterstecker abziehen. Schrauben und Halter lösen, Hauptbremszylinder abnehmen.', '-hose -holder -switch -res'],
    ['Zerlegen', '16-13', 'Bremshebel', 'Mutter und Gelenkbolzen herausdrehen, Bremshebel abnehmen. Druckstange und Staubmanschette entfernen.', '-pivot -lever -rod -boot'],
    ['Zerlegen', '16-14', 'Sicherungsring und Kolben', 'Sicherungsring mit der Zange entfernen, Kolben, Feder und Federführung herausnehmen. Zylinder und Kolben mit sauberer Bremsflüssigkeit reinigen.', '-snap -piston -spring -sg', [], [], [['Sicherungsringzange', '07914-SA50001']]],
    ['Inspektion', '16-14', 'Messen', 'Manschetten, Zylinderbohrung und Kolben auf Riefen, Verschleiß und Beschädigung prüfen.', 'body piston', [], [['Zylinderbohrung', 'max. 17,503 mm'], ['Kolben', 'min. 17,321 mm']]],
    ['Zusammenbau', '16-15', 'Kolbensatz einsetzen', 'Kolben und Manschetten mit Bremsflüssigkeit bestreichen. Federführung, Feder und Kolben einsetzen, Manschettenlippen nicht umstülpen. Sicherungsring fest in die Nut.', '+sg +spring +piston +snap', [], [], [['Sicherungsringzange', '07914-SA50001']]],
    ['Zusammenbau', '16-16', 'Manschette, Druckstange, Hebel', 'Manschette und Druckstange mit Silikonfett bestreichen, einsetzen. Hebel montieren, Bolzen anziehen, dann die Mutter.', '+boot +rod +lever +pivot', ['b2', 'b3']],
    ['Einbau', '16-17', 'Anbau und Entlüften', 'Schalter montieren. Halter mit „UP“ nach oben, erst obere, dann untere Schraube. Schlauch mit neuen Dichtscheiben anschließen, Behälter füllen, entlüften (16-7).', '+switch +holder +res +hose +dia +sp +cap', ['b4', 'b5', 'b7', 'b12', 'b1']]
  ]
});

const calr = defKit({
  id: 'calr', n: 'Bremssattel hinten', ch: 16, pages: '16-10/11, 16-30 bis 16-33', dir: [0.8, 0.45, 1], d: 'Einkolben-Schwimmsattel mit Halterung.',
  parts: a => {
    a('body', 'Sattelgehäuse', g => { g.add(tz(0.021, 0.01525, 0.026, K.castD, 0, H, 0.026)); g.add(cz(0.021, 0.006, K.castD, 0, H, 0.041)); g.add(plz(outline([[-0.05, -0.02], [0.05, -0.02], [0.055, 0.0], [0.045, 0.026], [-0.045, 0.026], [-0.055, 0.0]], true, [[0, 0, 0.0155]]), 0.014, K.castD, 0, H, 0.024, 0.003)); g.add(bx(0.08, 0.012, 0.05, K.castD, 0, H + 0.03, 0.002, null, 0.004)); g.add(plz(outline([[-0.04, -0.018], [0.04, -0.018], [0.042, 0.03], [-0.042, 0.03]], true), 0.01, K.castD, 0, H, -0.022, 0.003)); }, [0, 0, 0], { d: 'Bezug – bleibt stehen.', s: [['Zylinderbohrung', 'max. 30,280 mm']] });
    a('seal', 'Kolbendichtring', g => g.add(tz(0.0173, 0.0152, 0.0026, K.seal, 0, H, 0.026)), [0, -0.1, -0.02], { tags: ['new'], d: 'Mit Bremsflüssigkeit bestreichen.' });
    a('dust', 'Staubdichtring', g => g.add(tz(0.0173, 0.0152, 0.002, K.rub, 0, H, 0.0195)), [0, -0.1, -0.06], { tags: ['new'], d: 'Mit Silikonfett bestreichen.' });
    a('piston', 'Bremskolben', g => g.add(rz([[0, 0.012], [0, 0.008], [0.011, 0.008], [0.011, -0.012], [0.0151, -0.012], [0.0151, 0.012], [0, 0.012]], K.steel, 0, H, 0.026)), [0, -0.1, -0.12], { d: 'Öffnung zu den Belägen.', s: [['Kolben', 'min. 30,082 mm']] });
    a('spring', 'Belagfeder', g => g.add(bx(0.05, 0.002, 0.026, K.steel, 0, H + 0.0225, 0.001)), [0, 0.12, 0], {});
    [[0.0095, 'außen', 0.0], [-0.0095, 'innen', 0]].forEach(([z, n], i) => a('pad' + i, 'Bremsbelag ' + n, g => { const s = Math.sign(z); g.add(plz(outline([[-0.036, -0.02], [0.036, -0.02], [0.038, 0.014], [0.044, 0.018], [0.036, 0.022], [-0.036, 0.022], [-0.038, 0.014]], false, [[0, 0.014, 0.0027]]), 0.004, K.dark, 0, H, z)); g.add(plz(outline([[-0.033, -0.018], [0.033, -0.018], [0.034, 0.008], [-0.034, 0.008]], false), 0.005, K.fric, 0, H, z - s * 0.0045)); }, [0, -0.02, s0(i)], { d: 'Verschleißgrenze: Nut. Paarweise ersetzen.' }));
    a('pin', 'Belagstift', g => { g.add(bolt(8, 0.064, V(0, H + 0.014, 0.042), R, K.steel, 'socket')); g.add(orz(0.0042, 0.0009, K.rub, 0, H + 0.014, 0.036)); }, [0, 0.03, 0.17], { tags: ['new'], t: ['b11'], d: 'Neuen O-Ring mit Silikonfett bestreichen.' });
    a('brk', 'Sattelhalterung', g => { g.add(plz(outline([[-0.06, -0.034], [0.055, -0.034], [0.066, 0.0], [0.05, 0.004], [0.044, -0.02], [-0.044, -0.02], [-0.05, 0.004], [-0.068, 0], [-0.075, -0.07], [-0.04, -0.1], [-0.01, -0.06]], true, [[-0.05, -0.075, 0.0115]]), 0.01, K.alu, 0, H, 0.002, 0.002)); [-0.058, 0.058].forEach(x => g.add(rodv(V(x, H - 0.004, 0.0), V(x, H - 0.004, 0.045), 0.0042, K.steel))); }, [0, -0.07, -0.24], { d: 'Führungsstifte mit Silikonfett bestreichen, Belagauflage prüfen.' });
    a('boots', 'Faltenbälge der Führungsstifte', g => [-0.058, 0.058].forEach(x => { for (let i = 0; i < 4; i++) g.add(tz(0.0082 - (i % 2) * 0.0016, 0.0043, 0.003, K.rub, x, H - 0.004, 0.012 + i * 0.003)); }), [0, 0.0, -0.17], { tags: ['new'] });
    a('bleed', 'Entlüftungsventil', g => { g.add(rodv(V(0.035, H + 0.026, 0.03), V(0.043, H + 0.052, 0.03), 0.004, K.steel)); g.add(rodv(V(0.042, H + 0.048, 0.03), V(0.047, H + 0.064, 0.03), 0.0052, K.rub)); }, [0.06, 0.09, 0], { t: ['b16'] });
    a('hose', 'Bremsschlauch mit Hohlschraube', g => { g.add(bolt(10, 0.02, V(-0.034, H + 0.012, 0.055), R)); [0.036, 0.05].forEach(z => g.add(tz(0.0085, 0.005, 0.0016, K.cop, -0.034, H + 0.012, z))); g.add(tz(0.0105, 0.0052, 0.011, K.steel, -0.034, H + 0.012, 0.043)); g.add(pipe([V(-0.043, H + 0.016, 0.043), V(-0.08, H + 0.04, 0.046), V(-0.12, H + 0.045, 0.046)], 0.005, K.rub)); }, [-0.06, 0.03, 0.12], { tags: ['new'], t: ['b12'] });
  },
  steps: [
    ['Beläge', '16-10', 'Beläge ausbauen', 'Kolben durch Druck auf den Sattel zurückschieben, dabei Flüssigkeitsstand beobachten. Belagstift herausdrehen, Beläge entnehmen.', '-pin -pad0 -pad1', ['b11']],
    ['Beläge', '16-11', 'Beläge einbauen', 'Belagfeder prüfen. Neue Beläge so einsetzen, dass ihre Enden im Halter sitzen. O-Ring des Belagstifts mit Silikonfett bestreichen, Stift anziehen. Bremspedal betätigen, bis die Beläge anliegen.', '+pad0 +pad1 +pin', ['b11']],
    ['Zerlegen', '16-30', 'Sattel ausbauen', 'Bremsflüssigkeit ablassen, Hohlschraube entfernen, Hinterrad ausbauen (15-6). Beläge ausbauen, Halterung vom Sattel ziehen.', '-hose -pin -pad0 -pad1 -brk -boots -spring'],
    ['Zerlegen', '16-31', 'Kolben und Dichtringe', 'Lappen über den Kolben legen, mit kurzen Druckluftstößen austreiben. Staub- und Kolbendichtring herausheben, ohne die Bohrung zu verkratzen.', '-piston -dust -seal -bleed'],
    ['Inspektion', '16-32', 'Messen', 'Zylinder und Kolben auf Riefen prüfen.', 'body piston', [], [['Zylinderbohrung', 'max. 30,280 mm'], ['Kolben', 'min. 30,082 mm']]],
    ['Zusammenbau', '16-32', 'Dichtringe und Kolben', 'Neuen Kolbendichtring mit DOT 4, neuen Staubdichtring mit Silikonfett bestreichen. Kolben mit der Öffnung zu den Belägen einsetzen.', '+seal +dust +piston +bleed', ['b16']],
    ['Zusammenbau', '16-33', 'Halterung, Beläge, Schlauch', 'Faltenbälge und Führungsstifte mit Silikonfett bestreichen, Halterung aufschieben, Feder und Beläge einsetzen. Hinterrad einbauen, Schlauch mit neuen Dichtscheiben anschließen, entlüften.', '+spring +boots +brk +pad0 +pad1 +pin +hose', ['b11', 'b12']]
  ]
});
function s0(i) { return i ? -0.12 : -0.07; }

const mcrr = defKit({
  id: 'mcrr', n: 'Hauptbremszylinder hinten', ch: 16, pages: '16-18 bis 16-26', dir: [1, 0.35, 0.55], d: 'Fußbremspumpe mit Druckstange (Baulänge 75 mm).',
  parts: a => {
    const X = 0;
    a('body', 'Zylindergehäuse', g => { g.add(ty(0.0125, 0.007, 0.07, K.castD, X, H, 0)); g.add(cy(0.0125, 0.008, K.castD, X, H + 0.038, 0)); g.add(bx(0.012, 0.052, 0.03, K.castD, -0.016, H, 0, null, 0.003)); g.add(rodv(V(0.01, H + 0.022, 0), V(0.03, H + 0.03, 0), 0.0055, K.castD)); }, [0, 0, 0], { d: 'Bezug – bleibt stehen.', s: [['Zylinderbohrung', 'max. 14,043 mm']] });
    a('spring', 'Feder', g => g.add(spr(V(X, H + 0.03, 0), V(X, H, 0), 0.0052, 7, 0.0008, K.steel)), [0, -0.09, 0], {});
    a('piston', 'Kolben mit Manschetten', g => { g.add(cy(0.0062, 0.03, K.alu, X, H - 0.014, 0)); g.add(cy(0.00695, 0.0035, K.alu, X, H - 0.003, 0)); g.add(ry([[0.003, 0.003], [0.003, -0.003], [0.0058, -0.003], [0.0071, 0.003], [0.003, 0.003]], K.rub, X, H + 0.003, 0)); g.add(ory(0.0062, 0.0011, K.rub, X, H - 0.022, 0)); }, [0, -0.125, 0], { tags: ['new'], d: 'Als Satz ersetzen.', s: [['Kolben', 'min. 13,957 mm']] });
    a('snap', 'Sicherungsring', g => { const m = snapz(0.0068, 0.0007); m.rotation.x = Math.PI / 2; m.position.set(X, H - 0.032, 0); g.add(m); }, [0, -0.15, 0], { d: 'Gestanzte Kante zur Druckstange.' });
    a('rod', 'Druckstange', g => { g.add(cy(0.004, 0.06, K.steel, X, H - 0.062, 0)); g.add(cy(0.0066, 0.002, K.steel, X, H - 0.035, 0)); g.add(mesh(new THREE.SphereGeometry(0.0055, 16, 12), K.steel, X, H - 0.031, 0)); }, [0, -0.18, 0], { d: 'Länge 75 ± 1 mm zwischen Mitte Befestigungsloch und Gabelgelenk.', s: [['Baulänge', '75 ± 1 mm']] });
    a('boot', 'Staubmanschette', g => g.add(ry([[0.004, -0.02], [0.006, -0.018], [0.0075, -0.012], [0.006, -0.008], [0.0095, -0.004], [0.0095, 0.002], [0.004, 0.002], [0.004, -0.02]], K.rub, X, H - 0.036, 0)), [0, -0.205, 0], { tags: ['new'] });
    a('lock', 'Sicherungsmutter', g => { const n = nutz(8, 0, 0, 0); n.rotation.x = Math.PI / 2; n.position.set(X, H - 0.075, 0); g.add(n); }, [0, -0.22, 0], { t: ['b8'] });
    a('joint', 'Gabelgelenk mit Mutter', g => { g.add(bx(0.016, 0.014, 0.018, K.steel, X, H - 0.088, 0)); [-0.0085, 0.0085].forEach(z => g.add(bx(0.016, 0.024, 0.003, K.steel, X, H - 0.104, z))); g.add(cz(0.004, 0.03, K.steel, X, H - 0.108, 0)); }, [0, -0.25, 0], {});
    a('conn', 'Schlauchanschluss mit O-Ring', g => { g.add(rodv(V(0.028, H + 0.029, 0), V(0.042, H + 0.034, 0), 0.0055, K.plast)); g.add(pipe([V(0.04, H + 0.033, 0), V(0.05, H + 0.042, 0), V(0.05, H + 0.062, 0)], 0.0045, K.plast)); const o = orz(0.0055, 0.001, K.rub, 0.027, H + 0.0287, 0); o.rotation.y = Math.PI / 2; g.add(o); }, [0.1, 0.03, 0], { tags: ['new'] });
    a('res', 'Ausgleichsbehälter mit Deckel', g => { g.add(ty(0.018, 0.0155, 0.045, K.white, 0.05, H + 0.13, 0)); g.add(cy(0.0195, 0.01, K.blk, 0.05, H + 0.157, 0)); g.add(pipe([V(0.05, H + 0.066, 0), V(0.053, H + 0.085, 0), V(0.05, H + 0.108, 0)], 0.0062, K.rub)); }, [0.14, 0.1, 0], { d: 'Füllstand zwischen den Marken, DOT 4.' });
    a('hose', 'Hohlschraube und Dichtscheiben', g => { g.add(bolt(10, 0.02, V(X, H + 0.058, 0), UP)); [0.0435, 0.055].forEach(y => g.add(ty(0.0085, 0.005, 0.0016, K.cop, X, H + y, 0))); g.add(ty(0.0105, 0.0052, 0.01, K.steel, X, H + 0.049, 0)); g.add(pipe([V(-0.009, H + 0.049, 0), V(-0.04, H + 0.06, 0), V(-0.07, H + 0.06, 0)], 0.005, K.rub)); }, [-0.03, 0.1, 0], { tags: ['new'], t: ['b12'] });
    a('shield', 'Hitzeschutzblech mit Muttern', g => { g.add(bx(0.07, 0.085, 0.0015, K.alu, 0, H, 0.028)); [-0.02, 0.02].forEach(y => g.add(bolt(6, 0.01, V(0, H + y, 0.03), R))); }, [0, 0, 0.16], { t: ['b18', 'b9'] });
  },
  steps: [
    ['Ausbau', '16-18', 'Fußrastenhalter und Schutzblech', 'Bremsflüssigkeit ablassen (16-6). Rechten Hauptfußrastenhalter abschrauben, Hitzeschutzblech abnehmen.', '-shield', ['r14', 'b18']],
    ['Ausbau', '16-19', 'Schläuche und Gelenk', 'Hohlschraube und Dichtscheiben entfernen, Behälterschlauch abnehmen. Splint und Gelenkbolzen am Bremspedal lösen, Hauptbremszylinder abschrauben.', '-hose -res -conn', ['b9']],
    ['Zerlegen', '16-21', 'Druckstange und Kolben', 'Staubmanschette zurückschieben, Sicherungsring entfernen. Druckstange, Kolben und Feder herausnehmen.', '-joint -lock -boot -rod -snap -piston -spring', [], [], [['Sicherungsringzange', '07914-SA50001']]],
    ['Inspektion', '16-22', 'Messen', 'Zylinder, Kolben und Manschetten prüfen.', 'body piston', [], [['Zylinderbohrung', 'max. 14,043 mm'], ['Kolben', 'min. 13,957 mm']]],
    ['Zusammenbau', '16-23', 'Kolbensatz und Druckstange', 'Kolbensatz mit Bremsflüssigkeit bestreichen und einsetzen, Sicherungsring einrasten. Manschette innen mit Silikonfett. Druckstangenlänge einstellen, Sicherungsmutter anziehen.', '+spring +piston +snap +rod +boot +lock +joint', ['b8'], [['Druckstangenlänge', '75 ± 1 mm']]],
    ['Einbau', '16-25', 'Anbau und Entlüften', 'Hauptbremszylinder und Schutzblech montieren, neuen O-Ring am Schlauchanschluss, neue Dichtscheiben. Fußrastenhalter anziehen, System befüllen und entlüften.', '+conn +res +hose +shield', ['b9', 'b18', 'b12', 'r14']]
  ]
});

export const KITS2 = [rwheel, rsus, calf, mcfr, calr, mcrr];
