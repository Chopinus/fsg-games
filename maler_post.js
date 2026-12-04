// Montagsmaler – Modus „Stille Post“ (Spieler-Idee v99, wie Gartic Phone).
// Alle schreiben gleichzeitig einen Satz. Danach wandert jedes Blatt weiter: der Nächste malt den Satz,
// der Übernächste beschreibt die Zeichnung, der Nächste malt die Beschreibung … Am Ende deckt ihr
// die Ketten gemeinsam auf und seht, was aus den Sätzen geworden ist. Keine Punkte – nur Lachen.
const SPEED = Number(process.env.FSG_SPEED) || 1; // nur für Tests
const MS = { write: 50000, draw: 100000, guess: 45000 }, SHOW_AUTO = 16000;
const MAX_POINTS = 9000;
const PROMPTS = ['Ein Pinguin fährt Skateboard', 'Oma tanzt auf dem Tisch', 'Ein Drache isst Spaghetti', 'Die Katze regiert die Welt', 'Ein Hai im Planschbecken',
  'Ein Roboter verliebt sich in einen Toaster', 'Ein Elefant auf einem Fahrrad', 'Pizza regnet vom Himmel', 'Ein Schneemann in der Sauna', 'Ein Pirat sucht seine Socke',
  'Der Mond trinkt Kakao', 'Ein Hund macht Hausaufgaben', 'Eine Giraffe im Aufzug', 'Ein Astronaut grillt Würstchen', 'Ein Huhn spielt Gitarre',
  'Ein Einhorn im Stau', 'Ein Frosch als König', 'Zwei Bananen beim Boxkampf', 'Ein Gespenst hat Schluckauf', 'Ein Krokodil beim Zahnarzt'];
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const pick = a => a[Math.floor(Math.random() * a.length)];
const kind = s => (s === 0 ? 'write' : s % 2 ? 'draw' : 'guess');
const present = (r, id) => r.players.some(p => p.id === id);
const npts = st => st.reduce((n, x) => n + x[2].length / 2, 0);

function schedule(r, ms, fn) {
  if (r.timer) clearTimeout(r.timer);
  r.timer = setTimeout(() => { r.timer = null; try { fn(); } catch (e) { console.error(e); } r.push(); }, ms / SPEED);
}
function beginStep(r) {
  const s = r.state, k = kind(s.step);
  s.work = {}; for (const id of s.ids) s.work[id] = { x: '', st: [], done: false };
  s.deadline = Date.now() + MS[k];
  schedule(r, MS[k], () => endStep(r));
}
// Blatt (Kette), an dem Spieler Nr. p im Schritt s arbeitet; Kette c hat Spieler c angefangen
const chainOf = (s, p, step = s.step) => (p - step + s.ids.length * 4) % s.ids.length;
function endStep(r) {
  const s = r.state; if (!s || s.phase !== 'work') return;
  const k = kind(s.step);
  s.ids.forEach((id, p) => {
    const w = s.work[id] || { x: '', st: [] }, c = chainOf(s, p), e = { by: id, n: s.names[id], k };
    if (k === 'draw') e.st = w.st;
    else { e.x = clean(w.x, 80); if (!e.x) { if (k === 'write') { e.x = pick(PROMPTS); e.auto = 1; } else e.x = '(keine Antwort)'; } }
    s.chains[c].push(e);
  });
  s.step++;
  if (s.step >= s.steps) { s.phase = 'show'; s.show = { c: 0, e: 1 }; s.deadline = null; s.work = {}; autoShow(r); return; }
  beginStep(r);
}
function autoShow(r) { schedule(r, SHOW_AUTO, () => nextShow(r)); }
function nextShow(r) {
  const s = r.state; if (!s || s.phase !== 'show') return;
  if (s.show.e < s.chains[s.show.c].length) s.show.e++;
  else if (s.show.c < s.chains.length - 1) { s.show.c++; s.show.e = 1; }
  else { s.phase = 'end'; r.status = 'ended'; if (r.timer) clearTimeout(r.timer); r.timer = null; return; }
  autoShow(r);
}
function allDone(r) { const s = r.state; const live = s.ids.filter(id => present(r, id)); return live.length > 0 && live.every(id => s.work[id] && s.work[id].done); }

module.exports = {
  start(r) {
    if (r.timer) clearTimeout(r.timer);
    const ids = r.players.slice(0, 12).map(p => p.id), N = ids.length;
    r.state = { mode: 'post', ids, names: Object.fromEntries(r.players.map(p => [p.id, p.name])), step: 0, steps: N === 2 ? 4 : N,
      chains: ids.map(() => []), work: {}, phase: 'work', deadline: null, show: null };
    r.status = 'playing';
    beginStep(r);
  },
  onJoin(r, pid, name) { const s = r.state; if (s && s.names[pid]) s.names[pid] = name; }, // Neue schauen zu
  onLeave(r) {
    const s = r.state; if (!s || r.status !== 'playing') return;
    if (!r.players.length) { if (r.timer) clearTimeout(r.timer); r.timer = null; return; }
    if (s.phase === 'work' && allDone(r)) endStep(r); // wer geht, bekommt beim Weitergeben ein leeres Blatt
  },
  act(r, pid, a) {
    const s = r.state; if (!s || r.status !== 'playing') return 'quiet';
    if (a.type === 'stop') { if (r.host !== pid) return 'quiet'; if (r.timer) clearTimeout(r.timer); r.timer = null; s.phase = 'end'; r.status = 'ended'; return; }
    if (a.type === 'pnext') { if (r.host !== pid || s.phase !== 'show') return 'quiet'; nextShow(r); return; }
    if (a.type === 'pskip') { if (r.host !== pid || s.phase !== 'work') return 'quiet'; endStep(r); return; } // Gastgeber: Zeit sofort beenden
    if (s.phase !== 'work') return 'quiet';
    const w = s.work[pid]; if (!w) return 'quiet';
    const k = kind(s.step);
    if (a.type === 'ptxt') { if (k === 'draw') return 'quiet'; w.x = clean(a.text, 80); if (a.done != null) { w.done = !!a.done && !!w.x; if (allDone(r)) endStep(r); return; } return 'quiet'; }
    if (a.type === 'pdone') { if (k !== 'draw') return 'quiet'; w.done = !!a.done; if (allDone(r)) endStep(r); return; }
    if (k !== 'draw' || w.done) return 'quiet';
    if (a.type === 'pundo') { w.st.pop(); return 'quiet'; }
    if (a.type === 'pclear') { w.st = []; return 'quiet'; }
    if (a.type === 'ppts') {
      const i = Number(a.i), c = Number(a.c), wd = Number(a.w);
      if (!Array.isArray(a.p) || a.p.length > 400 || a.p.length % 2 || !(c >= 0 && c < 10) || !(wd >= 0 && wd < 3)) return 'quiet';
      if (npts(w.st) + a.p.length / 2 > MAX_POINTS) return 'Das Bild ist voll – lösch etwas.';
      const p = a.p.map((v, j) => Math.max(0, Math.min(j % 2 ? 600 : 800, Math.round(Number(v) || 0))));
      if (i === w.st.length) w.st.push([c, wd, p]); else if (i === w.st.length - 1) w.st[i][2].push(...p);
      return 'quiet';
    }
    return 'quiet';
  },
  view(r, pid) {
    const s = r.state, p = s.ids.indexOf(pid), k = kind(s.step);
    const base = { mode: 'post', phase: s.phase, step: s.step, steps: s.steps, left: s.deadline ? Math.max(0, s.deadline - Date.now()) : null,
      players: s.ids.map(id => ({ id, n: s.names[id], done: !!(s.work[id] && s.work[id].done), off: !present(r, id) })) };
    if (s.phase === 'work') {
      if (p < 0) return { ...base, k, me: null };
      const ch = s.chains[chainOf(s, p)], prev = ch[ch.length - 1] || null, w = s.work[pid];
      return { ...base, k, me: { x: w.x, st: w.st, done: w.done }, prompt: prev ? (prev.k === 'draw' ? { st: prev.st, n: prev.n } : { x: prev.x, n: prev.n }) : null };
    }
    const all = s.phase === 'end';
    return { ...base, show: s.show, chains: s.chains.map((ch, c) => (all || c < s.show.c ? ch : c === s.show.c ? ch.slice(0, s.show.e) : [])).map((ch, c) => ({ by: s.names[s.ids[c]], e: ch })) };
  },
  _test: { chainOf, kind },
};
