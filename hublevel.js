// Hub-Level und Wochen-Aufgaben: Jedes Spiel gibt Erfahrung (EP) fürs Hub-Konto.
// Gespeichert beim Konto in acc.hub = { xp, wk, q: {aufgabe: fortschritt}, done: [aufgaben], nc: namensfarbe, day, dxp, dd, dq, ddone,
//   tl: Hub-Taler, tls: Taler insgesamt, dtl: Taler aus Runden heute, own: ['kat:id'], eq: {kat: id}, tx: {d, jet, fun} }.
const WEEK0 = Date.UTC(2026, 10, 16) - 3600e3; // Montag 16.11.2026, 0 Uhr deutscher Zeit
const weekNo = (t = Date.now()) => Math.floor((t - WEEK0) / (7 * 864e5));
const dayStr = (t = Date.now()) => new Date(t + 3600e3).toISOString().slice(0, 10);
const DAY_CAP = 1500; // höchstens so viele EP pro Tag aus Runden-Spielen (gegen Farmen)
// Erfahrung pro Ereignis
const XP = { play: 25, win: 40, wortle: 60, raetsel: 50, td: 40, insel: 0, kreativ: 40 }; // kreativ: fertiges Bild in der Kreativ-Ecke
const XP_EXTRA = { 'raetsel:mwoche': 100 }; // Mathe-Wochenprüfung (einmal pro Woche): 50 + 100 = 150 EP
// Stufen: Level l braucht 120 + 40·(l-1) EP für den nächsten Aufstieg
const need = l => 120 + 40 * (l - 1);
function lvOf(xp) { let l = 1, x = xp; while (x >= need(l) && l < 99) { x -= need(l); l++; } return { lv: l, into: x, need: need(l) }; }
// Namensfarben, freigeschaltet über das Level
const COLORS = [
  { id: 'std', lv: 1, n: 'Standard', css: '' },
  { id: 'mint', lv: 3, n: 'Minze', css: '#7cffcb' },
  { id: 'himmel', lv: 5, n: 'Himmelblau', css: '#6cc8ff' },
  { id: 'rose', lv: 7, n: 'Rosé', css: '#ff8fd0' },
  { id: 'lila', lv: 10, n: 'Lavendel', css: '#b99cff' },
  { id: 'gold', lv: 15, n: 'Gold', css: 'gold' },
  { id: 'feuer', lv: 20, n: 'Feuer', css: 'fire' },
  { id: 'regen', lv: 25, n: 'Regenbogen', css: 'rainbow' },
  { id: 'galax', lv: 35, n: 'Galaxie', css: 'galaxy' },
];
const TITLES = [[1, 'Neuling'], [3, 'Mitspieler'], [5, 'Stammgast'], [8, 'Spielefuchs'], [12, 'Taktiker'], [16, 'Profi'], [20, 'Meister'], [25, 'Großmeister'], [30, 'Legende'], [40, 'Hub-Mythos']];
const titleOf = lv => TITLES.filter(t => lv >= t[0]).pop()[1];
// Spieler-Ideen v78, v96, v97: Hub-Taler – eine gemeinsame Währung für den ganzen Hub.
// Es gibt sie für Runden (gedeckelt), Tages- und Wochen-Aufgaben und Level-Aufstiege. Man gibt sie im Taler-Laden aus
// (Profilbilder, Titel, Minigolf-Bälle und -Böden, Dartpfeile und -scheiben) oder tauscht sie in Casino-Jetons bzw. Kristallduell-Funken (mit Tageslimit).
const TL = { round: 2, win: 3, roundCap: 30, daily: 10, dailyAll: 20, weekly: 30, level: 20 };
const SHOP = {
  av: { n: 'Profilbilder', t: 'Erscheint vor deinem Namen in Runden, Lobbys und im Hub-Chat.', items: [
    { id: 'katze', e: '🐱', n: 'Katze', p: 60 }, { id: 'hund', e: '🐶', n: 'Hund', p: 60 }, { id: 'frosch', e: '🐸', n: 'Frosch', p: 60 },
    { id: 'pizza', e: '🍕', n: 'Pizza', p: 60 }, { id: 'ball', e: '⚽', n: 'Fußball', p: 60 }, { id: 'fuchs', e: '🦊', n: 'Fuchs', p: 80 },
    { id: 'panda', e: '🐼', n: 'Panda', p: 80 }, { id: 'eule', e: '🦉', n: 'Eule', p: 80 }, { id: 'pad', e: '🎮', n: 'Controller', p: 80 },
    { id: 'robo', e: '🤖', n: 'Roboter', p: 100 }, { id: 'geist', e: '👻', n: 'Gespenst', p: 100 }, { id: 'krake', e: '🐙', n: 'Krake', p: 100 },
    { id: 'rakete', e: '🚀', n: 'Rakete', p: 120 }, { id: 'regen', e: '🌈', n: 'Regenbogen', p: 120 }, { id: 'schaedel', e: '💀', n: 'Totenkopf', p: 120 },
    { id: 'drache', e: '🐲', n: 'Drache', p: 150 }, { id: 'einhorn', e: '🦄', n: 'Einhorn', p: 150 }, { id: 'krone', e: '👑', n: 'Krone', p: 250 },
  ] },
  ti: { n: 'Titel', t: 'Ersetzt deinen Level-Titel auf deiner Karte und im Namensschild.', items: [
    { id: 'glueck', n: 'Glückspilz', p: 100 }, { id: 'eule', n: 'Nachteule', p: 100 }, { id: 'entdecker', n: 'Entdecker', p: 120 },
    { id: 'party', n: 'Partylöwe', p: 120 }, { id: 'hai', n: 'Kartenhai', p: 150 }, { id: 'fuchs', n: 'Rätselfuchs', p: 150 },
    { id: 'golf', n: 'Minigolf-Ass', p: 150 }, { id: 'chaos', n: 'Chaosmeister', p: 200 }, { id: 'sammler', n: 'Sammler', p: 200 },
    { id: 'unbesiegbar', n: 'Unbesiegbar', p: 400 }, { id: 'koenig', n: 'Taler-König', p: 500 }, { id: 'legende', n: 'Lebende Legende', p: 800 },
  ] },
  gb: { n: 'Minigolf-Bälle', t: 'Alle Mitspieler sehen deinen Ball auf der Bahn.', items: [
    { id: 'fussball', e: '⚽', n: 'Fußball', p: 100 }, { id: 'smiley', e: '😄', n: 'Smiley', p: 100 }, { id: 'eis', e: '🧊', n: 'Eiskugel', p: 120 },
    { id: 'gold', e: '🥇', n: 'Goldball', p: 120 }, { id: 'feuer', e: '🔥', n: 'Feuerball', p: 150 }, { id: 'regen', e: '🌈', n: 'Regenbogen', p: 150 },
    { id: 'disco', e: '🪩', n: 'Discokugel', p: 180 }, { id: 'galax', e: '🌌', n: 'Galaxie', p: 200 },
  ] },
  gf: { n: 'Minigolf-Böden', t: 'Dein Belag für alle Bahnen (nur auf deinem Gerät).', items: [
    { id: 'wueste', e: '🏜️', n: 'Wüstensand', p: 100 }, { id: 'eis', e: '❄️', n: 'Eisfläche', p: 120 }, { id: 'nacht', e: '🌃', n: 'Neon-Nacht', p: 150 },
    { id: 'candy', e: '🍭', n: 'Zuckerwatte', p: 150 }, { id: 'lava', e: '🌋', n: 'Lavagestein', p: 200 }, { id: 'all', e: '🪐', n: 'Weltall', p: 200 },
  ] },
  // Spieler-Idee v113: Aussehen fürs Dart (Schlüssel wie DARTS/BOARDS in dart.js), kein Vorteil beim Werfen
  dp: { n: 'Dartpfeile', t: 'Nur Optik, kein Vorteil. In Online-Runden sehen alle deine Pfeile.', items: [
    { id: 'rot', e: '🔴', n: 'Rote Flügel', p: 60 }, { id: 'eis', e: '🧊', n: 'Eispfeile', p: 100 }, { id: 'neon', e: '💚', n: 'Neonpfeile', p: 120 }, { id: 'feuer', e: '🔥', n: 'Feuerpfeile', p: 150 },
    { id: 'gold', e: '🥇', n: 'Goldpfeile', p: 150 }, { id: 'regen', e: '🌈', n: 'Regenbogen', p: 180 }, { id: 'galax', e: '🌌', n: 'Galaxie', p: 200 },
  ] },
  db: { n: 'Dartscheiben', t: 'Deine Scheibe, nur auf deinem Gerät zu sehen. Die Felder bleiben genau gleich groß.', items: [
    { id: 'holz', e: '🪵', n: 'Kneipenholz', p: 80 }, { id: 'eis', e: '❄️', n: 'Eisscheibe', p: 120 }, { id: 'candy', e: '🍭', n: 'Zuckerwatte', p: 120 }, { id: 'neon', e: '🌃', n: 'Neon', p: 150 },
    { id: 'vulkan', e: '🌋', n: 'Vulkan', p: 200 }, { id: 'all', e: '🪐', n: 'Weltall', p: 200 },
  ] },
};
const TAUSCH = {
  jet: { p: 100, n: 1500, max: 2, t: '1.500 Casino-Jetons', e: '🎰' },
  fun: { p: 50, n: 40, max: 3, t: '40 Kristallduell-Funken', e: '🃏' },
};
const shopItem = (cat, id) => (SHOP[cat] ? SHOP[cat].items.find(x => x.id === id) : null) || null;
function addTaler(H, n) { if (n > 0) { H.tl = (H.tl || 0) + n; H.tls = (H.tls || 0) + n; } return n; }
// Aufgaben-Vorrat; jede Woche werden 5 davon ausgewählt (für alle gleich)
const POOL = [
  { id: 'play5', ev: 'play', n: 5, xp: 200, t: 'Spiele 5 Runden im Hub' },
  { id: 'play12', ev: 'play', n: 12, xp: 400, t: 'Spiele 12 Runden im Hub' },
  { id: 'win3', ev: 'win', n: 3, xp: 250, t: 'Gewinne 3 Runden' },
  { id: 'win8', ev: 'win', n: 8, xp: 450, t: 'Gewinne 8 Runden' },
  { id: 'wortle3', ev: 'wortle', n: 3, xp: 250, t: 'Löse 3-mal das Wörtle' },
  { id: 'rx4', ev: 'raetsel', n: 4, xp: 300, t: 'Löse 4 Tagesrätsel' },
  { id: 'sudoku2', ev: 'raetsel:sudoku', n: 2, xp: 200, t: 'Löse 2 Tages-Sudokus' },
  { id: 'nono2', ev: 'raetsel:nono', n: 2, xp: 200, t: 'Löse 2 Nonogramme' },
  { id: 'verb3', ev: 'raetsel:verb', n: 3, xp: 220, t: 'Löse 3-mal „Verbindungen“' },
  { id: 'mathe3', ev: 'raetsel:mathe', n: 3, xp: 200, t: 'Spiele 3-mal Mathe-Blitz' },
  { id: 'quiz3', ev: 'play:quiz', n: 3, xp: 220, t: 'Spiele 3 Runden Quiz-Duell' },
  { id: 'werwolf2', ev: 'play:werwolf', n: 2, xp: 250, t: 'Spiele 2 Runden Werwolf' },
  { id: 'agenten2', ev: 'play:agenten', n: 2, xp: 220, t: 'Spiele 2 Runden Wortagenten' },
  { id: 'schiffe2', ev: 'win:schiffe', n: 2, xp: 220, t: 'Gewinne 2-mal Schiffe versenken' },
  { id: 'tron3', ev: 'play:lichtrad', n: 3, xp: 200, t: 'Fahre 3 Lichtrad-Matches' },
  { id: 'arena2', ev: 'play:arena', n: 2, xp: 200, t: 'Spiele 2 Runden Kugel-Arena' },
  { id: 'vier3', ev: 'win:vier', n: 3, xp: 200, t: 'Gewinne 3 Partien Vier gewinnt' },
  { id: 'schach1', ev: 'win:schach', n: 1, xp: 220, t: 'Gewinne eine Partie Schach' },
  { id: 'uno3', ev: 'play:uno', n: 3, xp: 180, t: 'Spiele 3 Runden Letzte Karte' },
  { id: 'td20', ev: 'tdwave', n: 20, max: true, xp: 300, t: 'Erreiche Welle 20 in Turmwacht' },
  { id: 'td3', ev: 'td', n: 3, xp: 200, t: 'Spiele 3 Partien Turmwacht' },
  { id: 'turnier1', ev: 'play:turnier', n: 1, xp: 300, t: 'Nimm an einem Turnier teil' },
  { id: 'kniffel2', ev: 'play:kniffel', n: 2, xp: 180, t: 'Spiele 2 Runden Kniffel' },
  { id: 'party2', ev: 'play:party', n: 2, xp: 200, t: 'Spiele 2 Minispiel-Partys' },
];
function weekQuests(w = weekNo()) {
  // feste Auswahl pro Woche: immer eine „Spiele“- und eine „Gewinne“-Aufgabe, dazu 3 weitere
  let a = (w * 2654435761) >>> 0; const rnd = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  const base = [POOL[w % 2 ? 1 : 0], POOL[w % 2 ? 2 : 3]];
  const rest = POOL.filter(q => !base.includes(q) && q.ev !== 'play' && q.ev !== 'win');
  while (base.length < 5) { const q = rest.splice(Math.floor(rnd() * rest.length), 1)[0]; if (!base.some(b => b.ev === q.ev)) base.push(q); }
  return base;
}
// Spieler-Idee v93: Tages-Aufgaben – jeden Tag (deutsche Zeit wie dayStr) 3 kleine Aufgaben, für alle gleich
const DPOOL = [
  { id: 'd_play2', ev: 'play', n: 2, xp: 60, t: 'Spiele 2 Runden im Hub' },
  { id: 'd_play4', ev: 'play', n: 4, xp: 100, t: 'Spiele 4 Runden im Hub' },
  { id: 'd_win1', ev: 'win', n: 1, xp: 70, t: 'Gewinne eine Runde' },
  { id: 'd_win2', ev: 'win', n: 2, xp: 110, t: 'Gewinne 2 Runden' },
  { id: 'd_wortle', ev: 'wortle', n: 1, xp: 80, t: 'Löse das Wörtle' },
  { id: 'd_rx1', ev: 'raetsel', n: 1, xp: 60, t: 'Löse ein Tagesrätsel' },
  { id: 'd_rx2', ev: 'raetsel', n: 2, xp: 100, t: 'Löse 2 Tagesrätsel' },
  { id: 'd_sudoku', ev: 'raetsel:sudoku', n: 1, xp: 80, t: 'Löse das Tages-Sudoku' },
  { id: 'd_nono', ev: 'raetsel:nono', n: 1, xp: 80, t: 'Löse das Nonogramm' },
  { id: 'd_verb', ev: 'raetsel:verb', n: 1, xp: 80, t: 'Löse „Verbindungen“' },
  { id: 'd_mathe', ev: 'raetsel:mathe', n: 1, xp: 60, t: 'Spiele Mathe-Blitz' },
  { id: 'd_tief', ev: 'raetsel:tief', n: 1, xp: 70, t: 'Tauch ab beim Tieftauchen' },
  { id: 'd_quiz', ev: 'play:quiz', n: 1, xp: 70, t: 'Spiele eine Runde Quiz-Duell' },
  { id: 'd_vier', ev: 'play:vier', n: 1, xp: 60, t: 'Spiele eine Partie Vier gewinnt' },
  { id: 'd_schach', ev: 'play:schach', n: 1, xp: 80, t: 'Spiele eine Partie Schach' },
  { id: 'd_uno', ev: 'play:uno', n: 1, xp: 60, t: 'Spiele eine Runde Letzte Karte' },
  { id: 'd_kniffel', ev: 'play:kniffel', n: 1, xp: 70, t: 'Spiele eine Runde Kniffel' },
  { id: 'd_schiffe', ev: 'play:schiffe', n: 1, xp: 70, t: 'Spiele eine Runde Schiffe versenken' },
  { id: 'd_tron', ev: 'play:lichtrad', n: 1, xp: 60, t: 'Fahre ein Lichtrad-Match' },
  { id: 'd_arena', ev: 'play:arena', n: 1, xp: 60, t: 'Spiele eine Runde Kugel-Arena' },
  { id: 'd_party', ev: 'play:party', n: 1, xp: 80, t: 'Spiele eine Minispiel-Party' },
  { id: 'd_agenten', ev: 'play:agenten', n: 1, xp: 100, t: 'Spiele eine Runde Wortagenten' },
  { id: 'd_werwolf', ev: 'play:werwolf', n: 1, xp: 120, t: 'Spiele eine Runde Werwolf' },
  { id: 'd_td', ev: 'td', n: 1, xp: 70, t: 'Spiele eine Partie Turmwacht' },
  { id: 'd_td10', ev: 'tdwave', n: 10, max: true, xp: 90, t: 'Erreiche Welle 10 in Turmwacht' },
];
const dayNo = (d = dayStr()) => Math.round(Date.parse(d + 'T00:00:00Z') / 864e5);
const fam = ev => (ev.startsWith('raetsel') ? 'raetsel' : ev.startsWith('td') ? 'td' : ev); // nicht zweimal dieselbe Art an einem Tag
function dayQuests(d = dayNo()) {
  let a = ((d + 7919) * 2246822519) >>> 0; const rnd = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  const base = [DPOOL[d % 4]], rest = DPOOL.slice(4);
  while (base.length < 3) { const q = rest.splice(Math.floor(rnd() * rest.length), 1)[0]; if (!base.some(b => fam(b.ev) === fam(q.ev))) base.push(q); }
  return base;
}
function hubOf(acc) {
  if (!acc.hub || typeof acc.hub !== 'object') acc.hub = { xp: 0 };
  const H = acc.hub, w = weekNo();
  if (H.wk !== w) { H.wk = w; H.q = {}; H.done = []; }
  if (H.day !== dayStr()) { H.day = dayStr(); H.dxp = 0; H.dtl = 0; }
  if (H.dd !== dayStr()) { H.dd = dayStr(); H.dq = {}; H.ddone = []; }
  return H;
}
// Ereignis verbuchen: gibt die gewonnenen EP zurück (inkl. erledigter Aufgaben)
function event(acc, ev, n = 1, markDirty) {
  if (!acc) return 0;
  const H = hubOf(acc); let gain = 0;
  const base = ev.split(':')[0];
  if (XP[base] && ev === base) {
    let g = XP[base] * (base === 'td' ? 1 : n);
    if (base === 'play' || base === 'win') { g = Math.min(g, Math.max(0, DAY_CAP - (H.dxp || 0))); H.dxp = (H.dxp || 0) + g; }
    gain += g;
  }
  if (XP_EXTRA[ev]) gain += XP_EXTRA[ev];
  let tl = 0; // Hub-Taler aus Runden: höchstens TL.roundCap pro Tag
  if ((ev === 'play' || ev === 'win') && n > 0) { const t = Math.min((ev === 'win' ? TL.win : TL.round) * n, Math.max(0, TL.roundCap - (H.dtl || 0))); H.dtl = (H.dtl || 0) + t; tl += t; }
  const done = [];
  for (const q of weekQuests()) {
    if (q.ev !== ev || H.done.includes(q.id)) continue;
    H.q[q.id] = q.max ? Math.max(H.q[q.id] || 0, n) : (H.q[q.id] || 0) + n;
    if (H.q[q.id] >= q.n) { H.done.push(q.id); gain += q.xp; tl += TL.weekly; done.push(q); }
  }
  for (const q of dayQuests()) { // Tages-Aufgaben: gleiche Ereignisse, eigener Fortschritt
    if (q.ev !== ev || H.ddone.includes(q.id)) continue;
    H.dq[q.id] = q.max ? Math.max(H.dq[q.id] || 0, n) : (H.dq[q.id] || 0) + n;
    if (H.dq[q.id] >= q.n) { H.ddone.push(q.id); gain += q.xp; tl += TL.daily + (H.ddone.length === 3 ? TL.dailyAll : 0); done.push({ ...q, t: '☀️ ' + q.t }); }
  }
  const before = lvOf(H.xp || 0).lv;
  H.xp = (H.xp || 0) + gain;
  const after = lvOf(H.xp).lv;
  if (after > before) tl += (after - before) * TL.level;
  addTaler(H, tl);
  if ((gain || tl) && markDirty) markDirty();
  if (after > before || done.length) H.news = { lv: after > before ? after : null, q: done.map(q => q.t), tl, t: Date.now() };
  return gain;
}
function colorOf(acc) { const H = acc && acc.hub; if (!H || !H.nc) return ''; const c = COLORS.find(x => x.id === H.nc); return c && lvOf(H.xp || 0).lv >= c.lv ? c.css : ''; }
function state(acc) {
  const H = hubOf(acc), L = lvOf(H.xp || 0), news = H.news && Date.now() - H.news.t < 864e5 ? H.news : null; H.news = null;
  const wEnd = WEEK0 + (weekNo() + 1) * 7 * 864e5;
  const dEnd = Date.parse(dayStr() + 'T00:00:00Z') - 3600e3 + 864e5; // nächste Mitternacht (deutsche Zeit wie dayStr)
  return { xp: H.xp || 0, ...L, title: titleOf(L.lv), nc: H.nc || 'std', colors: COLORS, quests: weekQuests().map(q => ({ id: q.id, t: q.t, n: q.n, xp: q.xp, p: Math.min(q.n, H.q[q.id] || 0), done: H.done.includes(q.id) })), weekLeft: wEnd - Date.now(),
    daily: dayQuests().map(q => ({ id: q.id, t: q.t, n: q.n, xp: q.xp, p: Math.min(q.n, H.dq[q.id] || 0), done: H.ddone.includes(q.id) })), dayLeft: dEnd - Date.now(), news, titles: TITLES,
    tl: H.tl || 0, tls: H.tls || 0, ttl: customTitle(H), own: H.own || [], eq: H.eq || {}, shop: SHOP, tlr: TL, dtl: H.dtl || 0,
    tausch: Object.fromEntries(Object.entries(TAUSCH).map(([k, x]) => [k, { ...x, left: x.max - (H.tx && H.tx.d === dayStr() ? H.tx[k] || 0 : 0) }])) };
}
function setColor(acc, id) { const H = hubOf(acc), c = COLORS.find(x => x.id === id); if (!c) return 'Diese Farbe gibt es nicht.'; if (lvOf(H.xp || 0).lv < c.lv) return `Diese Farbe gibt es ab Level ${c.lv}.`; H.nc = id; return null; }
function customTitle(H) { const it = H && H.eq && H.eq.ti && (H.own || []).includes('ti:' + H.eq.ti) ? shopItem('ti', H.eq.ti) : null; return it ? it.n : ''; }
// Laden: kaufen (zieht Taler ab und legt das Stück gleich an) und anlegen/ablegen (id leer = ablegen)
function buy(acc, cat, id) {
  const H = hubOf(acc), it = shopItem(cat, id); if (!it) return 'Das gibt es im Laden nicht.';
  H.own = H.own || []; H.eq = H.eq || {};
  if (H.own.includes(cat + ':' + id)) return 'Das hast du schon.';
  if ((H.tl || 0) < it.p) return `Dafür brauchst du ${it.p} Taler.`;
  H.tl -= it.p; H.own.push(cat + ':' + id); H.eq[cat] = id; return null;
}
function equip(acc, cat, id) {
  const H = hubOf(acc); if (!SHOP[cat]) return 'Gibt es nicht.'; H.eq = H.eq || {};
  if (!id) { delete H.eq[cat]; return null; }
  if (!shopItem(cat, id) || !(H.own || []).includes(cat + ':' + id)) return 'Das hast du noch nicht gekauft.';
  H.eq[cat] = id; return null;
}
// Tausch in andere Spiele: zieht die Taler ab und meldet, wie viel gutgeschrieben werden soll (das macht konten.js)
function tauschCheck(acc, kind) {
  const H = hubOf(acc), x = TAUSCH[kind]; if (!x) return { error: 'Diesen Tausch gibt es nicht.' };
  if (!H.tx || H.tx.d !== dayStr()) H.tx = { d: dayStr() };
  if ((H.tx[kind] || 0) >= x.max) return { error: `Heute schon ${x.max}-mal getauscht – morgen wieder.` };
  if ((H.tl || 0) < x.p) return { error: `Dafür brauchst du ${x.p} Taler.` };
  return { ok: () => { H.tl -= x.p; H.tx[kind] = (H.tx[kind] || 0) + 1; return x.n; } };
}
// Für die Anzeige bei anderen: Profilbild und Titel; für Minigolf: Ball und Boden
function look(acc) {
  const H = acc && acc.hub; if (!H || !H.eq) return {};
  const own = H.own || [], o = {};
  for (const c of ['av', 'gb', 'gf', 'dp', 'db']) if (H.eq[c] && own.includes(c + ':' + H.eq[c])) o[c] = H.eq[c];
  const av = o.av && shopItem('av', o.av); if (av) o.ave = av.e;
  const t = customTitle(H); if (t) o.ti = t;
  return o;
}
module.exports = { event, state, setColor, lvOf, colorOf, titleOf, weekQuests, dayQuests, COLORS, SHOP, TAUSCH, TL, buy, equip, tauschCheck, look };
