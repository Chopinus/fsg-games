// Stadtbaron (Spieler-Idee v89): Grundstücke kaufen, Miete kassieren, Häuser und Paläste bauen – wer zuletzt nicht pleite ist, gewinnt.
// Eigene Fantasie-Stadt, eigenes Spielgeld (Taler) – gilt nur in dieser Runde und hat nichts mit Casino-Jetons zu tun.
// Der Server rechnet alles. Bots füllen auf Wunsch auf; wer nicht reagiert, wird nach Ablauf der Zeit automatisch weitergespielt.
const SPEED = Number(process.env.FSG_SPEED) || 1;
const START = 1500, GO = 200, FEE = 50, MAXP = 6;
const T_HUMAN = 30e3 / SPEED, T_AWAY = 4e3 / SPEED, T_BOT = 900 / SPEED, T_TRADE = 60e3 / SPEED, T_BOTTR = 1500 / SPEED;
const COLS = ['#e5484d', '#3b7ad6', '#27a06a', '#f2be1a', '#a46bff', '#f28c28'];
const TOK = ['🎩', '🐴', '⚓', '🦉', '👑', '🐲'];
const BOTN = ['Bertha', 'Kuno', 'Hilde', 'Ottokar', 'Frieda'];
const GRP = [['Dorf', '#8a5a3c'], ['Flieder', '#8fd3f4'], ['Rosen', '#d0508f'], ['Zunft', '#f28c28'], ['Feuer', '#e5484d'], ['Sonne', '#f2d01a'], ['Wald', '#27a06a'], ['Schloss', '#2b54b8']];

// Spielfeld: t = Art (go, st = Straße, bahn = Verkehr, werk, ere = Ereignis, gem = Gemeinschaft, tax, kerker, park, gok = ab in den Kerker)
const S = (n, g, p, r, hc) => ({ t: 'st', n, g, p, r, hc });
const B = [
  { t: 'go', n: 'Start' },
  S('Krähenwinkel', 0, 60, [2, 10, 30, 90, 160, 250], 50), { t: 'gem', n: 'Gemeinschaft' }, S('Mühlbachgasse', 0, 60, [4, 20, 60, 180, 320, 450], 50),
  { t: 'tax', n: 'Burgzoll', p: 200 }, { t: 'bahn', n: 'Kutschhof Süd', p: 200, i: '🐴' },
  S('Fliederweg', 1, 100, [6, 30, 90, 270, 400, 550], 50), { t: 'ere', n: 'Ereignis' }, S('Unkenpfuhl', 1, 100, [6, 30, 90, 270, 400, 550], 50), S('Ziegelhof', 1, 120, [8, 40, 100, 300, 450, 600], 50),
  { t: 'kerker', n: 'Kerker' },
  S('Rosenhag', 2, 140, [10, 50, 150, 450, 625, 750], 100), { t: 'werk', n: 'Mühlenwerk', p: 150, i: '🌬️' }, S('Glockenstieg', 2, 140, [10, 50, 150, 450, 625, 750], 100), S('Lindenplatz', 2, 160, [12, 60, 180, 500, 700, 900], 100),
  { t: 'bahn', n: 'Fähre Westhafen', p: 200, i: '⛴️' },
  S('Bernsteinallee', 3, 180, [14, 70, 200, 550, 750, 950], 100), { t: 'gem', n: 'Gemeinschaft' }, S('Kupferkessel', 3, 180, [14, 70, 200, 550, 750, 950], 100), S('Zunftmarkt', 3, 200, [16, 80, 220, 600, 800, 1000], 100),
  { t: 'park', n: 'Rastplatz' },
  S('Drachenwall', 4, 220, [18, 90, 250, 700, 875, 1050], 150), { t: 'ere', n: 'Ereignis' }, S('Funkenhöhe', 4, 220, [18, 90, 250, 700, 875, 1050], 150), S('Feuerbrunnen', 4, 240, [20, 100, 300, 750, 925, 1100], 150),
  { t: 'bahn', n: 'Seilbahn Nord', p: 200, i: '🚡' },
  S('Sonnenkamm', 5, 260, [22, 110, 330, 800, 975, 1150], 150), S('Goldammerring', 5, 260, [22, 110, 330, 800, 975, 1150], 150), { t: 'werk', n: 'Brunnenwerk', p: 150, i: '💧' }, S('Honigtal', 5, 280, [24, 120, 360, 850, 1025, 1200], 150),
  { t: 'gok', n: 'Ab in den Kerker' },
  S('Smaragdhain', 6, 300, [26, 130, 390, 900, 1100, 1275], 200), S('Eichenkrone', 6, 300, [26, 130, 390, 900, 1100, 1275], 200), { t: 'gem', n: 'Gemeinschaft' }, S('Moosgrund', 6, 320, [28, 150, 450, 1000, 1200, 1400], 200),
  { t: 'bahn', n: 'Luftschiffmast Ost', p: 200, i: '🎈' },
  { t: 'ere', n: 'Ereignis' }, S('Sternwarte', 7, 350, [35, 175, 500, 1100, 1300, 1500], 200), { t: 'tax', n: 'Prunksteuer', p: 100 }, S('Schloss Mondfels', 7, 400, [50, 200, 600, 1400, 1700, 2000], 200),
];
const BUYABLE = t => t === 'st' || t === 'bahn' || t === 'werk';
const GROUP = g => B.map((f, i) => (f.t === 'st' && f.g === g ? i : -1)).filter(i => i >= 0);

// Karten (eigene Texte). to = Feld, back = zurück, near = nächstes Feld dieser Art, m = Geld, each = von/an jeden, rep = Renovierung [Haus, Palast]
const CARDS = {
  ere: [
    { x: 'Die Postkutsche bringt dich zum Start. Kassiere 200 Taler.', to: 0 },
    { x: 'Ausflug zum Schloss Mondfels!', to: 39 },
    { x: 'Ritterturnier am Drachenwall – reise hin. Kommst du über Start, kassiere 200 Taler.', to: 21 },
    { x: 'Rosenfest auf dem Rosenhag – reise hin. Kommst du über Start, kassiere 200 Taler.', to: 11 },
    { x: 'Fahrt mit der Seilbahn Nord. Kommst du über Start, kassiere 200 Taler.', to: 25 },
    { x: 'Nimm das nächste Verkehrsmittel! Gehört es jemandem, zahlst du die doppelte Miete.', near: 'bahn' },
    { x: 'Nimm das nächste Verkehrsmittel! Gehört es jemandem, zahlst du die doppelte Miete.', near: 'bahn' },
    { x: 'Ab zum nächsten Werk! Gehört es jemandem, zahlst du das Zehnfache deines Wurfs.', near: 'werk' },
    { x: 'Ein Kobold zeigt dir eine Abkürzung – leider in die falsche Richtung. Gehe 3 Felder zurück.', back: 3 },
    { x: 'Der Burgvogt erwischt dich beim Schmuggeln. Ab in den Kerker!', jail: 1 },
    { x: 'Freibrief des Fürsten: Du kommst kostenlos aus dem Kerker. Behalte die Karte, bis du sie brauchst.', free: 1 },
    { x: 'Die Zunft zahlt dir eine Prämie: 50 Taler.', m: 50 },
    { x: 'Dein Bauvorhaben wird vom Fürsten bezuschusst: 150 Taler.', m: 150 },
    { x: 'Strafe für zu schnelles Kutschieren: 15 Taler.', m: -15 },
    { x: 'Du wirst zum Bürgermeister gewählt. Zahle jedem Mitspieler 50 Taler.', each: -50 },
    { x: 'Renovierung deiner Gebäude: Zahle 25 Taler pro Haus und 100 Taler pro Palast.', rep: [25, 100] },
  ],
  gem: [
    { x: 'Zurück zum Start. Kassiere 200 Taler.', to: 0 },
    { x: 'Die Stadtkasse hat sich zu deinen Gunsten verrechnet: 200 Taler.', m: 200 },
    { x: 'Besuch beim Kräuterheiler: Zahle 50 Taler.', m: -50 },
    { x: 'Du verkaufst Honig auf dem Markt: 50 Taler.', m: 50 },
    { x: 'Freibrief der Stadtwache: Du kommst kostenlos aus dem Kerker. Behalte die Karte, bis du sie brauchst.', free: 1 },
    { x: 'Ein Missverständnis mit der Stadtwache – ab in den Kerker!', jail: 1 },
    { x: 'Du hast Geburtstag! Jeder Mitspieler schenkt dir 10 Taler.', each: 10 },
    { x: 'Die Ernte war gut: 100 Taler.', m: 100 },
    { x: 'Rückzahlung vom Burgzoll: 20 Taler.', m: 20 },
    { x: 'Schulgeld für die Ritterschule: Zahle 50 Taler.', m: -50 },
    { x: 'Zweiter Preis beim Kürbis-Wettbewerb: 10 Taler.', m: 10 },
    { x: 'Erbschaft von deiner Großtante: 100 Taler.', m: 100 },
    { x: 'Straßenausbesserung: Zahle 40 Taler pro Haus und 115 Taler pro Palast.', rep: [40, 115] },
    { x: 'Du berätst den Baumeister: 25 Taler.', m: 25 },
    { x: 'Deine Kutsche braucht neue Räder: Zahle 100 Taler.', m: -100 },
    { x: 'Die Stadtmusikanten spielen für dich – du sammelst 45 Taler.', m: 45 },
  ],
};

const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const d6 = () => 1 + Math.floor(Math.random() * 6);
const stopT = r => { if (r.timer) { clearTimeout(r.timer); r.timer = null; } };
const cur = s => s.pl[s.turn];
const nm = p => p.name;
function log(s, t) { s.log.push(t); if (s.log.length > 40) s.log.shift(); }
const alive = s => s.pl.filter(p => !p.out);
const unmortCost = f => Math.ceil(B[f].p / 2 * 1.1);

// ---------- Regeln ----------
function fullGroup(s, f) { const g = GROUP(B[f].g); return g.every(i => s.own[i] === s.own[f]); }
function groupHouses(s, f) { return B[f].t === 'st' ? GROUP(B[f].g).some(i => s.h[i] > 0) : false; }
function rent(s, f, dice, mul) {
  const o = s.own[f], b = B[f]; if (o < 0 || s.mort[f]) return 0;
  if (b.t === 'st') return s.h[f] ? b.r[s.h[f]] : b.r[0] * (fullGroup(s, f) ? 2 : 1);
  if (b.t === 'bahn') { const n = B.filter((x, i) => x.t === 'bahn' && s.own[i] === o).length; return 25 * 2 ** (n - 1) * (mul || 1); }
  if (b.t === 'werk') { const n = B.filter((x, i) => x.t === 'werk' && s.own[i] === o).length; return dice * (mul === 10 || n === 2 ? 10 : 4); }
  return 0;
}
function canBuild(s, i, f) {
  const b = B[f]; if (!b || b.t !== 'st' || s.own[f] !== i || s.h[f] >= 5 || !fullGroup(s, f)) return false;
  const g = GROUP(b.g); if (g.some(x => s.mort[x])) return false;
  return s.h[f] <= Math.min(...g.map(x => s.h[x])) && s.pl[i].money >= b.hc;
}
function canSell(s, i, f) { const b = B[f]; return !!b && b.t === 'st' && s.own[f] === i && s.h[f] > 0 && s.h[f] >= Math.max(...GROUP(b.g).map(x => s.h[x])); }
function canMort(s, i, f) { return !!B[f] && BUYABLE(B[f].t) && s.own[f] === i && !s.mort[f] && !groupHouses(s, f); }
function canUnmort(s, i, f) { return !!B[f] && s.own[f] === i && s.mort[f] && s.pl[i].money >= unmortCost(f); }
function worth(s, i) {
  let w = s.pl[i].money;
  for (let f = 0; f < 40; f++) if (s.own[f] === i) w += (s.mort[f] ? B[f].p / 2 : B[f].p) + s.h[f] * (B[f].hc || 0);
  return Math.round(w);
}
function build(s, i, f) { s.pl[i].money -= B[f].hc; s.h[f]++; log(s, `${nm(s.pl[i])} baut ${s.h[f] === 5 ? 'einen Palast' : 'ein Haus'} auf ${B[f].n}.`); }
function sell(s, i, f) { s.pl[i].money += B[f].hc / 2; s.h[f]--; log(s, `${nm(s.pl[i])} verkauft ${s.h[f] === 4 ? 'den Palast' : 'ein Haus'} auf ${B[f].n}.`); }
function mort(s, i, f) { s.mort[f] = true; s.pl[i].money += B[f].p / 2; log(s, `${nm(s.pl[i])} nimmt eine Hypothek auf ${B[f].n} (+${B[f].p / 2}).`); }
function unmort(s, i, f) { s.mort[f] = false; s.pl[i].money -= unmortCost(f); log(s, `${nm(s.pl[i])} löst die Hypothek auf ${B[f].n} ab.`); }
// Geld beschaffen (Bots, abwesende Spieler): erst Häuser verkaufen, dann Hypotheken – bis need erreicht ist
function raise(s, i, need) {
  const p = s.pl[i];
  for (let k = 0; k < 80 && p.money < need; k++) {
    const hs = []; for (let f = 0; f < 40; f++) if (canSell(s, i, f)) hs.push(f);
    if (hs.length) { sell(s, i, hs.sort((a, b) => B[a].hc - B[b].hc)[0]); continue; }
    const ms = []; for (let f = 0; f < 40; f++) if (canMort(s, i, f)) ms.push(f);
    if (!ms.length) break;
    // Zuerst Felder, die zu keiner vollen Farbgruppe gehören, und die billigsten
    ms.sort((a, b) => (B[a].t === 'st' && fullGroup(s, a)) - (B[b].t === 'st' && fullGroup(s, b)) || B[a].p - B[b].p);
    mort(s, i, ms[0]);
  }
  return p.money >= need;
}

// ---------- Ablauf ----------
function touch(r, extra) { // Fristen neu setzen, Timer planen
  const s = r.state, p = cur(s);
  const w = ((s.wait || 0) + (extra || 0)) / SPEED; s.wait = 0;
  s.deadline = r.status === 'playing' ? Date.now() + w + (p.bot ? T_BOT : p.away >= 2 ? T_AWAY : T_HUMAN) : null;
  sched(r);
}
function sched(r) {
  stopT(r); const s = r.state; if (!s || r.status !== 'playing') return;
  let at = s.deadline || Date.now() + 1000;
  if (s.trade) at = Math.min(at, s.pl[s.trade.to].bot ? s.trade.t + T_BOTTR : s.trade.t + T_TRADE);
  r.timer = setTimeout(() => wake(r), Math.max(30 / SPEED, at - Date.now()));
}
function wake(r) {
  r.timer = null; const s = r.state; if (!s || r.status !== 'playing') return;
  const now = Date.now();
  if (s.trade) {
    const t = s.trade, bot = s.pl[t.to].bot;
    if (bot && now >= t.t + T_BOTTR) answerTrade(s, botLikes(s, t));
    else if (!bot && now >= t.t + T_TRADE) { log(s, `Das Angebot an ${nm(s.pl[t.to])} ist abgelaufen.`); s.trade = null; }
  }
  if (s.deadline && now >= s.deadline - 20) {
    const p = cur(s);
    try { if (p.bot) botStep(r); else { p.away = Math.min(3, p.away + 1); autoStep(r); } } catch (e) { console.error('Stadtbaron:', e); }
    if (r.status === 'playing') touch(r); else stopT(r);
  } else sched(r);
  r.push();
}
function nextTurn(r) {
  const s = r.state;
  s.again = false; s.dbl = 0; s.debt = null;
  if (checkEnd(r)) return;
  let t = s.turn;
  for (let k = 0; k < s.pl.length; k++) { t = (t + 1) % s.pl.length; if (t <= s.turn) s.wrap = true; if (!s.pl[t].out) break; }
  if (s.wrap) { s.wrap = false; s.round++; }
  s.turn = t;
  if (s.lim === 'r25' && s.round > 25) return finish(r, 'Rundenlimit erreicht');
  if (s.endAt && Date.now() >= s.endAt) return finish(r, 'Die Zeit ist um');
  s.phase = cur(s).jail ? 'jail' : 'roll';
}
function checkEnd(r) {
  const s = r.state, a = alive(s);
  if (a.length <= 1) { finish(r, a.length ? 'Alle anderen sind pleite' : 'Alle sind pleite'); return true; }
  if (!a.some(p => !p.bot) && s.pl.some(p => !p.bot)) { finish(r, 'Alle Menschen sind pleite'); return true; }
  return false;
}
function finish(r, why) {
  const s = r.state;
  s.res = s.pl.map((p, i) => ({ i, w: p.out ? -1 : worth(s, i) })).sort((a, b) => b.w - a.w);
  s.winner = s.res[0].w >= 0 ? s.res[0].i : null; s.why = why;
  s.phase = 'end'; s.trade = null; s.deadline = null; r.status = 'ended'; stopT(r);
  log(s, `${why}. ${s.winner != null ? nm(s.pl[s.winner]) + ' gewinnt mit ' + s.res[0].w + ' Talern Vermögen!' : ''}`);
  return true;
}
function toJail(s, p) {
  p.pos = 10; p.jail = 1; s.again = false; s.phase = 'done';
  s.mv = { n: (s.mv ? s.mv.n : 0) + 1, i: s.pl.indexOf(p), to: 10, jump: 1 };
  log(s, `${nm(p)} muss in den Kerker! ⛓️`);
}
function moveBy(s, p, n) {
  const from = p.pos; p.pos = (p.pos + n + 40) % 40;
  if (n > 0 && p.pos < from) { p.money += GO; log(s, `${nm(p)} kommt über Start: +${GO} Taler.`); }
  s.mv = { n: (s.mv ? s.mv.n : 0) + 1, i: s.pl.indexOf(p), from, to: p.pos, steps: n };
  s.wait = (s.wait || 0) + Math.abs(n) * 160;
}
function moveTo(s, p, to) { moveBy(s, p, (to - p.pos + 40) % 40 || 40); }
function pay(s, p, amt, to) { // to: Spielerindex, null = Bank, 'all' = an jeden Mitspieler
  amt = Math.round(amt);
  if (p.money >= amt) { transfer(s, p, amt, to); s.phase = 'done'; return; }
  s.debt = { amt, to }; s.phase = 'debt';
  log(s, `${nm(p)} muss ${amt} Taler zahlen, hat aber nur ${p.money}. Häuser verkaufen, Hypotheken aufnehmen – oder aufgeben.`);
}
function transfer(s, p, amt, to) {
  p.money -= amt;
  if (to === 'all') { const o = alive(s).filter(q => q !== p); const each = o.length ? Math.floor(amt / o.length) : 0; o.forEach(q => (q.money += each)); }
  else if (to != null) s.pl[to].money += amt;
}
function land(s, p, mul) {
  const f = p.pos, b = B[f], i = s.pl.indexOf(p);
  s.phase = 'done';
  if (BUYABLE(b.t)) {
    const o = s.own[f];
    if (o < 0) { if (p.money >= b.p) s.phase = 'buy'; else log(s, `${nm(p)} landet auf ${b.n}, hat aber nicht genug Geld zum Kaufen.`); return; }
    if (o === i) return;
    if (s.mort[f]) { log(s, `${b.n} ist mit einer Hypothek belastet – keine Miete.`); return; }
    const amt = rent(s, f, s.dice[0] + s.dice[1], mul);
    log(s, `${nm(p)} zahlt ${amt} Taler Miete an ${nm(s.pl[o])} (${b.n}).`);
    return pay(s, p, amt, o);
  }
  if (b.t === 'tax') { log(s, `${nm(p)} zahlt ${b.p} Taler ${b.n}.`); return pay(s, p, b.p, null); }
  if (b.t === 'gok') return toJail(s, p);
  if (b.t === 'ere' || b.t === 'gem') return draw(s, p, b.t);
}
function draw(s, p, d) {
  const deck = s.decks[d]; const c = CARDS[d][deck.shift()]; const ci = CARDS[d].indexOf(c);
  if (!c.free) deck.push(ci);
  s.card = { n: (s.card ? s.card.n : 0) + 1, d, x: c.x, i: s.pl.indexOf(p) };
  s.wait = (s.wait || 0) + 1800;
  log(s, `${nm(p)} zieht eine ${d === 'ere' ? 'Ereignis' : 'Gemeinschafts'}karte: „${c.x}“`);
  s.phase = 'done';
  if (c.free) { p.free.push([d, ci]); return; }
  if (c.jail) return toJail(s, p);
  if (c.to != null) { moveTo(s, p, c.to); return land(s, p); }
  if (c.back) { moveBy(s, p, -c.back); return land(s, p); }
  if (c.near) { let f = p.pos; do f = (f + 1) % 40; while (B[f].t !== c.near); moveTo(s, p, f); return land(s, p, c.near === 'bahn' ? 2 : 10); }
  if (c.m) return c.m > 0 ? void (p.money += c.m) : pay(s, p, -c.m, null);
  if (c.each) {
    const o = alive(s).filter(q => q !== p);
    if (c.each < 0) return pay(s, p, -c.each * o.length, 'all');
    for (const q of o) { const qi = s.pl.indexOf(q); if (q.money < c.each) raise(s, qi, c.each); const x = Math.min(q.money, c.each); q.money -= x; p.money += x; }
    return;
  }
  if (c.rep) { let n = 0; for (let f = 0; f < 40; f++) if (s.own[f] === s.pl.indexOf(p)) n += s.h[f] === 5 ? c.rep[1] : s.h[f] * c.rep[0]; if (n) return pay(s, p, n, null); }
}
function roll(r) {
  const s = r.state, p = cur(s);
  s.dice = [d6(), d6()]; s.rollN = (s.rollN || 0) + 1; s.card = s.card && { ...s.card, old: 1 };
  const [a, b] = s.dice, dbl = a === b;
  log(s, `${nm(p)} würfelt ${a} + ${b}${dbl ? ' – Pasch!' : ''}`);
  if (s.phase === 'jail') {
    if (dbl) { p.jail = 0; s.again = false; log(s, `${nm(p)} kommt mit dem Pasch aus dem Kerker frei.`); }
    else if (++p.jail >= 4) {
      const i = s.turn; if (p.money < FEE) raise(s, i, FEE);
      if (p.money < FEE) { bankrupt(r, i, null); return; }
      p.money -= FEE; p.jail = 0; log(s, `${nm(p)} zahlt nach dem dritten Versuch ${FEE} Taler und kommt frei.`);
    } else { s.phase = 'done'; s.again = false; log(s, `${nm(p)} bleibt im Kerker (Versuch ${p.jail - 1} von 3).`); return; }
    moveBy(s, p, a + b); return land(s, p);
  }
  if (dbl && ++s.dbl >= 3) { log(s, 'Drei Pasche hintereinander!'); return toJail(s, p); }
  s.again = dbl;
  moveBy(s, p, a + b); land(s, p);
}
function bankrupt(r, i, to) {
  const s = r.state, p = s.pl[i];
  for (let f = 0; f < 40; f++) if (s.own[f] === i && s.h[f]) { p.money += s.h[f] * B[f].hc / 2; s.h[f] = 0; }
  const toP = typeof to === 'number' && to !== i && !s.pl[to].out ? s.pl[to] : null;
  if (toP) toP.money += Math.max(0, p.money);
  for (let f = 0; f < 40; f++) if (s.own[f] === i) { if (toP) s.own[f] = to; else { s.own[f] = -1; s.mort[f] = false; } }
  for (const [d, ci] of p.free) s.decks[d].push(ci);
  p.free = []; p.money = 0; p.out = true; p.jail = 0;
  if (s.trade && (s.trade.from === i || s.trade.to === i)) s.trade = null;
  log(s, `💥 ${nm(p)} ist pleite${toP ? ' – alles geht an ' + nm(toP) : ''}!`);
  if (s.turn === i) nextTurn(r); else checkEnd(r);
}
function endTurn(r) {
  const s = r.state;
  if (s.again && !cur(s).jail) { s.phase = 'roll'; return; }
  nextTurn(r);
}

// ---------- Handel ----------
function tradeOk(s, t) {
  const A = s.pl[t.from], Bp = s.pl[t.to];
  if (!A || !Bp || A.out || Bp.out || t.from === t.to) return 'Mit diesem Spieler kannst du nicht handeln.';
  for (const f of t.give) if (s.own[f] !== t.from || groupHouses(s, f)) return 'Eines deiner Felder kann nicht gehandelt werden (Häuser in der Farbgruppe?).';
  for (const f of t.get) if (s.own[f] !== t.to || groupHouses(s, f)) return 'Eines der gewünschten Felder kann nicht gehandelt werden.';
  if (A.money < t.gm) return `${nm(A)} hat nicht genug Geld.`;
  if (Bp.money < t.wm) return `${nm(Bp)} hat nicht genug Geld.`;
  if (!t.give.length && !t.get.length) return 'Ein Tausch braucht mindestens ein Grundstück.';
  return null;
}
function answerTrade(s, yes) {
  const t = s.trade; if (!t) return; s.trade = null;
  const A = s.pl[t.from], Bp = s.pl[t.to];
  if (!yes) { log(s, `${nm(Bp)} lehnt das Angebot von ${nm(A)} ab.`); return; }
  const err = tradeOk(s, t); if (err) { log(s, 'Handel geplatzt: ' + err); return; }
  for (const f of t.give) s.own[f] = t.to;
  for (const f of t.get) s.own[f] = t.from;
  A.money += t.wm - t.gm; Bp.money += t.gm - t.wm;
  log(s, `🤝 Handel: ${nm(A)} ↔ ${nm(Bp)} (${[...t.give.map(f => B[f].n), t.gm ? t.gm + ' Taler' : ''].filter(Boolean).join(', ') || 'nichts'} gegen ${[...t.get.map(f => B[f].n), t.wm ? t.wm + ' Taler' : ''].filter(Boolean).join(', ') || 'nichts'})`);
}
function botLikes(s, t) {
  if (tradeOk(s, t)) return false;
  const val = f => (s.mort[f] ? B[f].p / 2 : B[f].p);
  const own = s.own.slice(); for (const f of t.give) own[f] = t.to; for (const f of t.get) own[f] = t.from;
  const completes = (who, fs) => fs.some(f => B[f].t === 'st' && GROUP(B[f].g).every(x => own[x] === who));
  let gain = t.gm + t.give.reduce((a, f) => a + val(f), 0), lose = t.wm + t.get.reduce((a, f) => a + val(f), 0);
  if (completes(t.to, t.give)) gain *= 1.6;
  if (completes(t.from, t.get)) lose *= 2;
  if (s.pl[t.to].money - t.wm < 80) return false;
  return gain >= lose * 1.25 + 20;
}

// ---------- Bots und Autopilot ----------
// Bot bietet Geld für das fehlende Feld einer Farbgruppe (sonst entstünden zwischen Bots nie volle Gruppen)
function botOffer(s, i) {
  const p = s.pl[i]; if (s.trade) return false;
  p.tried = p.tried || {};
  for (let g = 7; g >= 0; g--) {
    const fs = GROUP(g), mine = fs.filter(f => s.own[f] === i), rest = fs.filter(f => s.own[f] !== i);
    if (!mine.length || !rest.length || rest.some(f => s.own[f] < 0)) continue;
    const j = s.own[rest[0]]; if (rest.some(f => s.own[f] !== j) || s.pl[j].out || groupHouses(s, fs[0])) continue;
    if ((p.tried[g] || -99) > s.round - 5) continue;
    const v = rest.reduce((a, f) => a + (s.mort[f] ? B[f].p / 2 : B[f].p), 0), gm = Math.ceil((v * 2.6 + 30) / 10) * 10;
    if (p.money - gm < 150) continue;
    p.tried[g] = s.round;
    const t = { from: i, to: j, give: [], get: rest, gm, wm: 0, t: Date.now() };
    if (tradeOk(s, t)) continue;
    s.trade = t; log(s, `${nm(p)} macht ${nm(s.pl[j])} ein Handelsangebot.`); return true;
  }
  return false;
}
function botBuild(s, i) {
  const p = s.pl[i]; let n = 0;
  for (let k = 0; k < 15; k++) {
    const c = []; for (let f = 0; f < 40; f++) if (canBuild(s, i, f) && p.money - B[f].hc >= 200) c.push(f);
    if (!c.length) break;
    c.sort((a, b) => s.h[a] - s.h[b] || B[b].p - B[a].p); build(s, i, c[0]); n++;
  }
  for (let f = 0; f < 40; f++) if (canUnmort(s, i, f) && p.money - unmortCost(f) > 600) unmort(s, i, f);
  return n;
}
function botStep(r) {
  const s = r.state, i = s.turn, p = cur(s);
  if (s.phase === 'jail') {
    if (p.free.length) return useFree(s, p);
    const open = B.filter((b, f) => BUYABLE(b.t) && s.own[f] < 0).length;
    if (p.money > 400 && open > 6) { p.money -= FEE; p.jail = 0; s.phase = 'roll'; log(s, `${nm(p)} zahlt ${FEE} Taler und verlässt den Kerker.`); return; }
    return roll(r);
  }
  if (s.phase === 'roll') return roll(r);
  if (s.phase === 'buy') {
    const f = p.pos, b = B[f];
    const comp = b.t === 'st' && GROUP(b.g).every(x => x === f || s.own[x] === i);
    if (p.money - b.p >= (comp ? 0 : 120)) return buy(s, p); log(s, `${nm(p)} kauft ${b.n} nicht.`); s.phase = 'done'; return;
  }
  if (s.phase === 'debt') return settleAuto(r);
  if (s.phase === 'done') { if (!s.again && !s.botOff && botOffer(s, i)) { s.botOff = 1; return; } s.botOff = 0; botBuild(s, i); return endTurn(r); }
}
function autoStep(r) { // Mensch reagiert nicht: vorsichtig weiterspielen (nichts kaufen, nichts bauen)
  const s = r.state, p = cur(s);
  if (s.phase === 'jail' && p.free.length) return useFree(s, p);
  if (s.phase === 'roll' || s.phase === 'jail') return roll(r);
  if (s.phase === 'buy') { s.phase = 'done'; log(s, `${nm(p)} lässt ${B[p.pos].n} liegen (keine Reaktion).`); return; }
  if (s.phase === 'debt') return settleAuto(r);
  if (s.phase === 'done') return endTurn(r);
}
function settleAuto(r) {
  const s = r.state, i = s.turn, p = cur(s), d = s.debt;
  if (raise(s, i, d.amt)) { transfer(s, p, d.amt, d.to); s.debt = null; s.phase = 'done'; log(s, `${nm(p)} begleicht die Schulden.`); return; }
  bankrupt(r, i, d.to === 'all' ? null : d.to);
}
function buy(s, p) { const f = p.pos; p.money -= B[f].p; s.own[f] = s.pl.indexOf(p); s.phase = 'done'; log(s, `${nm(p)} kauft ${B[f].n} für ${B[f].p} Taler.`); }
function useFree(s, p) { const [d, ci] = p.free.shift(); s.decks[d].push(ci); p.jail = 0; s.phase = 'roll'; log(s, `${nm(p)} benutzt den Freibrief und verlässt den Kerker.`); }

module.exports = {
  title: 'Stadtbaron', min: 2, seats: MAXP,
  solo: (r, m) => !!(m && Number(m.bots) > 0),
  start(r, m = {}) {
    stopT(r);
    const humans = r.players.slice(0, MAXP);
    const nb = Math.max(0, Math.min(MAXP - humans.length, Math.floor(Number(m.bots) || 0)));
    const pl = [...humans.map(p => ({ id: p.id, name: p.name })), ...Array.from({ length: nb }, (_, k) => ({ id: 'bot' + k, name: '🤖 ' + BOTN[k], bot: true }))];
    const order = shuffle(pl.map((_, k) => k));
    const lim = ['none', 't30', 't60', 'r25'].includes(m.lim) ? m.lim : 'none';
    r.state = {
      pl: order.map((k, j) => ({ ...pl[k], col: COLS[j], tok: TOK[j], money: START, pos: 0, jail: 0, free: [], out: false, away: 0 })),
      own: Array(40).fill(-1), h: Array(40).fill(0), mort: Array(40).fill(false),
      turn: 0, phase: 'roll', dice: [0, 0], dbl: 0, again: false, debt: null, card: null, mv: null, trade: null, log: [], round: 1,
      decks: { ere: shuffle(CARDS.ere.map((_, k) => k)), gem: shuffle(CARDS.gem.map((_, k) => k)) },
      lim, endAt: lim === 't30' ? Date.now() + 30 * 60e3 : lim === 't60' ? Date.now() + 60 * 60e3 : null, winner: null, res: null,
    };
    r.status = 'playing';
    log(r.state, `Das Spiel beginnt! Jeder startet mit ${START} Talern. ${nm(r.state.pl[0])} fängt an.`);
    touch(r);
  },
  onLeave(r, pid) {
    const s = r.state; if (!s || r.status !== 'playing') return;
    const i = s.pl.findIndex(p => p.id === pid); if (i < 0 || s.pl[i].out) return;
    log(s, `${nm(s.pl[i])} hat das Spiel verlassen.`);
    bankrupt(r, i, null);
    if (r.status === 'playing') touch(r);
  },
  act(r, pid, a) {
    const s = r.state; if (!s || r.status !== 'playing') return 'quiet';
    const i = s.pl.findIndex(p => p.id === pid); if (i < 0) return 'quiet';
    const p = s.pl[i]; if (p.out) return 'quiet';
    const mine = s.turn === i, f = Math.floor(Number(a.f));
    p.away = 0;
    switch (a.type) {
      case 'roll':
        if (!mine || !(s.phase === 'roll' || s.phase === 'jail' || (s.phase === 'done' && s.again && !p.jail))) return 'quiet';
        if (s.phase === 'done') s.phase = 'roll';
        roll(r); break;
      case 'jailpay':
        if (!mine || s.phase !== 'jail') return 'quiet';
        if (p.money < FEE) return 'Du hast nicht genug Geld.';
        p.money -= FEE; p.jail = 0; s.phase = 'roll'; log(s, `${nm(p)} zahlt ${FEE} Taler und verlässt den Kerker.`); break;
      case 'jailcard':
        if (!mine || s.phase !== 'jail' || !p.free.length) return 'quiet';
        useFree(s, p); break;
      case 'buy':
        if (!mine || s.phase !== 'buy') return 'quiet';
        if (p.money < B[p.pos].p) return 'Du hast nicht genug Geld.';
        buy(s, p); break;
      case 'pass':
        if (!mine || s.phase !== 'buy') return 'quiet';
        s.phase = 'done'; log(s, `${nm(p)} kauft ${B[p.pos].n} nicht.`); break;
      case 'end':
        if (!mine || s.phase !== 'done' || (s.again && !p.jail)) return 'quiet';
        endTurn(r); break;
      case 'paydebt':
        if (!mine || s.phase !== 'debt') return 'quiet';
        if (p.money < s.debt.amt) return 'Du hast noch nicht genug Geld.';
        transfer(s, p, s.debt.amt, s.debt.to); log(s, `${nm(p)} begleicht die Schulden.`); s.debt = null; s.phase = 'done'; break;
      case 'giveup':
        if (s.phase === 'debt' && mine) bankrupt(r, i, s.debt.to === 'all' ? null : s.debt.to);
        else { log(s, `${nm(p)} gibt auf.`); bankrupt(r, i, null); }
        break;
      case 'build': if (!canBuild(s, i, f)) return 'Hier kannst du gerade nicht bauen.'; build(s, i, f); break;
      case 'sell': if (!canSell(s, i, f)) return 'quiet'; sell(s, i, f); break;
      case 'mort': if (!canMort(s, i, f)) return 'Hypothek geht nur ohne Häuser in der Farbgruppe.'; mort(s, i, f); break;
      case 'unmort': if (!canUnmort(s, i, f)) return 'Dafür reicht dein Geld nicht.'; unmort(s, i, f); break;
      case 'offer': {
        if (s.trade) return 'Es läuft schon ein Angebot – warte kurz.';
        if ((p.offerT || 0) > Date.now() - 8000) return 'Warte kurz mit dem nächsten Angebot.';
        const fl = x => [...new Set((Array.isArray(x) ? x : []).slice(0, 28).map(Number).filter(n => n >= 0 && n < 40 && BUYABLE(B[n].t)))];
        const mon = x => Math.max(0, Math.min(99999, Math.floor(Number(x) || 0)));
        const t = { from: i, to: Math.floor(Number(a.to)), give: fl(a.give), get: fl(a.get), gm: mon(a.gm), wm: mon(a.wm), t: Date.now() };
        if (!s.pl[t.to]) return 'quiet';
        const err = tradeOk(s, t); if (err) return err;
        p.offerT = Date.now(); s.trade = t; log(s, `${nm(p)} macht ${nm(s.pl[t.to])} ein Handelsangebot.`);
        sched(r); break;
      }
      case 'accept': case 'decline':
        if (!s.trade || s.trade.to !== i) return 'quiet';
        answerTrade(s, a.type === 'accept'); sched(r); break;
      case 'cancel':
        if (!s.trade || s.trade.from !== i) return 'quiet';
        s.trade = null; log(s, `${nm(p)} zieht das Angebot zurück.`); sched(r); break;
      default: return 'quiet';
    }
    if (['roll', 'jailpay', 'jailcard', 'buy', 'pass', 'end', 'paydebt', 'giveup'].includes(a.type) || mine) { if (r.status === 'playing') touch(r); else stopT(r); }
  },
  winners(r) { const s = r.state; return s && s.winner != null && !s.pl[s.winner].bot ? [s.pl[s.winner].id] : []; },
  view(r, pid) {
    const s = r.state; if (!s) return null;
    const me = s.pl.findIndex(p => p.id === pid);
    return {
      B, GRP, pl: s.pl.map((p, i) => ({ id: p.id, name: p.name, bot: !!p.bot, col: p.col, tok: p.tok, money: p.money, pos: p.pos, jail: p.jail, free: p.free.length, out: p.out, away: p.away >= 2, w: worth(s, i) })),
      own: s.own, h: s.h, mort: s.mort, turn: s.turn, phase: s.phase, dice: s.dice, rollN: s.rollN || 0, again: s.again, debt: s.debt, card: s.card && !s.card.old ? s.card : (s.card ? { n: s.card.n } : null), mv: s.mv,
      trade: s.trade, log: s.log.slice(-14), round: s.round, lim: s.lim, me, res: s.res, winner: s.winner, why: s.why || '',
      left: s.deadline ? Math.max(0, s.deadline - Date.now()) : null, endLeft: s.endAt ? Math.max(0, s.endAt - Date.now()) : null, fee: FEE, go: GO,
    };
  },
};
