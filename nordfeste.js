// Nordfeste – Wikingerdorf bauen und Festungen im Nordmeer angreifen. Oberfläche und Ablauf.
// Zahlen: nf_daten.js · Regeln: nf_regeln.js · Kampf: nf_kampf.js · Modelle: nf_modelle.js, nf_gebaeude.js · Welt: nf_welt.js
(() => {
  const FILES = ['nf_daten.js', 'nf_regeln.js', 'nf_kampf.js', 'nf_modelle.js', 'nf_gebaeude.js', 'nf_welt.js'], VER = '?v=9';
  let D, R, K, W;
  const konto = () => { try { const k = JSON.parse(localStorage.getItem('fsg.konto') || 'null'); return k && k.name && k.token ? k : null; } catch { return null; } };
  const say = m => (typeof toast === 'function' ? toast(m) : console.log(m));
  async function call(a, body) { const k = konto(); try { const r = await fetch('/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...(k ? { name: k.name, token: k.token } : {}), ...(body || {}) }) }); return await r.json(); } catch { return { error: 'Keine Verbindung zum Server.', net: 1 }; } }
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  async function libs() {
    if (!window.THREE) await script('three.min.js?v=158');
    for (const f of FILES) { const flag = { 'nf_daten.js': 'NFD', 'nf_regeln.js': 'NFR', 'nf_kampf.js': 'NFK', 'nf_modelle.js': 'NFM', 'nf_welt.js': 'NFW' }[f]; if (!(flag ? window[flag] : window.NFM && window.NFM.building)) await script(f + VER); }
    D = window.NFD; R = window.NFR; K = window.NFK; W = window.NFW;
  }

  // ---------- Spielstand und Abgleich mit dem Server ----------
  let S = null, offset = 0, queue = [], sending = false, sendT = 0;
  const now = () => Date.now() + offset;
  async function load() {
    const r = await call('nf_load', {});
    if (!r || r.error) return r || { error: 'Keine Verbindung.' };
    offset = r.now - Date.now(); S = r.save; queue = []; return { raids: r.raids || [] };
  }
  function act(op, args, quiet) {
    const a = { op, ...(args || {}) };
    const r = R.apply(S, a, now());
    if (r.error) { if (!quiet) say(r.error); return null; }
    queue.push(a); clearTimeout(sendT); sendT = setTimeout(flush, op.startsWith('fight') ? 0 : 500);
    return r;
  }
  async function flush() {
    if (sending || !queue.length) return;
    sending = true; const batch = queue.splice(0, 40);
    const r = await call('nf_do', { acts: batch });
    sending = false;
    if (r.net) { queue = batch.concat(queue); say('Keine Verbindung – ich versuche es gleich noch einmal.'); sendT = setTimeout(flush, 5000); return; }
    if (r.error) { say(r.error); return; }
    offset = r.now - Date.now();
    if (r.failed) { say(r.failed); S = r.save; queue = []; sel = placing = moving = null; ui(); }
    else if (!queue.length) { const id = sel && sel.id; S = r.save; if (id) sel = S.b.find(o => o.id === id) || null; if (moving) moving = S.b.find(o => o.id === moving.id) || null; }
    if (queue.length) flush();
  }

  // ---------- Klänge (selbst erzeugt) ----------
  let AC = null, soundOn = true, lastSnd = {};
  try { soundOn = localStorage.getItem('fsg.nf.ton') !== '0'; } catch {}
  function snd(kind) {
    if (!soundOn) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
      const t = AC.currentTime; if (t - (lastSnd[kind] || 0) < 0.07) return; lastSnd[kind] = t;
      const tone = (f, d, type, vol, when, slide) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t + (when || 0)); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + (when || 0) + d); g.gain.setValueAtTime(vol || 0.08, t + (when || 0)); g.gain.exponentialRampToValueAtTime(0.0008, t + (when || 0) + d); o.connect(g).connect(AC.destination); o.start(t + (when || 0)); o.stop(t + (when || 0) + d + 0.02); };
      const noise = (d, vol, freq) => { const b = AC.createBuffer(1, AC.sampleRate * d, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 2; const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(AC.destination); s.start(t); };
      if (kind === 'tap') tone(520, 0.07, 'triangle', 0.05);
      else if (kind === 'build') { noise(0.12, 0.25, 900); tone(180, 0.12, 'square', 0.04, 0.1); noise(0.1, 0.15, 1400); }
      else if (kind === 'coin') { tone(988, 0.09, 'square', 0.035); tone(1319, 0.22, 'square', 0.035, 0.07); }
      else if (kind === 'boom') { noise(0.5, 0.4, 500); tone(90, 0.35, 'sine', 0.18, 0, 38); }
      else if (kind === 'hit') noise(0.07, 0.09, 2200);
      else if (kind === 'arrow') tone(900, 0.09, 'sawtooth', 0.012, 0, 300);
      else if (kind === 'deploy') tone(240, 0.14, 'triangle', 0.09, 0, 420);
      else if (kind === 'horn') { tone(147, 0.9, 'sawtooth', 0.06); tone(220, 0.9, 'sawtooth', 0.045, 0.06); }
      else if (kind === 'magic') for (let i = 0; i < 5; i++) tone(660 + i * 220, 0.25, 'sine', 0.045, i * 0.06);
      else if (kind === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.45, 'triangle', 0.09, i * 0.13));
      else if (kind === 'lose') [392, 330, 262].forEach((f, i) => tone(f, 0.45, 'triangle', 0.07, i * 0.18));
    } catch {}
  }

  // ---------- Zustand der Oberfläche ----------
  let page, cv, over, raf = 0, last = 0, sel = null, placing = null, moving = null, ghost = null, sheet = null, battle = null, pick = null, spellPick = null, speed = 1, acc = 0, endT = 0, result = null;
  let tab = { build: 'dorf', map: 0, army: 'heer' }, tipQueue = [], tutSeen = {}, camMoved = 0, introOn = false, quality = 'hoch';
  try { quality = localStorage.getItem('fsg.nf.grafik') || 'hoch'; } catch {}
  const num = n => Math.floor(n).toLocaleString('de-DE');
  const short = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 1 : 2).replace('.', ',') + ' Mio' : n >= 1e4 ? (n / 1000).toFixed(n >= 1e5 ? 0 : 1).replace('.', ',') + 'k' : num(n);
  const fmt = s => { s = Math.max(0, Math.ceil(s)); if (s >= 86400) return Math.floor(s / 86400) + 'T ' + Math.floor(s % 86400 / 3600) + 'h'; if (s >= 3600) return Math.floor(s / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm'; return s >= 60 ? Math.floor(s / 60) + 'm ' + (s % 60) + 's' : s + 's'; };
  const price = (res, n) => `${res === 'g' ? '💰' : '🍺'} ${short(n)}`;
  const stars = n => `<span class="nf-stars">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
  const img = (type, k, l, cls) => `<img class="${cls || ''}" src="${W.icon(type, k, l)}" alt="">`;
  const btn = (data, label, cls, dis) => `<button class="nf-b ${cls || ''}" ${data} ${dis ? 'disabled' : ''}>${label}</button>`;
  const rw = o => { if (!o) return ''; const p = []; if (o.g) p.push('💰 ' + num(o.g)); if (o.m) p.push('🍺 ' + num(o.m)); if (o.holz) p.push('🪵 ' + o.holz + ' Schiffsholz'); if (o.split) p.push('💠 ' + o.split + ' Runensplitter'); if (o.futter) p.push('🍖 ' + o.futter + ' Bestienfutter'); if (o.egg) p.push('🥚 Ei: ' + D.U[o.egg].n); if (o.item) p.push(`<span style="color:${D.RARITY[o.item.r].col}">✦ ${itemName(o.item)}</span>`); if (o.meister) p.push('🏅 Meisterschaft: ' + D.U[o.meister].n); if (o.floor) p.push('🗼 Ebene ' + o.floor + ' geschafft'); return p.join(' &nbsp; '); };
  const itemName = it => D.SLOTS[it.s].names[it.r];

  // ---------- Tutorial ----------
  const has = (k, l) => S.b.some(o => o.k === k && o.l >= (l || 1));
  const placed = k => S.b.some(o => o.k === k);
  const TUT = [
    { t: 'Willkommen, Jarl! Unser Boot ist gestrandet, aber diese Insel soll unsere Heimat werden.', ok: 'Los geht\'s' },
    { t: 'Sieh dich um: ziehen verschiebt, zwei Finger oder Mausrad zoomen. Drehen geht mit den Pfeilen rechts.', ok: 'Verstanden' },
    { t: 'Baue aus dem Bootsholz die Jarlshalle. Tippe auf den Knopf und bestätige den Platz.', build: 'halle', done: () => has('halle') },
    { t: 'Gold brauchen wir zuerst. Baue eine Goldmine, mein Baumeister legt sofort los.', build: 'mine', done: () => has('mine') },
    { t: 'Die ersten Münzen sind gefördert. Tippe auf die Goldmine und sammle sie ein.', at: 'mine', done: () => tutSeen.collect },
    { t: 'Krieger trinken Met. Baue eine Metbrauerei.', build: 'brauerei', done: () => has('brauerei') },
    { t: 'Jetzt brauchen wir ein Heer. Baue ein Heerlager und eine Kriegerhalle.', build: ['heerlager', 'kriegerhalle'], done: () => has('heerlager') && has('kriegerhalle') },
    { t: 'Öffne „Heer“ und heuere fünf Berserker an.', ui: 'army', done: () => (S.army.berserker || 0) >= 5 },
    { t: 'Piraten lagern nebenan und haben keine Türme. Setze deine Berserker neben den roten Feldern ab!', fight: ['tut', 0], label: 'Angreifen', done: () => tutSeen.won0 },
    { t: 'Sie werden sich rächen. Baue einen Bogenturm.', build: 'bogenturm', done: () => has('bogenturm') },
    { t: 'Da kommen sie! Sieh zu, wie dein Turm kämpft.', fight: ['tutdef', 0], label: 'Verteidigen', done: () => tutSeen.def },
    { t: 'Mauern halten Feinde im Schussfeld. Setze mindestens vier Palisaden.', build: 'palisade', done: () => R.count(S, 'palisade') >= 4 },
    { t: 'Bogenschützinnen schießen über Mauern. Heuere drei an.', ui: 'army', done: () => (S.army.bogen || 0) >= 3 },
    { t: 'Diese Piraten verstecken sich hinter einem Wall. Zeig ihnen deine Schützinnen!', fight: ['tut', 1], label: 'Angreifen', done: () => tutSeen.won1 },
    { t: 'Volle Truhen brauchen Platz. Baue eine Schatzkammer, sonst geht Beute verloren.', build: 'speicher', done: () => has('speicher') },
    { t: 'Baue die Jarlshalle auf Stufe 2 aus. Unter 3 Minuten Restzeit darfst du kostenlos sofort fertigstellen.', at: 'halle', done: () => has('halle', 2) },
    { t: 'Auf der Seekarte warten 90 Festungen, unter „Aufgaben“ täglich Belohnungen. Hier ist dein Startschatz!', ok: 'Auf ins Abenteuer', end: 1 },
  ];
  const tutStep = () => (S && S.tut >= 0 ? TUT[Math.min(S.tut, TUT.length - 1)] : null);
  function tutNext() { const t = tutStep(); if (!t) return; act('tut', { s: t.end ? -1 : S.tut + 1 }); tutSeen = {}; camMoved = 0; sheet = null; snd('magic'); ui(); }
  const TIPS = {
    schmiede: ['In der Runenschmiede erforschst du Truppenstufen, immer eine zur Zeit.', 'Ab Stufe 5 wählst du je Einheit eine von zwei Spezialisierungen.'],
    brut: ['Bestien kämpfen erst, wenn sie geschlüpft sind.', 'Eier aus Fahrten und Höhlen können eine seltene Farbe bringen.', 'Mit Bestienfutter ziehst du sie auf und sie werden stärker.'],
    helden: ['Helden kämpfen mit, zwei pro Kampf. Tippe im Kampf auf ihr Bild für die Fähigkeit.', 'Ausbau braucht Gold und Zeit, aber keinen Baumeister.', 'Talentpunkte und Ausrüstung machen sie besonders.'],
    hain: ['Hier ritzt du Zauberrunen für Met.', 'Im Kampf tippst du auf die Rune und dann auf das Ziel.'],
    fahrt: ['Auf einer Fahrt folgen mehrere Angriffe aufeinander. Gefallene bleiben verloren.', 'Schiffsholz verkürzt Bauzeiten, mit höherer Jarlshalle stärker. Höchstens 12 Stück am Tag.'],
    hoehle: ['Fünf Räume, nach jedem wählst du einen Segen.', 'Deine Truppen gehen dabei nicht verloren. Beute sind Ausrüstung und Eier.'],
    nacht: ['Ungeheuer stürmen dein eigenes Dorf. Türme, Helden und Runen verteidigen.', 'Runensplitter verstärken Türme und Fallen dauerhaft.'],
    pruefung: ['Jede Prüfung gibt dir ein festes Heer.', 'Mit 2 Sternen bekommt die Einheit beide Spezialisierungen.'],
    gott: ['Wähle einen Gott als Schutzherrn. Wechseln geht einmal pro Woche.'],
    endgame: ['Turm der Tiefe und Wochen-Boss haben Ranglisten.', 'Ragnarök startet neu auf einer anderen Insel, mit dauerhaftem Bonus.'],
  };
  const tip = k => { if (!S.tips[k] && S.tut < 0 && TIPS[k]) { tipQueue = TIPS[k].slice(); act('tip', { k }); } };

  // ---------- Aufbau der Seite ----------
  const css = `
  #nordfeste{position:fixed;inset:0;z-index:55;background:#9fd4ee;color:#fff6e0;font-family:var(--body,system-ui);user-select:none;-webkit-user-select:none;overflow:hidden;-webkit-tap-highlight-color:transparent}
  #nordfeste[hidden]{display:none}#nordfeste>canvas{position:absolute;inset:0;width:100%;height:100%;display:block}#nordfeste>canvas.nf-over{touch-action:none}
  .nf-top{position:absolute;left:8px;right:8px;top:max(8px,env(safe-area-inset-top));display:flex;gap:6px;flex-wrap:wrap;align-items:center;pointer-events:none}.nf-top>*{pointer-events:auto}
  .nf-chip{background:linear-gradient(180deg,rgba(74,48,24,.95),rgba(44,28,14,.95));border:2px solid #c0904c;border-radius:99px;padding:5px 11px;font-weight:800;font-size:14px;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,230,170,.25)}
  .nf-res{position:relative;overflow:hidden;min-width:74px}.nf-res i{position:absolute;left:0;top:0;bottom:0;background:rgba(255,200,70,.22);pointer-events:none}.nf-res span{position:relative}
  .nf-b{background:linear-gradient(180deg,#a5703c,#6a4222);border:2px solid #e0b46c;color:#fff6e0;border-radius:14px;padding:8px 13px;font:800 14px var(--body,system-ui);cursor:pointer;box-shadow:0 3px 0 #331f0d,inset 0 1px 0 rgba(255,235,190,.4);text-shadow:0 1px 2px rgba(0,0,0,.5);transition:transform .08s}
  .nf-b:active:not(:disabled){transform:translateY(2px);box-shadow:0 1px 0 #331f0d}.nf-b:disabled{opacity:.45;cursor:default}
  .nf-b.go{background:linear-gradient(180deg,#ef5b38,#9c2a16);border-color:#ffd98a}.nf-b.ok{background:linear-gradient(180deg,#5fbd48,#2f7a28);border-color:#d8ffb0}
  .nf-b.on{border-color:#fff7a0;box-shadow:0 0 0 2px #ffe04a,0 0 16px #ffd426}.nf-b.sm{padding:5px 9px;font-size:12px;border-radius:11px}
  .nf-b.pulse{animation:nfp 1s infinite}@keyframes nfp{50%{box-shadow:0 0 0 5px #ffe04a,0 0 22px #ffd426}}
  .nf-bottom{position:absolute;left:0;right:0;bottom:0;padding:6px 8px max(8px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:7px;align-items:center;pointer-events:none}.nf-bottom>*{pointer-events:auto;max-width:100%}
  .nf-row{display:flex;gap:7px;overflow-x:auto;justify-content:safe center;padding:3px 3px 6px;align-items:stretch;scrollbar-width:none}.nf-wrap{flex-wrap:wrap;overflow:visible}
  body.nf-open #frw{display:none}body.nf-open .toast{z-index:9300}
  .nf-menu{width:100%;max-width:560px;gap:5px}.nf-bottom .nf-menu .nf-b{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;padding:5px 2px;font-size:11.5px;line-height:1.2;white-space:nowrap}.nf-menu .nf-b span{font-size:19px}
  .nf-card{background:linear-gradient(180deg,rgba(66,42,22,.97),rgba(42,26,13,.97));border:2px solid #c0904c;border-radius:16px;padding:9px 11px;display:flex;flex-direction:column;gap:5px;width:min(520px,100%);box-sizing:border-box;box-shadow:0 8px 26px rgba(0,0,0,.4)}
  .nf-card small,.nf-item small,.nf-sheet small{color:#e8cfa4;font-weight:600}
  .nf-side{position:absolute;right:8px;top:104px;display:flex;flex-direction:column;gap:8px}.nf-side .nf-b{width:42px;height:42px;padding:0;font-size:19px}
  .nf-sheet{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(760px,calc(100% - 14px));max-height:calc(100% - 28px);box-sizing:border-box;display:flex;flex-direction:column;background:linear-gradient(180deg,#4a3018,#2b1a0c);border:3px solid #c0904c;border-radius:20px;box-shadow:0 24px 70px rgba(0,0,0,.6),inset 0 0 0 2px rgba(255,220,150,.12);animation:nfin .18s}
  @keyframes nfin{from{opacity:0;transform:translate(-50%,-47%) scale(.97)}}.nf-sheet[hidden]{display:none}.nf-sheet.still{animation:none}
  .nf-head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:11px 13px 8px;border-bottom:2px solid rgba(220,170,100,.3);font-weight:900;font-size:18px}
  .nf-body{overflow:auto;padding:11px 13px 14px;overscroll-behavior:contain}
  .nf-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:8px}
  .nf-item{background:linear-gradient(180deg,rgba(255,232,185,.14),rgba(255,232,185,.05));border:1px solid rgba(224,180,108,.5);border-radius:15px;padding:8px;display:flex;flex-direction:column;gap:4px;align-items:center;text-align:center;font:700 13px var(--body,system-ui)}
  .nf-item img{width:104px;height:88px;pointer-events:none;filter:drop-shadow(0 4px 4px rgba(0,0,0,.35))}.nf-item.lock img{filter:grayscale(1) brightness(.45)}.nf-item .nf-b{margin-top:auto}
  .nf-list{display:flex;flex-direction:column;gap:8px}.nf-line{background:rgba(255,232,185,.09);border:1px solid rgba(224,180,108,.4);border-radius:13px;padding:9px 11px;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;font-weight:700;font-size:14px}
  .nf-line>div:first-child{flex:1;min-width:150px}.nf-prog{height:8px;border-radius:6px;background:rgba(0,0,0,.4);overflow:hidden;margin-top:5px}.nf-prog i{display:block;height:100%;background:linear-gradient(90deg,#ffb020,#ffe45a)}
  .nf-stars{color:#ffd23f;letter-spacing:1px;text-shadow:0 1px 3px rgba(0,0,0,.6)}.nf-stars i{color:#6a5030;font-style:normal}
  .nf-tbtn{display:flex;flex-direction:column;align-items:center;min-width:64px;padding:2px 4px 3px;flex:none;position:relative;gap:0}.nf-tbtn img{width:52px;height:44px;pointer-events:none}.nf-tbtn b{font-size:13px}.nf-tbtn em{position:absolute;inset:0;border-radius:12px;background:rgba(20,10,4,.62);pointer-events:none;transform-origin:top}
  .nf-tut{position:absolute;left:8px;right:56px;top:100px;margin:0 auto;max-width:430px;display:flex;gap:9px;align-items:flex-start;pointer-events:none;z-index:3}.nf-tut[hidden]{display:none}
  .nf-tut img{width:66px;height:62px;border-radius:50%;background:radial-gradient(#8a6ac8,#3a2a58);border:3px solid #ffd98a;flex:none;object-fit:cover}
  .nf-bubble{background:#fff4d8;color:#3a2410;border:3px solid #c0904c;border-radius:16px;padding:9px 12px;font-weight:700;font-size:14px;line-height:1.35;pointer-events:auto;box-shadow:0 8px 24px rgba(0,0,0,.35)}.nf-bubble .nf-b{margin-top:7px}
  .nf-banner{position:absolute;left:0;right:0;top:28%;text-align:center;font:900 38px var(--body,system-ui);color:#ffe45a;text-shadow:0 3px 0 #7a2a10,0 0 24px rgba(0,0,0,.7);pointer-events:none;animation:nfb 2.2s forwards}@keyframes nfb{0%{opacity:0;transform:scale(2)}12%{opacity:1;transform:scale(1)}80%{opacity:1}100%{opacity:0}}
  .nf-in{background:rgba(0,0,0,.35);border:2px solid #c0904c;border-radius:11px;color:#fff6e0;padding:7px 10px;font:700 16px var(--body,system-ui);width:170px;max-width:100%;box-sizing:border-box;user-select:text;-webkit-user-select:text}
  .nf-big{font-size:48px;margin:4px 0}.nf-big span{display:inline-block;animation:nfs .5s backwards}.nf-big span:nth-child(2){animation-delay:.25s}.nf-big span:nth-child(3){animation-delay:.5s}@keyframes nfs{from{transform:scale(3) rotate(-60deg);opacity:0}}
  @media (max-width:520px){.nf-top .nf-chip{font-size:12px;padding:4px 8px}.nf-res{min-width:62px}.nf-bottom .nf-b:not(.nf-tbtn){padding:8px 9px;font-size:13px}.nf-row{gap:5px}.nf-grid{grid-template-columns:repeat(auto-fill,minmax(132px,1fr))}}
  @media (max-height:520px){.nf-tut{top:52px;max-width:360px}.nf-side{top:60px}.nf-tbtn img{width:42px;height:34px}}`;

  function ensureDom() {
    if (page) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    page = document.createElement('div'); page.id = 'nordfeste'; page.hidden = true;
    page.innerHTML = '<canvas></canvas><canvas class="nf-over"></canvas><div class="nf-top"></div><div class="nf-side"></div><div class="nf-bottom"></div><div class="nf-tut" hidden></div><div class="nf-sheet" hidden></div>';
    document.body.appendChild(page);
    cv = page.children[0]; over = page.children[1];
    W.init(cv, over); W.setQuality(quality);
    page.addEventListener('click', onClick);
    bindPointer();
    addEventListener('resize', size);
    addEventListener('keydown', e => { if (!page.hidden && e.key === 'Escape') { if (sheet && sheet !== 'result') sheet = null; else placing = moving = ghost = sel = null; ui(); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  }
  const size = () => { if (page && !page.hidden) W.size(page.clientWidth, page.clientHeight); };

  // ---------- Anzeige ----------
  const el = c => page.querySelector(c);
  let hudCache = {};
  // Nur geänderte Teile anfassen: sonst verschwindet ein Knopf genau dann, wenn man ihn antippt
  function morph(a, b) {
    const A = a.childNodes, B = Array.from(b.childNodes);
    while (A.length > B.length) a.removeChild(a.lastChild);
    B.forEach((n, i) => {
      const o = A[i];
      if (!o) a.appendChild(n);
      else if (o.nodeName !== n.nodeName) a.replaceChild(n, o);
      else if (n.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; }
      else {
        for (const at of Array.from(o.attributes)) if (!n.hasAttribute(at.name)) o.removeAttribute(at.name);
        for (const at of Array.from(n.attributes)) if (o.getAttribute(at.name) !== at.value) o.setAttribute(at.name, at.value);
        morph(o, n);
      }
    });
  }
  const setHtml = (c, html) => { if (hudCache[c] === html) return; hudCache[c] = html; const t = document.createElement('template'); t.innerHTML = html; morph(el(c), t.content); };
  function ui() { if (!page || !S) return; renderTop(); renderBottom(); renderSheet(); renderTut(); }
  function resChip(icon, v, cap, title) { return `<span class="nf-chip nf-res" title="${title}">${cap ? `<i style="width:${Math.min(100, v / cap * 100)}%"></i>` : ''}<span>${icon} ${short(v)}</span></span>`; }
  function renderTop() {
    if (battle) {
      const t = Math.max(0, Math.ceil(battle.time)), e = battle.enc, wx = D.WEATHER[e.weather || 'klar'];
      const info = battle.defense ? `Welle ${battle.wave}/${e.waves ? e.waves.length : e.waveCount} · Halle ${Math.round(Math.max(0, (battle.bs.find(o => o.k === 'halle') || { hp: 0, max: 1 }).hp / (battle.bs.find(o => o.k === 'halle') || { max: 1 }).max * 100))} %`
        : `${Math.round(battle.down / battle.total * 100)} % ${stars(battle.stars)} ⏱ ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
      setHtml('.nf-top', `${btn('data-a="endbattle"', battle.started ? 'Beenden' : '‹ Zurück', 'sm')}<span class="nf-chip">${e.n}</span><span class="nf-chip">${info}${e.weather && e.weather !== 'klar' ? ` · ${wx.icon} ${wx.n}` : ''}</span>${btn('data-a="speed"', '⏩ ×' + speed, 'sm' + (speed > 1 ? ' on' : ''))}`);
      return;
    }
    const cap = R.cap(S);
    setHtml('.nf-top', `${btn('data-a="back"', '‹', 'sm')}${resChip('💰', S.g, cap, 'Gold, Lager ' + num(cap))}${resChip('🍺', S.m, cap, 'Met, Lager ' + num(cap))}<span class="nf-chip" title="freie Baumeister">🔨 ${R.builders(S) - R.busy(S)}/${R.builders(S)}</span>`
      + (R.lvOf(S, 'werft') ? `<span class="nf-chip" title="Schiffsholz">🪵 ${S.holz}</span>` : '') + (R.lvOf(S, 'horn') || S.split ? `<span class="nf-chip" title="Runensplitter">💠 ${S.split}</span>` : '') + (R.lvOf(S, 'brutstaette') ? `<span class="nf-chip" title="Bestienfutter">🍖 ${S.futter}</span>` : ''));
  }
  const questsReady = () => (S.q ? S.q.list.filter(q => !q.c && q.have >= q.n).length : 0) + (S.wk && !S.wk.c && S.wk.have >= S.wk.n ? 1 : 0);
  function renderBottom() {
    setHtml('.nf-side', introOn ? '' : `${btn('data-a="turnl"', '⟲')}${btn('data-a="turnr"', '⟳')}${battle ? '' : btn('data-a="settings"', '⚙️')}`);
    if (introOn) return setHtml('.nf-bottom', btn('data-a="skipintro"', 'Überspringen', 'sm'));
    if (battle) return renderBattleBar();
    const t = tutStep(), pulse = k => (t && t.ui === k && !sheet ? ' pulse' : '');
    let card = '';
    if (placing) card = `<div class="nf-card"><b>${D.B[placing].n} setzen</b><small>${placing === 'palisade' ? 'Tippe nacheinander auf freie Felder oder ziehe die Vorschau.' : 'Tippe auf ein freies Feld und bestätige.'}</small><div class="nf-row">${ghost && placing !== 'palisade' ? btn('data-a="confirm"', '✓ Hier bauen', 'ok', !R.canPlace(S, placing, ghost.x, ghost.y)) : ''}${btn('data-a="cancel"', placing === 'palisade' ? 'Fertig' : 'Abbrechen')}</div></div>`;
    else if (moving) card = `<div class="nf-card"><b>${D.B[moving.k].n} verschieben</b><small>Tippe auf den neuen Platz.</small><div class="nf-row">${btn('data-a="cancel"', 'Abbrechen')}</div></div>`;
    else if (sel) card = buildingCard(sel);
    const q = questsReady();
    const item = (data, icon, name, cls, dis) => btn(data, `<span>${icon}</span>${name}`, cls, dis);
    setHtml('.nf-bottom', card + `<div class="nf-row nf-menu">${item('data-sheet="build"', '🔨', 'Bauen', pulse('build'))}${item('data-sheet="army"', '🪓', 'Heer', pulse('army'))}${item('data-sheet="quests"', '📜', q ? `<b style="color:#ffe45a">Ziele (${q})</b>` : 'Aufgaben')}${item('data-a="collect"', '🧺', 'Ernten')}${item('data-sheet="modes"', '🧭', 'Mehr', '', !R.hallB(S))}${item('data-sheet="map"', '⚔️', 'Angriff', 'go', !R.hallB(S) || (t && !t.end))}</div>`);
  }
  const OPEN = { kriegerhalle: ['army', '🪓 Heer'], heerlager: ['army', '🪓 Heer'], schmiede: ['research', '📖 Forschen'], brutstaette: ['brut', '🥚 Nest'], heldenhalle: ['heroes', '🦸 Helden'], hain: ['spells', '✨ Runen'], werft: ['fahrt', '⛵ Wikingerfahrt'], thing: ['trials', '🏅 Prüfungen'], hoehle: ['cave', '🕳️ Höhlen'], horn: ['night', '🌙 Nacht'], hafen: ['trade', '⚖️ Handel'], leuchtturm: ['map', '🔭 Seekarte'], trophaeen: ['trophies', '🏆 Trophäen'], halle: ['hall', 'ℹ️ Übersicht'] };
  function buildingCard(o) {
    const d = D.B[o.k], l = Math.max(1, o.l), max = o.k === 'halle' ? 10 : D.maxLevel(o.k, R.hallLv(S)), t = tutStep();
    let info = '';
    if (o.k === 'mine' || o.k === 'brauerei') info = `${num(D.MINE_H[l - 1])}/h · bereit ${short(o.buf || 0)}`;
    else if (o.k === 'speicher') info = `fasst +${short(D.LOOT[l - 1] * 3)}`;
    else if (o.k === 'heerlager') info = `${D.campCap(l)} Plätze (gesamt ${R.armyCap(S)})`;
    else if (d.def) info = `Schaden ${Math.round(d.def.dmg * (1 + 0.13 * (l - 1)) * (1 + (o.r || 0) * 0.04))} · Reichweite ${d.def.r}`;
    else if (d.trap) info = `Schaden ${Math.round(d.trap.dmg * (1 + 0.13 * (l - 1)))}`;
    let b = '';
    if (o.up) {
      const left = (o.up - now()) / 1000;
      info = `fertig in <b data-left="${o.up}">${fmt(left)}</b>`;
      b += left <= D.FREE_FINISH ? btn('data-a="finish"', '⚡ Sofort fertig (gratis)', 'ok' + (t ? ' pulse' : '')) : btn('data-a="holz"', `🪵 Schiffsholz einsetzen (${S.holz}) · je ${D.HOLZ_MIN[R.hallLv(S) - 1]} Min.`, '', !S.holz);
    } else if (o.l < max) {
      const tm = D.buildTime(o.k, o.l + 1);
      b += btn('data-a="up"', `⬆ Stufe ${o.l + 1} · ${price(d.res, D.COST[o.k][o.l])}${tm ? ' · ' + fmt(tm) : ''}`, 'go' + (t && t.at === 'halle' && o.k === 'halle' ? ' pulse' : ''));
    } else if (o.l < (d.single ? 1 : d.max5 ? 5 : 10)) b += btn('', 'Erst Jarlshalle ausbauen', '', true);
    const op = OPEN[o.k]; if (op && o.l) b += btn(`data-sheet="${op[0]}"`, op[1]);
    if ((o.k === 'mine' || o.k === 'brauerei') && o.l) b += btn('data-a="collect1"', '🧺 Einsammeln', t && t.at === o.k ? 'pulse' : '');
    if ((d.def || d.trap) && R.lvOf(S, 'horn') && (o.r || 0) < 10) b += btn('data-a="rune"', `💠 Verstärken ${o.r || 0}/10 (${5 + 3 * (o.r || 0)})`);
    b += btn('data-a="move"', '✥ Verschieben') + btn('data-a="desel"', '✕');
    return `<div class="nf-card"><b>${d.n}${o.l ? ' · Stufe ' + o.l : ''} <small>${info}</small></b><small>${d.d}</small><div class="nf-row">${b}</div></div>`;
  }
  function renderBattleBar() {
    if (battle.over) return setHtml('.nf-bottom', '');
    const bt = battle, heroes = Object.keys(bt.L.heroes);
    let row = '';
    if (!bt.defense) {
      row += Object.keys(bt.left).map(k => `<button class="nf-b nf-tbtn ${pick === k ? 'on' : ''}" data-pick="${k}" ${bt.left[k] ? '' : 'disabled'}>${img('u', k, bt.L.units[k].lv)}<b>×${bt.left[k]}</b></button>`).join('');
      row += heroes.map(k => { const u = bt.units.find(v => v.k === k && v.hero), waiting = bt.heroLeft.includes(k); const f = u ? Math.max(0, u.scd / u.sMax) : 0; return `<button class="nf-b nf-tbtn ${pick === k && waiting ? 'on' : ''}" data-hero="${k}" ${waiting || u ? '' : 'disabled'}>${img('u', k)}<b>${u ? (u.scd > 0 ? Math.ceil(u.scd) + 's' : D.H[k].skill) : waiting ? 'Held' : '✝'}</b>${u && f > 0 ? `<em style="transform:scaleY(${f.toFixed(2)})"></em>` : ''}</button>`; }).join('');
    }
    row += Object.keys(D.SPELLS).filter(k => bt.runen[k] > 0).map(k => `<button class="nf-b nf-tbtn ${spellPick === k ? 'on' : ''}" data-spell="${k}"><span style="font-size:28px;line-height:44px;color:${D.SPELLS[k].col}">✦</span><b>${D.SPELLS[k].n.replace('rune', '')} ×${bt.runen[k]}</b></button>`).join('');
    const hint = bt.defense ? (spellPick ? 'Tippe auf das Ziel für die Rune.' : '') : !bt.started ? 'Tippe oder halte neben den roten Feldern, um Krieger abzusetzen.' + (bt.enc.pvp ? ` Noch ${Math.max(0, Math.ceil(prep))} s` : '') : '';
    setHtml('.nf-bottom', (hint ? `<span class="nf-chip" style="white-space:normal;text-align:center">${hint}</span>` : '') + `<div class="nf-row">${row}</div>`);
  }
  function renderTut() {
    const box = el('.nf-tut'), t = tutStep();
    let html = '';
    if (!sheet && !introOn && !battle) {
      if (t) html = `<img src="${W.icon('u', 'astrid')}" alt=""><div class="nf-bubble">${t.t}<br>${t.ok ? btn('data-a="tutok"', t.ok, 'sm ok') : t.fight ? btn('data-a="tutfight"', t.label, 'sm go pulse') : t.build && !placing ? [].concat(t.build).filter(k => !placed(k) || k === 'palisade').map(k => btn(`data-build="${k}"`, '🔨 ' + D.B[k].n, 'sm pulse')).join(' ') : ''}</div>`;
      else if (tipQueue.length) html = `<img src="${W.icon('u', 'astrid')}" alt=""><div class="nf-bubble">${tipQueue[0]}<br>${btn('data-a="tipok"', tipQueue.length > 1 ? 'Weiter' : 'Verstanden', 'sm ok')}</div>`;
    } else if (!sheet && battle && S.tut >= 0 && !battle.started && !battle.defense) html = `<img src="${W.icon('u', 'astrid')}" alt=""><div class="nf-bubble">Wähle unten deine Krieger und tippe auf die Insel, außerhalb der roten Felder.</div>`;
    box.hidden = !html; setHtml('.nf-tut', html);
  }

  // ---------- Fenster ----------
  const SHEETS = {};
  const openSheet = k => { sheet = k; placing = moving = ghost = null; tipQueue = []; const t = { research: 'schmiede', brut: 'brut', heroes: 'helden', spells: 'hain', fahrt: 'fahrt', cave: 'hoehle', night: 'nacht', trials: 'pruefung', endgame: 'endgame', god: 'gott' }[k]; if (t) tip(t); if (k === 'ranking') loadRanking(); tab.kick = null; tab.leave = 0; if (k === 'raids' || k === 'clan' || k === 'pvptop') loadPvp(k === 'raids'); ui(); };
  function renderSheet() {
    const box = el('.nf-sheet'); box.hidden = !sheet; if (!sheet) { hudCache['.nf-sheet'] = ''; return; }
    const [title, body] = SHEETS[sheet]();
    const html = `<div class="nf-head"><span>${title}</span>${sheet === 'result' ? '' : btn('data-a="close"', '✕', 'sm')}</div><div class="nf-body">${tipQueue.length && sheet !== 'result' ? `<div class="nf-line" style="background:#fff4d8;color:#3a2410;margin-bottom:8px"><div>🔮 ${tipQueue[0]}</div>${btn('data-a="tipok"', 'Ok', 'sm ok')}</div>` : ''}${body}</div>`;
    if (hudCache['.nf-sheet'] === html) return;
    const same = box.dataset.k === sheet, sc = same && box.querySelector('.nf-body') ? box.querySelector('.nf-body').scrollTop : 0;
    box.classList.toggle('still', same); box.dataset.k = sheet; setHtml('.nf-sheet', html); box.querySelector('.nf-body').scrollTop = sc;
  }
  const tabs = (key, list) => `<div class="nf-row" style="justify-content:flex-start">${list.map(([k, n]) => btn(`data-tab="${key}:${k}"`, n, 'sm' + (String(tab[key]) === String(k) ? ' on' : ''))).join('')}</div>`;

  SHEETS.build = () => {
    const h = R.hallLv(S), t = tutStep(), cats = [['dorf', 'Dorf'], ['heer', 'Heer'], ['def', 'Verteidigung'], ['modus', 'Spielmodi']];
    const items = Object.keys(D.B).filter(k => D.B[k].cat === tab.build && (k !== 'halle' || !R.hallB(S))).map(k => {
      const d = D.B[k], max = d.c[h - 1], n = R.count(S, k), from = d.c.findIndex(v => v > 0) + 1, tm = k === 'halle' ? 0 : D.buildTime(k, 1);
      const want = t && [].concat(t.build || []).includes(k);
      return `<div class="nf-item ${max ? '' : 'lock'}">${img('b', k, 1)}<b>${d.n}${max ? ` ${n}/${max}` : ''}</b><small>${d.d}</small>${btn(`data-build="${k}"`, !max ? 'Ab Halle ' + from : n >= max ? 'Alle gebaut' : k === 'halle' ? 'Kostenlos' : `${price(d.res, D.COST[k][0])}${tm ? ' · ' + fmt(tm) : ''}`, 'sm' + (want ? ' pulse' : ''), !max || n >= max)}</div>`;
    }).join('');
    return ['Bauen', tabs('build', cats) + `<div class="nf-grid">${items}</div>`];
  };
  function unitCard(k, research) {
    const u = D.U[k], h = R.hallLv(S), lv = R.unitLv(S, k), ok = R.unlockedUnit(S, k), n = S.army[k] || 0;
    let foot;
    if (u.hall > h) foot = btn('', 'Ab Halle ' + u.hall, 'sm', true);
    else if (!R.lvOf(S, 'kriegerhalle')) foot = btn('', 'Kriegerhalle bauen', 'sm', true);
    else if (!ok) foot = btn('data-sheet="brut"', '🥚 Erst ausbrüten', 'sm');
    else if (research) {
      const smith = R.lvOf(S, 'schmiede'), maxL = D.unitMaxLevel(smith);
      foot = S.forsch && S.forsch.k === k ? `<small>Forschung: <b data-left="${S.forsch.up}">${fmt((S.forsch.up - now()) / 1000)}</b></small>${(S.forsch.up - now()) / 1000 <= D.FREE_FINISH ? btn('data-a="finforsch"', '⚡ Gratis fertig', 'sm ok') : ''}` : lv >= 8 ? btn('', 'Höchststufe', 'sm', true) : lv >= maxL ? btn('', 'Schmiede ausbauen', 'sm', true) : btn(`data-research="${k}"`, `St. ${lv + 1}: ${price('m', D.resCost(k, lv + 1))}<br>${fmt(D.RES_T[lv])}`, 'sm', !!S.forsch);
      if (lv >= 5) foot += `<div class="nf-row">${u.spec.map((s, i) => btn(`data-spec="${k}:${'ab'[i]}"`, s, 'sm' + (S.spec[k] === 'ab'[i] || S.meister[k] ? ' on' : ''), !!S.meister[k])).join('')}</div>`;
    } else foot = `<div class="nf-row" style="margin-top:auto">${btn(`data-train="${k}:1"`, `+1 🍺${short(D.unitCost(k, h))}`, 'sm')}${btn(`data-train="${k}:5"`, '+5', 'sm')}${n ? btn(`data-dismiss="${k}"`, '−', 'sm') : ''}</div>`;
    return `<div class="nf-item ${ok ? '' : 'lock'}">${img('u', k, lv)}<b>${u.n}${n ? ' ×' + n : ''}</b><small>St. ${lv} · ${u.space} Platz${S.meister[k] ? ' · 🏅' : ''}${S.beast[k] && S.beast[k].variant ? ' · ✨' : ''}</small><small>${u.role}<br><span style="color:#ff9a8a">Schwach gegen: ${u.weak}</span></small>${foot}</div>`;
  }
  const byHall = () => D.UKEYS.slice().sort((a, b) => D.U[a].hall - D.U[b].hall);
  SHEETS.army = () => {
    const used = R.spaceOf(S.army), cap = R.armyCap(S);
    return [`Dein Heer ${used}/${cap}`, `<div class="nf-line" style="margin-bottom:8px"><div>🍺 ${num(S.m)} Met<div class="nf-prog"><i style="width:${cap ? Math.min(100, used / cap * 100) : 0}%"></i></div></div>${btn('data-a="refill"', '↻ Letztes Heer', 'sm', !Object.keys(S.last).length)}${R.lvOf(S, 'schmiede') ? btn('data-sheet="research"', '📖 Forschen', 'sm') : ''}</div><div class="nf-grid">${byHall().map(k => unitCard(k)).join('')}</div>`];
  };
  SHEETS.research = () => ['Runenschmiede', `<p style="margin:0 0 8px"><small>Höchste erforschbare Stufe: ${D.unitMaxLevel(R.lvOf(S, 'schmiede'))} · 🍺 ${num(S.m)}</small></p><div class="nf-grid">${byHall().map(k => unitCard(k, true)).join('')}</div>`];
  SHEETS.brut = () => {
    const h = R.hallLv(S), br = S.brut;
    const nest = br ? `<div class="nf-line"><div>Im Nest: ${D.U[br.k].n} ${br.egg ? '(Ei)' : ''}<br><small>schlüpft in <b data-left="${br.up}">${fmt((br.up - now()) / 1000)}</b></small></div>${(br.up - now()) / 1000 <= D.FREE_FINISH ? btn('data-a="finbrut"', '⚡ Gratis fertig', 'sm ok') : ''}</div>` : '';
    return ['Brutstätte', `<div class="nf-list">${nest}</div><p style="margin:8px 0"><small>🍖 ${S.futter} Bestienfutter</small></p><div class="nf-grid">${byHall().filter(k => D.U[k].art === 'Bestie').map(k => {
      const be = S.beast[k], eg = S.eier[k] || 0, lock = D.U[k].hall > h;
      return `<div class="nf-item ${be ? '' : 'lock'}">${img('u', k)}<b>${D.U[k].n}</b><small>${lock ? 'Ab Halle ' + D.U[k].hall : be ? `Bindung ${be.bond}/5${be.variant ? ' · ✨ seltene Farbe' : ''}` : 'noch nicht geschlüpft'}${eg ? ` · 🥚 ${eg}` : ''}</small>${lock ? '' : (!be ? btn(`data-hatch="${k}:0"`, `Ausbrüten ${price('m', D.hatchCost(k))}<br>${fmt(D.hatchTime(k))}`, 'sm', !!br) : btn(`data-feed="${k}"`, `🍖 Füttern (${5 + be.bond * 5})`, 'sm', be.bond >= 5)) + (eg ? btn(`data-hatch="${k}:1"`, '🥚 Ei ausbrüten', 'sm', !!br) : '')}</div>`; }).join('')}</div>`];
  };
  SHEETS.heroes = () => {
    const h = R.hallLv(S);
    return ['Heldenhalle', `<div class="nf-list">${Object.keys(D.H).map(k => {
      const d = D.H[k], x = S.held[k];
      if (!x) return `<div class="nf-line"><div>${d.n}<br><small>Ab Jarlshalle ${d.hall}. ${d.sd}</small></div></div>`;
      const pts = D.talentPoints(x.l) - x.tal.reduce((a, v) => a + v, 0), cap = D.heroLevelCap(k, h);
      const up = x.up ? `<small>Ausbau: <b data-left="${x.up}">${fmt((x.up - now()) / 1000)}</b></small>${(x.up - now()) / 1000 <= D.FREE_FINISH ? btn(`data-finheld="${k}"`, '⚡ Gratis', 'sm ok') : ''}` : x.l >= cap ? btn('', x.l >= d.max ? 'Höchststufe' : 'Erst Halle ausbauen', 'sm', true) : btn(`data-heroup="${k}"`, `Stufe ${x.l + 1}: ${price('g', D.heroCost(k, x.l + 1))} · ${fmt(D.heroTime(x.l + 1))}`, 'sm go');
      const eq = Object.keys(D.SLOTS).map(s => { const it = S.inv.find(i => i.id === x.eq[s]); return btn(`data-slot="${k}:${s}"`, it ? `<span style="color:${D.RARITY[it.r].col}">${itemName(it)}</span>` : D.SLOTS[s].n + ' –', 'sm' + (tab.slot === k + ':' + s ? ' on' : '')); }).join('');
      let pickList = '';
      if (tab.slot && tab.slot.startsWith(k + ':')) { const s = tab.slot.split(':')[1], list = S.inv.filter(i => i.s === s).sort((a, b) => b.r - a.r); pickList = `<div style="flex-basis:100%" class="nf-row nf-wrap">${list.length ? list.map(i => btn(`data-equip="${k}:${i.id}"`, `<span style="color:${D.RARITY[i.r].col}">${itemName(i)} +${Math.round(D.RARITY[i.r].v * 100)} % ${{ dmg: 'Schaden', hp: 'Leben', cd: 'schneller', aura: 'Fähigkeit' }[D.SLOTS[s].stat]}</span>`, 'sm' + (x.eq[s] === i.id ? ' on' : ''))).join('') : '<small>Noch nichts gefunden. Ausrüstung kommt aus den Höhlen und von Bossen.</small>'}</div>`; }
      return `<div class="nf-line">${img('u', k, 1, '')}<div>${d.n} · Stufe ${x.l}/${d.max}<br><small>${d.skill}: ${d.sd}</small></div>${up}<div style="flex-basis:100%" class="nf-row nf-wrap"><small style="align-self:center">Talente (${pts} frei):</small>${D.TALENTS.map((tl, i) => btn(`data-talent="${k}:${i}"`, `${tl.n} ${x.tal[i]}/${D.TAL_MAX}`, 'sm', !pts || x.tal[i] >= D.TAL_MAX)).join('')}${btn(`data-retal="${k}"`, '↺', 'sm')}</div><div style="flex-basis:100%" class="nf-row nf-wrap">${eq}</div>${pickList}</div>`;
    }).join('')}</div><style>#nordfeste .nf-line>img{width:64px;height:56px}</style>${S.inv.length ? `<p><small>${S.inv.length}/60 Ausrüstungsstücke</small> ${btn('data-a="salvage"', 'Gewöhnliche zerlegen → 🍖', 'sm')}</p>` : ''}`];
  };
  SHEETS.spells = () => { const max = R.spellMax(S), have = R.spellCount(S), l = R.lvOf(S, 'hain'); return [`Zauberrunen ${have}/${max}`, `<p><small>🍺 ${num(S.m)} Met · jede Rune kostet ${num(D.spellCost(R.hallLv(S)))}</small></p><div class="nf-grid">${Object.entries(D.SPELLS).map(([k, s]) => `<div class="nf-item"><span style="font-size:52px;color:${s.col}">✦</span><b>${s.n} ×${S.runen[k] || 0}</b><small>${s.d}</small>${btn(`data-carve="${k}"`, k === 'frost' && l < 2 ? 'Ab Hain 2' : 'Ritzen', 'sm', have >= max || (k === 'frost' && l < 2))}</div>`).join('')}</div>`]; };
  SHEETS.trade = () => {
    const x = D.LOOT[R.hallLv(S) - 1], l = R.lvOf(S, 'hafen'), done = S.deal.d === R.dayOf(now()) ? S.deal.done : [];
    const deals = [[0, `💰 ${num(x)} gegen 🍺 ${num(x * 0.8)}`], [1, `🍺 ${num(x)} gegen 💰 ${num(x * 0.8)}`], [2, `${4 + l} 🍖 für 💰 ${num(x * 0.4)}`], [3, `${4 + l} 🍖 für 🍺 ${num(x * 0.4)}`]].concat(l >= 3 ? [[4, `🥚 Überraschungs-Ei für 💰 ${num(x * 2)}`]] : []);
    return ['Händlerschiff', `<div class="nf-list">${deals.map(([i, t]) => `<div class="nf-line"><div>${t}${i > 1 ? '<br><small>einmal pro Tag</small>' : ''}</div>${btn(`data-trade="${i}"`, done.includes(i) ? 'Verkauft' : 'Tauschen', 'sm', done.includes(i))}</div>`).join('')}</div>`];
  };
  SHEETS.quests = () => {
    const row = (q, i, list) => { const def = list.find(d => d.k === q.k); return `<div class="nf-line"><div>${def.t.replace('{n}', q.n)}<div class="nf-prog"><i style="width:${q.have / q.n * 100}%"></i></div><small>${q.have}/${q.n}</small></div>${btn(`data-claim="${i}"`, q.c ? '✓ Erhalten' : 'Abholen', 'sm' + (q.have >= q.n && !q.c ? ' ok pulse' : ''), q.c || q.have < q.n)}</div>`; };
    const x = D.LOOT[R.hallLv(S) - 1], fest = D.FESTS[R.weekOf(now()) % D.FESTS.length];
    return ['Aufgaben', `<div class="nf-list"><div class="nf-line"><div>🎉 Diese Woche: ${fest.n}<br><small>${fest.d}</small></div></div><b>Heute <small>je 💰🍺 ${num(x * 0.25)} und 1 🍖</small></b>${(S.q ? S.q.list : []).map((q, i) => row(q, i, D.QUESTS)).join('')}<b>Woche <small>💰🍺 ${num(x * 1.5)}, Futter, Schiffsholz, Ei</small></b>${S.wk ? row(S.wk, 'w', D.WEEKLY) : ''}</div>`];
  };
  SHEETS.map = () => {
    const regions = D.REGIONS.map((r, i) => [i, `${i + 1}. ${r.n}`]), reg = +tab.map, Rg = D.REGIONS[reg], light = R.lvOf(S, 'leuchtturm');
    const forts = Array.from({ length: 10 }, (_, p) => { const i = reg * 10 + p, F = D.fortInfo(i), open = i === 0 || S.stars[i - 1] > 0, st = S.stars[i] || 0; let scout = '';
      if (light && open) { const c = D.campaignFort(i), n = c.bs.filter(o => D.B[o.k].def).length; scout = `<small>${D.WEATHER[c.weather].icon} ${n} Türme${c.bs.some(o => o.k === 'harpune') ? ' · Harpunen' : ''}${c.bs.some(o => o.k === 'feuer') ? ' · 🐉' : ''}${c.bs.some(o => o.k === 'falle') ? ' · Fallen' : ''}</small>`; }
      const h = R.hallLv(S), loot = D.LOOT[h - 1] * (F.tier >= h - 1 ? 1 : Math.max(0.2, F.tier / (h - 1)));
      return `<div class="nf-item ${open ? '' : 'lock'}"><b>${i + 1}. ${F.n}</b>${stars(st)}<small>Stärke ${F.tier} · Beute ~${short(loot * 1.5)}</small>${scout}${btn(`data-fight="kampagne:${i}"`, open ? 'Angreifen' : '🔒', 'sm go', !open)}</div>`; }).join('');
    return [`Seekarte ★ ${R.starSum(S)}/270`, tabs('map', regions) + `<p style="margin:6px 0"><small>${Rg.special} Boss: ${Rg.bn}.${light ? '' : ' Mit einem Leuchtturm siehst du die Verteidigung vorher.'}</small></p><div class="nf-grid">${forts}</div>`];
  };
  SHEETS.modes = () => {
    const h = R.hallLv(S);
    const line = (icon, title, text, k, need, ok) => `<div class="nf-line"><div>${icon} ${title}<br><small>${text}</small></div>${btn(`data-sheet="${k}"`, ok ? 'Öffnen' : need, 'sm', !ok)}</div>`;
    return ['Fahrten, Modi und mehr', `<div class="nf-list">${line('🔥', 'Überfälle und Clans', 'Andere Spieler angreifen · Clan gründen · Rangliste', 'raids', 'Halle 3', h >= 3)}${line('⛵', 'Wikingerfahrt', 'Mehrere Angriffe in Folge · Schiffsholz und Eier', 'fahrt', 'Werft (Halle 2)', R.lvOf(S, 'werft'))}${line('🏅', 'Prüfungen', 'Festes Heer · Meisterschaft je Einheit', 'trials', 'Thingplatz (Halle 4)', R.lvOf(S, 'thing'))}${line('🕳️', 'Höhlen der Tiefe', '5 Räume mit Segen · Ausrüstung und Eier', 'cave', 'Höhlentor (Halle 5)', R.lvOf(S, 'hoehle'))}${line('🌙', 'Nacht der Ungeheuer', 'Verteidige dein Dorf · Runensplitter', 'night', 'Wellenhorn (Halle 5)', R.lvOf(S, 'horn'))}${line('🔨', 'Götterwahl', S.god.k ? D.GODS[S.god.k].n + ': ' + D.GODS[S.god.k].d : 'Ein Bonus für die Woche', 'god', 'Halle 3', h >= 3)}${line('🗼', 'Endspiel', 'Turm der Tiefe, Wochen-Boss, Ragnarök', 'endgame', 'Halle 10', h >= 10)}${line('🏆', 'Trophäen und Banner', 'Deine Erfolge', 'trophies', '', true)}</div>`];
  };
  SHEETS.fahrt = () => {
    const f = S.fahrt;
    if (f) return ['Wikingerfahrt', `<div class="nf-list"><div class="nf-line"><div>Etappe ${f.leg + 1} von ${f.legs}<div class="nf-prog"><i style="width:${f.leg / f.legs * 100}%"></i></div><small>Heer: ${R.spaceOf(S.army)}/${R.armyCap(S)}. Gefallene bleiben verloren, Überlebende fahren weiter.</small></div>${btn('data-fight="fahrt:0"', '⚔️ Angreifen', 'go')}${btn('data-a="fahrtstop"', 'Abbrechen', 'sm')}</div></div>`];
    const routes = [['Küstenroute', 3, 2], ['Nebelroute', 4, 2], ['Sturmroute', 6, 3]];
    return ['Wikingerfahrt', `<p><small>Wähle eine Route. 🪵 ${S.holz}/60 Schiffsholz.</small></p><div class="nf-list">${routes.map(([n, legs, w], i) => `<div class="nf-line"><div>${n}<br><small>${legs} Angriffe · je ${w} 🪵 · am Ende Futter${legs >= 6 ? ' und fast sicher ein Ei' : ' und vielleicht ein Ei'}</small></div>${btn(`data-fahrt="${i}"`, legs >= 6 && R.lvOf(S, 'werft') < 2 ? 'Werft 2' : 'Ablegen', 'sm go', legs >= 6 && R.lvOf(S, 'werft') < 2)}</div>`).join('')}</div>`];
  };
  SHEETS.cave = () => {
    const c = S.cave, cost = D.nice(D.LOOT[R.hallLv(S) - 1] * 0.2);
    if (c && c.pick) return ['Wähle einen Segen', `<div class="nf-grid">${c.pick.map(k => { const b = R.BLESSINGS.find(x => x.k === k); return `<div class="nf-item"><span style="font-size:42px">🔮</span><b>${b.n}</b><small>${b.d}</small>${btn(`data-bless="${k}"`, 'Wählen', 'sm ok')}</div>`; }).join('')}</div>`];
    if (c) return ['Höhlen der Tiefe', `<div class="nf-line"><div>Raum ${c.room + 1} von 5<br><small>Segen: ${c.bless.map(k => R.BLESSINGS.find(x => x.k === k).n).join(', ') || 'noch keine'}</small></div>${btn('data-fight="hoehle:0"', '⚔️ Hinein', 'go')}${btn('data-a="cavestop"', 'Umkehren', 'sm')}</div>`];
    return ['Höhlen der Tiefe', `<div class="nf-line"><div>5 Räume mit deinem Held und deinem Heer<br><small>Truppen gehen nicht verloren. Ausrüstung nach Raum 3 und 5. Eintritt ${price('m', cost)}.</small></div>${btn('data-a="cavestart"', 'Hinabsteigen', 'go')}</div>`];
  };
  SHEETS.night = () => ['Nacht der Ungeheuer', `<div class="nf-line"><div>Verteidige dein Dorf gegen ${8 + R.lvOf(S, 'horn') * 2} Wellen<br><small>Deine ersten zwei Helden kämpfen mit, Runen helfen. Bester Lauf: Welle ${S.night.best}. Volle Belohnung 3× am Tag. 💠 ${S.split}</small></div>${btn('data-fight="nacht:0"', '📯 Ins Horn stoßen', 'go')}</div><p><small>Splitter setzt du ein, indem du einen Turm oder eine Falle antippst.</small></p>`];
  SHEETS.trials = () => ['Prüfungen', `<div class="nf-grid">${byHall().map(k => { const lock = D.U[k].hall > R.hallLv(S); return `<div class="nf-item ${lock ? 'lock' : ''}">${img('u', k)}<b>${D.U[k].n}</b><small>${S.meister[k] ? '🏅 Meisterschaft' : lock ? 'Ab Halle ' + D.U[k].hall : '2 Sterne für Meisterschaft'}</small>${btn(`data-fight="pruefung:${k}"`, S.meister[k] ? 'Noch einmal' : 'Antreten', 'sm go', lock)}</div>`; }).join('')}</div>`];
  SHEETS.god = () => ['Götterwahl', `<div class="nf-grid">${Object.entries(D.GODS).map(([k, g]) => `<div class="nf-item"><span style="font-size:42px">${{ odin: '👁️', thor: '⚡', freya: '🌾' }[k]}</span><b>${g.n}</b><small>${g.d}</small>${btn(`data-god="${k}"`, S.god.k === k ? '✓ Gewählt' : 'Wählen', 'sm' + (S.god.k === k ? ' on' : ''), S.god.k === k || (!!S.god.k && S.god.w === R.weekOf(now())))}</div>`).join('')}</div><p><small>Wechsel einmal pro Woche möglich.</small></p>`];
  SHEETS.endgame = () => {
    const th = [20000, 60000, 150000], can = th.filter(v => S.boss.v >= v).length > S.boss.claimed;
    return ['Endspiel', `<div class="nf-list"><div class="nf-line"><div>🗼 Turm der Tiefe<br><small>Erreicht: Ebene ${S.tower}. Jede Ebene wird stärker.</small></div>${btn('data-fight="turm:0"', 'Ebene ' + (S.tower + 1), 'sm go')}</div><div class="nf-line"><div>🐍 Wochen-Boss Weltenschlange<br><small>Bester Schaden diese Woche: ${num(S.boss.v)}. Belohnungen bei ${th.map(num).join(' / ')}.</small></div>${btn('data-fight="boss:0"', 'Kämpfen', 'sm go')}${btn('data-a="bossclaim"', 'Belohnung', 'sm ok', !can)}</div><div class="nf-line"><div>🏆 Ranglisten</div>${btn('data-sheet="ranking"', 'Ansehen', 'sm')}</div><div class="nf-line"><div>🌋 Ragnarök (bisher ${S.rag}×)<br><small>Neu auf einer anderen Insel beginnen: +10 % Beute und Ertrag. Banner, Bestien, Ausrüstung und Meisterschaften bleiben.</small></div>${btn('data-a="ragnarok"', tab.rag ? 'Wirklich neu beginnen?' : 'Ragnarök', 'sm' + (tab.rag ? ' go' : ''))}</div></div>`];
  };
  let ranking = null;
  async function loadRanking() { ranking = null; await flush(); ranking = await call('nf_rank', {}); if (sheet === 'ranking') renderSheet(); }
  SHEETS.ranking = () => { const list = (a, u) => a && a.length ? a.map((r, i) => `<div class="nf-line"><div>${i + 1}. ${String(r.n).replace(/[<>&]/g, '')}</div><b>${u(r.v)}</b></div>`).join('') : '<small>Noch keine Einträge.</small>'; return ['Ranglisten', ranking ? `<div class="nf-list"><b>Turm der Tiefe</b>${list(ranking.tower, v => 'Ebene ' + v)}<b>Wochen-Boss</b>${list(ranking.boss, num)}</div>` : '<small>Lade …</small>']; };
  SHEETS.trophies = () => {
    const bosses = D.REGIONS.filter((_, i) => S.stars[i * 10 + 9] > 0).length, max = 1 + Math.floor(S.legend / 20) + bosses;
    return ['Trophäen', `<div class="nf-list"><div class="nf-line"><div>★ Sterne</div><b>${R.starSum(S)}/270</b></div><div class="nf-line"><div>Besiegte Bosse</div><b>${bosses}/9</b></div><div class="nf-line"><div>Meisterschaften</div><b>${Object.keys(S.meister).length}/22</b></div><div class="nf-line"><div>Seltene Farben</div><b>${Object.values(S.beast).filter(b => b.variant).length}</b></div><div class="nf-line"><div>Legendenstufe <small>(ab Halle 10)</small></div><b>${Math.floor(S.legend / 20)}</b></div><b>Bannerfarbe</b><div class="nf-row nf-wrap">${D.BANNERS.map((c, i) => `<button class="nf-b sm ${S.banner === i ? 'on' : ''}" data-banner="${i}" ${i > max ? 'disabled' : ''} style="background:${c};width:44px;height:36px"></button>`).join('')}</div><small>Neue Farben durch Bosse und Legendenstufen.</small></div>`];
  };
  SHEETS.hall = () => {
    const h = R.hallLv(S), next = Math.min(10, h + 1);
    const news = h < 10 ? Object.keys(D.B).filter(k => D.B[k].c[next - 1] > D.B[k].c[h - 1]).map(k => `${D.B[k].n} +${D.B[k].c[next - 1] - D.B[k].c[h - 1]}`) : [];
    const un = h < 10 ? D.UKEYS.filter(k => D.U[k].hall === next).map(k => D.U[k].n).concat(Object.values(D.H).filter(x => x.hall === next).map(x => x.n)) : [];
    const b = R.builders(S), req = D.BUILDER_REQ[b];
    return [`Jarlshalle Stufe ${h}`, `<div class="nf-list">${h < 10 ? `<div class="nf-line"><div>Mit Stufe ${next} kommt dazu<br><small>${news.join(' · ')}</small>${un.length ? `<br><small style="color:#9fe06a">Neu: ${un.join(', ')}</small>` : ''}</div></div>` : ''}<div class="nf-line"><div>Baumeister ${b}/5<br><small>${req ? `Nächster ab Halle ${req.hall} und ${req.stars} Sternen (du hast ${R.starSum(S)}).` : 'Alle da.'}</small></div></div><div class="nf-line"><div>Lagergrenze</div><b>${num(R.cap(S))}</b></div></div>`];
  };
  SHEETS.settings = () => ['Einstellungen', `<div class="nf-list"><div class="nf-line"><div>Klänge</div>${btn('data-a="sound"', soundOn ? 'An' : 'Aus', 'sm' + (soundOn ? ' on' : ''))}</div><div class="nf-line"><div>Grafik<br><small>„Sparsam“ schaltet Schatten und Rauch ab.</small></div>${btn('data-a="quality"', quality === 'hoch' ? 'Schön' : 'Sparsam', 'sm on')}</div></div>`];
  SHEETS.result = () => {
    const r = result, win = r.mode === 'nacht' ? r.waves > 0 : r.mode === 'tutdef' ? true : r.mode === 'boss' ? true : r.stars > 0;
    let more = '';
    if (r.mode === 'fahrt' && S.fahrt) more = btn('data-fight="fahrt:0"', `Nächste Etappe ${S.fahrt.leg + 1}/${S.fahrt.legs}`, 'go');
    if (r.mode === 'hoehle' && S.cave) more = btn('data-a="tocave"', 'Segen wählen', 'ok');
    if (r.mode === 'pvp') { more = r.wait ? '' : btn('data-a="toraids"', 'Weitere Gegner', 'go'); if (r.wait) return ['Überfall', '<div style="text-align:center"><p>Beute wird gezählt …</p></div>']; }
    const head = r.mode === 'nacht' ? `Welle ${r.waves} überstanden` : r.mode === 'tutdef' ? 'Abgewehrt!' : r.mode === 'boss' ? `${num(r.bossDmg)} Schaden` : win ? 'SIEG!' : 'Rückzug';
    const big = ['nacht', 'tutdef', 'boss'].includes(r.mode) ? '' : `<div class="nf-big">${[0, 1, 2].map(i => `<span style="color:${i < r.stars ? '#ffd23f' : '#6a5030'}">★</span>`).join('')}</div><p>${r.pct} % zerstört</p>`;
    return [head, `<div style="text-align:center">${big}<p style="line-height:2">${r.err ? clean(r.err) : rw(r) || (win ? '' : 'Beim nächsten Mal!')}</p>${r.tr != null ? `<p>🏆 ${sign(r.tr)} Trophäen${r.clan ? ` · 🛡️ ${r.clan}★ für deinen Clan` : ''}</p>` : ''}${r.done ? '<p>🎉 Geschafft!</p>' : ''}${r.full ? '<p><small>Dein Lager ist voll. Baue Schatzkammern aus.</small></p>' : ''}<div class="nf-row">${more}${btn('data-a="home"', 'Zurück ins Dorf', more ? '' : 'go')}</div></div>`];
  };

  // ---------- Kampf ----------
  function startFight(mode, ref) {
    if (!act('fightStart', { mode, ref })) { if (!R.spaceOf(S.army) && mode !== 'nacht') openSheet('army'); return; }
    const enc = R.encounter(S, mode, S.fight.ref, S.fight.t), L = R.loadout(S, enc, now());
    beginBattle(enc, L, (S.seed + S.stats.raids * 13) % 99991 + 1);
  }
  function beginBattle(enc, L, seed) {
    battle = K.create(enc, L, S.b, seed);
    pick = Object.keys(battle.left)[0] || battle.heroLeft[0] || null; spellPick = null; acc = 0; endT = 0; result = null;
    sheet = null; sel = placing = moving = ghost = null; hudCache = {};
    W.setTheme(enc.theme || 0, { weather: enc.weather, cave: enc.cave, night: enc.night }); W.fit(true); snd('horn'); ui();
  }
  // ---------- Überfälle auf andere Spieler und Clans (Spieler-Idee v115) ----------
  const PREP = 60; // so lange darf man sich das fremde Dorf ansehen, bevor der Angriff beginnen muss
  let pvp = null, foes = null, pvpBusy = false, pvpStarting = false, prep = 0;
  const clean = s => String(s == null ? '' : s).replace(/[<>&"]/g, '');
  const ago = t => { const m = Math.max(0, (now() - t) / 6e4); return m < 60 ? `vor ${Math.max(1, Math.round(m))} Min.` : m < 1440 ? `vor ${Math.round(m / 60)} Std.` : `vor ${Math.round(m / 1440)} Tg.`; };
  // erst alle offenen Aktionen abschicken: diese Anfragen ändern den Spielstand direkt auf dem Server
  async function settled() { for (let i = 0; i < 40; i++) { if (!sending && !queue.length) return true; if (!sending) { clearTimeout(sendT); await flush(); } else await new Promise(r => setTimeout(r, 200)); } return false; }
  function takeSave(r) { if (!r.save) return; if (r.now) offset = r.now - Date.now(); if (queue.length || sending) return; const id = sel && sel.id; S = r.save; if (id) sel = S.b.find(o => o.id === id) || null; }
  async function pvpCall(args) {
    for (let i = 0; pvpBusy && i < 50; i++) await new Promise(ok => setTimeout(ok, 100)); if (pvpBusy) return null; pvpBusy = true;
    try { if (!(await settled())) { say('Keine Verbindung zum Server.'); return null; } const r = await call('nf_pvp', args); if (r.error) { say(r.error); return null; } return r; } finally { pvpBusy = false; }
  }
  async function loadPvp(withFoes) {
    const r = await pvpCall({ do: 'info' }); if (r) pvp = r;
    if (r && withFoes && r.ready) { const f = await pvpCall({ do: 'suche' }); if (f) foes = f.foes; }
    ui();
  }
  async function clanAct(args) { const r = await pvpCall(args); if (!r) return; pvp = r; takeSave(r); if (r.out) { snd('win'); say(`Clan-Belohnung: 💰 ${num(r.out.g)} 🍺 ${num(r.out.m)}`); } else snd('magic'); ui(); }
  async function startPvp(name) {
    if (!R.spaceOf(S.army) && !Object.keys(S.held).length) { say('Heuere zuerst Krieger an.'); return openSheet('army'); }
    if (pvpStarting) return; pvpStarting = true; const r = await pvpCall({ do: 'start', n: name }); pvpStarting = false; if (!r) return loadPvp(true);
    if (page.hidden || battle) return sendPvp({ cancel: 1 });
    takeSave(r); prep = PREP; beginBattle(r.enc, R.loadout(S, r.enc, now()), r.seed);
  }
  // Ergebnis melden; ohne Verbindung mehrmals versuchen
  async function sendPvp(args) {
    for (let i = 0; i < 12; i++) { const r = await call('nf_pvp', { do: 'ende', ...args }); if (!r.net) { takeSave(r); foes = null; return r; } await new Promise(ok => setTimeout(ok, 4000)); }
    return { error: 'Keine Verbindung zum Server. Der Überfall konnte nicht gewertet werden.' };
  }
  function cancelPvp() { const p = sendPvp({ cancel: 1 }); goHome(); p.then(r => { if (r.error) say(r.error); }); }
  function finishPvp(res) {
    const mine = result = { mode: 'pvp', ref: battle.enc.ref, pct: res.pct, stars: res.stars, wait: 1 };
    snd(res.stars ? 'win' : 'lose'); if (res.stars) W.celebrate(); sheet = 'result'; ui();
    sendPvp({ r: res }).then(r => { if (r.error) say(r.error); if (result === mine) { result = { ...mine, ...(r.out || {}), wait: 0, err: r.error || '' }; ui(); } });
  }
  const pvpTabs = () => `<div class="nf-row" style="justify-content:flex-start">${btn('data-sheet="raids"', '⚔️ Überfälle', 'sm' + (sheet === 'raids' ? ' on' : ''))}${btn('data-sheet="clan"', '🛡️ Clan', 'sm' + (sheet === 'clan' ? ' on' : ''))}${btn('data-sheet="pvptop"', '🏆 Rangliste', 'sm' + (sheet === 'pvptop' ? ' on' : ''))}</div>`;
  const sign = v => (v > 0 ? '+' : '') + v;
  SHEETS.raids = () => {
    if (!pvp) return ['Überfälle', pvpTabs() + '<small>Lade …</small>'];
    if (!pvp.ready) return ['Überfälle', pvpTabs() + '<div class="nf-line"><div>Ab Jarlshalle 3<br><small>Dann kannst du die Dörfer anderer Spieler überfallen. Bis dahin greift dich auch niemand an.</small></div></div>'];
    const shield = pvp.sh > now() ? `🛡️ Schutzschild noch ${fmt((pvp.sh - now()) / 1000)}. Wenn du angreifst, endet er.` : 'Kein Schutzschild aktiv.';
    const list = !foes ? '<small>Suche Gegner …</small>' : foes.length ? foes.map(f => `<div class="nf-line"><div>${clean(f.n)} <small>${f.clan ? '· ' + clean(f.clan) : ''}</small><br><small>Halle ${f.h} · ${f.def} Türme · 🏆 ${f.tr} · bis zu 💰 ${short(f.g)} 🍺 ${short(f.m)} + Siegprämie</small></div>${btn(`data-raid="${clean(f.n)}"`, 'Überfallen', 'sm go', pvp.left < 1)}</div>`).join('') : '<small>Gerade ist kein passendes Dorf frei. Schau später noch einmal vorbei.</small>';
    const log = pvp.log.map(e => `<div class="nf-line"><div>${e.d ? (e.s ? '🔥' : '🛡️') : (e.s ? '⚔️' : '💨')} ${e.d ? `${clean(e.n)} hat dich ${e.s ? 'überfallen' : 'angegriffen und verloren'}` : `Dein Überfall auf ${clean(e.n)}`}<br><small>${ago(e.t)} · ${e.p} % ${'★'.repeat(e.s)} · 🏆 ${sign(e.tr)}${e.g || e.m ? ` · ${e.d ? '−' : '+'}💰 ${short(e.g)} ${e.d ? '−' : '+'}🍺 ${short(e.m)}` : ''}</small></div>${e.rev ? btn(`data-raid="${clean(e.n)}"`, 'Revanche', 'sm go', pvp.left < 1) : ''}</div>`).join('');
    return ['Überfälle', `${pvpTabs()}<div class="nf-list"><div class="nf-line"><div>🏆 ${pvp.tr} Trophäen <small>· ${pvp.w} Siege, ${pvp.l} Niederlagen</small><br><small>${shield}<br>Heute noch ${pvp.left} von ${pvp.max} Überfällen. Dein Dorf bleibt bei Angriffen heil, du verlierst höchstens 8 % deiner Vorräte.</small></div>${btn('data-a="foes"', '🔄 Neue Gegner', 'sm')}</div>${list}${log ? '<b>Letzte Kämpfe</b>' + log : ''}</div>`];
  };
  SHEETS.clan = () => {
    if (!pvp) return ['Clan', pvpTabs() + '<small>Lade …</small>'];
    const c = pvp.clan, field = (id, ph) => `<input class="nf-in" id="${id}" maxlength="20" placeholder="${ph}" autocomplete="off">`;
    if (!c) return ['Clan', `${pvpTabs()}<div class="nf-list">${pvp.ready ? `<div class="nf-line"><div>Eigenen Clan gründen<br><small>Kostet ${price('g', pvp.cost)}. Bis zu 12 Mitglieder, gemeinsames Wochenziel.</small></div>${field('nf-clan', 'Name des Clans')}${btn('data-a="clannew"', 'Gründen', 'sm ok')}</div>` : '<div class="nf-line"><div>Clans gibt es ab Jarlshalle 3.</div></div>'}<b>Clans</b>${pvp.clans.length ? pvp.clans.map(x => `<div class="nf-line"><div>${clean(x.n)}<br><small>${x.c}/${x.max} Mitglieder · 🏆 ${x.tr} · Anführer ${clean(x.o)}</small></div>${btn(`data-clan="clan_rein:${x.id}"`, x.asked ? 'Anfrage zurückziehen' : x.c >= x.max ? 'Voll' : x.open ? 'Beitreten' : 'Anfragen', 'sm', !pvp.ready || (!x.asked && x.c >= x.max))}</div>`).join('') : '<small>Noch gibt es keinen Clan. Gründe den ersten!</small>'}</div>`];
    const last = c.goals[c.goals.length - 1], x = D.LOOT[R.hallLv(S) - 1] * 0.5;
    const req = c.req.map(n => `<div class="nf-line"><div>${clean(n)} möchte beitreten</div>${btn(`data-clann="clan_ja:${clean(n)}"`, 'Annehmen', 'sm ok')}${btn(`data-clann="clan_nein:${clean(n)}"`, 'Ablehnen', 'sm')}</div>`).join('');
    return [clean(c.n), `${pvpTabs()}<div class="nf-list"><div class="nf-line"><div>Wochenziel: ${c.wk} Sterne aus Überfällen<div class="nf-prog"><i style="width:${Math.min(100, c.wk / last * 100)}%"></i></div><small>${c.goals.map((g, i) => `${i < c.done ? '✓' : g + '★'} 💰🍺 ${num(x * (i + 1))}`).join(' · ')}<br>Von dir: ${c.own}. Für die Belohnung brauchst du mindestens einen eigenen Stern.</small></div>${btn('data-clan="clan_preis:"', 'Abholen', 'sm' + (c.can ? ' ok pulse' : ''), !c.can)}</div>${req ? '<b>Anfragen</b>' + req : ''}<b>Mitglieder ${c.c}/${c.max} <small>· 🏆 ${c.tr}</small></b>${c.members.map(m => `<div class="nf-line"><div>${m.lead ? '👑 ' : ''}${clean(m.n)}<br><small>Halle ${m.h} · 🏆 ${m.tr} · diese Woche ${m.wk}★</small></div>${c.leader && !m.lead ? btn(`data-clann="clan_kick:${clean(m.n)}"`, tab.kick === m.n ? 'Wirklich?' : 'Entfernen', 'sm' + (tab.kick === m.n ? ' go' : '')) : ''}</div>`).join('')}${c.leader ? `<div class="nf-line"><div>Beitritt<br><small>${c.open ? 'Jeder kann sofort beitreten.' : 'Neue Mitglieder müssen anfragen.'}</small></div>${btn('data-clan="clan_offen:"', c.open ? 'Offen' : 'Auf Anfrage', 'sm' + (c.open ? ' on' : ''))}</div>` : ''}${btn('data-a="clanleave"', tab.leave ? 'Wirklich verlassen?' : 'Clan verlassen', 'sm' + (tab.leave ? ' go' : ''))}</div>`];
  };
  SHEETS.pvptop = () => {
    if (!pvp) return ['Rangliste', pvpTabs() + '<small>Lade …</small>'];
    const row = (i, n, s, v) => `<div class="nf-line"><div>${i + 1}. ${clean(n)} <small>${s}</small></div><b>${v}</b></div>`;
    return ['Rangliste', `${pvpTabs()}<div class="nf-list"><b>Spieler</b>${pvp.top.map((r, i) => row(i, r.n, r.clan ? '· ' + clean(r.clan) : '', '🏆 ' + r.v)).join('') || '<small>Noch keine Einträge.</small>'}<b>Clans</b>${pvp.clans.map((c, i) => row(i, c.n, `· ${c.c} Mitglieder`, '🏆 ' + c.tr)).join('') || '<small>Noch keine Clans.</small>'}</div>`];
  };
  // gibt true zurück, wenn der Knopf zu Überfällen oder Clans gehörte
  function pvpClick(d, a) {
    if (d.raid) { startPvp(d.raid); return true; }
    if (d.clan) { const [k, id] = d.clan.split(':'); clanAct({ do: k, id }); return true; }
    if (d.clann) { const i = d.clann.indexOf(':'), k = d.clann.slice(0, i), n = d.clann.slice(i + 1); if (k === 'clan_kick' && tab.kick !== n) { tab.kick = n; ui(); return true; } tab.kick = null; clanAct({ do: k, n }); return true; }
    if (a === 'foes') { foes = null; ui(); pvpCall({ do: 'suche' }).then(r => { foes = r ? r.foes : []; ui(); }); return true; }
    if (a === 'clannew') { const i = page.querySelector('#nf-clan'); clanAct({ do: 'clan_neu', n: i ? i.value : '' }); return true; }
    if (a === 'clanleave') { if (!tab.leave) { tab.leave = 1; ui(); return true; } tab.leave = 0; clanAct({ do: 'clan_raus' }); return true; }
    return false;
  }
  function raidNews(list) { if (!list || !list.length) return; const lost = list.filter(e => e.s); const g = lost.reduce((s, e) => s + e.g, 0), m = lost.reduce((s, e) => s + e.m, 0); say(lost.length ? `🔥 ${list.length === 1 ? list[0].n + ' hat dein Dorf überfallen' : `Dein Dorf wurde ${list.length}× angegriffen`}: −💰 ${num(g)} −🍺 ${num(m)}. Revanche unter „Mehr“.` : `🛡️ Dein Dorf hat ${list.length === 1 ? 'einen Angriff von ' + list[0].n : list.length + ' Angriffe'} abgewehrt!`); }

  function finishFight() {
    const mode = battle.enc.mode, ref = battle.enc.ref, res = K.result(battle);
    if (mode === 'pvp') return finishPvp(res);
    if (mode === 'tutdef') res.waves = 1;
    const r = act('fightEnd', { r: res });
    result = { mode, ref, pct: res.pct, stars: res.stars, waves: res.waves, bossDmg: res.bossDmg, ...(r && r.out ? r.out : {}) };
    if (mode === 'tut' && result.stars) tutSeen['won' + ref] = 1;
    if (mode === 'tutdef') tutSeen.def = 1;
    const win = result.stars > 0 || (mode === 'nacht' && result.waves > 0) || mode === 'tutdef';
    snd(win ? 'win' : 'lose'); if (win) W.celebrate();
    sheet = 'result'; ui();
  }
  function goHome() {
    battle = null; sheet = null; result = null; hudCache = {}; W.setTheme(0, { rag: S.rag }); W.fit(false);
    ui();
  }
  function banner(text) { const d = document.createElement('div'); d.className = 'nf-banner'; d.textContent = text; page.appendChild(d); setTimeout(() => d.remove(), 2300); }
  function listen() { // Klänge zu Kampfereignissen, bevor die Welt sie verbraucht
    for (const e of battle.ev) {
      if (e.t === 'boom' || (e.t === 'bdie' && !e.b.wall)) snd('boom');
      else if (e.t === 'hit') snd('hit'); else if (e.t === 'fire') snd('arrow'); else if (e.t === 'spell' || e.t === 'rebirth') snd('magic'); else if (e.t === 'skill') snd('horn');
      else if (e.t === 'wave') { banner('Welle ' + e.n); snd('horn'); }
    }
  }
  function deployAt(p) {
    if (battle.over) return false;
    if (spellPick) { if (K.cast(battle, spellPick, p.x, p.y)) { if (!battle.runen[spellPick]) spellPick = null; return true; } spellPick = null; return false; }
    if (battle.defense || !pick) return false;
    if (!K.deploy(battle, pick, p.x, p.y)) return false;
    snd('deploy');
    if (D.H[pick] || !(battle.left[pick] > 0)) pick = Object.keys(battle.left).find(k => battle.left[k] > 0) || battle.heroLeft[0] || null;
    return true;
  }

  // ---------- Bauen und Tippen ----------
  function startPlacing(k) {
    sheet = null; sel = moving = null; placing = k;
    const s = D.B[k].s, c = W.unproject(page.clientWidth / 2, page.clientHeight * 0.55);
    const cx = Math.round((c.x > -90 ? c.x : D.N / 2) - s / 2), cy = Math.round((c.y > -90 ? c.y : D.N / 2) - s / 2);
    ghost = null;
    for (let r = 0; r < 20 && !ghost; r++) for (let dx = -r; dx <= r && !ghost; dx++) for (let dy = -r; dy <= r && !ghost; dy++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && R.canPlace(S, k, cx + dx, cy + dy)) ghost = { x: cx + dx, y: cy + dy };
    ui();
  }
  function place() {
    const k = placing; if (!k || !ghost) return;
    if (!act('build', { k, x: ghost.x, y: ghost.y })) return;
    snd('build');
    const max = D.B[k].c[R.hallLv(S) - 1];
    if (k !== 'palisade' || R.count(S, k) >= max) { placing = null; ghost = null; }
    else ghost = { x: ghost.x, y: ghost.y };
    ui();
  }
  const buildingAt = (x, y) => S.b.find(o => x >= o.x && y >= o.y && x < o.x + D.B[o.k].s && y < o.y + D.B[o.k].s);
  function collect(o) {
    const r = act('collect', o ? { id: o.id } : {}, !!o); if (!r) return false;
    snd('coin'); tutSeen.collect = 1;
    for (const m of S.b) if ((m.k === 'mine' || m.k === 'brauerei') && (!o || m.id === o.id)) W.coinRain(m.x + 1, m.y + 1, m.k === 'mine' ? '#ffd23f' : '#ffb060');
    const at = o || S.b.find(m => m.k === 'halle');
    if (at) W.float(at.x + 1, at.y + 1, 2.2, [r.out.g ? '+' + num(r.out.g) + ' 💰' : '', r.out.m ? '+' + num(r.out.m) + ' 🍺' : ''].join(' ').trim(), '#ffe45a');
    return true;
  }
  function tap(sx, sy) {
    if (sheet || introOn) return;
    const p = W.unproject(sx, sy), x = Math.floor(p.x), y = Math.floor(p.y);
    if (battle) { if (!deployAt(p) && !battle.defense && pick && !battle.over) say(battle.left[pick] > 0 || D.H[pick] ? 'Zu nah an den Gebäuden.' : 'Keine mehr übrig.'); return ui(); }
    if (placing || moving) {
      const k = placing || moving.k, s = D.B[k].s, g = { x: Math.round(p.x - s / 2), y: Math.round(p.y - s / 2) };
      if (placing) { const same = ghost && ghost.x === g.x && ghost.y === g.y; ghost = g; if (placing === 'palisade' || same) place(); else ui(); return; }
      if (!R.canPlace(S, k, g.x, g.y, moving)) { ghost = g; return say('Hier ist kein Platz.'); }
      if (act('move', { id: moving.id, x: g.x, y: g.y })) { sel = S.b.find(o => o.id === moving.id); moving = ghost = null; snd('build'); } return ui();
    }
    const o = buildingAt(x, y);
    if (o && (o.k === 'mine' || o.k === 'brauerei') && o.l && !o.up && (o.buf || 0) >= Math.max(25, D.MINE_H[o.l - 1] * 0.15)) collect(o);
    sel = o || null; if (o) snd('tap'); ui();
  }
  function onClick(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const d = b.dataset, a = d.a;
    snd('tap');
    if (pvpClick(d, a)) return;
    if (d.sheet) return openSheet(d.sheet);
    if (d.tab) { const [k, v] = d.tab.split(':'); tab[k] = v; return ui(); }
    if (d.build) return startPlacing(d.build);
    if (d.fight) { const [m, r] = d.fight.split(':'); if (battle && battle.over) goHome(); return startFight(m, m === 'pruefung' ? r : +r); }
    if (d.pick) { pick = d.pick; spellPick = null; return ui(); }
    if (d.hero) { const u = battle.units.find(v => v.k === d.hero && v.hero); if (u) { if (!K.ability(battle, u) && u.scd > 0) say('Noch nicht bereit.'); } else { pick = d.hero; spellPick = null; } return ui(); }
    if (d.spell) { spellPick = spellPick === d.spell ? null : d.spell; return ui(); }
    if (d.train) { const [k, n] = d.train.split(':'); act('train', { k, n: +n }); return ui(); }
    if (d.dismiss) { act('dismiss', { k: d.dismiss, n: 1 }); return ui(); }
    if (d.research) { act('research', { k: d.research }); return ui(); }
    if (d.spec) { const [k, s] = d.spec.split(':'); act('spec', { k, s }); return ui(); }
    if (d.hatch) { const [k, egg] = d.hatch.split(':'); if (act('hatch', { k, egg: +egg })) snd('magic'); return ui(); }
    if (d.feed) { if (act('feed', { k: d.feed })) snd('magic'); return ui(); }
    if (d.heroup) { act('heroUp', { k: d.heroup }); return ui(); }
    if (d.finheld) { act('finish', { what: 'held', id: d.finheld }); return ui(); }
    if (d.talent) { const [k, i] = d.talent.split(':'); act('talent', { k, i: +i }); return ui(); }
    if (d.retal) { act('resetTalents', { k: d.retal }); return ui(); }
    if (d.slot) { tab.slot = tab.slot === d.slot ? null : d.slot; return ui(); }
    if (d.equip) { const [k, id] = d.equip.split(':'); act('equip', { k, item: +id }); tab.slot = null; return ui(); }
    if (d.carve) { if (act('carve', { k: d.carve })) snd('magic'); return ui(); }
    if (d.trade != null) { const r = act('trade', { i: +d.trade }); if (r) { snd('coin'); if (r.out) say('Du bekommst ein Ei: ' + (r.out.egg ? D.U[r.out.egg].n : 'Futter')); } return ui(); }
    if (d.claim != null) { const r = act('claim', { i: d.claim === 'w' ? 'w' : +d.claim }); if (r) { snd('win'); say('Belohnung erhalten!'); } return ui(); }
    if (d.fahrt != null) { if (act('fahrtStart', { i: +d.fahrt })) snd('horn'); return ui(); }
    if (d.bless) { act('bless', { k: d.bless }); snd('magic'); return ui(); }
    if (d.god) { if (act('god', { k: d.god })) snd('magic'); return ui(); }
    if (d.banner != null) { act('banner', { i: +d.banner }); return ui(); }
    if (a === 'turnl' || a === 'turnr') { W.cam.yaw += (a === 'turnl' ? -1 : 1) * Math.PI / 4; camMoved++; return; }
    if (a === 'back') return close();
    if (a === 'settings') return openSheet('settings');
    if (a === 'close') { sheet = null; tipQueue = []; tab.rag = 0; return ui(); }
    if (a === 'cancel') { placing = moving = ghost = null; return ui(); }
    if (a === 'confirm') return place();
    if (a === 'desel') { sel = null; return ui(); }
    if (a === 'move' && sel) { moving = sel; ghost = { x: sel.x, y: sel.y }; return ui(); }
    if (a === 'up' && sel) { if (act('upgrade', { id: sel.id })) snd('build'); return ui(); }
    if (a === 'finish' && sel) { if (act('finish', { id: sel.id })) snd('magic'); return ui(); }
    if (a === 'holz' && sel) { if (act('holz', { id: sel.id })) snd('build'); return ui(); }
    if (a === 'rune' && sel) { if (act('rune', { id: sel.id })) snd('magic'); return ui(); }
    if (a === 'collect') { collect(); return ui(); }
    if (a === 'collect1' && sel) { if (!collect(sel)) say('Noch nichts zu holen oder das Lager ist voll.'); return ui(); }
    if (a === 'refill') { act('refill'); return ui(); }
    if (a === 'finforsch') { act('finish', { what: 'forsch' }); return ui(); }
    if (a === 'finbrut') { act('finish', { what: 'brut' }); return ui(); }
    if (a === 'salvage') { const worn = new Set(Object.values(S.held).flatMap(h => Object.values(h.eq))); for (const it of S.inv.filter(i => i.r === 0 && !worn.has(i.id))) act('salvage', { item: it.id }, true); return ui(); }
    if (a === 'fahrtstop') { act('fahrtStop'); return ui(); }
    if (a === 'cavestart') { act('caveStart'); return ui(); }
    if (a === 'cavestop') { act('caveStop'); return ui(); }
    if (a === 'tocave') { goHome(); return openSheet('cave'); }
    if (a === 'bossclaim') { const r = act('bossClaim'); if (r) { snd('win'); say('Boss-Belohnung erhalten!'); } return ui(); }
    if (a === 'ragnarok') { if (!tab.rag) { tab.rag = 1; return ui(); } tab.rag = 0; if (act('ragnarok')) { sheet = null; sel = null; W.setTheme(0, { rag: S.rag }); W.clear(); startIntro(); } return ui(); }
    if (a === 'sound') { soundOn = !soundOn; try { localStorage.setItem('fsg.nf.ton', soundOn ? '1' : '0'); } catch {} return ui(); }
    if (a === 'quality') { quality = quality === 'hoch' ? 'sparsam' : 'hoch'; try { localStorage.setItem('fsg.nf.grafik', quality); } catch {} W.setQuality(quality); return ui(); }
    if (a === 'speed') { speed = speed === 1 ? 2 : speed === 2 ? 3 : 1; return ui(); }
    if (a === 'endbattle') { if (!battle.started) { if (battle.enc.pvp) return cancelPvp(); act('fightCancel'); return goHome(); } battle.over = true; endT = 1.9; return ui(); }
    if (a === 'home') return goHome();
    if (a === 'toraids') { goHome(); return openSheet('raids'); }
    if (a === 'tutok') return tutNext();
    if (a === 'tutfight') { const t = tutStep(); return startFight(t.fight[0], t.fight[1]); }
    if (a === 'tipok') { tipQueue.shift(); return ui(); }
    if (a === 'skipintro') return W.skipIntro();
  }
  function bindPointer() {
    const pts = new Map(); let moved = 0, pinch = 0, twist = null, hold = 0, holdAt = null, dragGhost = false;
    const stop = () => { clearInterval(hold); clearTimeout(hold); hold = 0; };
    over.addEventListener('contextmenu', e => e.preventDefault());
    over.addEventListener('pointerdown', e => {
      over.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size > 1) { moved = 99; pinch = 0; twist = null; dragGhost = false; return stop(); }
      moved = e.button === 2 ? 99 : 0; holdAt = [e.clientX, e.clientY];
      if ((placing || moving) && ghost && !sheet) { const p = W.unproject(e.clientX, e.clientY), s = D.B[placing || moving.k].s; dragGhost = p.x >= ghost.x - 0.3 && p.x <= ghost.x + s + 0.3 && p.y >= ghost.y - 0.3 && p.y <= ghost.y + s + 0.3; }
      if (battle && !battle.over && !spellPick && !battle.defense && !sheet) hold = setTimeout(() => { moved = 99; hold = setInterval(() => { if (battle && holdAt && deployAt(W.unproject(holdAt[0], holdAt[1]))) ui(); }, 130); }, 330);
    });
    over.addEventListener('pointermove', e => {
      const o = pts.get(e.pointerId);
      if (!o) { if ((placing || moving) && e.pointerType === 'mouse' && !sheet) { const p = W.unproject(e.clientX, e.clientY), s = D.B[placing || moving.k].s; ghost = { x: Math.round(p.x - s / 2), y: Math.round(p.y - s / 2) }; } return; }
      const dx = e.clientX - o[0], dy = e.clientY - o[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); holdAt = [e.clientX, e.clientY];
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), an = Math.atan2(b[1] - a[1], b[0] - a[0]); if (pinch) W.zoom(d / pinch); pinch = d; if (twist != null) W.cam.yaw += Math.atan2(Math.sin(an - twist), Math.cos(an - twist)); twist = an; camMoved++; return; }
      if (e.buttons & 2) { W.cam.yaw -= dx * 0.008; camMoved++; return; }
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved <= 8) return;
      if (typeof hold === 'number' && hold && moved > 8 && moved < 99) stop();
      if (dragGhost) { const p = W.unproject(e.clientX, e.clientY), s = D.B[placing || moving.k].s; ghost = { x: Math.round(p.x - s / 2), y: Math.round(p.y - s / 2) }; return; }
      if (hold) return;
      const p0 = W.unproject(o[0], o[1]), p1 = W.unproject(e.clientX, e.clientY); if (p0.x > -90 && p1.x > -90) { W.pan(p0, p1); camMoved++; }
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); pinch = 0; twist = null; stop();
      if (dragGhost) { dragGhost = false; if (moved > 8) return ui(); }
      if (e.type === 'pointerup' && !pts.size && moved <= 8) tap(e.clientX, e.clientY);
    };
    over.addEventListener('pointerup', up); over.addEventListener('pointercancel', up);
    over.addEventListener('wheel', e => { e.preventDefault(); W.zoom(e.deltaY < 0 ? 1.12 : 0.89); camMoved++; }, { passive: false });
  }

  // ---------- Hauptschleife ----------
  let slow = 0, minute = 0, fpsN = 0, fpsT = 0;
  // Kommt das Gerät nicht mit, einmal von selbst auf „Sparsam“ schalten (nur wenn nichts gewählt wurde)
  function watchSpeed(dt) {
    if (fpsN < 0 || introOn || sheet || document.hidden) return;
    try { if (localStorage.getItem('fsg.nf.grafik')) { fpsN = -1; return; } } catch {}
    fpsN++; fpsT += dt; if (fpsT < 6) return;
    if (fpsN / fpsT < 24) { quality = 'sparsam'; W.setQuality(quality); say('Grafik auf „Sparsam“ gestellt, damit es flüssig läuft. Ändern unter ⚙️.'); }
    fpsN = -1;
  }
  const DONE_TEXT = { b: x => `${D.B[x.k].n} ist fertig (Stufe ${x.l}).`, res: x => `Forschung fertig: ${D.U[x.k].n}.`, brut: x => `${D.U[x.k].n} ist geschlüpft!${x.rare ? ' ✨ Seltene Farbe!' : ''}`, held: x => `${D.H[x.k].n} ist stärker geworden.`, neuheld: x => `Neuer Held: ${D.H[x.k].n}!` };
  function frame(ts) {
    if (!page || page.hidden) { raf = 0; return; }
    const real = last ? (ts - last) / 1000 : 0.016, dt = Math.min(0.1, real); last = ts;
    if (battle && !(sheet === 'result')) {
      if (battle.enc.pvp && !battle.started) { prep -= real; if (prep <= 0) { say('Zu lange gezögert – dein Heer ist umgekehrt.'); cancelPvp(); raf = requestAnimationFrame(frame); return; } }
      acc += dt * speed;
      while (acc >= 0.05) { K.step(battle, 0.05); acc -= 0.05; }
      listen();
      if (battle.over) { endT += dt; if (endT > 2.2) finishFight(); }
    }
    slow += dt;
    if (slow > 0.25) {
      slow = 0;
      if (!battle) {
        const done = R.tick(S, now());
        for (const x of done) if (DONE_TEXT[x.t]) { say(DONE_TEXT[x.t](x)); snd('magic'); }
        if (done.length && sel) sel = S.b.find(o => o.id === sel.id) || null;
        const t = tutStep(); if (t && t.done && t.done() && !introOn) tutNext();
        for (const n of page.querySelectorAll('[data-left]')) n.textContent = fmt((+n.dataset.left - now()) / 1000);
      }
      ui();
    }
    minute += dt; if (minute > 45 && !battle) { minute = 0; if (!queue.length && !sending) load().then(r => { raidNews(r.raids); sel = sel && S.b.find(o => o.id === sel.id); }); }
    const t = !battle && !sheet && !introOn ? tutStep() : null;
    let guide = null;
    if (t && !placing && !sel) { if (t.at) { const o = S.b.find(q => q.k === t.at); if (o) guide = { x: o.x + D.B[o.k].s / 2, y: o.y + D.B[o.k].s / 2, r: D.B[o.k].s * 0.7, h: 3.2 }; } else if (t.build === 'halle') guide = { x: D.N / 2, y: D.N / 2, r: 3, h: 2.5 }; }
    if (real < 1) watchSpeed(real);
    W.frame(dt, { S, now: now(), fmt, battle, sel, ghost: ghost && (placing || moving) ? { k: placing || moving.k, x: ghost.x, y: ghost.y, ok: R.canPlace(S, placing || moving.k, ghost.x, ghost.y, moving) } : null, grid: !battle && !!(placing || moving), guide });
    raf = requestAnimationFrame(frame);
  }
  function startIntro() { introOn = true; sheet = null; hudCache = {}; W.intro(() => { introOn = false; hudCache = {}; ui(); }); snd('horn'); }

  let opening = false;
  async function open() {
    if (opening) return;
    if (!konto()) return say('Melde dich im Game Hub an, um Nordfeste zu spielen.');
    opening = true;
    try {
      await libs();
      const r = await load();
      if (r.error) { say(r.error); return; }
      ensureDom();
      page.hidden = false; document.documentElement.style.overflow = 'hidden'; document.body.classList.add('nf-open');
      battle = null; sel = placing = moving = ghost = null; sheet = null; hudCache = {}; tipQueue = []; tutSeen = {};
      size(); W.setTheme(0, { rag: S.rag }); W.clear(); W.fit(false);
      if (S.tut === 0 && !S.b.length) startIntro();
      ui(); last = 0; if (!raf) raf = requestAnimationFrame(frame);
      pvp = foes = null; raidNews(r.raids);
    } catch (err) { console.error(err); say('Nordfeste konnte nicht geladen werden. Bitte neu laden.'); }
    finally { opening = false; }
  }
  function close() {
    if (battle && sheet !== 'result') { if (battle.started) finishFight(); else if (battle.enc.pvp) sendPvp({ cancel: 1 }); else act('fightCancel'); }
    battle = null; sheet = null; flush(); page.hidden = true; document.documentElement.style.overflow = ''; document.body.classList.remove('nf-open'); if (raf) cancelAnimationFrame(raf); raf = 0; }

  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-nf-open]')) open(); });
  window.Nordfeste = { open, isOpen: () => !!page && !page.hidden, _dbg: { get S() { return S; }, get battle() { return battle; }, get queue() { return queue; }, act: (o, a) => { const r = act(o, a); ui(); return r; }, startFight, openSheet, ui, flush, deployAt, goHome } };
})();
