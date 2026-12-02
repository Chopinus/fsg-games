// Kurzer Test für Tieftauchen (tiefsee.js): node tiefsee_test.js
const T = require('./tiefsee.js');
const ci = q => T.CATS.findIndex(c => c.q.includes(q));
const ok = [ // [Kategorie, Eingabe, erwarteter Begriff]
  ['Beruf', 'Bankkaufmann', 'Bankkaufmann'], ['Beruf', 'Bankkauffrau', 'Bankkaufmann'], ['Beruf', 'bank-kaufmann', 'Bankkaufmann'],
  ['Beruf', 'Lehrerin', 'Lehrer'], ['Beruf', 'Lehrerinnen', 'Lehrer'], ['Beruf', 'Ärztin', 'Arzt'], ['Beruf', 'Aerzte', 'Arzt'], ['Beruf', 'Köchin', 'Koch'],
  ['Beruf', 'Feuerwehrfrau', 'Feuerwehrmann'], ['Beruf', 'Bäuerin', 'Bauer'], ['Beruf', 'Polizistin', 'Polizist'], ['Beruf', 'Psychologin', 'Psychologe'],
  ['Beruf', 'Krankenschwester', 'Krankenpfleger'], ['Beruf', 'Beamtin', 'Beamter'], ['Beruf', 'Kauffrau', 'Kaufmann'], ['Beruf', 'Friseurin', 'Friseur'],
  ['Badezimmer', 'Spülbecken', 'Waschbecken'], ['Badezimmer', 'Wasser', 'Wasser'], ['Badezimmer', 'Wasserhahn', 'Wasserhahn'], ['Badezimmer', 'die Zahnbürste', 'Zahnbürste'],
  ['Badezimmer', 'Handtücher', 'Handtuch'], ['Badezimmer', 'SPIEGEL', 'Spiegel'], ['Badezimmer', 'Fliese', 'Fliesen'],
  ['Säugetier', 'Löwin', 'Löwe'], ['Säugetier', 'Hündin', 'Hund'], ['Säugetier', 'Bären', 'Bär'], ['Haustier', 'Katzen', 'Katze'], ['Haustier', 'Kater', 'Katze'],
  ['Kleidungsstück', 'Socke', 'Socken'], ['Kleidungsstück', 'Schuh', 'Schuhe'], ['Kleidungsstück', 'T Shirt', 'T-Shirt'],
  ['Baum', 'Bäume', null], ['Baum', 'Eichen', 'Eiche'], ['Märchen', 'Froschkönig', 'Der Froschkönig'], ['Märchen', 'die Sterntaler', 'Sterntaler'],
  ['Schnee', 'Schneebälle', 'Schneeball'], ['Gemüse', 'Möhren', 'Karotte'], ['Gemüse', 'Moehre', 'Karotte'], ['Obst', 'Erdbeeren', 'Erdbeere'],
  ['Küche', 'Spülbecken', 'Spüle'], ['Getränk', 'Leitungswasser', 'Wasser'], ['Vogel', 'Hahn', 'Huhn'], ['Werkzeug', 'Hämmer', 'Hammer'],
];
const no = [ // darf NICHT durchgehen
  ['Beruf', 'Bank'], ['Beruf', 'xyzlehrer'], ['Beruf', 'Lehrerxyz'], ['Beruf', 'Banane'], ['Körperteil', 'Armin'], ['Badezimmer', 'Auto'],
  ['Badezimmer', 'Wasserfall'], ['Haustier', 'Hundekuchen'], ['Farbe', 'Rotkohl'], ['Obst', 'Apfelkuchen'], ['Säugetier', 'Ka'], ['Beruf', 'in'], ['Beruf', 'Frau'],
];
let bad = 0;
for (const [c, a, want] of ok) { const r = T.check(ci(c), a); if (want === null ? r : (!r || r.name !== want)) { bad++; console.log('FEHLT  ', c, '|', a, '→', r && r.name, '(erwartet', want + ')'); } }
for (const [c, a] of no) { const r = T.check(ci(c), a); if (r) { bad++; console.log('ZU LOCKER', c, '|', a, '→', r.name); } }
// Doppelte Schreibweisen innerhalb einer Kategorie (zwei Begriffe mit gleichem Schlüssel) melden
for (const C of T.CATS) { const seen = new Map(); for (const it of C.list) for (const k of it.keys) { if (seen.has(k) && seen.get(k) !== it) console.log('Hinweis: doppelt in', C.q, '→', k, '(', seen.get(k).name, '/', it.name, ')'); seen.set(k, it); } }
console.log(bad ? bad + ' Fehler' : 'Alles ok', '–', ok.length + no.length, 'Beispiele,', T.CATS.reduce((n, c) => n + c.list.length, 0), 'Begriffe in', T.CATS.length, 'Kategorien');
process.exit(bad ? 1 : 0);
