// Tagesrätsel: Sudoku, Nonogramm, Verbindungen und Mathe-Blitz – jeden Tag neu, für alle gleich, mit Rangliste.
// Die Zeit misst der Server (Start bis richtige Lösung). Gespeichert beim Konto in acc.rx = { d: tag, k: { art: {...} } }.
const START = Date.UTC(2026, 10, 20);
const dayNo = (t = Date.now()) => Math.floor((t + 3600e3 - START) / 864e5);
const dayStr = (t = Date.now()) => new Date(t + 3600e3).toISOString().slice(0, 10);
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const shuffle = (a, R) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cache = new Map();
const memo = (k, f) => { if (!cache.has(k)) { if (cache.size > 40) cache.clear(); cache.set(k, f()); } return cache.get(k); };

/* ---------- Sudoku ---------- */
const SD_PEN = 15000; // Strafzeit pro Fehlerprüfung
function sudokuOk(g, i, v) { const r = (i / 9) | 0, c = i % 9, br = r - (r % 3), bc = c - (c % 3); for (let k = 0; k < 9; k++) { if (g[r * 9 + k] === v || g[k * 9 + c] === v || g[(br + ((k / 3) | 0)) * 9 + bc + (k % 3)] === v) return false; } return true; }
function sudokuFill(g, R) { const i = g.indexOf(0); if (i < 0) return true; for (const v of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], R)) { if (sudokuOk(g, i, v)) { g[i] = v; if (sudokuFill(g, R)) return true; g[i] = 0; } } return false; }
function sudokuCount(g, lim = 2) { const i = g.indexOf(0); if (i < 0) return 1; let n = 0; for (let v = 1; v <= 9 && n < lim; v++) if (sudokuOk(g, i, v)) { g[i] = v; n += sudokuCount(g, lim - n); g[i] = 0; } return n; }
function sudoku(d) {
  return memo('s' + d, () => {
    const R = rng(d * 7919 + 13), sol = Array(81).fill(0); sudokuFill(sol, R);
    const puz = sol.slice(), target = 30 + (d % 3) * 2; // 30–34 vorgegebene Zahlen
    for (const i of shuffle([...Array(81).keys()], R)) { if (puz.filter(Boolean).length <= target) break; const v = puz[i]; puz[i] = 0; if (sudokuCount(puz.slice()) !== 1) puz[i] = v; }
    return { puz, sol };
  });
}
/* ---------- Nonogramm (Pixelbilder 10×10) ---------- */
const PICS = [
  ['Herz', '...........##....##.####..########################.########...######.....####.......##..............'],
  ['Pilz', '...####....########.##.####.#############..####..#.............####......####......####.....######..'],
  ['Katze', '.#......#..##....##..########.##.####.################..####.########...######....#....#...##....##.'],
  ['Haus', '....##.......####.....######...########.##########.########..##.##.##..##.##.##..#####.##..#####.##.'],
  ['Baum', '....##.......####.....######...########...######...########.##########....##........##.......####...'],
  ['Schiff', '....#.........##........###.......####......#####.....#.....##########.########...######..##########'],
  ['Stern', '....##........##.......####...##########.########...######....######...###..###..##....##.#........#'],
  ['Rakete', '....##.......####......#..#......####......####......####.....######...##.##.##..#..##..#.....##....'],
  ['Smiley', '..######...#......#.#..#..#..##..#..#..##........##.#....#.##..####..#.#......#...######............'],
  ['Note', '...######....######....#....#....#....#....#....#....#....#..###..###.####.####.####.####..##...##..'],
  ['Fisch', '..............###...#..#####..##.###.##.######################.######.#..#####......###.............'],
  ['Schlüssel', '.####.....##..##....##..##.....####.......##........##........####......##........###.......##......'],
  ['Krone', '#...##...###..##..####.####.#######################.##.##.############.########..########...........'],
  ['Geist', '..######...########.############.##.##.###.##.##.#################################.##.##.##..#..#..#']
].map(([n, s]) => [n, s.replace(/~/g, '#').padEnd(100, '.').slice(0, 100)]);
function clues(bits) { const rows = [], cols = []; const run = a => { const o = []; let n = 0; for (const b of a) { if (b) n++; else if (n) { o.push(n); n = 0; } } if (n) o.push(n); return o.length ? o : [0]; };
  for (let r = 0; r < 10; r++) rows.push(run(bits.slice(r * 10, r * 10 + 10))); for (let c = 0; c < 10; c++) cols.push(run([...Array(10)].map((_, r) => bits[r * 10 + c]))); return { rows, cols }; }
function nono(d) { return memo('n' + d, () => { const [name, s] = PICS[((d % PICS.length) + PICS.length) % PICS.length]; const bits = [...s].map(ch => (ch === '#' ? 1 : 0)); return { name, bits, ...clues(bits) }; }); }
/* ---------- Verbindungen: 16 Wörter, 4 Gruppen ---------- */
// Spieler-Idee (v59): Jedes Wort darf nur in genau eine Gruppe passen (keine Doppeldeutigkeiten wie König/Dame in Schach und Karten).
const VERB = [
  [['Ritter', 'Burg Schwert Rüstung Lanze'], ['Schokoriegel', 'Twix Bounty Snickers Lion'], ['Römische Götter', 'Minerva Neptun Merkur Amor'], ['___zeit', 'Mahl Hoch Frei Schlaf']],
  [['Obst', 'Apfel Birne Kiwi Mango'], ['Smartphone-Marken', 'Apple Samsung Xiaomi Nokia'], ['Farben', 'Lila Türkis Beige Ocker'], ['___salat', 'Kartoffel Ei Nudel Wurst']],
  [['Hunderassen', 'Mops Pudel Dackel Beagle'], ['Sportarten mit Ball', 'Tennis Rugby Golf Handball'], ['Gibt es beim Boxen', 'Ring Runde Gong Handschuh'], ['___mann', 'Schnee Weihnachts Feuerwehr Sand']],
  [['Musikinstrumente', 'Geige Harfe Tuba Flöte'], ['Wochentage', 'Montag Freitag Samstag Sonntag'], ['Schach', 'Turm Läufer Bauer Springer'], ['Im Kartenspiel', 'Bube Ass Joker Pik']],
  [['Wetter', 'Regen Hagel Nebel Sturm'], ['Bäume', 'Eiche Birke Linde Tanne'], ['Hauptstädte', 'Rom Oslo Wien Bern'], ['Märchen-Figuren', 'Hexe Zwerg Riese Fee']],
  [['Fortbewegung', 'Fahrrad Roller Skateboard Inliner'], ['Im Klassenzimmer', 'Tafel Kreide Pult Beamer'], ['Getränke', 'Saft Tee Kakao Limo'], ['Zahlen auf Englisch', 'One Two Ten Six']],
  [['Gewürze', 'Pfeffer Salz Zimt Curry'], ['Superhelden', 'Batman Superman Hulk Thor'], ['Edelsteine', 'Rubin Saphir Opal Smaragd'], ['Körperteile', 'Knie Ellbogen Schulter Ferse']],
  [['Meerestiere', 'Hai Wal Qualle Robbe'], ['Kontinente', 'Afrika Asien Europa Amerika'], ['Pizzasorten', 'Margherita Hawaii Salami Funghi'], ['Sternzeichen', 'Löwe Widder Stier Zwillinge']],
  [['Gemüse', 'Gurke Lauch Spinat Kohl'], ['Werkzeuge', 'Hammer Schraubenzieher Zange Feile'], ['Tänze', 'Walzer Tango Salsa Samba'], ['Haben Zähne', 'Kamm Reißverschluss Zahnrad Krokodil']],
  [['Fächer in der Schule', 'Mathe Bio Chemie Kunst'], ['Spielkonsolen', 'Switch Xbox PlayStation GameBoy'], ['Vögel', 'Amsel Meise Spatz Specht'], ['Kann man drücken', 'Daumen Knopf Schulbank Taste']],
  [['Nagetiere', 'Maus Hamster Ratte Biber'], ['Länder in Europa', 'Polen Irland Malta Ungarn'], ['Süßigkeiten', 'Lolli Kaugummi Lakritz Bonbon'], ['Haben Flügel', 'Flugzeug Engel Windmühle Drache']],
  [['Monate', 'März April Juni Juli'], ['Berufe', 'Bäcker Maurer Pilot Richter'], ['Kleidung', 'Pulli Rock Schal Mütze'], ['___stein', 'Edel Grab Kiesel Back']],
  [['Im Wald', 'Moos Pilz Farn Zapfen'], ['Bundesländer', 'Bayern Hessen Sachsen Bremen'], ['Brotsorten', 'Brezel Baguette Toast Ciabatta'], ['Haben Tasten', 'Klavier Tastatur Telefon Fernbedienung']],
  [['Reptilien', 'Echse Schlange Gecko Leguan'], ['Am Strand', 'Sand Muschel Liegestuhl Düne'], ['Schreibgeräte', 'Füller Bleistift Kuli Marker'], ['Kann man schlagen', 'Sahne Alarm Rad Wurzeln']],
  [['Nudelsorten', 'Penne Spaghetti Fusilli Lasagne'], ['Weltraum', 'Komet Galaxie Meteor Nebula'], ['Märchen', 'Rapunzel Aschenputtel Rotkäppchen Schneewittchen'], ['Wörter mit Doppel-O', 'Boot Moor Zoo Moos']],
  [['Pferd', 'Fohlen Stute Hengst Pony'], ['Im Badezimmer', 'Seife Dusche Handtuch Spiegel'], ['Sportgeräte', 'Reck Barren Bock Ringe'], ['Nach „Haus“', 'Tür Aufgabe Schuh Meister']],
];
function verb(d) { return memo('v' + d, () => { const P = VERB[((d % VERB.length) + VERB.length) % VERB.length]; const groups = P.map(([n, w]) => ({ n, w: w.split(' ') })); const R = rng(d * 31 + 7); return { groups, words: shuffle(groups.flatMap(g => g.w), R) }; }); }
/* ---------- Mathe-Blitz: 60 Sekunden Kopfrechnen, Aufgaben aus dem Startwert ---------- */
function mathe(seed, n = 80) {
  const R = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const lv = Math.min(4, Math.floor(i / 6)), k = Math.floor(R() * 4), ri = (a, b) => a + Math.floor(R() * (b - a + 1));
    let a, b, op, res;
    if (k === 0) { a = ri(2, 10 + lv * 20); b = ri(2, 10 + lv * 20); op = '+'; res = a + b; }
    else if (k === 1) { a = ri(5, 15 + lv * 20); b = ri(1, a); op = '−'; res = a - b; }
    else if (k === 2) { a = ri(2, 6 + lv * 2); b = ri(2, 9 + lv); op = '×'; res = a * b; }
    else { b = ri(2, 9 + lv); res = ri(2, 9 + lv); a = b * res; op = ':'; }
    out.push([a, op, b, res]);
  }
  return out;
}
const MATHE_MS = 60000;
/* ---------- Mathe-Wochenprüfung (Spieler-Idee v95): einmal pro Woche, schwerer, 90 Sekunden, mehr EP ---------- */
// Woche wie in hublevel.js: Montag 0 Uhr bis Sonntag 24 Uhr deutscher Zeit. Gespeichert in acc.rxw = { w: woche, k: { mwoche: {...} } } (acc.rx wird täglich geleert).
const WEEK0 = Date.UTC(2026, 10, 16) - 3600e3;
const weekNo = (t = Date.now()) => Math.floor((t - WEEK0) / (7 * 864e5));
const MW_MS = 90000;
function matheHard(seed, n = 80) {
  const R = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const lv = Math.min(4, Math.floor(i / 5)), x = R(), ri = (a, b) => a + Math.floor(R() * (b - a + 1));
    let a, b, op, res;
    if (x < 0.2) { a = ri(20 + lv * 30, 99 + lv * 100); b = ri(20, 99 + lv * 60); op = '+'; res = a + b; }
    else if (x < 0.4) { a = ri(50 + lv * 40, 150 + lv * 120); b = ri(15, a - 5); op = '−'; res = a - b; }
    else if (x < 0.7) { a = ri(6, 12 + lv * 3); b = ri(6, 9 + lv * 2); op = '×'; res = a * b; }
    else { b = ri(3, 9 + lv * 2); res = ri(6, 12 + lv * 3); a = b * res; op = ':'; }
    out.push([a, op, b, res]);
  }
  return out;
}
/* ---------- Tieftauchen (Spieler-Idee v74, nach „Krillion“): 7 Kategorien, je 30 s, möglichst seltene Antwort ---------- */
const TS = require('./tiefsee.js');
const TIEF_MS = 30000, TIEF_N = 7;
function tief(d) { return memo('t' + d, () => shuffle([...TS.CATS.keys()], rng(d * 101 + 3)).slice(0, TIEF_N)); }

/* ---------- Memory (Spieler-Idee v90): 18 Paare, Kartenlage aus dem Tages-Startwert – der Server deckt auf ---------- */
const MEM_SYM = ['🍎', '🍌', '🍇', '🍓', '🍒', '🍍', '🥝', '🍉', '🥕', '🌽', '🍄', '🌵', '🌻', '🌈', '⭐', '🌙', '☀️', '❄️', '🔥', '💧', '⚽', '🏀', '🎸', '🎲', '🎈', '🎁', '👑', '💎', '🔑', '⚓', '🚀', '🚲', '🐶', '🐱', '🦊', '🐸', '🐼', '🦉', '🐙', '🦋'];
const MEM_N = 36;
function memory(d) { return memo('m' + d, () => { const R = rng(d * 4099 + 77), s = shuffle(MEM_SYM, R).slice(0, MEM_N / 2); return shuffle([...s, ...s], R); }); }
/* ---------- Buchstabenkasten (Spieler-Idee v90, Prinzip wie „Letter Boxed“): 12 Buchstaben, 3 je Seite ---------- */
let KD = null; // Wörterbuch erst bei Bedarf laden (groß)
const kdata = () => { if (!KD) { const K = require('./kasten_woerter.js'); KD = { W: new Set(K.W.split(' ')), P: K.P.split('|').map(x => x.split(' ')) }; } return KD; };
function kasten(d) {
  return memo('k' + d, () => {
    const { P } = kdata(), [sides, a, b] = P[((d % P.length) + P.length) % P.length], R = rng(d * 6151 + 5);
    return { sides: shuffle(sides.split('/'), R).map(s => shuffle([...s], R).join('').toUpperCase()), sol: [a, b] };
  });
}
const KD_MAX = 25; // höchstens so viele Wörter
function kastenCheck(d, words, w) {
  const K = kasten(d), side = {}; K.sides.forEach((s, i) => [...s].forEach(c => { side[c] = i; }));
  if (w.length < 3) return 'Mindestens 3 Buchstaben.';
  for (let i = 0; i < w.length; i++) { if (side[w[i]] == null) return `„${w[i]}“ ist nicht im Kasten.`; if (i && side[w[i]] === side[w[i - 1]]) return 'Zwei Buchstaben nacheinander von derselben Seite gehen nicht.'; }
  const last = words[words.length - 1]; if (last && w[0] !== last[last.length - 1]) return `Das Wort muss mit „${last[last.length - 1]}“ beginnen.`;
  if (!kdata().W.has(w.toLowerCase())) return `„${w}“ kenne ich nicht.`;
  return null;
}
/* ---------- Mini-Kreuzworträtsel (Spieler-Idee v90): handgeschriebener Vorrat, rotierend ---------- */
const KWD = require('./kreuzwort.js');
const KW_PEN = 10000; // Strafzeit pro falscher Prüfung
function kreuz(d) { return memo('w' + d, () => { const [g, clues] = KWD.KW[((d % KWD.KW.length) + KWD.KW.length) % KWD.KW.length], P = KWD.parse(g); return { sol: g.replace(/\//g, ''), rows: P.rows, cols: P.cols, num: P.num, clues: P.words.map(w => ({ n: w.n, dir: w.dir, len: w.w.length, c: clues[w.w], cells: w.cells })) }; }); }

const KINDS = { sudoku: 'Sudoku', nono: 'Nonogramm', verb: 'Verbindungen', mathe: 'Mathe-Blitz', tief: 'Tieftauchen', mwoche: 'Mathe-Wochenprüfung', memory: 'Memory', kasten: 'Buchstabenkasten', kreuz: 'Mini-Kreuzworträtsel' };
function rxOf(acc) { const d = dayStr(); if (!acc.rx || acc.rx.d !== d) acc.rx = { d, k: {} }; return acc.rx; }
function rxwOf(acc) { const w = weekNo(); if (!acc.rxw || acc.rxw.w !== w) acc.rxw = { w, k: {} }; return acc.rxw; }
let topC = null, topT = 0;
function tops(accounts, isTester) {
  if (topC && Date.now() - topT < 5000) return topC;
  const d = dayStr(), T = Object.fromEntries(Object.keys(KINDS).map(k => [k, []]));
  for (const [k, a] of Object.entries(accounts)) {
    const X = a && a.rx; if (!X || X.d !== d || isTester(k)) continue;
    for (const kind of Object.keys(T)) { const e = X.k[kind]; if (e && e.done && e.rank !== false) T[kind].push({ name: a.name, ms: e.ms || 0, sc: e.sc || 0, miss: e.miss || 0 }); }
  }
  const w = weekNo(); // Wochen-Rangliste
  for (const [k, a] of Object.entries(accounts)) { const e = a && a.rxw && a.rxw.w === w && a.rxw.k.mwoche; if (e && e.done && !isTester(k)) T.mwoche.push({ name: a.name, ms: e.ms || 0, sc: e.sc || 0, miss: 0 }); }
  T.mwoche.sort((a, b) => b.sc - a.sc || a.ms - b.ms);
  T.sudoku.sort((a, b) => a.ms - b.ms); T.nono.sort((a, b) => a.ms - b.ms);
  T.verb.sort((a, b) => a.miss - b.miss || a.ms - b.ms); T.mathe.sort((a, b) => b.sc - a.sc || a.ms - b.ms); T.tief.sort((a, b) => b.sc - a.sc || a.ms - b.ms);
  T.memory.sort((a, b) => a.sc - b.sc || a.ms - b.ms); T.kasten.sort((a, b) => a.sc - b.sc || a.ms - b.ms); T.kreuz.sort((a, b) => a.ms - b.ms);
  for (const k of Object.keys(T)) T[k] = T[k].slice(0, 15);
  topC = T; topT = Date.now(); return T;
}
function pub(kind, e, d) {
  const out = { kind, done: !!(e && e.done), started: !!(e && e.t0), ms: e && e.ms, sc: e && e.sc, miss: e && e.miss, nr: d + 1, el: e && e.t0 && !e.done ? Date.now() - e.t0 + (e.pen || 0) : 0, pen: (e && e.pen) || 0 };
  if (kind === 'sudoku') out.puz = sudoku(d).puz;
  if (kind === 'nono') { const N = nono(d); out.rows = N.rows; out.cols = N.cols; if (out.done) { out.name = N.name; out.bits = N.bits; } }
  if (kind === 'verb') { const V = verb(d); out.words = V.words; out.found = ((e && e.found) || []).map(i => V.groups[i]); out.missLeft = 4 - ((e && e.miss) || 0); if (out.done || out.missLeft <= 0) out.groups = V.groups; out.failed = !!(e && e.failed); }
  if (kind === 'mwoche') { out.seed = e && e.seed; out.left = e && e.t0 && !e.done ? Math.max(0, e.t0 + MW_MS - Date.now()) : null; out.dur = MW_MS; out.nr = weekNo() + 1; out.weekLeft = WEEK0 + (weekNo() + 1) * 7 * 864e5 - Date.now(); }
  if (kind === 'mathe') { out.seed = e && e.seed; out.left = e && e.t0 && !e.done ? Math.max(0, e.t0 + MATHE_MS - Date.now()) : null; out.dur = MATHE_MS; }
  if (kind === 'tief') {
    const Q = tief(d), ans = (e && e.ans) || [];
    out.n = TIEF_N; out.i = ans.length; out.tiers = TS.TIERS;
    out.ans = ans.map((a, j) => ({ q: TS.CATS[Q[j]].q, a: a.a, t: a.t }));
    if (e && e.t0 && !e.done && ans.length < TIEF_N) { out.q = TS.CATS[Q[ans.length]].q; out.left = Math.max(0, (e.pt || e.t0) + TIEF_MS - Date.now()); out.dur = TIEF_MS; }
    if (out.done) out.ans.forEach((a, j) => { a.ex = TS.examples(Q[j]); });
  }
  if (kind === 'memory') { const L = memory(d), f = (e && e.found) || []; out.n = MEM_N; out.moves = (e && e.moves) || 0; out.found = Object.fromEntries(f.map(i => [i, L[i]])); out.open = e && e.open != null ? { i: e.open, s: L[e.open] } : null; }
  if (kind === 'kasten') { const K = kasten(d); out.sides = K.sides; out.words = (e && e.words) || []; if (out.done) out.sol = K.sol.map(w => w.toUpperCase()); const y = kasten(d - 1); out.yest = y.sol.map(w => w.toUpperCase()); }
  if (kind === 'kreuz') { const K = kreuz(d); out.rows = K.rows; out.cols = K.cols; out.black = [...K.sol].map(c => (c === '#' ? 1 : 0)); out.num = K.num; out.clues = K.clues; if (out.done) out.sol = K.sol; }
  return out;
}
// Fertig: Ereignis für Hub-Level melden (Callback aus konten.js)
function action(act, key, acc, body, accounts, markDirty, isTester, onSolve) {
  const d = dayNo(), XD = rxOf(acc), XW = rxwOf(acc), XOf = k => (k === 'mwoche' ? XW : XD);
  if (act === 'rx_state') return [200, { nr: d + 1, mine: Object.fromEntries(Object.keys(KINDS).map(k => [k, pub(k, XOf(k).k[k], d)])), top: tops(accounts, isTester), kinds: KINDS }];
  const kind = String(body.kind || ''); if (!KINDS[kind]) return [400, { error: 'Unbekanntes Rätsel.' }];
  const X = XOf(kind), e = X.k[kind] || (X.k[kind] = {});
  if (act === 'rx_start') {
    if (!e.t0) { e.t0 = Date.now(); if (kind === 'tief') { e.pt = e.t0; e.ans = []; } if (kind === 'mathe' || kind === 'mwoche') e.seed = (d * 1000003 + Math.floor(Math.random() * 1e6)) >>> 0; markDirty(); }
    return [200, pub(kind, e, d)];
  }
  // Sudoku: Eingaben gegen die echte Lösung prüfen – kostet 15 s Strafzeit (fair für die Rangliste)
  if (act === 'rx_check') {
    if (kind !== 'sudoku') return [400, { error: 'Nur beim Sudoku möglich.' }];
    if (e.done) return [200, pub(kind, e, d)];
    if (!e.t0) return [400, { error: 'Starte das Rätsel zuerst.' }];
    const g = Array.isArray(body.g) ? body.g.slice(0, 81).map(n => Number(n) | 0) : [];
    if (g.length !== 81) return [400, { error: 'Ungültiges Feld.' }];
    const { sol } = sudoku(d), bad = []; for (let i = 0; i < 81; i++) if (g[i] && g[i] !== sol[i]) bad.push(i);
    e.pen = (e.pen || 0) + SD_PEN; markDirty();
    return [200, { ...pub(kind, e, d), bad }];
  }
  if (act !== 'rx_submit') return [404, { error: 'Unbekannt' }];
  if (e.done) return [200, pub(kind, e, d)];
  if (!e.t0) return [400, { error: 'Starte das Rätsel zuerst.' }];
  const solved = () => { e.done = true; e.ms = Date.now() - e.t0 + (e.pen || 0); markDirty(); topC = null; if (onSolve) onSolve(kind); };
  if (kind === 'sudoku') {
    const g = Array.isArray(body.g) ? body.g.slice(0, 81).map(n => Number(n) | 0) : []; const P = sudoku(d).puz;
    if (g.length !== 81 || g.some((v, i) => v < 1 || v > 9 || (P[i] && P[i] !== v))) return [200, { ...pub(kind, e, d), wrong: true }];
    const wrongFull = () => { const { sol } = sudoku(d), bad = []; for (let i = 0; i < 81; i++) if (g[i] !== sol[i]) bad.push(i); e.pen = (e.pen || 0) + SD_PEN; markDirty(); return [200, { ...pub(kind, e, d), wrong: true, bad }]; };
    for (let i = 0; i < 81; i++) { const v = g[i]; g[i] = 0; if (!sudokuOk(g, i, v)) { g[i] = v; return wrongFull(); } g[i] = v; }
    solved(); return [200, pub(kind, e, d)];
  }
  if (kind === 'nono') {
    const g = Array.isArray(body.g) ? body.g.slice(0, 100).map(n => (n ? 1 : 0)) : []; const N = nono(d), C = clues(g);
    if (g.length !== 100 || JSON.stringify(C.rows) !== JSON.stringify(N.rows) || JSON.stringify(C.cols) !== JSON.stringify(N.cols)) return [200, { ...pub(kind, e, d), wrong: true }];
    solved(); return [200, pub(kind, e, d)];
  }
  if (kind === 'verb') {
    if (e.failed) return [200, pub(kind, e, d)];
    const V = verb(d), pickW = Array.isArray(body.w) ? [...new Set(body.w.map(String))].slice(0, 4) : [];
    if (pickW.length !== 4 || !pickW.every(w => V.words.includes(w))) return [400, { error: 'Wähle genau 4 Wörter.' }];
    e.found = e.found || []; e.miss = e.miss || 0; e.tries = e.tries || [];
    const key4 = pickW.slice().sort().join('|'); if (e.tries.includes(key4)) return [200, { ...pub(kind, e, d), dup: true }];
    e.tries.push(key4);
    const gi = V.groups.findIndex(g => pickW.every(w => g.w.includes(w)));
    let one = false;
    if (gi >= 0 && !e.found.includes(gi)) { e.found.push(gi); if (e.found.length === 4) solved(); else markDirty(); }
    else { e.miss++; one = V.groups.some(g => pickW.filter(w => g.w.includes(w)).length === 3); if (e.miss >= 4) { e.failed = true; e.rank = false; } markDirty(); }
    return [200, { ...pub(kind, e, d), hit: gi >= 0, one }];
  }
  if (kind === 'tief') {
    const Q = tief(d); e.ans = e.ans || [];
    const next = () => { e.pt = Date.now(); if (e.ans.length >= TIEF_N) { e.sc = e.ans.reduce((n, a) => n + (a.t >= 0 ? TS.TIERS[a.t].p : 0), 0); solved(); } else markDirty(); };
    if (Date.now() > (e.pt || e.t0) + TIEF_MS + 3000) { e.ans.push({ a: '', t: -1 }); next(); return [200, { ...pub(kind, e, d), late: true }]; } // Zeit abgelaufen: 0 Punkte
    if (body.skip) { e.ans.push({ a: '', t: -1 }); next(); return [200, pub(kind, e, d)]; }
    const hit = TS.check(Q[e.ans.length], String(body.a || '').slice(0, 60));
    if (!hit) return [200, { ...pub(kind, e, d), reject: true }];
    e.ans.push({ a: hit.name, t: hit.tier }); next();
    return [200, { ...pub(kind, e, d), hit: { a: hit.name, t: hit.tier } }];
  }
  if (kind === 'memory') {
    const L = memory(d), i = Number(body.i); e.found = e.found || []; e.moves = e.moves || 0;
    if (!Number.isInteger(i) || i < 0 || i >= MEM_N || e.found.includes(i) || e.open === i) return [400, { error: 'Diese Karte geht nicht.' }];
    if (e.open == null) { e.open = i; markDirty(); return [200, { ...pub(kind, e, d), flip: { i, s: L[i] } }]; }
    const j = e.open, match = L[i] === L[j]; e.open = null; e.moves++;
    if (match) e.found.push(j, i);
    e.sc = e.moves; if (e.found.length >= MEM_N) solved(); else markDirty();
    return [200, { ...pub(kind, e, d), flip: { i, s: L[i] }, pair: [j, i], pairS: [L[j], L[i]], match }];
  }
  if (kind === 'kasten') {
    e.words = e.words || [];
    if (body.undo) { e.words.pop(); markDirty(); return [200, pub(kind, e, d)]; }
    if (body.reset) { e.words = []; markDirty(); return [200, pub(kind, e, d)]; }
    if (e.words.length >= KD_MAX) return [200, { ...pub(kind, e, d), reject: `Höchstens ${KD_MAX} Wörter – lösch ein paar und versuch es kürzer.` }];
    const w = String(body.w || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 20), err = kastenCheck(d, e.words, w);
    if (err) return [200, { ...pub(kind, e, d), reject: err }];
    e.words.push(w); e.sc = e.words.length;
    const used = new Set(e.words.join('')); if (kasten(d).sides.join('').split('').every(c => used.has(c))) solved(); else markDirty();
    return [200, { ...pub(kind, e, d), ok: w }];
  }
  if (kind === 'kreuz') {
    const K = kreuz(d), g = String(body.g || '').toUpperCase().slice(0, K.sol.length);
    if (g.length !== K.sol.length) return [400, { error: 'Ungültiges Gitter.' }];
    const bad = []; for (let i = 0; i < K.sol.length; i++) if (K.sol[i] !== '#' && g[i] !== K.sol[i]) bad.push(i);
    if (!bad.length) { solved(); return [200, pub(kind, e, d)]; }
    e.pen = (e.pen || 0) + KW_PEN; markDirty();
    return [200, { ...pub(kind, e, d), wrong: true, bad: bad.filter(i => g[i] && g[i] !== ' ') }];
  }
  if (kind === 'mathe') {
    const ans = Array.isArray(body.a) ? body.a.slice(0, 80).map(n => Number(n)) : [];
    if (Date.now() - e.t0 > MATHE_MS + 8000) { e.sc = e.sc || 0; } // zu spät abgegeben: zählt, was bis dahin da war (nichts)
    const P = mathe(e.seed); let sc = 0; for (let i = 0; i < ans.length; i++) { if (ans[i] === P[i][3]) sc++; else break; }
    e.sc = Date.now() - e.t0 > MATHE_MS + 8000 ? 0 : sc; solved(); e.ms = Math.min(e.ms, MATHE_MS); return [200, pub(kind, e, d)];
  }
  if (kind === 'mwoche') { // wie Mathe-Blitz: Startwert beim Start, Prüfung beim Abgeben, zu späte Abgabe = 0
    const ans = Array.isArray(body.a) ? body.a.slice(0, 80).map(n => Number(n)) : [];
    const P = matheHard(e.seed); let sc = 0; for (let i = 0; i < ans.length; i++) { if (ans[i] === P[i][3]) sc++; else break; }
    e.sc = Date.now() - e.t0 > MW_MS + 8000 ? 0 : sc; solved(); e.ms = Math.min(e.ms, MW_MS); return [200, pub(kind, e, d)];
  }
}
module.exports = { action, mathe, matheHard, KINDS };
