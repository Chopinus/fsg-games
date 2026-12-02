// Schach-Warteschlange (Spieler-Idee v86): „⚡ Gegner suchen“ statt fremde Räume zu suchen.
// Pro Bedenkzeit eine Schlange im Speicher. Gepaart werden zwei Wartende mit ähnlicher Elo; wer länger als 20 s wartet, bekommt jeden.
// Dann entsteht automatisch ein Schach-Raum mit beiden, die Partie startet sofort (Farben zufällig).
const TCS = ['none', 'bullet', 'blitz', 'rapid', 'turnier'];
const ANY_AFTER = 20000; // danach ist die Elo egal

module.exports = function makeChessQueue({ send, clients, makeRoom, rooms, games, pushRoom, accOf, rating }) {
  const Q = []; // { c, pid, acc, tc, elo, t0 }
  const elo = k => { try { return (k && rating && rating(k)) || 1200; } catch { return 1200; } };
  let castT = null;
  const counts = () => { const n = {}; for (const e of Q) n[e.tc] = (n[e.tc] || 0) + 1; return n; };
  // Allen sagen, wie viele gerade suchen (gebündelt)
  function cast() {
    if (castT) return;
    castT = setTimeout(() => {
      castT = null; const n = counts(), msg = JSON.stringify({ t: 'chq', n, all: Q.length });
      for (const c of clients) if (c.ws.readyState === 1) c.ws.send(msg);
    }, 300);
  }
  function drop(c, quiet) {
    let hit = false;
    for (let i = Q.length - 1; i >= 0; i--) if (Q[i].c === c || (c.pid && Q[i].pid === c.pid)) { const e = Q.splice(i, 1)[0]; hit = true; if (!quiet && e.c !== c) send(e.c, { t: 'chq', me: null }); }
    if (hit) { if (!quiet) send(c, { t: 'chq', me: null }); cast(); }
    return hit;
  }
  // Ähnliche Elo zuerst: erlaubter Abstand wächst mit der Wartezeit (150 → 400), nach 20 s egal
  const okPair = (a, b, now) => a.pid !== b.pid && !(a.acc && a.acc === b.acc) && a.c.ws.readyState === 1 && b.c.ws.readyState === 1
    && (now - Math.min(a.t0, b.t0) >= ANY_AFTER || Math.abs(a.elo - b.elo) <= 150 + (now - Math.min(a.t0, b.t0)) / 80);
  function pair() {
    const now = Date.now();
    for (let i = 0; i < Q.length; i++) {
      const a = Q[i]; let best = -1, bd = Infinity;
      for (let j = i + 1; j < Q.length; j++) { const b = Q[j]; if (b.tc !== a.tc || !okPair(a, b, now)) continue; const d = Math.abs(a.elo - b.elo); if (d < bd) { bd = d; best = j; } }
      if (best < 0) continue;
      const b = Q[best]; Q.splice(best, 1); Q.splice(i, 1); i--;
      match(a, b);
    }
    cast();
  }
  function match(a, b) {
    if (rooms.size > 200) { for (const e of [a, b]) send(e.c, { t: 'err', msg: 'Gerade sind zu viele Räume offen. Versuch es gleich noch mal.' }); return; }
    const r = makeRoom('schach', a.c, `Schach: ${a.c.name} gegen ${b.c.name}`);
    r.players.push({ id: b.pid, name: b.c.name }); b.c.room = r.id; r.queue = a.tc;
    games.schach.start(r, { tc: a.tc }); r.t0 = Date.now(); r._st = r.status;
    for (const [e, o] of [[a, b], [b, a]]) send(e.c, { t: 'chq', me: null, match: o.c.name });
    pushRoom(r);
  }
  setInterval(() => { if (Q.length > 1) pair(); }, 2000).unref();

  function handle(c, m) {
    if (m.t === 'chq_get') return send(c, { t: 'chq', n: counts(), all: Q.length, me: (Q.find(e => e.c === c) || {}).tc || null });
    if (m.t === 'chq_leave') { if (!drop(c)) send(c, { t: 'chq', me: null }); return; }
    if (m.t !== 'chq_join') return;
    const tc = TCS.includes(m.tc) ? m.tc : 'blitz';
    if (!c.name) return send(c, { t: 'err', msg: 'Gib zuerst deinen Namen ein.' });
    const now = Date.now(); c.chqT = (c.chqT || []).filter(t => now - t < 60000); // Spam-Schutz: höchstens 8 Mal pro Minute
    if (c.chqT.length >= 8) return send(c, { t: 'err', msg: 'Nicht so schnell – warte kurz, bevor du wieder suchst.' });
    c.chqT.push(now);
    if (Q.length >= 200) return send(c, { t: 'err', msg: 'Gerade suchen sehr viele – versuch es gleich noch mal.' });
    drop(c, true); // gleiche Verbindung oder gleicher Spieler: alte Suche ersetzen
    const acc = accOf(c.pid);
    Q.push({ c, pid: c.pid, acc, tc, elo: elo(acc), t0: now });
    send(c, { t: 'chq', me: tc });
    pair();
  }
  const waiting = c => Q.some(e => e.c === c);
  return { handle, drop, waiting };
};
