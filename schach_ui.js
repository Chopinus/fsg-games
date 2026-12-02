'use strict';
// Schach-Zusätze im Browser (nutzt die Helfer aus app.js: send, room, store, toast, esc, CH_TC, renderRoom, needNick …)
// 1) Warteschlange „⚡ Gegner suchen“ (Spieler-Idee v86)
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
