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

const okC = c => { c = String(c || ''); const base = c.replace(/:g$/, ''); return !!(B.AREAS[base] && !(c.endsWith(':g') && B.AREAS[base].test)); };
// Spieler-Idee v108: Der Gastgeber wählt, wie viele Bahnen gespielt werden (6, 9, 12 oder alle 18) – gespielt werden die ersten n Bahnen des Gebiets.
const HOLE_OPTS = [6, 9, 12, 18];
const holesAll = s => B.course(s.course || 'garten');
const holesOf = s => { const L = holesAll(s); return s.n && s.n < L.length ? L.slice(0, s.n) : L; };
const BUILD_MS = 18000, ITEM_KEYS = Object.keys(B.ITEMS);
const holeNow = s => B.withExtras(holesOf(s)[s.hole], s.extras);
function startHole(r, i) {
  const s = r.state, h = holesOf(s)[i], now = Date.now();
  s.hole = i; s.phase = 'play'; s.t0 = now; s.end = now + (h.long ? 180000 : h.big ? 150000 : HOLE_MS) / SPEED; s.extras = [];
  for (const b of s.balls) Object.assign(b, { x: h.start[0], y: h.start[1], lx: h.start[0], ly: h.start[1], st: 0, in: false, done: false, busy: 0, placed: false });
  if (s.mode === 'chaos') { // Chaos: Start mit 2 Fähigkeiten, alle 3 Bahnen eine dazu (höchstens 7). Jede darf pro Bahn einmal benutzt werden – jederzeit.
    for (const b of s.balls) { b.inv = b.inv || []; b.used = []; const add = i === 0 ? 2 : i % 3 === 0 ? 1 : 0; for (let k = 0; k < add && b.inv.length < 7; k++) { const pool = ITEM_KEYS.filter(x => !b.inv.includes(x)); b.inv.push(pool[Math.floor(Math.random() * pool.length)]); } }
  }
}
function startPlay(s) { const now = Date.now(); s.phase = 'play'; s.t0 = now; s.end = now + HOLE_MS / SPEED; }
function finishHole(r) {
  const s = r.state;
  const mx = holesOf(s)[s.hole].maxs || B.MAXS; for (const b of s.balls) b.card[s.hole] = b.in ? Math.min(mx, b.st) : mx;
  if (s.hole >= holesOf(s).length - 1) { s.phase = 'end'; r.status = 'ended'; stopT(r); }
  else { s.phase = 'score'; s.next = Date.now() + SCORE_MS / SPEED; }
  r.push();
}
function tick(r) {
  const s = r.state; if (!s) return stopT(r);
  const now = Date.now();
  if (s.phase === 'build') { if (now >= s.end || s.balls.filter(b => live(r, b) && (b.inv || []).length).every(b => b.placed)) { startPlay(s); r.push(); } return; }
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
    const ps = r.players.slice(0, 8), course = m && okC(m.course) ? m.course : (okC(r.mgCourse) ? r.mgCourse : 'garten'); r.mgCourse = course;
    const mode = m && m.mode === 'chaos' ? 'chaos' : (m && m.mode ? 'klassisch' : (r.mgMode || 'klassisch')); r.mgMode = mode;
    const nReq = Number(m && m.holes) || Number(r.mgHoles) || 18, n = HOLE_OPTS.includes(nReq) ? nReq : 18; r.mgHoles = n;
    r.state = { course, mode, n, extras: [], balls: ps.map((p, i) => ({ id: p.id, name: p.name, col: COLORS[i], sk: lookOf(p.id).gb || '', card: [], inv: [] })) };
    startHole(r, 0);
    r.status = 'playing';
    r.timer = setInterval(() => tick(r), TICK);
  },
  onJoin(r, pid, name) { const b = r.state && r.state.balls.find(x => x.id === pid); if (b) { b.name = name; b.sk = lookOf(pid).gb || b.sk || ''; } },
  onLeave(r) { if (!r.players.length) stopT(r); },
  act(r, pid, a) {
    const s = r.state; if (!s) return 'quiet';
    if (a.type === 'next') { if (pid === r.host && s.phase === 'score') { startHole(r, s.hole + 1); return; } return 'quiet'; }
    if (a.type === 'place') { // Chaos: Fähigkeit jederzeit während der Bahn setzen (jede einmal pro Bahn)
      if (s.mode !== 'chaos' || s.phase !== 'play') return 'quiet'; const b = s.balls.find(x => x.id === pid); if (!b) return 'quiet';
      const k = String(a.k), ix = (b.inv || []).indexOf(k); if (ix < 0 || (b.used || []).includes(k)) return 'quiet';
      const x = Number(a.x), y = Number(a.y), ang = Number(a.a) || 0, h = holesOf(s)[s.hole]; if (!Number.isFinite(x) || !Number.isFinite(y)) return 'quiet';
      if (!B.inPoly(h.poly, x, y)) return 'Das muss auf der Bahn liegen.';
      if (Math.hypot(x - h.cup[0], y - h.cup[1]) < 60) return 'Zu nah am Loch – mindestens etwas Abstand lassen.';
      if (Math.hypot(x - h.start[0], y - h.start[1]) < 45) return 'Nicht direkt auf den Abschlag.';
      if (s.extras.some(e => Math.hypot(e.x - x, e.y - y) < 34)) return 'Da liegt schon etwas.';
      if (h.h3d && !Number.isFinite(B.groundOf(h)(x, y))) return 'Da ist kein Boden.';
      if (B.ITEMS[k] && B.ITEMS[k].solid && s.balls.some(o => !o.in && Math.hypot(o.x - x, o.y - y) < 30)) return 'Nicht direkt auf einen Ball.';
      (b.used = b.used || []).push(k); const e = { k, x: Math.round(x), y: Math.round(y), a: Math.round(ang * 100) / 100, by: b.name, c: b.col };
      if (k === 'portal') e.b = B.portalExit(h, Math.round(x * 7 + y * 13 + s.hole));
      s.extras.push(e); return;
    }
    if (a.type !== 'shot' || s.phase !== 'play') return 'quiet';
    const i = s.balls.findIndex(b => b.id === pid), b = s.balls[i]; if (!b || b.done) return 'quiet';
    const now = Date.now(); if (now < b.busy) return 'quiet';
    const ang = Number(a.ang), pow = Number(a.pow);
    if (!Number.isFinite(ang) || !Number.isFinite(pow)) return 'quiet';
    const h = holeNow(s);
    const res = B.simulate(h, b.x, b.y, ang, Math.max(0.04, Math.min(1, pow)), (now - s.t0) / 1000 * SPEED);
    b.st++;
    b.lx = b.x; b.ly = b.y;
    if (res.o === 'in') { b.in = true; b.x = h.cup[0]; b.y = h.cup[1]; }
    else if (res.o === 'water') { b.st++; b.x = b.lx; b.y = b.ly; } // +1 Strafschlag, zurück zum letzten Punkt
    else if (res.o === 'out') { b.x = b.lx; b.y = b.ly; }
    else { b.x = res.x; b.y = res.y; }
    if (b.in || b.st >= (holesOf(s)[s.hole].maxs || B.MAXS)) b.done = true;
    b.busy = now + res.d * 1000 / SPEED + 400;
    r.cast({ g: 'golf', c: s.course, h: s.hole, i, p: res.p, j: res.j, o: res.o, s: b.st, ...(res.z ? { z: res.z } : {}) });
  },
  winners(r) {
    const s = r.state; if (!s || s.phase !== 'end') return [];
    const L = s.balls.filter(b => live(r, b)); if (!L.length) return [];
    const best = Math.min(...L.map(total)); return L.filter(b => total(b) === best).map(b => b.id);
  },
  view(r, pid) {
    const s = r.state; if (!s) return null; const now = Date.now();
    return {
      course: s.course || 'garten', mode: s.mode || 'klassisch', n: holesOf(s).length, extras: s.extras || [], inv: (s.balls.find(b => b.id === pid) || {}).inv || [], used: (s.balls.find(b => b.id === pid) || {}).used || [], phase: s.phase, hole: s.hole, me: s.balls.findIndex(b => b.id === pid), fl: lookOf(pid).gf || '', el: Math.round((now - s.t0) * SPEED),
      left: s.phase === 'play' || s.phase === 'build' ? Math.max(0, s.end - now) : s.phase === 'score' ? Math.max(0, s.next - now) : null,
      balls: s.balls.map(b => ({ n: b.name, c: b.col, sk: b.sk || '', x: Math.round(b.x * 10) / 10, y: Math.round(b.y * 10) / 10, s: b.st, in: b.in, done: b.done, b: Math.max(0, b.busy - now), card: b.card, tot: total(b), off: !live(r, b) })),
    };
  },
};
