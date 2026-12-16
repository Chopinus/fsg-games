'use strict';
// Game Hub – Browser-Seite
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
};

const GAMES = [
  { key: 'uno', title: 'Letzte Karte', sub: 'Ablegespiel nach Uno-Regeln · 2–8 Spieler',
    art: '<span class="card c-r" style="--cw:40px"><span class="big">7</span></span><span class="card c-w" style="--cw:40px;transform:rotate(8deg)"><span class="wheel"></span></span>' },
  { key: 'schach', title: 'Schach', sub: '2 Spieler oder gegen den Schachbot · Rätsel des Tages',
    art: '<span class="pc pw" style="font-size:52px">♞&#xFE0E;</span><span class="pc pb" style="font-size:52px;color:#e9dcc3">♛&#xFE0E;</span>' },
  { key: 'maedn', title: 'Mensch ärgere dich nicht', sub: '2–4 Spieler',
    art: ['rot', 'blau', 'gruen', 'gelb'].map(c => `<span class="fig ${c}" style="width:30px;height:30px;display:inline-block"></span>`).join('') },
  { key: 'vier', title: 'Vier gewinnt', sub: '2 Spieler · weitere können zuschauen',
    art: '<span style="display:grid;grid-template-columns:repeat(4,16px);gap:3px;background:var(--cb);padding:5px;border-radius:6px">' +
      [0, 0, 0, 2, 0, 0, 2, 1, 0, 2, 1, 1, 2, 1, 1, 2].map(x => `<i style="width:16px;height:16px;border-radius:50%;background:${x === 1 ? 'var(--cr)' : x === 2 ? 'var(--cy)' : 'var(--bg)'}"></i>`).join('') + '</span>' },
  { key: 'maler', title: 'Montagsmaler', sub: 'Einer zeichnet, alle raten – oder Stille Post wie Gartic Phone · 2–12 Spieler',
    art: '<svg width="96" height="56" viewBox="0 0 96 56" aria-hidden="true"><rect x="2" y="4" width="70" height="48" rx="6" fill="#fbf5e8"/><path d="M12 38c8-20 16-20 22-6s14 10 20-12" fill="none" stroke="#e5484d" stroke-width="5" stroke-linecap="round"/><circle cx="56" cy="40" r="5" fill="#3b7ad6"/><path d="M64 46l22-30 6 4-22 30-8 3z" fill="#ffb547" stroke="#2a1a00" stroke-width="2" stroke-linejoin="round"/></svg>' },
  { key: 'slf', title: 'Stadt-Land-Fluss', sub: 'Ein Buchstabe, sieben Kategorien, wer ist schneller? · 2–12 Spieler',
    art: ['S', 'L', 'F'].map((c, i) => `<span class="slf-tile" style="transform:rotate(${i * 7 - 7}deg)">${c}</span>`).join('') },
  { key: 'spion', title: 'Wer ist der Spion?', sub: 'Alle kennen das Wort – bis auf einen · 3–12 Spieler',
    art: '<svg width="96" height="56" viewBox="0 0 96 56" aria-hidden="true"><path d="M20 24h56l-6-16c-1-3-4-4-7-3l-9 3h-12l-9-3c-3-1-6 0-7 3z" fill="#30293f" stroke="#a99fbb" stroke-width="2"/><rect x="10" y="22" width="76" height="6" rx="3" fill="#a99fbb"/><circle cx="34" cy="40" r="9" fill="#15121c" stroke="#ffb547" stroke-width="3"/><circle cx="62" cy="40" r="9" fill="#15121c" stroke="#ffb547" stroke-width="3"/><path d="M43 40h10" stroke="#ffb547" stroke-width="3"/></svg>' },
  { key: 'kniffel', title: 'Kniffel', sub: '5 Würfel, 3 Würfe, 13 Felder · 1–6 Spieler',
    art: [[[0, 2, 4, 6, 8], -10], [[0, 2, 3, 5, 6, 8], 8], [[0, 4, 8], -2]].map(([pips, r]) => `<span class="die mini" style="transform:rotate(${r}deg)">${[...Array(9)].map((_, i) => `<i class="${pips.includes(i) ? 'on' : ''}"></i>`).join('')}</span>`).join('') },
  { key: 'siedler', title: 'Inselsiedler', sub: 'Siedeln, handeln und bauen auf einer Sechseck-Insel · 2–4 Spieler',
    art: '<svg width="96" height="56" viewBox="0 0 96 56" aria-hidden="true">' + [[30, 16, '#2f7d3a'], [52, 16, '#e5bf3c'], [19, 35, '#c4622d'], [41, 35, '#93c95a'], [63, 35, '#8b8f9e']].map(([x, y, c]) => `<polygon points="${[0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 3 * i - Math.PI / 2; return (x + 12 * Math.cos(a)).toFixed(1) + ',' + (y + 12 * Math.sin(a)).toFixed(1); }).join(' ')}" fill="${c}" stroke="#f1e2bf" stroke-width="1.5"/>`).join('') + '<path d="M36 30v-5l5-4 5 4v5z" fill="#e5484d" stroke="#15121c" stroke-width="1.5"/><circle cx="52" cy="17" r="5" fill="#fbf5e8"/><text x="52" y="20" font-size="8" font-weight="800" text-anchor="middle" fill="#c8242a">8</text></svg>' },
  { key: 'party', title: 'Minispiel-Party', sub: 'Zufällige Minispiele à 1–2 Minuten, Punkte nach Platzierung · 2–12 Spieler',
    art: ['r', 'g', 'b', 'y'].map((c, i) => `<span class="s-${c}" style="width:28px;height:28px;border-radius:8px;display:inline-block;transform:rotate(${i * 9 - 12}deg)"></span>`).join('') },
  { key: 'quiz', title: 'Quiz-Duell', sub: 'Alle bekommen dieselbe Frage – wer schneller richtig liegt, holt mehr Punkte · 1–12 Spieler', neu: 1,
    art: '<span class="qz-art"><i style="--c:#e5484d">▲</i><i style="--c:#3b7ad6">◆</i><i style="--c:#f2be1a">●</i><i style="--c:#27a06a">■</i></span>' },
  { key: 'werwolf', title: 'Werwolf', sub: 'Nachts jagen die Werwölfe, tagsüber stimmt das Dorf ab · 4–12 Spieler', neu: 1,
    art: '<span class="ww2-art"><b>🌕</b><i>🐺</i></span>' },
  { key: 'agenten', title: 'Wortagenten', sub: 'Zwei Teams, ein Hinweiswort – findet eure Agenten · 4–12 Spieler', neu: 1,
    art: '<span class="ag-art">' + ['r', 'b', 'n', 'r', 'x', 'b'].map(c => `<i class="ag-${c}"></i>`).join('') + '</span>' },
  { key: 'schiffe', title: 'Schiffe versenken', sub: 'Der Klassiker zu zweit oder gegen Admiral Bot', neu: 1,
    art: '<span class="sv-art"><i></i><i></i><i class="hit"></i><i></i><i class="miss"></i><i></i></span>' },
  { key: 'lichtrad', title: 'Lichtrad', sub: 'Fahre eine Lichtspur – wer in eine Spur crasht, ist raus · 2–8 Spieler oder mit Bots', neu: 1,
    art: '<svg width="96" height="56" viewBox="0 0 96 56" aria-hidden="true"><path d="M6 46H40V14H70V40H90" fill="none" stroke="#22e3ff" stroke-width="4" stroke-linecap="round" style="filter:drop-shadow(0 0 4px #22e3ff)"/><path d="M90 8H56V30H20V52" fill="none" stroke="#ff3fa4" stroke-width="4" stroke-linecap="round" style="filter:drop-shadow(0 0 4px #ff3fa4)"/></svg>' },
  { key: 'arena', title: 'Kugel-Arena', sub: 'Sammle Lichtpunkte, wachse und schnapp dir kleinere Kugeln · .io-Spiel für alle', neu: 1,
    art: '<span class="ka-art"><i style="--s:40px;--c:#22e3ff;left:8px;top:10px"></i><i style="--s:22px;--c:#ff3fa4;left:56px;top:6px"></i><i style="--s:14px;--c:#ffd23f;left:62px;top:34px"></i><i style="--s:6px;--c:#3dff8a;left:40px;top:44px"></i><i style="--s:6px;--c:#a46bff;left:84px;top:22px"></i></span>' },
  { key: 'duell', title: 'Kristallduell', sub: 'Sammelkarten-Duell: Kreaturen beschwören, Zauber wirken, angreifen und blocken · zu zweit oder gegen den Bot', neu: 1,
    art: '<span class="kd-art"><i>🐉</i><i>🐋</i><i>🧛</i></span>' },
  { key: 'turnier', title: 'Vier-gewinnt-Turnier', sub: 'K.-o.-Turnier mit Turnierbaum – wer wird Champion? · 3–12 Spieler', neu: 1,
    art: '<span class="tu-art">🏆</span>' },
  { key: 'tycoon', title: 'Stadtbaron', sub: 'Straßen kaufen, Miete kassieren, Häuser und Paläste bauen – wer bleibt nicht pleite? · 2–6 Spieler oder mit Bots', neu: 1,
    art: '<svg width="96" height="56" viewBox="0 0 96 56" aria-hidden="true"><rect x="4" y="6" width="44" height="44" rx="4" fill="#f6ecd4" stroke="#4a3a26" stroke-width="2"/><rect x="12" y="14" width="28" height="28" fill="#2f6d5c"/><rect x="4" y="6" width="9" height="8" fill="#e5484d"/><rect x="39" y="6" width="9" height="8" fill="#2b54b8"/><rect x="4" y="42" width="9" height="8" fill="#f2d01a"/><rect x="39" y="42" width="9" height="8" fill="#27a06a"/><path d="M58 30l10-9 10 9v16H58z" fill="#2fb35a" stroke="#0b3a19" stroke-width="2"/><path d="M74 26l8-7 8 7v20H74z" fill="#d8342c" stroke="#5a0e0b" stroke-width="2"/><circle cx="26" cy="28" r="6" fill="#ffd27a"/></svg>' },
  { key: 'minigolf', title: 'Minigolf', sub: 'Echtes 3D: 6 Gebiete mit je 18 Bahnen – Garten, Piraten, Wüste, Eis, Weltraum, Vulkan · 1–8 Spieler', neu: 1,
    art: '<span class="mg-art"><s></s><i></i><b></b></span>' },
];
const gameOf = k => GAMES.find(g => g.key === k) || (k === 'casino' ? { title: 'Casino' } : k === 'welt' ? { title: 'Würfelwelt' } : k === 'dart' ? { title: 'Dart' } : { title: k });

let key = store.get('fsg.key');
if (!key) { const a = new Uint8Array(16); crypto.getRandomValues(a); key = [...a].map(b => b.toString(16).padStart(2, '0')).join(''); store.set('fsg.key', key); }
let ws = null, pid = null, rooms = [], room = null, roomId = store.get('fsg.room'), deadline = null;
const ui = { sel: null, selKey: null, resign: false, flashSeen: {}, p: {}, arrows: [], arrowMode: false, arrowFrom: null };

/* ---------- Verbindung ---------- */
function connect() {
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
  const slow = setTimeout(() => { $('#conn').hidden = false; }, 1200);
  ws.onopen = () => { clearTimeout(slow); $('#conn').hidden = true; send({ t: 'hello', key, name: nick(), room: roomId }); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } onMsg(m); };
  ws.onclose = () => { clearTimeout(slow); if (window.__fsgBan) return; $('#conn').hidden = false; $('#conn').textContent = 'Verbindung unterbrochen – verbinde neu …'; setTimeout(connect, 1500); };
}
function send(m) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }
function act(a) { send({ t: 'act', a }); }
function showBan(msg, until, why) { // Zeitsperre mit Augenzwinkern: Seite abdecken, Countdown, nach Ablauf neu laden
  window.__fsgBan = true; if (document.getElementById('fsgBan')) return;
  why = why || (String(msg).match(/Grund: ([^)]*?)[.)]?$/) || [])[1] || 'Frechheit';
  const o = document.createElement('div'); o.id = 'fsgBan';
  o.innerHTML = `<style>
    #fsgBan{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;text-align:center;color:#fff;font:600 17px system-ui,sans-serif;
      background:radial-gradient(circle at 30% 20%,#ff5fa2 0,transparent 45%),radial-gradient(circle at 80% 80%,#5f8cff 0,transparent 45%),linear-gradient(135deg,#2b1055,#7597de);overflow:hidden}
    #fsgBan .bx{max-width:460px;background:rgba(255,255,255,.12);border:3px dashed rgba(255,255,255,.6);border-radius:28px;padding:22px 20px;backdrop-filter:blur(6px);animation:fbPop .6s cubic-bezier(.2,1.6,.4,1)}
    #fsgBan .em{font-size:84px;display:inline-block;animation:fbWob 1.6s ease-in-out infinite}
    #fsgBan h1{font:900 30px system-ui;margin:6px 0 4px;letter-spacing:.5px;text-shadow:3px 3px 0 #ff2d7a}
    #fsgBan .why{display:inline-block;margin:8px 0;padding:6px 14px;border-radius:99px;background:#ffd23f;color:#3a2200;font-weight:800;transform:rotate(-2deg)}
    #fsgBan .cd{font:900 54px ui-monospace,monospace;margin:10px 0 2px;text-shadow:0 4px 0 rgba(0,0,0,.25)}
    #fsgBan .tip{opacity:.9;min-height:2.6em;transition:opacity .4s}
    #fsgBan .fl{position:absolute;font-size:30px;animation:fbFall linear infinite;opacity:.8}
    @keyframes fbWob{0%,100%{transform:rotate(-10deg)}50%{transform:rotate(10deg) scale(1.08)}}
    @keyframes fbPop{from{transform:scale(.4);opacity:0}}
    @keyframes fbFall{from{transform:translateY(-10vh) rotate(0)}to{transform:translateY(110vh) rotate(360deg)}}
  </style>${Array.from({ length: 14 }, (_, i) => `<span class="fl" style="left:${(i * 7.3) % 100}%;animation-duration:${6 + (i % 5)}s;animation-delay:-${i * 0.7}s">${['🧂', '🪑', '😤', '🍼', '⏳', '🤐', '🧸'][i % 7]}</span>`).join('')}
  <div class="bx"><div class="em">🪑</div><h1>Ab in die stille Ecke!</h1>
    <div>Der Entwickler hat dich kurz vor die Tür gesetzt.</div><div class="why">Grund: ${esc(why)} 😏</div>
    <div class="cd" data-cd>--:--</div><div style="font-size:13px;opacity:.8">bis du wieder mitspielen darfst</div>
    <p class="tip" data-tip></p></div>`;
  document.body.appendChild(o);
  const tips = ['Tipp: Ein „Sorry“ an den Entwickler wirkt Wunder. 🙏', 'Die Zeit eignet sich super zum Nachdenken. Oder Wasser trinken. 💧', 'Fun Fact: Der Entwickler hat alle Spiele hier gebaut. Auch die, die du magst. 🎮', 'Neu laden hilft nicht. Wir haben es getestet. 🙃', 'Kurze Pause, dann wieder mit guter Laune! ☀️', 'Atmen. Ein. Aus. Fast geschafft. 🧘'];
  let ti = 0; const tipEl = o.querySelector('[data-tip]'), cdEl = o.querySelector('[data-cd]'); tipEl.textContent = tips[0];
  const tick = () => { const s = Math.max(0, Math.ceil(((until || Date.now()) - Date.now()) / 1000)); cdEl.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; if (until && s <= 0) setTimeout(() => location.reload(), 2000); };
  tick(); setInterval(tick, 1000); setInterval(() => { tipEl.style.opacity = 0; setTimeout(() => { ti = (ti + 1) % tips.length; tipEl.textContent = tips[ti]; tipEl.style.opacity = 1; }, 400); }, 6000);
}
function showOnline(n) { // Spielerzahl oben im Hub (in der „Live“-Anzeige)
  window.__fsgOnline = n; const el = document.getElementById('hubOnline'); if (!el) return;
  const old = el.dataset.n; el.dataset.n = n; el.innerHTML = `<b>${n}</b> online`; el.title = `${n} ${n === 1 ? 'Person ist' : 'Leute sind'} gerade auf der Seite`;
  if (old && old !== String(n)) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
}
function onMsg(m) {
  if (m.t === 'ban') { showBan(m.msg, m.until, m.why); return; }
  if (window.Freunde && Freunde.msg(m)) return; // Freunde: Status, Chat-Hinweise, Einladungen
  if (typeof m.t === 'string' && m.t.startsWith('i_')) { if (window.Insel) Insel.net(m); return; } // Inselreich
  if (m.t === 'hi') { pid = m.pid; if (konto) send({ t: 'konto', name: konto.name, token: konto.token, where: hubWhere() }); send({ t: 'achat_get' }); if (window.Insel && Insel.isOpen()) Insel.rejoin(); }
  else if (m.t === 'online') showOnline(m.n);
  else if (m.t === 'rooms') { rooms = m.rooms; if (m.online != null) showOnline(m.online); if (!room) renderRooms(); if (window.Casino && Casino.isLobby()) Casino.refreshLobby(); }
  else if (m.t === 'room') {
    room = m.room; roomId = room.id; store.set('fsg.room', roomId);
    if (room.view && room.view.left != null) deadline = Date.now() + room.view.left; else deadline = null;
    render();
  } else if (m.t === 'closed') { const wasWelt = room && room.game === 'welt'; room = null; roomId = null; store.set('fsg.room', null); render(); if (wasWelt && window.Welt && Welt.inMP()) Welt.roomGone(); }
  else if (m.t === 'err') toast(m.msg);
  else if (m.t === 'rchat') rcOnMsg(m);
  else if (m.t === 'chq') { if (window.SchachUI) SchachUI.q(m); } // Schach-Warteschlange (schach_ui.js)
  else if (m.t === 'achat') { if (window.HubUI && HubUI.chat) HubUI.chat(m); }
  else if (m.t === 'hub_xp') window.dispatchEvent(new CustomEvent('fsg-hubxp', { detail: m }));
  else if (m.t === 'cast') { if (m.d && m.d.g === 'welt') { if (window.Welt) Welt.net(m.d); } else if (window.Spiele2) Spiele2.cast(m.d); }
}

/* ---------- Helfer ---------- */
// Admin-Schild: goldener Name + rotes Ⓐ (wie ©) oben rechts. Der Server sagt, wer Admin ist (über das angemeldete Konto, nicht über den Namen).
// Ausgeschaltet (Wunsch des Admins, 12.11.2026): Namen werden überall normal angezeigt. Zum Wieder-Einschalten auf true setzen.
const SHOW_ADMIN_BADGE = false;
const admHTML = (name, adm) => (adm && SHOW_ADMIN_BADGE ? `<span class="adm-name">${esc(name)}</span><sup class="adm-tag" title="Admin">A</sup>` : esc(name));
window.admHTML = admHTML;
// Hub-Level: Name in der freigeschalteten Farbe und kleines Level-Schild
const hbHTML = (name, hb, adm) => { if (!hb) return admHTML(name, adm); const c = hb.nc || ''; const cls = ['gold', 'fire', 'rainbow', 'galaxy'].includes(c) ? ` nc-${c}` : ''; const st = c && !cls ? ` style="color:${c}"` : '';
  return `${hb.av ? `<span class="hbav">${esc(hb.av)}</span>` : ''}<span class="hbn${cls}"${st}>${admHTML(name, adm)}</span><span class="hblv" title="Hub-Level ${hb.lv}${hb.ti ? ' · ' + esc(hb.ti) : ''}">${hb.lv}</span>`; }; // Profilbild aus dem Taler-Laden (v96)
window.hbHTML = hbHTML;
let FSG_ADMINS = []; // Anzeigenamen der Admin-Konten (Ritterlauf zeigt Kontonamen)
fetch('/api/status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then(r => r.json()).then(j => { FSG_ADMINS = (j && j.admins) || []; renderAcct(); admScan(); }).catch(() => {});
// Namen in Spielen ohne eigene Admin-Kennung (Ritterlauf, Brettspiel-Runden) nachträglich schmücken
function admDecorate(root, names) {
  if (!root || !names.length) return;
  const want = new Set(names.map(n => n.toLowerCase()));
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => {
    const t = n.nodeValue.trim(); if (!t || !want.has(t.toLowerCase())) return NodeFilter.FILTER_REJECT;
    const p = n.parentElement; if (!p || p.closest('.adm-name,.adm-tag,input,textarea,script,style,button,select,option,.chip')) return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_ACCEPT; } });
  const hits = []; while (tw.nextNode()) hits.push(tw.currentNode);
  for (const n of hits) { const t = n.nodeValue, w = document.createElement('span'); w.innerHTML = t.replace(t.trim(), admHTML(t.trim(), true)); n.replaceWith(...w.childNodes); }
}
let admBusy = false;
function admScan() {
  if (!SHOW_ADMIN_BADGE || admBusy) return; admBusy = true;
  try {
    const solo = $('#solo');
    if (solo && !solo.hidden && window.Ritter && Ritter.isOpen && Ritter.isOpen()) admDecorate(solo, FSG_ADMINS); // Ritterlauf: Kontonamen
    const rm = $('#room');
    if (rm && !rm.hidden && room && room.players) admDecorate(rm, room.players.filter(p => p.adm).map(p => p.name)); // Runde: nur wer wirklich Admin ist
  } finally { admBusy = false; }
}
let admT = null;
new MutationObserver(() => { if (!admBusy && !admT) admT = requestAnimationFrame(() => { admT = null; admScan(); }); }).observe(document.body, { childList: true, subtree: true, characterData: true });
let toastT;
function toast(msg, big) { const t = $('#toast'); t.textContent = msg; t.className = 'toast' + (big ? ' big' : ''); t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), big ? 2600 : 3600); }
const nick = () => ($('#nick').value || '').trim();
const nameOf = id => (room && room.players.find(p => p.id === id) || {}).name || 'Jemand';
const isHost = () => room && room.host === room.me;
function patch(el, html, k) { if (el.dataset.k !== k) { el.innerHTML = html; el.dataset.k = k; return true; } return false; }
setInterval(() => {
  if (deadline == null) return;
  const s = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  document.querySelectorAll('[data-cd]').forEach(e => (e.textContent = s));
}, 200);

/* ---------- Hub ---------- */
function renderTiles() {
  if (window.HubUI) { HubUI.renderTiles(); return; }
  $('#tiles').innerHTML = `<div class="tile wide solo-tile"><div class="art"><span class="rl-art"></span></div><div style="display:flex;flex-direction:column;gap:4px;min-width:0"><b>Ritterlauf <span class="pill">Solo</span></b><span class="sub">Deine Heldengruppe kämpft sich von allein durch Gegnerwellen. Sechs Klassen, Fertigkeitenbäume, Runen, Wiedergeburt und Aufstieg – und eine Bestenliste mit deinen Freunden.</span></div>
      <button class="btn small" data-solo="1">Spielen</button></div>
    <div class="tile wide solo-tile ww-tile"><div class="art"><span class="ww-art"></span></div><div style="display:flex;flex-direction:column;gap:4px;min-width:0"><b>Würfelwelt <span class="pill">Solo</span></b><span class="sub">Eine unendliche Welt aus Würfeln: Wälder, Wüsten, Schneeberge und Höhlen. Abbauen, bauen, entdecken – im Kreativ- oder Überlebensmodus.</span></div>
      <button class="btn small" data-welt="1">Spielen</button></div>
    <div class="tile wide solo-tile is-tile"><div class="art"><span class="is-art"></span></div><div style="display:flex;flex-direction:column;gap:4px;min-width:0"><b>Inselreich <span class="pill">Prototyp</span></b><span class="sub">Eine offene Pixelwelt aus Inseln für alle zusammen. Laufe über die Inseln, steig ins Boot und segle mit dem Wind zu neuen Ufern.</span></div>
      <button class="btn small" data-insel="1">Spielen</button></div>
    <div class="tile wide solo-tile dg-tile"><div class="art"><span class="dg-art"></span></div><div style="display:flex;flex-direction:column;gap:4px;min-width:0"><b>Dungeon <span class="pill">v0.1 Test</span></b><span class="sub">Pixel-Dungeon-Crawler: Helden, Artefakte, Bosse und antike Prüfungen. Testversion – die Spielstände werden später zurückgesetzt. Sie ist dafür da, Feedback und Verbesserungsvorschläge zu sammeln (unter „Ideen &amp; Vorschläge“).</span></div>
      <button class="btn small" data-dungeon="1">Spielen</button></div>
    <div class="tile wide solo-tile cz-tile"><div class="art"><span class="cz-art"></span></div><div style="display:flex;flex-direction:column;gap:4px;min-width:0"><b>Casino Aurum <span class="pill">Spielgeld</span></b><span class="sub">Blackjack, Roulette, Texas Hold'em, Pferderennen, Spielautomat und Glücksrad – allein gegen Bots oder am Tisch mit Freunden. Nur Spieljetons, kein echtes Geld.</span></div>
      <button class="btn small" data-casino="1">Spielen</button></div>
    <div class="tile wide solo-tile wd-tile"><div class="art"><span class="wd-art">🟩</span></div><div style="display:flex;flex-direction:column;gap:4px;min-width:0"><b>Wörtle <span class="pill">Täglich</span></b><span class="sub">Jeden Tag ein neues deutsches Wort mit 5 Buchstaben – 6 Versuche. Mit Rangliste des Tages und Serien.</span></div>
      <button class="btn small" data-wd-open="1">Spielen</button></div>
    <div class="tile wide vz-tile"><div class="art"><span class="vz-art">💡</span></div><div style="display:flex;flex-direction:column;gap:4px;min-width:0"><b>Ideen &amp; Vorschläge <span class="pill">Neu</span></b><span class="sub">Du hast eine Idee, wie ein Spiel besser wird? Schlag sie vor oder stimm über die Ideen der anderen ab. Updates kommen mittwochs, freitags und sonntags.</span></div>
      <button class="btn small" data-vz-open="1">Ideen ansehen</button></div>` + GAMES.map(g => g.key === 'party'
    ? `<div class="tile wide"><div class="art">${g.art}</div><div style="display:flex;flex-direction:column;gap:4px;min-width:0"><b>${esc(g.title)}</b><span class="sub">${esc(g.sub)}</span></div>
      <button class="btn small" data-create="${g.key}">Party starten</button></div>`
    : `<div class="tile"><div class="art">${g.art}</div><b>${esc(g.title)}</b><span class="sub">${esc(g.sub)}</span>
      <button class="btn small" data-create="${g.key}">Neue Runde</button></div>`).join('');
}
function renderRooms() {
  const el = $('#rooms');
  if (!rooms.length) { el.innerHTML = '<div class="empty">Gerade ist keine Runde offen. Starte oben ein Spiel – deine Freunde sehen es dann sofort hier.</div>'; return; }
  el.innerHTML = rooms.map(r => {
    const g = gameOf(r.game);
    const pill = r.status === 'lobby' ? '<span class="pill wait">Wartet</span>' : r.status === 'playing' ? '<span class="pill play">Läuft</span>' : '<span class="pill end">Beendet</span>';
    const mine = r.id === roomId;
    return `<div class="roomrow"><div style="min-width:0"><div class="name">${esc(r.name)}</div>
      <div class="meta"><span class="chip">${esc(g.title)}</span>${pill}${r.players.map(p => `<span class="chip">${hbHTML(p.name, p.hb, p.adm)}${p.host ? ' ★' : ''}</span>`).join('')}</div></div>
      <button class="btn small" data-join="${r.id}" ${r.full && !mine ? 'disabled' : ''}>${mine ? 'Zurück zur Runde' : r.full ? 'Voll' : r.status === 'lobby' ? 'Beitreten' : 'Einsteigen'}</button></div>`;
  }).join('');
}
function needNick() {
  const n = nick();
  if (!n) { toast('Gib zuerst deinen Namen ein.'); $('#nick').focus(); return false; }
  store.set('fsg.nick', n); send({ t: 'name', name: n }); return true;
}
// Casino wird erst geladen, wenn es jemand braucht
const CZ_V = 65; // bei jeder Casino-Änderung erhöhen, damit Geräte die neue Datei laden
function loadCasino(cb) {
  if (window.Casino) { cb(); return; }
  if (loadCasino.busy) { loadCasino.q.push(cb); return; }
  loadCasino.busy = true; loadCasino.q = [cb];
  const sc = document.createElement('script'); sc.src = 'casino_ui.js?v=' + CZ_V;
  sc.onload = () => { loadCasino.busy = false; loadCasino.q.forEach(f => f()); };
  sc.onerror = () => { loadCasino.busy = false; toast('Das Casino konnte nicht geladen werden.'); sc.remove(); };
  document.body.appendChild(sc);
}
// Inselreich wird erst geladen, wenn jemand es startet
function openInsel(btn) {
  if (window.Insel) { Insel.open(nick()); return; }
  if (openInsel.busy) return;
  openInsel.busy = true; if (btn) { btn.disabled = true; btn.textContent = 'Lädt …'; }
  const done = () => { openInsel.busy = false; if (btn) { btn.disabled = false; btn.textContent = 'Spielen'; } };
  const sc = document.createElement('script'); sc.src = 'insel.js';
  sc.onload = () => { done(); if (window.Insel) Insel.open(nick()); };
  sc.onerror = () => { done(); toast('Inselreich konnte nicht geladen werden.'); sc.remove(); };
  document.head.appendChild(sc);
}
// Ritterlauf wird erst geladen, wenn jemand ihn startet (spart Datenvolumen: der Code ist über 1 MB groß)
function openRitter(btn) {
  if (window.Ritter) { Ritter.open(); return; }
  if (openRitter.busy) return;
  openRitter.busy = true; const t0 = btn ? btn.textContent : ''; if (btn) { btn.disabled = true; btn.textContent = 'Lädt …'; }
  const done = () => { openRitter.busy = false; if (btn) { btn.disabled = false; btn.textContent = t0; } };
  const sc = document.createElement('script'); sc.src = 'ritter.js';
  sc.onload = () => { done(); if (window.Ritter) Ritter.open(); };
  sc.onerror = () => { done(); toast('Ritterlauf konnte nicht geladen werden.'); sc.remove(); };
  document.head.appendChild(sc);
}
/* ---------- Ein Konto für alle Spiele (Name + Passwort, gespeichert auf dem Server) ---------- */
const AK = 'fsg.konto';
let konto = null, kontoForm = false, kontoMsg = '';
try { konto = JSON.parse(store.get(AK) || 'null'); } catch {}
if (!konto || !konto.token) { konto = null; // schon im Ritterlauf oder Inselreich angemeldet? Dann gilt das Konto jetzt überall
  for (const k of ['fsg.ritter.konto', 'insel.konto']) { try { const a = JSON.parse(store.get(k) || 'null'); if (a && a.name && a.token) { konto = { name: a.name, token: a.token }; store.set(AK, JSON.stringify(konto)); break; } } catch {} }
}
// Kosmetik aus dem Casino-Shop für Hub-Spiele (Schachbrett, Schachfiguren, Vier gewinnt) – gilt nur auf dem eigenen Bildschirm
window.fsgLook = eq => { const H = document.documentElement, L = {}; for (const k of ['chb', 'chp', 'c4', 'kdf', 'kdr']) { const v = (eq && eq[k]) || ''; L[k] = v; if (v && !v.endsWith('_std')) H.dataset[k] = v; else delete H.dataset[k]; } try { store.set('fsg.look', JSON.stringify(L)); } catch {} };
try { window.fsgLook(JSON.parse(store.get('fsg.look') || '{}')); } catch {}
function lookLoad() { if (konto) kontoApi('cz_look', { name: konto.name, token: konto.token }).then(r => { if (r && r.eq) window.fsgLook(r.eq); }); }
setTimeout(lookLoad, 1500);
async function kontoApi(action, body) {
  try { const r = await fetch('/api/' + action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (j.ban) showBan(j.error, j.ban.until, j.ban.why); return r.ok ? j : { ...j, error: j.error || 'Der Server antwortet gerade nicht.' }; }
  catch { return { error: 'Keine Verbindung zum Server.' }; }
}
function renderAcct() {
  const el = $('#acct'); if (!el) return;
  if (konto) { el.innerHTML = `<div class="acct-on"><span>👤 Angemeldet als <b>${admHTML(konto.name, FSG_ADMINS.some(n => n.toLowerCase() === konto.name.toLowerCase()))}</b><small>Ein Konto für alle Spiele – dein Fortschritt im Ritterlauf und im Inselreich wird online gesichert.</small></span><span class="acct-btns"><button class="btn small ghost" data-hxprof>👤 Profil</button><button class="btn small ghost" data-acct="out">Abmelden</button></span></div>`; return; }
  if (!kontoForm) { el.innerHTML = `<button class="btn small ghost acct-open" data-acct="open">👤 Anmelden oder Konto anlegen</button><small class="acct-hint">Ein Konto für alle Spiele: Spielstände auf jedem Gerät weiterspielen.</small>${kontoMsg ? `<small class="acct-msg">${esc(kontoMsg)}</small>` : ''}`; return; }
  el.innerHTML = `<form class="acct-form" id="acctForm" autocomplete="on"><b>👤 Konto für alle Spiele</b>
    <input name="n" maxlength="20" placeholder="Kontoname" autocomplete="username"><input name="p" type="password" maxlength="60" placeholder="Passwort (mind. 4 Zeichen)" autocomplete="current-password">
    <div class="acct-row"><button class="btn small" type="submit">Anmelden</button><button class="btn small ghost" type="button" data-acct="new">Neu anlegen</button><button class="btn small ghost" type="button" data-acct="x">✕</button></div>${kontoMsg ? `<small class="acct-msg">${esc(kontoMsg)}</small>` : ''}</form>`;
  const f = $('#acctForm'); f.onsubmit = e => { e.preventDefault(); kontoLogin(false); }; setTimeout(() => f.n.focus(), 30);
}
async function kontoLogin(create) {
  const f = $('#acctForm'); if (!f) return; const n = f.n.value.trim(), pw = f.p.value;
  if (!n || !pw) { kontoMsg = 'Gib Kontoname und Passwort ein.'; renderAcct(); return; }
  f.querySelectorAll('button').forEach(b => (b.disabled = true));
  const r = await kontoApi(create ? 'create' : 'login', create ? { name: n, pass: pw, data: {} } : { name: n, pass: pw });
  if (r.error) { kontoMsg = r.error; renderAcct(); const g = $('#acctForm'); if (g) g.n.value = n; return; }
  konto = { name: r.name, token: r.token }; store.set(AK, JSON.stringify(konto)); kontoForm = false; kontoMsg = ''; lookLoad();
  if (!nick()) { $('#nick').value = r.name.slice(0, 16); $('#nick').dispatchEvent(new Event('change')); }
  toast(create ? `Konto ${r.name} angelegt – es gilt für alle Spiele` : r.pwNew ? `Willkommen, ${r.name}! Dein neues Passwort ist gespeichert.` : `Willkommen, ${r.name}!`); renderAcct(); send({ t: 'konto', name: konto.name, token: konto.token }); window.dispatchEvent(new Event('fsg-konto'));
}
function kontoLogout() {
  konto = null; window.fsgLook({}); store.set(AK, null); store.set('fsg.ritter.konto', null); store.set('insel.konto', JSON.stringify({ out: 1 }));
  kontoMsg = 'Abgemeldet. Deine Spielstände bleiben auf diesem Gerät.'; renderAcct(); send({ t: 'konto' }); window.dispatchEvent(new Event('fsg-konto'));
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-acct]'); if (!b) return; const a = b.dataset.acct;
  if (a === 'open') { kontoForm = true; kontoMsg = ''; renderAcct(); } else if (a === 'x') { kontoForm = false; kontoMsg = ''; renderAcct(); }
  else if (a === 'new') kontoLogin(true); else if (a === 'out') kontoLogout();
});
// Wenn ein Spiel sich an- oder abmeldet, Anzeige im Hub nachziehen
window.addEventListener('fsg-konto', () => { try { konto = JSON.parse(store.get(AK) || 'null'); } catch { konto = null; } renderAcct(); });
// Würfelwelt wird erst geladen, wenn jemand sie startet (spart Datenvolumen)
function openWelt(btn, then) {
  const go = () => { if (!window.Welt) return; if (then) then(); else window.Welt.open(); };
  if (window.Welt) { go(); return; }
  if (openWelt.busy) { openWelt.q.push(go); return; } // schon am Laden: nicht doppelt einbinden
  openWelt.busy = true; openWelt.q = [go];
  if (btn) { btn.disabled = true; btn.textContent = 'Lädt …'; }
  const sc = document.createElement('script'); sc.src = 'welt.js';
  sc.onload = () => { openWelt.busy = false; if (btn) { btn.disabled = false; btn.textContent = 'Spielen'; } const q = openWelt.q; openWelt.q = []; q.forEach(f => f()); };
  sc.onerror = () => { openWelt.busy = false; openWelt.q = []; if (btn) { btn.disabled = false; btn.textContent = 'Spielen'; } toast('Würfelwelt konnte nicht geladen werden.'); sc.remove(); };
  document.body.appendChild(sc);
}
/* ---------- Freunde-Menü (freunde.js) ---------- */
// Wo bin ich gerade? (für den Online-Status bei Freunden)
function hubWhere() {
  if (room) return room.game === 'casino' ? 'Casino' : (GAMES.find(g => g.key === room.game) || {}).title || 'Game Hub';
  if (window.Ritter && Ritter.isOpen()) return 'Ritterlauf'; if (window.Insel && Insel.isOpen()) return 'Inselreich';
  if (window.Welt && Welt.isOpen()) return 'Würfelwelt'; if (window.Wortle && Wortle.isOpen()) return 'Wörtle'; if (window.Casino && Casino.isLobby && Casino.isLobby()) return 'Casino';
  return 'Game Hub';
}
// Einladung angenommen: Runde beitreten oder das Spiel öffnen
function acceptInvite(inv) {
  if (!nick() && konto) $('#nick').value = konto.name.slice(0, 16);
  if (inv.room) { send({ t: 'join', room: inv.room }); return; }
  const g = inv.game;
  if (g === 'Dungeon') location.href = '/dungeon.html#koop=' + encodeURIComponent(inv.from); // Koop: im Run des Einladenden mitspielen
  else if (g === 'Inselreich') { if (needNick()) openInsel(null); }
  else if (g === 'Würfelwelt') openWelt(null);
  else if (g === 'Ritterlauf') openRitter(null);
  else if (g === 'Casino') loadCasino(() => Casino.openLobby());
}
if (window.Freunde) {
  Freunde.init({ send, where: 'Game Hub', pos: 'tr', onAccept: acceptInvite,
    games: () => [...(room ? [{ label: '➜ In meine Runde', game: hubWhere(), room: room.id }] : []), 'Dungeon', 'Inselreich', 'Würfelwelt', 'Ritterlauf', 'Casino'] });
  setInterval(() => { const w = hubWhere(); Freunde.setWhere(w); Freunde.setHidden(w !== 'Game Hub'); }, 1000);
  window.addEventListener('fsg-konto', () => { Freunde.refresh(); setTimeout(() => send({ t: 'where', g: hubWhere() }), 300); });
}
$('#tiles').addEventListener('click', e => { if (e.target.closest('[data-dungeon]')) { location.href = '/dungeon.html'; return; } const so = e.target.closest('[data-solo]'); if (so) { openRitter(so); return; } const ww = e.target.closest('[data-welt]'); if (ww) { openWelt(ww); return; } if (e.target.closest('[data-casino]')) { loadCasino(() => Casino.openLobby()); return; } const isl = e.target.closest('[data-insel]'); if (isl) { if (needNick()) openInsel(isl); return; } const b = e.target.closest('[data-create]'); if (b && needNick()) send({ t: 'create', game: b.dataset.create }); });
$('#codejoin').addEventListener('submit', e => { e.preventDefault(); const c = $('#joincode').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 4) { toast('Gib den Code der Lobby ein.'); return; } if (needNick()) { send({ t: 'join', code: c }); $('#joincode').value = ''; } });
$('#rooms').addEventListener('click', e => { const b = e.target.closest('[data-join]'); if (b && needNick()) send({ t: 'join', room: b.dataset.join }); });
$('#nick').addEventListener('change', () => { const n = nick(); if (n) { store.set('fsg.nick', n); send({ t: 'name', name: n }); } });

/* ---------- Raum ---------- */
function render() {
  if (!room || room.game !== 'party') endMini();
  if (window.Ritter && Ritter.isOpen()) { if (!room) return; Ritter.close(); }
  $('#hub').hidden = !!room; $('#room').hidden = !room;
  if (!room) { $('#picker').hidden = true; renderRooms(); renderChat(); return; }
  renderRoom(); renderChat();
}
/* ---------- Raum-Chat (Spieler-Idee) ---------- */
// Für alle Runden-Spiele ohne eigenen Chat. Würfelwelt und Montagsmaler haben schon einen.
const NOCHAT = ['welt', 'maler'];
const RC = { id: null, list: [], open: false, seen: 0 };
function rcOnMsg(m) {
  if (!room || m.id !== room.id || !Array.isArray(m.list)) return;
  if (m.full || RC.id !== m.id) { RC.id = m.id; RC.list = m.list.slice(); RC.seen = RC.open ? RC.list.length : Math.min(RC.seen, RC.list.length); }
  else { RC.list.push(...m.list); if (m.list.every(x => x.id === pid)) RC.seen = RC.list.length; }
  if (RC.list.length > 40) { RC.seen = Math.max(0, RC.seen - (RC.list.length - 40)); RC.list = RC.list.slice(-40); }
  renderChat();
}
function renderChat() {
  let el = $('#rchat');
  const show = !!room && !NOCHAT.includes(room.game);
  if (!show) { if (el) el.hidden = true; return; }
  if (RC.id !== room.id) { RC.id = room.id; RC.list = []; RC.seen = 0; RC.open = false; }
  if (!el) {
    el = document.createElement('div'); el.id = 'rchat'; document.body.appendChild(el);
    el.innerHTML = `<button class="rc-btn" data-rc="toggle" aria-label="Chat">💬<span class="rc-badge" hidden></span></button>
      <div class="rc-panel" hidden><div class="rc-head"><b>Chat der Runde</b><button class="btn ghost small" data-rc="toggle" aria-label="Chat schließen">✕</button></div>
      <div class="rc-list"></div><form class="rc-form"><input maxlength="200" placeholder="Nachricht schreiben …" autocomplete="off" enterkeyhint="send"><button class="btn small">Senden</button></form></div>`;
    el.addEventListener('click', e => { if (e.target.closest('[data-rc="toggle"]')) { RC.open = !RC.open; renderChat(); if (RC.open) el.querySelector('input').focus(); } });
    el.addEventListener('keydown', e => e.stopPropagation()); // Tippen soll nicht das Spiel steuern
    el.addEventListener('keyup', e => e.stopPropagation());
    el.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const i = el.querySelector('input'), t = i.value.trim(); if (!t) return; send({ t: 'chat', m: t.slice(0, 200) }); i.value = ''; });
  }
  el.hidden = false;
  const panel = el.querySelector('.rc-panel'), badge = el.querySelector('.rc-badge');
  panel.hidden = !RC.open; el.querySelector('.rc-btn').hidden = RC.open;
  if (RC.open) RC.seen = RC.list.length;
  const unread = RC.list.length - RC.seen; badge.hidden = unread <= 0; badge.textContent = unread > 9 ? '9+' : unread;
  if (RC.open) {
    const box = el.querySelector('.rc-list'), atEnd = box.scrollTop + box.clientHeight >= box.scrollHeight - 8;
    const html = RC.list.map(x => `<p class="${x.id === pid ? 'me' : ''}"><b>${admHTML(x.n, x.adm)}</b> ${esc(x.m)}</p>`).join('') || '<p class="note">Noch keine Nachrichten. Schreib etwas!</p>';
    if (box.dataset.h !== html) { box.innerHTML = html; box.dataset.h = html; if (atEnd || !box.dataset.s) { box.scrollTop = box.scrollHeight; box.dataset.s = 1; } }
  }
}
function renderRoom() {
  const r = room, el = $('#room'), g = gameOf(r.game);
  if (!el.querySelector('#rtop')) el.innerHTML = '<div id="rtop"></div><div id="stage" class="center"></div>';
  $('#rtop').innerHTML = `<div class="topbar"><button class="btn ghost small" data-room="hub">‹ Spiele</button>
    <div class="title"><b>${esc(r.name)}</b><small>${esc(g.title)}</small></div>
    <button class="btn ghost small" data-room="leave">Verlassen</button></div>`;
  const st = $('#stage');
  if (r.status === 'lobby' || !r.view) { setMode(st, 'lobby'); st.innerHTML = lobbyHTML(); if (r.game === 'maedn' && window.MatheWuerfel) window.MatheWuerfel.lobby(); return; }
  if (r.game === 'uno') renderUno(st, r.view);
  else if (r.game === 'schach') renderChess(st, r.view);
  else if (r.game === 'vier') renderVier(st, r.view);
  else if (r.game === 'maedn') renderMaedn(st, r.view);
  else if (r.game === 'siedler') { if (window.Siedler) Siedler.render(st, r.view); }
  else if (r.game === 'party') renderParty(st, r.view);
  else if (r.game === 'welt') { if (window.Welt) Welt.onRoom(r); else openWelt(null, () => { if (room && room.game === 'welt') Welt.onRoom(room); }); }
  else if (r.game === 'casino') { if (window.Casino) { Casino.closeLobby(); Casino.render(st, r.view); } else loadCasino(() => { if (room && room.game === 'casino') renderRoom(); }); }
  else if (window.Spiele2 && Spiele2[r.game]) Spiele2[r.game](st, r.view);
}
function setMode(st, mode) { if (st.dataset.mode !== mode) { st.dataset.mode = mode; st.innerHTML = ''; } }
function lobbyHTML() {
  const r = room, n = r.players.length, need = r.min;
  const canPriv = r.game !== 'casino' && r.game !== 'welt';
  return `<h2>Warten auf Mitspieler</h2>
    <div class="seats">${r.players.map(p => `<span class="chip ${p.online ? '' : 'off'}">${hbHTML(p.name, p.hb, p.adm)}${p.id === r.host ? ' ★' : ''}${p.id === r.me ? ' (du)' : ''}${isHost() && p.id !== r.me ? `<button class="kick" data-kick="${esc(p.id)}" title="${esc(p.name)} aus der Lobby entfernen" aria-label="Entfernen">✕</button>` : ''}</span>`).join('')}</div>
    ${r.priv && r.code ? `<p class="note">🔒 Private Lobby – nur mit Code oder Einladung. Code:</p><div class="shareurl lobbycode">${esc(r.code)}</div>
    <p class="note">Freunde tippen im Hub bei „Offene Runden“ auf <b>Mit Code beitreten</b> und geben den Code ein – oder du lädst sie über 👥 ein.${r.seats < 12 ? ` Es spielen bis zu ${r.seats}, alle weiteren schauen zu.` : ''}</p>`
    : `<p class="note">Freunde öffnen</p><div class="shareurl">${esc(location.host)}</div>
    <p class="note">und tippen bei „${esc(r.name)}“ auf Beitreten.${r.seats < 12 ? ` Es spielen bis zu ${r.seats}, alle weiteren schauen zu.` : ''}</p>`}
    ${isHost() && canPriv ? `<div class="row" style="justify-content:center;margin-bottom:6px"><button class="btn ghost small" data-priv="${r.priv ? 0 : 1}">${r.priv ? '🌐 Öffentlich machen' : '🔒 Privat machen (mit Code)'}</button></div>` : ''}
    ${isHost() ? `<div class="row" style="justify-content:center"><button class="btn" data-room="start" ${n < need ? 'disabled' : ''}>${n < need ? `Noch ${need - n} Spieler nötig` : 'Spiel starten'}</button>
      <button class="btn ghost" data-room="close">Runde auflösen</button></div>`
      : `<p class="status">${esc(nameOf(r.host))} startet das Spiel.</p>`}
    ${r.game === 'schach' ? chessSoloHTML() : ''}${window.LobbyExtra && LobbyExtra[r.game] ? LobbyExtra[r.game]() : ''}`;
}
// Schach allein: gegen den Bot (5 Stufen) oder das Rätsel des Tages
const CH_LV = ['Anfänger', 'Leicht', 'Mittel', 'Schwer', 'Meister'];
const chPuzDay = () => Math.floor((Date.now() + 3600e3) / 864e5);
function chessSoloHTML(lv) {
  if (!isHost()) return '';
  const solved = store.get('fsg.schach.puz') === String(chPuzDay());
  return `<div class="ch-solo"><p class="note" style="margin:14px 0 6px">Gegen den Schachbot spielen:</p>
    <div class="row" style="justify-content:center;flex-wrap:wrap;gap:6px">${CH_LV.map((n, i) => `<button class="btn ${lv === i + 1 ? '' : 'ghost'} small" data-chbot="${i + 1}">${n}</button>`).join('')}</div>${window.SchachUI && SchachUI.coachToggle ? SchachUI.coachToggle() : ''}
    <div class="row" style="justify-content:center;margin-top:10px"><button class="btn ghost small" data-chpuz="1">🧩 Rätsel des Tages${solved ? ' ✓ gelöst' : ''}</button></div></div>`;
}
function againHTML(label) {
  return isHost() ? `<button class="btn" data-room="start" ${room.players.length < room.min ? 'disabled' : ''}>${label}</button>`
    : `<p class="note">${esc(nameOf(room.host))} kann eine neue Runde starten.</p>`;
}
$('#room').addEventListener('click', e => {
  const kb = e.target.closest('[data-kick]'); if (kb && isHost()) { const p = room.players.find(x => x.id === kb.dataset.kick); if (p && confirm(`${p.name} aus der Lobby entfernen?`)) send({ t: 'kick', id: p.id }); return; }
  const pv = e.target.closest('[data-priv]'); if (pv && isHost()) { send({ t: 'priv', on: pv.dataset.priv === '1' }); return; }
  const b = e.target.closest('[data-room]');
  if (!b || b.disabled) return;
  const a = b.dataset.room;
  if (a === 'hub') send({ t: 'hub' });
  else if (a === 'leave') send({ t: 'leave' });
  else if (a === 'close') send({ t: 'close' });
  else if (a === 'start') send({ t: 'start', ...(window.LobbyOpt && LobbyOpt[room.game] ? LobbyOpt[room.game]() : {}) });
});
$('#room').addEventListener('click', e => {
  const b = e.target.closest('[data-chbot],[data-chpuz]'); if (!b || b.disabled || !isHost()) return;
  if (b.dataset.chbot) send({ t: 'start', bot: Number(b.dataset.chbot), tc: chTC() }); else send({ t: 'start', puz: 1 });
});
// Schach: Bedenkzeit wählen und Elo-Rangliste (Spieler-Idee v63)
const CH_TC = [['none', 'Ohne Uhr'], ['bullet', 'Bullet 1 min'], ['blitz', 'Blitz 3+2'], ['rapid', 'Rapid 10+5'], ['turnier', 'Turnier 30+10']];
const chTC = () => { const t = store.get('fsg.schach.tc'); return CH_TC.some(x => x[0] === t) ? t : 'none'; };
let chTop = null, chTopAt = 0;
function chTopLoad() {
  if (Date.now() - chTopAt < 20000) return; chTopAt = Date.now();
  let k = null; try { k = JSON.parse(store.get('fsg.konto') || 'null'); } catch {}
  fetch('/api/chess_top', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(k && k.name ? { name: k.name, token: k.token } : {}) })
    .then(r => r.json()).then(d => { if (d && d.list) { chTop = d; if (room && room.game === 'schach' && room.status !== 'playing') renderRoom(); } }).catch(() => {});
}
function chessLobbyHTML() {
  chTopLoad();
  const tc = chTC(), T = chTop;
  const pick = isHost() ? `<div class="ch-solo"><p class="note" style="margin:14px 0 6px">⏱ Bedenkzeit:</p><div class="row" style="justify-content:center;flex-wrap:wrap;gap:6px">${CH_TC.map(([k, n]) => `<button class="btn ${k === tc ? '' : 'ghost'} small" data-chtc="${k}">${n}</button>`).join('')}</div></div>` : '';
  const me = T && T.me ? `<p class="note">Deine Elo: <b>${T.me.r}</b> · ${T.me.sn} Partien diese Saison · Bestwert ${T.me.peak}${T.me.hist && T.me.hist.length ? ` · Letzte Saison: Platz ${T.me.hist[T.me.hist.length - 1].rank} (${esc(T.me.hist[T.me.hist.length - 1].name)}, ${T.me.hist[T.me.hist.length - 1].r})` : ''}</p>` : '';
  const list = T ? `<details class="ch-elo" style="margin-top:12px"><summary><b>🏆 Elo-Rangliste · Saison ${esc(T.seasonName)}</b></summary>${T.list.length ? `<ol style="text-align:left;margin:8px auto;max-width:320px">${T.list.map(x => `<li>${esc(x.name)} – <b>${x.r}</b> <small class="note">(${x.n} Partien)</small></li>`).join('')}</ol>` : '<p class="note">Diese Saison wurde noch keine Partie gewertet.</p>'}
    <p class="note">Gewertet werden Partien zwischen zwei angemeldeten Spielern (ab 10 Halbzügen). Jeden Monat beginnt eine neue Saison: Deine Wertung startet dann zur Hälfte Richtung 1200 zurückgesetzt, deine Platzierung wird gespeichert.</p>${me}</details>` : '';
  return pick + list;
}
window.LobbyExtra = Object.assign(window.LobbyExtra || {}, { schach: chessLobbyHTML });
window.LobbyOpt = Object.assign(window.LobbyOpt || {}, { schach: () => ({ tc: chTC() }) });
$('#room').addEventListener('click', e => {
  const b = e.target.closest('[data-chtc]'); if (!b || !isHost()) return;
  store.set('fsg.schach.tc', b.dataset.chtc); renderRoom();
});
// Schachuhr: läuft lokal weiter, bis der Server den nächsten Stand schickt
const chClk = { v: null, at: 0 };
const chFmt = ms => { ms = Math.max(0, ms); const s = Math.ceil(ms / 1000); return ms < 20000 ? (ms / 1000).toFixed(1).replace('.', ',') : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function chClkTick() {
  const c = chClk.v; if (!c) return;
  for (const col of ['w', 'b']) { const el = document.querySelector(`[data-chclk="${col}"]`); if (!el) continue; const ms = c[col] - (c.run === col ? Date.now() - chClk.at : 0); el.textContent = chFmt(ms); el.classList.toggle('low', ms < 20000); el.classList.toggle('run', c.run === col); }
}
setInterval(chClkTick, 100);

/* ---------- Letzte Karte ---------- */
const COLORNAME = { r: 'Rot', y: 'Gelb', g: 'Grün', b: 'Blau' };
const COLORVAR = { r: 'var(--cr)', y: 'var(--cy)', g: 'var(--cg)', b: 'var(--cb)' };
const SYM = { S: 'Ø', R: '⇆', D: '+2', W: '', F: '+4' };
function cardHTML(c, attrs = '', extra = '') {
  const col = c[0], v = c[1];
  if (col === 'w') return `<button class="card c-w ${extra}" ${attrs} aria-label="${v === 'F' ? 'Plus vier' : 'Farbwechsel'}"><span class="wheel"></span><span class="big">${SYM[v]}</span></button>`;
  const s = SYM[v] ?? v;
  return `<button class="card c-${col} ${extra}" ${attrs} aria-label="${COLORNAME[col]} ${s}"><span class="cn tl">${s}</span><span class="big">${s}</span><span class="cn br">${s}</span></button>`;
}
function renderUno(st, v) {
  setMode(st, 'uno');
  const me = room.me, seatedMe = v.seated.findIndex(x => x.id === me);
  const others = seatedMe >= 0 ? [...v.seated.slice(seatedMe + 1), ...v.seated.slice(0, seatedMe)] : v.seated;
  const playing = room.status === 'playing', myTurn = playing && v.turn === me;
  if (v.flash && (ui.flashSeen[room.id] ?? 0) < v.flash.at) {
    if (ui.flashSeen[room.id] !== undefined) toast(v.flash.id === me ? 'Letzte Karte!' : `${nameOf(v.flash.id)}: Letzte Karte!`, true);
    ui.flashSeen[room.id] = v.flash.at;
  } else if (ui.flashSeen[room.id] === undefined) ui.flashSeen[room.id] = v.flash ? v.flash.at : 0;
  let status;
  if (room.status === 'ended') status = v.winner ? (v.winner === me ? 'Du hast gewonnen!' : `${esc(nameOf(v.winner))} gewinnt!`) : 'Runde beendet';
  else if (myTurn) status = v.drew ? 'Gezogene Karte legen oder behalten' : 'Du bist dran';
  else status = `${esc(nameOf(v.turn))} ist dran`;
  const hand = v.hand.map(c => {
    const ok = v.playable.includes(c);
    return cardHTML(c, `data-uno="play" data-card="${c}" ${ok ? '' : 'disabled'}`, ok ? 'ok' : myTurn ? 'dim' : '');
  }).join('');
  st.innerHTML = `
    <div class="opps">${others.map(p => `<div class="opp ${playing && p.id === v.turn ? 'turn' : ''}"><div class="nm">${esc(nameOf(p.id))}</div><div class="cnt ${p.count === 1 ? 'last' : ''}">${p.count}</div></div>`).join('')}</div>
    <div class="piles">
      <div><button class="cardback ${myTurn && !v.drew ? 'can' : ''}" data-uno="draw" aria-label="Karte ziehen" ${myTurn && !v.drew ? '' : 'disabled'}><span>UNO</span></button><div class="pilecount">${v.deck} im Stapel</div></div>
      <div class="discard" style="--cur:${COLORVAR[v.color]}">${cardHTML(v.top, 'tabindex="-1" disabled')}<span class="ring"></span></div>
    </div>
    <div class="dir">${v.dir > 0 ? '↻ im Uhrzeigersinn' : '↺ gegen den Uhrzeigersinn'} · ${COLORNAME[v.color]}</div>
    <p class="status ${myTurn ? 'mine' : ''}">${status}</p>
    <p class="log">${esc(v.log)}</p>
    ${room.status === 'ended' ? againHTML('Neue Runde') : ''}
    ${isHost() && playing && !myTurn ? `<button class="btn ghost small" data-uno="skip">${esc(nameOf(v.turn))} überspringen</button>` : ''}
    <div class="handwrap" style="width:calc(100% + 32px)">
      <div class="bar"><b>${seatedMe >= 0 ? `Deine Hand · ${v.hand.length}` : 'Du schaust zu – alle Plätze sind besetzt.'}</b>
      ${myTurn && v.drew ? '<button class="btn small" data-uno="pass">Behalten &amp; weiter</button>' : ''}</div>
      <div class="hand">${hand}</div>
    </div>`;
}
let pendingWild = null;
function openColorPicker(card) {
  pendingWild = card;
  const p = $('#picker');
  p.innerHTML = `<div class="sheet" role="dialog" aria-label="Farbe wählen"><h2>Welche Farbe?</h2><div class="swatches">
    ${Object.keys(COLORNAME).map(c => `<button data-color="${c}" style="background:${COLORVAR[c]}">${COLORNAME[c]}</button>`).join('')}</div>
    <button class="btn ghost small" data-color="">Abbrechen</button></div>`;
  p.hidden = false;
}
$('#picker').addEventListener('click', e => {
  const b = e.target.closest('[data-color],[data-promo]');
  if (!b && e.target.id !== 'picker') return;
  $('#picker').hidden = true;
  if (b && b.dataset.color && pendingWild) act({ type: 'play', card: pendingWild, color: b.dataset.color });
  if (b && b.dataset.promo && ui.promo) act({ type: 'move', f: ui.promo[0], t: ui.promo[1], promo: b.dataset.promo });
  pendingWild = null; ui.promo = null;
});

/* ---------- Schach ---------- */
const GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
const glyph = p => `<span class="pc ${p[0] === 'w' ? 'pw' : 'pb'}">${GLYPH[p[1]]}&#xFE0E;</span>`;
function renderChess(st, v) {
  setMode(st, 'schach');
  const lastKey = JSON.stringify(v.last) + v.turn;
  const myTurn = room.status === 'playing' && v.mine === v.turn;
  if (ui.selKey !== lastKey) { // Zugwechsel: Auswahl behalten, wenn die eigene Figur noch dasteht; Vorauszug ausführen
    ui.selKey = lastKey; ui.resign = false; ui.arrows = []; ui.arrowFrom = null; // Pfeile verschwinden nach jedem Zug
    if (ui.sel != null && !(v.board[ui.sel] && v.board[ui.sel][0] === v.mine)) ui.sel = null;
    if (ui.pre && myTurn) {
      const p = ui.pre, mv = v.moves.find(m => m[0] === p[0] && m[1] === p[1]); ui.pre = null;
      if (mv) { ui.sel = null; act({ type: 'move', f: mv[0], t: mv[1], ...(mv[2] ? { promo: 'Q' } : {}) }); }
      else toast('Vorauszug war nicht möglich – er wurde gelöscht.');
    } else if (room.status !== 'playing') { ui.pre = null; ui.sel = null; }
  }
  const flip = v.mine === 'b';
  const preNow = room.status === 'playing' && v.mine && !myTurn;
  const list = preNow ? (v.pre || []) : v.moves;
  const targets = ui.sel != null && !ui.pre ? list.filter(m => m[0] === ui.sel).map(m => m[1]) : [];
  const kingSq = v.check ? v.board.indexOf(v.turn + 'K') : -1;
  let cells = '';
  for (let i = 0; i < 64; i++) {
    const sq = flip ? 63 - i : i, r = sq >> 3, c = sq & 7, p = v.board[sq];
    const cls = ['sq', (r + c) % 2 ? 'd' : 'l'];
    if (v.last && v.last.includes(sq)) cls.push('last');
    if (sq === ui.sel && !ui.pre) cls.push(preNow ? 'presel' : 'sel');
    if (ui.pre && preNow && ui.pre.includes(sq)) cls.push('premv');
    if (sq === kingSq) cls.push('check');
    if (ui.arrowMode && ui.arrowFrom === sq) cls.push('arfrom');
    const hint = targets.includes(sq) ? `<span class="hint ${p ? 'cap' : ''} ${preNow ? 'pre' : ''}"></span>` : '';
    // Spieler-Idee v104: Feldbeschriftung am Rand (Zahlen links, Buchstaben unten – passt sich beim Drehen an)
    const crd = ((i & 7) === 0 ? `<span class="crd rk">${8 - r}</span>` : '') + ((i >> 3) === 7 ? `<span class="crd fl">${'abcdefgh'[c]}</span>` : '');
    cells += `<button class="${cls.join(' ')}" data-sq="${sq}" aria-label="${'abcdefgh'[c]}${8 - r}">${p ? glyph(p) : ''}${hint}${crd}</button>`;
  }
  const topCol = flip ? 'w' : 'b', botCol = flip ? 'b' : 'w';
  const cName = col => (v.names ? v.names[col] : nameOf(col === 'w' ? v.w : v.b));
  if (v.puz && v.puz.solved) store.set('fsg.schach.puz', String(v.puz.day));
  chClk.v = v.clock; chClk.at = Date.now();
  const bar = col => {
    const id = col === 'w' ? v.w : v.b, elo = v.elo && v.elo[col] ? ` <small class="note">(${v.elo[col]})</small>` : '';
    return `<div class="bar" style="width:min(100%,560px)"><span class="player ${room.status === 'playing' && v.turn === col ? 'turn' : ''}">
      <span class="dot" style="background:${col === 'w' ? '#fffaf0' : '#17131f'};border:2px solid var(--muted)"></span>${esc(cName(col))}${id === room.me ? ' (du)' : ''}${elo}</span>
      <span class="taken">${v.taken[col].map(glyph).join('')}</span>${v.clock ? `<span class="ch-clk" data-chclk="${col}">${chFmt(v.clock[col])}</span>` : ''}</div>`;
  };
  let status;
  if (v.result) status = v.puz ? esc(v.result.reason) : v.result.winner ? `${v.result.winner === v.mine ? 'Du gewinnst' : `${esc(cName(v.result.winner))} gewinnt`} – ${esc(v.result.reason)}` : esc(v.result.reason);
  else if (!v.mine) status = `${esc(cName(v.turn))} ist am Zug`;
  else status = myTurn ? (v.check ? 'Schach! Du bist dran' : 'Du bist dran') + (v.puz ? ` – Matt in ${v.puz.left}` : '') : (v.think ? 'Der Bot überlegt …' : 'Gegner ist am Zug') + (ui.pre ? ' · ⏩ Vorauszug gemerkt (antippen zum Löschen)' : ui.sel != null ? ' · Zielfeld antippen = Vorauszug' : ' · Figur antippen für einen Vorauszug');
  let again = '';
  if (room.status === 'ended') {
    if (v.puz) again = isHost() ? (v.puz.solved ? '<p class="note">Morgen gibt es ein neues Rätsel.</p>' : '<button class="btn" data-chpuz="1">Rätsel nochmal versuchen</button>') + chessSoloHTML() : '';
    else if (v.bot) again = isHost() ? `<button class="btn" data-chbot="${v.bot.lv}">Nochmal (${CH_LV[v.bot.lv - 1]}, Farben tauschen)</button>${chessSoloHTML(v.bot.lv)}` : '';
    else again = againHTML('Neue Partie (Farben tauschen)') + (window.SchachUI ? SchachUI.queueBtn() : '') + chessSoloHTML() + chessLobbyHTML();
    if ((v.bot || v.puz) && room.players.length >= 2) again += againHTML('Gegen einen Menschen spielen');
  }
  const eloRes = v.eloRes ? `<p class="note">📈 Elo: ${['w', 'b'].map(c => `${esc(cName(c))} ${v.eloRes[c].old} → <b>${v.eloRes[c].new}</b> (${v.eloRes[c].new >= v.eloRes[c].old ? '+' : ''}${v.eloRes[c].new - v.eloRes[c].old})`).join(' · ')}</p>` : v.unrated && room.status === 'ended' ? `<p class="note">${esc(v.unrated)}</p>` : '';
  st.innerHTML = `${bar(topCol)}<div class="chess ${ui.arrowMode ? 'armode' : ''}">${cells}${chArrowsSVG(flip)}</div>${bar(botCol)}
    <div class="row ch-tools"><button class="btn ${ui.arrowMode ? '' : 'ghost'} small" data-charrow="mode" title="Pfeile und Markierungen zeichnen (am PC auch mit Rechtsklick ziehen)">✏️ Pfeile ${ui.arrowMode ? 'an' : 'aus'}</button>${ui.arrows.length ? '<button class="btn ghost small" data-charrow="clear">🧽 Löschen</button>' : ''}</div>
    <p class="status ${myTurn ? 'mine' : ''}">${status}</p><p class="log">${esc(v.log)}</p>${window.SchachUI && SchachUI.coach ? SchachUI.coach(v) : ''}${v.clock ? `<p class="note">⏱ ${esc(v.tcName)}</p>` : ''}${eloRes}
    ${!v.mine ? '<p class="note">Du schaust bei dieser Partie zu.</p>' : ''}
    ${again}
    ${room.status === 'playing' && v.mine ? `<button class="btn ${ui.resign ? 'danger' : 'ghost'} small" data-chess="resign">${ui.resign ? 'Wirklich aufgeben? Tippen zum Bestätigen' : 'Aufgeben'}</button>` : ''}`;
}

// Pfeile/Kreise wie bei Online-Schachseiten: nur für dich sichtbar, nach jedem Zug weg
function chArrowsSVG(flip) {
  if (!ui.arrows.length) return '';
  const pos = sq => { const i = flip ? 63 - sq : sq; return [(i & 7) + 0.5, (i >> 3) + 0.5]; };
  const parts = ui.arrows.map(([f, t, tip]) => { // tip = Coach-Tipp (grün)
    const [x1, y1] = pos(f), [x2, y2] = pos(t);
    if (f === t) return `<circle cx="${x1}" cy="${y1}" r="0.44" fill="none" stroke="#3fae5a" stroke-width="0.08" opacity=".85"/>`;
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    const sx = x1 + ux * 0.25, sy = y1 + uy * 0.25, ex = x2 - ux * 0.35, ey = y2 - uy * 0.35, px = -uy * 0.24, py = ux * 0.24;
    return `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${tip ? '#3fd07a' : '#ffa63d'}" stroke-width="0.17" stroke-linecap="round" opacity=".85"/><polygon points="${x2 - ux * 0.1},${y2 - uy * 0.1} ${ex + px},${ey + py} ${ex - px},${ey - py}" fill="${tip ? '#3fd07a' : '#ffa63d'}" opacity=".85"/>`;
  }).join('');
  return `<svg class="ch-arrows" viewBox="0 0 8 8" aria-hidden="true">${parts}</svg>`;
}
function chToggleArrow(f, t) {
  const i = ui.arrows.findIndex(a => a[0] === f && a[1] === t);
  if (i >= 0) ui.arrows.splice(i, 1); else ui.arrows.push([f, t]);
}
// Rechtsklick ziehen (PC) zeichnet Pfeile, Rechtsklick auf ein Feld einen Kreis
let chRight = null;
$('#room').addEventListener('contextmenu', e => { if (e.target.closest('.chess')) e.preventDefault(); });
$('#room').addEventListener('pointerdown', e => { const b = e.button === 2 && e.target.closest('.chess [data-sq]'); chRight = b ? Number(b.dataset.sq) : null; });
$('#room').addEventListener('pointerup', e => {
  if (e.button !== 2 || chRight == null) return;
  const el = document.elementFromPoint(e.clientX, e.clientY), b = el && el.closest && el.closest('.chess [data-sq]');
  if (b) { chToggleArrow(chRight, Number(b.dataset.sq)); renderRoom(); }
  chRight = null;
});

/* ---------- Vier gewinnt ---------- */
function renderVier(st, v) {
  setMode(st, 'vier');
  const myTurn = room.status === 'playing' && v.turn === room.me;
  const cells = v.board.map((x, i) => `<button data-col="${i % 7}" aria-label="Spalte ${i % 7 + 1}" class="${x ? 'p' + x : ''} ${v.win && v.win.includes(i) ? 'win' : ''} ${i === v.last ? 'lastc' : ''}"></button>`).join('');
  const pl = (id, n) => `<span class="player ${room.status === 'playing' && v.turn === id ? 'turn' : ''}"><span class="dot" style="background:${n ? 'var(--cy)' : 'var(--cr)'}"></span>${esc(nameOf(id))} · ${v.score[id] || 0}</span>`;
  let status;
  if (room.status === 'ended') status = v.winner ? (v.winner === room.me ? 'Du hast gewonnen!' : `${esc(nameOf(v.winner))} gewinnt!`) : 'Unentschieden';
  else status = myTurn ? 'Du bist dran – tippe eine Spalte' : `${esc(nameOf(v.turn))} ist dran`;
  st.innerHTML = `<div class="bar" style="width:min(100%,560px)">${pl(v.p[0], 0)}${pl(v.p[1], 1)}</div>
    <div class="c4 ${myTurn ? 'can' : ''}">${cells}</div>
    <p class="status ${myTurn ? 'mine' : ''}">${status}</p>
    ${v.mine < 0 ? '<p class="note">Du schaust bei dieser Partie zu.</p>' : ''}
    ${room.status === 'ended' ? againHTML('Nochmal spielen') : ''}`;
}

/* ---------- Mensch ärgere dich nicht ---------- */
const PATH = [[0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [4, 1], [4, 0], [5, 0], [6, 0], [6, 1], [6, 2], [6, 3], [6, 4], [7, 4], [8, 4], [9, 4], [10, 4], [10, 5],
  [10, 6], [9, 6], [8, 6], [7, 6], [6, 6], [6, 7], [6, 8], [6, 9], [6, 10], [5, 10], [4, 10], [4, 9], [4, 8], [4, 7], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 5]];
const GOALS = [[[1, 5], [2, 5], [3, 5], [4, 5]], [[5, 1], [5, 2], [5, 3], [5, 4]], [[9, 5], [8, 5], [7, 5], [6, 5]], [[5, 9], [5, 8], [5, 7], [5, 6]]];
const BASES = [[[0, 0], [1, 0], [0, 1], [1, 1]], [[9, 0], [10, 0], [9, 1], [10, 1]], [[9, 9], [10, 9], [9, 10], [10, 10]], [[0, 9], [1, 9], [0, 10], [1, 10]]];
const MCOL = ['rot', 'blau', 'gruen', 'gelb'], MNAME = { rot: 'Rot', blau: 'Blau', gruen: 'Grün', gelb: 'Gelb' };
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
function dieHTML(n, attrs, cls) { return `<button class="die ${cls}" ${attrs} aria-label="Würfel ${n || ''}">${[...Array(9)].map((_, i) => `<i class="${n && PIPS[n].includes(i) ? 'on' : ''}"></i>`).join('')}</button>`; }
function renderMaedn(st, v) {
  setMode(st, 'maedn');
  const cell = new Map(), k = (x, y) => x + ',' + y;
  PATH.forEach(([x, y], i) => cell.set(k(x, y), { cls: i % 10 === 0 ? `${MCOL[i / 10]} start` : '' }));
  GOALS.forEach((g, c) => g.forEach(([x, y]) => cell.set(k(x, y), { cls: MCOL[c] })));
  BASES.forEach((g, c) => g.forEach(([x, y]) => cell.set(k(x, y), { cls: MCOL[c] })));
  const myTurn = room.status === 'playing' && v.turn === room.me;
  v.pieces.forEach((pcs, seat) => {
    const c = v.board[seat], color = MCOL[c];
    pcs.forEach((pos, i) => {
      const [x, y] = pos < 0 ? BASES[c][i] : pos >= 40 ? GOALS[c][pos - 40] : PATH[(c * 10 + pos) % 40];
      const can = seat === v.mine && v.movable.includes(i);
      cell.get(k(x, y)).fig = `<span class="fig ${color} ${can ? 'can' : ''}" ${can ? `data-piece="${i}" role="button" aria-label="Figur ${i + 1} ziehen"` : ''}></span>`;
    });
  });
  let grid = '';
  for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) {
    const c = cell.get(k(x, y));
    grid += c ? `<div class="mf ${c.cls}">${c.fig || ''}</div>` : '<div></div>';
  }
  const players = v.seats.map((id, s) => `<span class="player ${room.status === 'playing' && v.turn === id ? 'turn' : ''}"><span class="dot" style="background:${['var(--cr)', 'var(--cb)', 'var(--cg)', 'var(--cy)'][v.board[s]]}"></span>${esc(nameOf(id))}</span>`).join('');
  const canRoll = myTurn && v.die === null, ts = v.seats.indexOf(v.turn), mDie = !!(v.math && v.math[ts]);
  let status;
  if (room.status === 'ended') status = v.winner ? (v.winner === room.me ? 'Du hast gewonnen!' : `${esc(nameOf(v.winner))} gewinnt!`) : 'Spiel beendet';
  else if (myTurn) status = v.die === null ? 'Du bist dran – tippe auf den Würfel' : mDie ? 'Mathematiker ziehen nur die vorderste Figur' : 'Tippe eine leuchtende Figur';
  else status = `${esc(nameOf(v.turn))} ist dran`;
  st.innerHTML = `<div class="bar" style="width:min(100%,560px);justify-content:center">${players}</div>
    <div class="maedn">${grid}</div>
    <div class="row" style="justify-content:center;gap:18px"><div style="display:flex;flex-direction:column;align-items:center;gap:6px">${dieHTML(v.die ?? v.lastDie, canRoll ? 'data-md="roll"' : 'disabled', (canRoll ? 'can' : v.die == null ? 'ghost' : '') + (mDie ? ' mathe' : ''))}${mDie ? '<span class="note" style="margin:0;color:#ffd23f;font-weight:800">📐 Würfel der Mathematiker</span>' : ''}</div>
      <div style="text-align:left"><p class="status ${myTurn ? 'mine' : ''}" style="text-align:left">${status}</p><p class="log" style="text-align:left">${esc(v.log)}</p></div></div>
    ${v.mine < 0 ? '<p class="note">Du schaust bei diesem Spiel zu.</p>' : ''}
    ${room.status === 'ended' ? againHTML('Nochmal spielen') : ''}`;
}

/* ---------- Minispiel-Party ---------- */
let stopMini = null, miniKey = null;
function endMini() { if (stopMini) { stopMini(); stopMini = null; } miniKey = null; }
function boardHTML(rows) {
  return `<div class="board">${rows.map(x => `<div class="r ${x.id === room.me ? 'me' : ''}"><span class="pl">${x.place ?? ''}</span><span>${esc(nameOf(x.id))}</span><span class="lbl">${esc(x.label ?? '')}</span><span class="pts">${x.pts != null ? (x.plus ? '+' : '') + x.pts : ''}</span></div>`).join('') || '<p class="note">Noch keine Ergebnisse.</p>'}</div>`;
}
function renderParty(st, v) {
  if (room.status === 'ended') {
    endMini(); setMode(st, 'party-end');
    let place = 0, prev = null;
    const rows = v.total.map((x, i) => { if (x.pts !== prev) { place = i; prev = x.pts; } return { id: x.id, place: place + 1, pts: x.pts, label: 'Punkte' }; });
    st.innerHTML = `<h2>Party vorbei</h2><p class="status">${rows.length ? `${esc(nameOf(rows[0].id))} gewinnt!` : ''}</p>
      <div style="width:min(100%,520px)">${boardHTML(rows)}</div><p class="note">${v.played} Minispiele gespielt</p>${againHTML('Neue Party')}`;
    return;
  }
  if (st.dataset.mode !== 'party') {
    endMini(); st.dataset.mode = 'party';
    st.innerHTML = '<div class="party"><div class="phead" id="phead"></div><div class="qarea" id="qarea"></div><div class="ptot" id="plive"></div><div class="ptot" id="ptot"></div><div class="row" id="pctl"></div></div>';
  }
  const m = v.mini;
  $('#phead').innerHTML = m ? `<div><h2>${esc(m.title)}</h2><span class="note">${v.phase === 'intro' ? 'Gleich geht’s los' : v.phase === 'results' ? 'Ergebnis' : 'Läuft'} · Minispiel ${v.phase === 'results' ? v.played : v.played + 1}</span></div>
    <span class="cd">${deadline ? '<span data-cd></span> s' : ''}</span>` : '';
  $('#ptot').innerHTML = '<span class="note" style="width:100%;text-align:center">Gesamtpunkte</span>' + v.total.map((x, i) => `<span class="chip">${i + 1}. ${esc(nameOf(x.id))} · ${x.pts}</span>`).join('');
  $('#pctl').innerHTML = isHost() ? '<button class="btn ghost small" data-party="skip">Minispiel überspringen</button><button class="btn ghost small" data-party="stop">Party beenden</button>' : '';
  const qa = $('#qarea');
  const k = [v.phase, m && m.key, v.played].join('|');
  if (v.phase === 'play') {
    const live = Object.entries(m.live || {}).sort((a, b) => b[1].v - a[1].v);
    $('#plive').innerHTML = live.map(([id, x], i) => `<span class="chip" ${id === room.me ? 'style="color:var(--accent)"' : ''}>${i + 1}. ${esc(nameOf(id))} · ${esc(x.label)}</span>`).join('');
    if (qa.dataset.k !== k) {
      endMini(); qa.innerHTML = '<div id="minihost" style="width:100%"></div>'; qa.dataset.k = k; miniKey = k;
      const left = v.left != null ? v.left : m.ms;
      stopMini = window.MiniGames.run(m.key, $('#minihost'), {
        seed: m.seed, ms: Math.max(1000, left),
        onLive: s => act({ type: 'live', v: s.v, label: s.label }),
        onFinal: s => act({ type: 'final', v: s.v, label: s.label }),
        peers: () => Object.entries((room.view && room.view.mini && room.view.mini.live) || {}).filter(([id]) => id !== room.me).map(([id, x]) => ({ name: nameOf(id), v: x.v })),
      });
    }
    return;
  }
  $('#plive').innerHTML = '';
  if (v.phase === 'intro') {
    endMini();
    patch(qa, `<p class="qtext">${esc(m.title)}</p><p class="qtext small" style="max-width:36ch">${esc(m.howto)}</p><p class="note">Los geht’s in <span data-cd></span> Sekunden</p>`, k);
    return;
  }
  if (v.phase === 'results') {
    endMini();
    const rows = v.results.map(x => ({ id: x.id, place: x.place, label: x.label, pts: x.pts, plus: true }));
    patch(qa, `<p class="qtext small">Platzierung: ${esc(m.title)}</p><div style="width:min(100%,520px)">${boardHTML(rows)}</div><p class="note">Nächstes Minispiel in <span data-cd></span> s</p>`, k);
  }
}

/* ---------- Klicks im Spiel ---------- */
$('#room').addEventListener('click', e => {
  const t = e.target;
  const uno = t.closest('[data-uno]');
  if (uno && !uno.disabled) {
    const a = uno.dataset.uno;
    if (a === 'play') { const c = uno.dataset.card; if (c[0] === 'w') openColorPicker(c); else act({ type: 'play', card: c }); }
    else act({ type: a });
    return;
  }
  const sqb = t.closest('[data-sq]');
  if (sqb) {
    const v = room.view, sq = Number(sqb.dataset.sq);
    if (ui.arrowMode) { // Pfeil-Werkzeug: Start- und Zielfeld antippen (gleiches Feld = Kreis)
      if (ui.arrowFrom == null) ui.arrowFrom = sq; else { chToggleArrow(ui.arrowFrom, sq); ui.arrowFrom = null; }
      renderRoom(); return;
    }
    if (room.status !== 'playing' || !v.mine) return;
    if (v.mine !== v.turn) { // Gegner ist dran: Figur vorwählen, ein Tipp auf ein Zielfeld merkt den Vorauszug (wichtig bei Bullet)
      if (ui.pre) { ui.pre = null; ui.sel = null; renderRoom(); return; }
      const pm = ui.sel != null && (v.pre || []).find(m => m[0] === ui.sel && m[1] === sq);
      if (pm) ui.pre = [pm[0], pm[1]];
      else ui.sel = v.board[sq] && v.board[sq][0] === v.mine && ui.sel !== sq ? sq : null;
      renderRoom(); return;
    }
    const mv = ui.sel != null && v.moves.find(m => m[0] === ui.sel && m[1] === sq);
    if (mv) {
      if (mv[2]) {
        ui.promo = [mv[0], mv[1]];
        const p = $('#picker');
        p.innerHTML = `<div class="sheet"><h2>Umwandeln in …</h2><div class="swatches">${[['Q', 'Dame'], ['R', 'Turm'], ['B', 'Läufer'], ['N', 'Springer']].map(([k, n]) => `<button data-promo="${k}" style="background:var(--surface2)">${GLYPH[k]}&#xFE0E; ${n}</button>`).join('')}</div></div>`;
        p.hidden = false;
      } else act({ type: 'move', f: mv[0], t: mv[1] });
      ui.sel = null;
    } else ui.sel = v.moves.some(m => m[0] === sq) && ui.sel !== sq ? sq : null;
    renderRoom();
    return;
  }
  const cha = t.closest('[data-charrow]');
  if (cha) { if (cha.dataset.charrow === 'clear') ui.arrows = []; else { ui.arrowMode = !ui.arrowMode; ui.arrowFrom = null; } renderRoom(); return; }
  const ch = t.closest('[data-chess]');
  if (ch) { if (ui.resign) act({ type: 'resign' }); else { ui.resign = true; renderRoom(); setTimeout(() => { ui.resign = false; if (room && room.game === 'schach') renderRoom(); }, 4000); } return; }
  const col = t.closest('[data-col]');
  if (col) { act({ type: 'drop', col: Number(col.dataset.col) }); return; }
  if (t.closest('[data-md="roll"]')) { act({ type: 'roll' }); return; }
  const pc = t.closest('[data-piece]');
  if (pc) { act({ type: 'move', piece: Number(pc.dataset.piece) }); return; }
  const pt = t.closest('[data-party]');
  if (pt) act({ type: pt.dataset.party });
});

/* ---------- Start ---------- */
$('#nick').value = store.get('fsg.nick') || '';
renderAcct();
renderTiles();
connect();
