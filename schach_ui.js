'use strict';
// Schach-Zusätze im Browser (nutzt die Helfer aus app.js: send, room, store, toast, esc, CH_TC, renderRoom, needNick …)
// 1) Warteschlange „⚡ Gegner suchen“ (Spieler-Idee v86) · 2) Schach-Coach gegen den Bot (Spieler-Idee v94)
(() => {
  const QS = { me: null, n: {}, all: 0, since: 0, ws: null };
  const tcName = k => (CH_TC.find(x => x[0] === k) || [k, k])[1];
  const qTC = () => { const t = store.get('fsg.schach.qtc'); return CH_TC.some(x => x[0] === t) ? t : 'blitz'; };
  const cnt = () => (QS.all ? ` · ${QS.all} ${QS.all === 1 ? 'sucht' : 'suchen'}` : '');
  // Knopf auf der Schach-Kachel im Hub
  const tileBtn = () => `<button class="btn small ghost chq-tile" data-chq-open="1" title="Mit einem zufälligen Gegner spielen">⚡ Gegner suchen<small data-chq-n>${cnt()}</small></button>`;
  function openPick() {
    const p = $('#picker'), tc = qTC();
    p.innerHTML = `<div class="sheet" role="dialog" aria-label="Gegner suchen"><h2>⚡ Gegner suchen</h2><p class="note">Wähle die Bedenkzeit. Sobald jemand mit derselben Bedenkzeit sucht, startet die Partie automatisch (Farben zufällig).</p>
      <div class="chq-tcs">${CH_TC.map(([k, n]) => `<button class="btn ${k === tc ? '' : 'ghost'}" data-chq-tc="${k}">${esc(n)}<small>${QS.n[k] ? `${QS.n[k]} ${QS.n[k] === 1 ? 'wartet' : 'warten'}` : 'niemand wartet'}</small></button>`).join('')}</div>
      <button class="btn ghost small" data-chq-x="1">Abbrechen</button></div>`;
    p.hidden = false;
  }
  function join(tc) {
    if (!needNick()) return;
    store.set('fsg.schach.qtc', tc);
    if (room) send({ t: 'leave' }); // aus der eigenen (leeren oder beendeten) Runde heraus suchen
    send({ t: 'chq_join', tc }); QS.since = Date.now();
  }
  function banner() {
    let el = $('#chq');
    if (!QS.me || room) { if (el) el.hidden = true; return; }
    if (!el) { el = document.createElement('div'); el.id = 'chq'; el.className = 'chq-bar'; document.body.appendChild(el); }
    const s = Math.floor((Date.now() - QS.since) / 1000), n = QS.n[QS.me] || 1;
    el.hidden = false;
    el.innerHTML = `<span class="chq-spin">♞</span><span><b>Suche Gegner …</b> <small>${esc(tcName(QS.me))} · ${n} ${n === 1 ? 'wartet' : 'warten'} · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</small></span><button class="btn ghost small" data-chq-leave="1">Abbrechen</button>`;
  }
  function onMsg(m) {
    if (m.n) { QS.n = m.n; QS.all = m.all || 0; document.querySelectorAll('[data-chq-n]').forEach(e => (e.textContent = cnt())); }
    if ('me' in m) { if (m.me && !QS.me) QS.since = Date.now(); QS.me = m.me; }
    if (m.match) toast(`Gegner gefunden: ${m.match}! Die Partie beginnt.`, true);
    banner();
  }
  // Verbindung neu? Zähler holen und eine laufende Suche fortsetzen (der Server vergisst sie beim Verbindungsende)
  setInterval(() => {
    if (typeof ws !== 'undefined' && ws && ws !== QS.ws && ws.readyState === 1 && pid) { QS.ws = ws; send({ t: 'chq_get' }); if (QS.me && !room) send({ t: 'chq_join', tc: QS.me }); }
    if (room && QS.me) QS.me = null; // Raum betreten = Suche beendet (der Server nimmt einen auch raus)
    banner();
  }, 1000);
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-chq-open]'); if (o) { e.stopPropagation(); openPick(); return; }
    const t = e.target.closest('[data-chq-tc]'); if (t) { $('#picker').hidden = true; join(t.dataset.chqTc); return; }
    if (e.target.closest('[data-chq-x]')) { $('#picker').hidden = true; return; }
    if (e.target.closest('[data-chq-leave]')) { send({ t: 'chq_leave' }); QS.me = null; banner(); }
  });
  // In der Schach-Lobby (allein) und nach einer beendeten Partie gegen Menschen: direkt einen neuen Gegner suchen
  const lobbyBtn = () => room && room.game === 'schach' && room.status !== 'playing' && (room.players.length === 1 || room.status === 'ended')
    ? `<div class="ch-solo"><button class="btn small" data-chq-open="1" style="margin-top:12px">⚡ Zufälligen Gegner suchen</button>${QS.all ? `<p class="note">${QS.all} ${QS.all === 1 ? 'Spieler sucht' : 'Spieler suchen'} gerade einen Gegner.</p>` : ''}</div>` : '';
  const oldLobby = window.LobbyExtra && LobbyExtra.schach;
  if (oldLobby) LobbyExtra.schach = () => oldLobby() + lobbyBtn();
  const css = document.createElement('style');
  css.textContent = `.chq-tile{margin-top:6px}.chq-tile small{opacity:.8;font-weight:600}
  .chq-tcs{display:grid;gap:8px;margin:12px 0}.chq-tcs .btn{display:flex;justify-content:space-between;align-items:center;gap:10px}.chq-tcs small{opacity:.75;font-weight:500}
  .chq-bar{position:fixed;left:50%;bottom:78px;transform:translateX(-50%);z-index:60;display:flex;align-items:center;gap:12px;width:min(440px,calc(100% - 32px));box-sizing:border-box;padding:10px 14px;border-radius:14px;background:var(--surface2,#2a2438);border:1px solid rgba(255,190,110,.4);box-shadow:0 10px 30px rgba(0,0,0,.45)}
  .chq-bar>span:nth-child(2){flex:1;min-width:0}.chq-bar small{opacity:.8;display:block}.chq-spin{font-size:24px;display:inline-block;animation:chqs 1.2s ease-in-out infinite}@keyframes chqs{50%{transform:translateY(-4px) rotate(-12deg)}}`;
  document.head.appendChild(css);
  window.SchachUI = Object.assign(window.SchachUI || {}, { tileBtn, q: onMsg, queueBtn: lobbyBtn });
})();

// 2) Schach-Coach (Spieler-Idee v94): nur in Partien gegen den Schachbot (nicht im Rätsel, nicht gegen Menschen).
// Gerechnet wird im Browser in einem Web Worker mit der Engine aus schach.js – der Server wird nicht belastet.
// Der Server schickt die Stellung (FEN) nur in Bot-Partien mit, gegen Menschen gibt es also gar keine Coach-Daten.
(() => {
  const ENGINE_V = 1; // bei Änderungen an schach.js erhöhen
  const MATE = 100000 - 200, clamp = v => Math.max(-1500, Math.min(1500, v));
  const NAME = { Q: 'die Dame', R: 'einen Turm', B: 'einen Läufer', N: 'einen Springer', P: 'einen Bauern' };
  // Spieler-Idee v111: Der Coach rechnet die Abtauschfolge (4 Halbzüge) durch und nennt nur Figuren, die danach wirklich fehlen – mit Feld.
  const NOM = { Q: 'Deine Dame', R: 'Dein Turm', B: 'Dein Läufer', N: 'Dein Springer', P: 'Dein Bauer' };
  const sqN = i => 'abcdefgh'[i & 7] + (8 - (i >> 3));
  const CO = { key: null, myFen: null, myBoard: null, done: new Set(), log: [], tips: 0, busy: 0, w: null, rq: new Map(), id: 0 };
  const on = () => store.get('fsg.schach.coach') === '1';
  function worker() {
    if (CO.w !== null) return CO.w;
    try {
      const src = `self.module={exports:{}};importScripts(${JSON.stringify(location.origin + '/schach.js?v=' + ENGINE_V)});
const E=module.exports._test,cache=new Map();
function an(fen){let a=cache.get(fen);if(!a){a=E.analyze(E.fromFen(fen),3,1500);cache.set(fen,a);if(cache.size>30)cache.delete(cache.keys().next().value);}return a;}
onmessage=e=>{const q=e.data;try{const s=E.fromFen(q.fen),a=an(q.fen),b=a.list[0],out={id:q.id,n:a.list.length,best:b&&{f:b.m.f,t:b.m.t,san:E.san(s,b.m),v:b.v}};
if(q.op==='review'&&b){const pl=a.list.find(x=>x.m.f===q.f&&x.m.t===q.t&&(!x.m.promo||x.m.pr===q.pr))||a.list.find(x=>x.m.f===q.f&&x.m.t===q.t);
if(pl){out.played={san:E.san(s,pl.m),v:pl.v};out.pt=pl.m.t;if(b.v-pl.v>250){
const V={P:100,N:320,B:330,R:500,Q:900,K:0},me=s.turn,mat=st=>{let v=0;for(const c of st.board)if(c)v+=(c[0]===me?1:-1)*V[c[1]];return v;};
let cur=E.apply(s,pl.m,pl.m.pr);const caps=[];
for(let i=0;i<4;i++){const l=E.analyze(cur,2,350).list;if(!l.length)break;const mv=l[0].m,c=cur.board[mv.t];if(c&&c[0]===me)caps.push({p:c[1],sq:mv.t});cur=E.apply(cur,mv,mv.pr);}
const net=mat(s)-mat(cur);
if(net>=200){const ok=caps.filter(x=>V[x.p]<=net+120).sort((a,b)=>V[b.p]-V[a.p])[0];if(ok){out.lose=ok.p;out.lsq=ok.sq;}else out.mat=Math.round(net/100);}}}}
postMessage(out);}catch(err){postMessage({id:q.id,err:String(err)});}};`;
      CO.w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      CO.w.onmessage = e => { const f = CO.rq.get(e.data.id); CO.rq.delete(e.data.id); CO.busy = CO.rq.size; if (f) f(e.data); };
      CO.w.onerror = () => { CO.w = false; CO.rq.clear(); CO.busy = 0; toast('Der Coach konnte nicht geladen werden.'); };
    } catch { CO.w = false; }
    return CO.w;
  }
  const ask = (q, cb) => { const w = worker(); if (!w) return; q.id = ++CO.id; CO.rq.set(q.id, cb); CO.busy = CO.rq.size; w.postMessage(q); };
  const redraw = () => { if (room && room.game === 'schach' && room.status !== 'lobby') renderRoom(); };
  // Gewinnchance in % aus der Bewertung (wie bei großen Schachseiten) → Genauigkeit eines Zuges
  const winp = cp => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamp(cp))) - 1);
  const accOf = (b, p) => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * Math.max(0, winp(b) - winp(p))) - 3.1669));
  function judge(r, ply) {
    if (!r || r.err || !r.best || !r.played) return;
    const b = r.best.v, p = r.played.v, same = r.played.san === r.best.san, loss = clamp(b) - clamp(p);
    let k, txt;
    if (r.n === 1) { k = 'gut'; txt = 'Einziger möglicher Zug.'; }
    else if (b >= MATE && p < MATE) { k = 'fehler'; txt = `Fehler – Matt verpasst: ${r.best.san} gewinnt sofort.`; }
    else if (p <= -MATE && b > -MATE) { k = 'patzer'; txt = `Patzer: danach setzt der Bot matt (besser war ${r.best.san}).`; }
    else if (loss <= 15) { k = 'stark'; txt = same ? 'Starker Zug! Genau das hätte ich auch gespielt.' : 'Starker Zug!'; }
    else if (loss <= 50) { k = 'gut'; txt = `Gut. (${r.best.san} war noch etwas besser)`; }
    else if (loss <= 120) { k = 'ungenau'; txt = `Ungenau – besser war ${r.best.san}.`; }
    else if (loss <= 300) { k = 'fehler'; txt = `Fehler – besser war ${r.best.san}.`; }
    else {
      k = 'patzer';
      if (r.lose && r.lsq != null && r.lsq === r.pt) txt = `Patzer: ${NOM[r.lose] || 'Deine Figur'} steht auf ${sqN(r.lsq)} nicht sicher und geht verloren (besser war ${r.best.san}).`;
      else if (r.lose && r.lsq != null) txt = `Patzer: Danach verlierst du ${NAME[r.lose] || 'Material'} auf ${sqN(r.lsq)} (besser war ${r.best.san}).`;
      else if (r.mat) txt = `Patzer: Das kostet dich in den nächsten Zügen etwa ${r.mat} Bauern an Material (besser war ${r.best.san}).`;
      else txt = `Patzer – die Stellung wird deutlich schlechter. Besser war ${r.best.san}.`;
    }
    CO.log.push({ ply, k, san: r.played.san, txt, acc: r.n === 1 ? null : accOf(b, p) });
  }
  // Wird bei jedem Schach-Stand aufgerufen; liefert das Coach-Feld unter dem Brett
  function coach(v) {
    if (!v || !v.bot || !v.fen || !v.mine || v.puz) return '';
    const key = room.id + ':' + v.gen;
    if (CO.key !== key) { CO.key = key; CO.myFen = null; CO.done = new Set(); CO.log = []; CO.tips = 0; }
    const playing = room.status === 'playing';
    if (!on()) return playing ? `<div class="row ch-tools"><button class="btn ghost small" data-chcoach="1" title="Bewertet deine Züge gegen den Bot">🎓 Coach einschalten</button></div>` : '';
    if (playing && v.turn === v.mine && CO.myFen !== v.fen) { // ich bin dran: Stellung schon mal vorrechnen
      CO.myFen = v.fen; CO.myBoard = v.board.slice(); ask({ op: 'pre', fen: v.fen }, redraw);
    } else if (v.turn !== v.mine && CO.myFen && v.last && !CO.done.has(CO.myFen)) { // mein Zug ist gerade gemacht: bewerten
      const [f, t] = v.last, pc = CO.myBoard[f], fen = CO.myFen;
      if (pc && pc[0] === v.mine) {
        CO.done.add(fen); const pr = pc[1] === 'P' && (t < 8 || t > 55) && v.board[t] ? v.board[t][1] : 'Q', ply = CO.log.length;
        ask({ op: 'review', fen, f, t, pr }, r => { judge(r, ply); redraw(); });
      }
    }
    const last = CO.log[CO.log.length - 1], ICON = { stark: '‼', gut: '✓', ungenau: '?!', fehler: '?', patzer: '??' };
    const fb = last ? `<p class="coach-fb k-${last.k}"><b>${ICON[last.k]} ${esc(last.san)}</b> ${esc(last.txt)}</p>` : playing ? '<p class="note">🎓 Der Coach bewertet jeden deiner Züge.</p>' : '';
    const tip = playing && v.turn === v.mine ? `<button class="btn ghost small" data-chtip="1">💡 Tipp</button>` : '';
    let sum = '';
    if (!playing && CO.log.length) {
      const n = k => CO.log.filter(x => x.k === k).length, a = CO.log.filter(x => x.acc != null);
      const acc = a.length ? Math.round(a.reduce((s, x) => s + x.acc, 0) / a.length) : 100;
      sum = `<div class="coach-sum"><b>🎓 Auswertung</b><div><span>Genauigkeit <b>${acc} %</b></span><span class="k-stark">‼ ${n('stark')} stark</span><span class="k-gut">✓ ${n('gut')} gut</span><span class="k-ungenau">?! ${n('ungenau')} ${n('ungenau') === 1 ? 'Ungenauigkeit' : 'Ungenauigkeiten'}</span><span class="k-fehler">? ${n('fehler')} Fehler</span><span class="k-patzer">?? ${n('patzer')} Patzer</span></div>${CO.tips ? `<small>💡 ${CO.tips} ${CO.tips === 1 ? 'Tipp' : 'Tipps'} genutzt</small>` : ''}</div>`;
    }
    return `<div class="coach">${fb}${playing ? `<div class="row ch-tools">${tip}${CO.busy ? '<small class="note">🎓 Coach denkt …</small>' : ''}<button class="btn ghost small" data-chcoach="0">Coach aus</button></div>` : ''}${sum}</div>`;
  }
  // Schalter in der Bot-Auswahl
  const coachToggle = () => `<div class="row" style="justify-content:center;margin-top:8px"><button class="btn ${on() ? '' : 'ghost'} small" data-chcoach="${on() ? 0 : 1}" title="Bewertet deine Züge gegen den Bot, mit Tipps und Auswertung am Ende (nur gegen den Bot, ohne Elo)">🎓 Coach ${on() ? 'an' : 'aus'}</button></div>`;
  document.addEventListener('click', e => {
    const c = e.target.closest('[data-chcoach]'); if (c) { store.set('fsg.schach.coach', c.dataset.chcoach === '1' ? '1' : null); if (room) renderRoom(); return; }
    if (!e.target.closest('[data-chtip]') || !room || !room.view || !room.view.fen) return;
    const fen = room.view.fen; CO.tips++;
    ask({ op: 'tip', fen }, r => { if (!r || !r.best || !room || !room.view || room.view.fen !== fen) return; ui.arrows = [[r.best.f, r.best.t, 1]]; toast(`💡 Tipp: ${r.best.san}`); renderRoom(); });
    renderRoom();
  });
  const css = document.createElement('style');
  css.textContent = `.coach{width:min(100%,560px);margin:4px auto}.coach-fb{margin:6px 0;padding:8px 12px;border-radius:10px;background:var(--surface2,#2a2438);border-left:4px solid #888;text-align:left}
  .coach .k-stark,.coach-fb.k-stark{border-color:#3fd07a;color:#7fe7a5}.coach-fb.k-gut,.coach .k-gut{border-color:#8fc7ff}.coach-fb.k-ungenau,.coach .k-ungenau{border-color:#f2c94c;color:#f2d27a}
  .coach-fb.k-fehler,.coach .k-fehler{border-color:#ff9a3d;color:#ffb36b}.coach-fb.k-patzer,.coach .k-patzer{border-color:#ff5a5a;color:#ff8a8a}
  .coach-sum{margin-top:8px;padding:10px 12px;border-radius:12px;background:var(--surface2,#2a2438)}.coach-sum div{display:flex;flex-wrap:wrap;gap:6px 14px;justify-content:center;margin:6px 0}`;
  document.head.appendChild(css);
  window.SchachUI = Object.assign(window.SchachUI || {}, { coach, coachToggle });
})();
