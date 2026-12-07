// Minigolf (Spieler-Idee v92): Alle spielen dieselbe Bahn gleichzeitig, jeder mit eigenem Ball.
// Der Browser schickt nur Winkel und Stärke – der Server rechnet den Schlag (minigolf_bahnen.js) und zählt die Schläge.
const B = require('./minigolf_bahnen.js');
const SPEED = Number(process.env.FSG_SPEED) || 1;
const HOLE_MS = 90000, SCORE_MS = 9000, TICK = 250;
const COLORS = ['#ffffff', '#ff5a5f', '#ffd23f', '#3dd6ff', '#b07cff', '#ff9a3d', '#5dff8a', '#ff7ad9'];
const stopT = r => { if (r.timer) { clearInterval(r.timer); r.timer = null; } };
const live = (r, b) => r.players.some(p => p.id === b.id);
let API = { look: () => ({}) }; // Spieler-Idee v97: gekaufter Ball (gb) und Boden (gf) aus dem Taler-Laden
const lookOf = pid => { try { return API.look(pid) || {}; } catch { return {}; } };

const holesOf = s => B.course(s.course || 'garten');
function startHole(r, i) {
  const s = r.state, h = holesOf(s)[i], now = Date.now();
  s.hole = i; s.phase = 'play'; s.t0 = now; s.end = now + HOLE_MS / SPEED;
  for (const b of s.balls) Object.assign(b, { x: h.start[0], y: h.start[1], lx: h.start[0], ly: h.start[1], st: 0, in: false, done: false, busy: 0 });
}
function finishHole(r) {
  const s = r.state;
  for (const b of s.balls) b.card[s.hole] = b.in ? Math.min(B.MAXS, b.st) : B.MAXS;
  if (s.hole >= holesOf(s).length - 1) { s.phase = 'end'; r.status = 'ended'; stopT(r); }
  else { s.phase = 'score'; s.next = Date.now() + SCORE_MS / SPEED; }
  r.push();
}
function tick(r) {
  const s = r.state; if (!s) return stopT(r);
  const now = Date.now();
  if (s.phase === 'play') {
    const act = s.balls.filter(b => live(r, b));
    if (now >= s.end || (act.length && act.every(b => b.done && now >= b.busy))) finishHole(r);
  } else if (s.phase === 'score' && now >= s.next) { startHole(r, s.hole + 1); r.push(); }
}
const total = b => b.card.reduce((a, x) => a + (x || 0), 0);

module.exports = {
  title: 'Minigolf', min: 2, seats: 8,
  setApi(a) { API = a || API; },
  solo: (r, m) => !!(m && m.solo),
  start(r, m) {
    stopT(r);
    const ps = r.players.slice(0, 8), course = m && B.AREAS[m.course] ? m.course : (B.AREAS[r.mgCourse] ? r.mgCourse : 'garten'); r.mgCourse = course;
    r.state = { course, balls: ps.map((p, i) => ({ id: p.id, name: p.name, col: COLORS[i], sk: lookOf(p.id).gb || '', card: [] })) };
    startHole(r, 0);
    r.status = 'playing';
    r.timer = setInterval(() => tick(r), TICK);
  },
  onJoin(r, pid, name) { const b = r.state && r.state.balls.find(x => x.id === pid); if (b) { b.name = name; b.sk = lookOf(pid).gb || b.sk || ''; } },
  onLeave(r) { if (!r.players.length) stopT(r); },
  act(r, pid, a) {
    const s = r.state; if (!s) return 'quiet';
    if (a.type === 'next') { if (pid === r.host && s.phase === 'score') { startHole(r, s.hole + 1); return; } return 'quiet'; }
    if (a.type !== 'shot' || s.phase !== 'play') return 'quiet';
    const i = s.balls.findIndex(b => b.id === pid), b = s.balls[i]; if (!b || b.done) return 'quiet';
    const now = Date.now(); if (now < b.busy) return 'quiet';
    const ang = Number(a.ang), pow = Number(a.pow);
    if (!Number.isFinite(ang) || !Number.isFinite(pow)) return 'quiet';
    const h = holesOf(s)[s.hole];
    const res = B.simulate(h, b.x, b.y, ang, Math.max(0.04, Math.min(1, pow)), (now - s.t0) / 1000 * SPEED);
    b.st++;
    b.lx = b.x; b.ly = b.y;
    if (res.o === 'in') { b.in = true; b.x = h.cup[0]; b.y = h.cup[1]; }
    else if (res.o === 'water') { b.st++; b.x = b.lx; b.y = b.ly; } // +1 Strafschlag, zurück zum letzten Punkt
    else if (res.o === 'out') { b.x = b.lx; b.y = b.ly; }
    else { b.x = res.x; b.y = res.y; }
    if (b.in || b.st >= B.MAXS) b.done = true;
    b.busy = now + res.d * 1000 / SPEED + 400;
    r.cast({ g: 'golf', c: s.course, h: s.hole, i, p: res.p, j: res.j, o: res.o, s: b.st });
  },
  winners(r) {
    const s = r.state; if (!s || s.phase !== 'end') return [];
    const L = s.balls.filter(b => live(r, b)); if (!L.length) return [];
    const best = Math.min(...L.map(total)); return L.filter(b => total(b) === best).map(b => b.id);
  },
  view(r, pid) {
    const s = r.state; if (!s) return null; const now = Date.now();
    return {
      course: s.course || 'garten', phase: s.phase, hole: s.hole, me: s.balls.findIndex(b => b.id === pid), fl: lookOf(pid).gf || '', el: Math.round((now - s.t0) * SPEED),
      left: s.phase === 'play' ? Math.max(0, s.end - now) : s.phase === 'score' ? Math.max(0, s.next - now) : null,
      balls: s.balls.map(b => ({ n: b.name, c: b.col, sk: b.sk || '', x: Math.round(b.x * 10) / 10, y: Math.round(b.y * 10) / 10, s: b.st, in: b.in, done: b.done, b: Math.max(0, b.busy - now), card: b.card, tot: total(b), off: !live(r, b) })),
    };
  },
};
