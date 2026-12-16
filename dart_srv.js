// Dart online (Spieler-Idee v113): 2–4 Spieler werfen abwechselnd je 3 Pfeile auf dieselbe Scheibe.
// Der Browser schickt, wo der Pfeil steckt; gezählt wird hier. Gekaufte Pfeile und Scheiben sind reine Optik.
const SPEED = Number(process.env.FSG_SPEED) || 1;
const TURN_MS = 40000, AWAY_MS = 6000, PAUSE_MS = 1700, ROUNDS = 7;
const MODES = { 301: 301, 501: 501, jagd: 0 };
const NUMS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
function score(x, y) { // Einheit = Radius des Doppelrings, wie in dart.js
  const r = Math.hypot(x, y) * 170;
  if (r <= 6.35) return { p: 50, s: 'Bull' }; if (r <= 15.9) return { p: 25, s: '25' }; if (r > 170) return { p: 0, s: '–' };
  const n = NUMS[Math.floor(((Math.atan2(x, -y) * 180 / Math.PI + 369) % 360) / 18)];
  if (r >= 162) return { p: n * 2, s: 'D' + n }; if (r >= 99 && r <= 107) return { p: n * 3, s: 'T' + n }; return { p: n, s: String(n) };
}
let API = { look: () => ({}) };
const lookOf = pid => { try { return API.look(pid) || {}; } catch { return {}; } };
const stopT = r => { if (r.timer) { clearTimeout(r.timer); r.timer = null; } };
const live = (r, p) => r.players.some(x => x.id === p.id);

function arm(r) { // Zeit für den Spieler am Zug; wer zweimal nichts tut, wird schnell übersprungen
  const s = r.state, p = s.ps[s.turn], ms = (p.miss >= 2 ? AWAY_MS : TURN_MS) / SPEED; stopT(r); s.end = Date.now() + ms;
  r.timer = setTimeout(() => { p.miss++; s.rest0 = null; endVisit(r); r.push(); }, ms);
}
function finish(r, win) { const s = r.state; stopT(r); s.phase = 'end'; s.win = win; s.end = null; r.status = 'ended'; }
function endVisit(r) { // nächster Spieler; bei der Punktejagd ist nach ROUNDS Aufnahmen Schluss
  const s = r.state, left = s.ps.filter(p => live(r, p)); s.ps[s.turn].visits++;
  if (left.length < 2) return finish(r, left.map(p => p.id));
  if (s.mode === 'jagd' && left.every(p => p.visits >= ROUNDS)) { const m = Math.max(...left.map(p => p.pts)); return finish(r, left.filter(p => p.pts === m).map(p => p.id)); }
  do s.turn = (s.turn + 1) % s.ps.length; while (!live(r, s.ps[s.turn]));
  Object.assign(s, { darts: [], log: [], visit: s.visit + 1, phase: 'play', start: s.ps[s.turn].pts }); arm(r);
}
module.exports = {
  title: 'Dart', min: 2, seats: 4,
  setApi(a) { API = a || API; },
  start(r, m) {
    const mode = m && Object.prototype.hasOwnProperty.call(MODES, String(m.mode)) ? String(m.mode) : (r.dtMode || '301'); r.dtMode = mode;
    const ps = r.players.slice(0, 4).map(p => ({ id: p.id, name: p.name, pts: MODES[mode], visits: 0, thrown: 0, miss: 0, sk: lookOf(p.id).dp || '' }));
    const first = Number.isInteger(r.dtFirst) ? r.dtFirst % ps.length : 0; r.dtFirst = first + 1; // jede Runde fängt jemand anderes an
    r.state = { mode, ps, turn: first, darts: [], log: [], visit: 1, phase: 'play', start: ps[first].pts, win: [] };
    r.status = 'playing'; arm(r);
  },
  onLeave(r, pid) {
    const s = r.state; if (!s || r.status !== 'playing') return; const left = s.ps.filter(p => live(r, p));
    if (left.length < 2) return finish(r, left.map(p => p.id));
    if (s.ps[s.turn].id === pid) endVisit(r);
  },
  act(r, pid, a) {
    const s = r.state; if (!s || r.status !== 'playing' || a.type !== 'throw' || s.phase !== 'play') return 'quiet';
    const p = s.ps[s.turn], x = Number(a.x), y = Number(a.y); if (p.id !== pid || !Number.isFinite(x) || !Number.isFinite(y)) return 'quiet';
    const X = Math.max(-1.6, Math.min(1.6, x)), Y = Math.max(-1.6, Math.min(1.6, y)), sc = score(X, Y);
    s.darts.push([Math.round(X * 1e4) / 1e4, Math.round(Y * 1e4) / 1e4]); s.log.push(sc.s); p.thrown++; p.miss = 0;
    let over = s.darts.length >= 3;
    if (s.mode === 'jagd') p.pts += sc.p;
    else if (p.pts - sc.p < 0) { p.pts = s.start; s.log.push('✖'); over = true; } // überworfen
    else { p.pts -= sc.p; if (!p.pts) { finish(r, [pid]); return; } }
    if (over) { s.phase = 'pause'; s.end = null; stopT(r); r.timer = setTimeout(() => { endVisit(r); r.push(); }, PAUSE_MS / SPEED); } else arm(r);
  },
  winners: r => (r.state && r.state.phase === 'end' ? r.state.win : []),
  view(r, pid) {
    const s = r.state; if (!s) return null;
    return { mode: s.mode, rounds: ROUNDS, phase: s.phase, turn: s.turn, visit: s.visit, darts: s.darts, log: s.log, win: s.win, me: s.ps.findIndex(p => p.id === pid), left: s.end ? Math.max(0, s.end - Date.now()) : null,
      board: lookOf(pid).db || '', ps: s.ps.map(p => ({ id: p.id, n: p.name, pts: p.pts, v: p.visits, t: p.thrown, sk: p.sk, off: !live(r, p) })) };
  },
  score,
};
