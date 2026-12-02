// Tagesrätsel im Hub: Sudoku, Nonogramm, Verbindungen, Mathe-Blitz – jeden Tag neu, mit Rangliste.
// Die Zeit misst der Server; Lösungen prüft der Server (raetsel.js).
(() => {
  const q = s => document.querySelector(s);
  const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const konto = () => { try { const k = JSON.parse(localStorage.getItem('fsg.konto') || 'null'); return k && k.name && k.token ? k : null; } catch { return null; } };
  const say = m => (typeof toast === 'function' ? toast(m) : alert(m));
  async function call(a, body) {
    const k = konto(); if (!k) return { error: 'Melde dich oben im Game Hub mit deinem Konto an, um bei den Tagesrätseln mitzumachen.', login: true };
    try { const r = await fetch('/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: k.name, token: k.token, ...(body || {}) }) }); return await r.json(); }
    catch { return { error: 'Keine Verbindung zum Server.' }; }
  }
  const css = `
  #raetsel{max-width:760px;margin:0 auto;padding:max(14px,env(safe-area-inset-top)) 16px 40px;display:flex;flex-direction:column;gap:14px}
  .rx-top{display:flex;align-items:center;gap:10px}.rx-top h2{flex:1;margin:0}
  .rx-tabs{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:6px} @media (max-width:700px){.rx-tabs{grid-template-columns:repeat(var(--m),1fr)}}
  .rx-tabs button{border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:14px;padding:10px 4px;font:800 13px var(--body);display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;transition:transform .15s}
  .rx-tabs button{min-width:0;overflow-wrap:anywhere;hyphens:auto} @media (max-width:520px){.rx-tabs button{font-size:11px;padding:8px 2px}} .rx-tabs button span{font-size:22px} .rx-tabs button.on{background:linear-gradient(160deg,#ffb547,#ff7a3d);color:#1b1400;border-color:transparent;transform:translateY(-2px);box-shadow:0 8px 20px rgba(255,140,60,.35)}
  .rx-tabs button.ok::after{content:"✓";color:#3dff8a;font-size:12px}
  .rx-card{background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:12px;animation:rxin .35s both}
  @keyframes rxin{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
  @keyframes rxpop{0%{transform:scale(.7);opacity:0}70%{transform:scale(1.05)}100%{transform:none;opacity:1}}
  @keyframes rxshake{0%,100%{transform:none}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
  .rx-start{text-align:center;padding:26px 10px;display:flex;flex-direction:column;gap:12px;align-items:center}
  .rx-start .ico{font-size:64px;animation:rxpop .6s both}
  .rx-time{font:400 22px var(--display);color:var(--accent);text-align:center}
  .rx-done{text-align:center;display:flex;flex-direction:column;gap:6px;align-items:center;animation:rxpop .5s both}
  .rx-done .big{font:400 clamp(30px,8vw,46px) var(--display);color:#3dff8a}
  .rx-top10{display:flex;flex-direction:column;gap:4px}
  .rx-top10 p{margin:0;display:flex;justify-content:space-between;padding:6px 10px;border-radius:10px;background:var(--bg);font-size:14px}
  .rx-top10 p.me{outline:2px solid var(--accent)}
  /* Sudoku */
  .sd{display:grid;grid-template-columns:repeat(9,1fr);width:min(100%,460px);margin:0 auto;border:3px solid #cfc4e6;border-radius:10px;overflow:hidden;background:#cfc4e6;gap:1px}
  .sd button{border:0;aspect-ratio:1;background:var(--bg);color:#9fd3ff;font:800 clamp(16px,4.6vw,24px) var(--body);padding:0;cursor:pointer;transition:background .15s}
  .sd button.g{color:var(--fg)} .sd button.hl{background:#2a2442} .sd button.same{background:#3b2f5e} .sd button.sel{background:#5a3d8a} .sd button.bad{color:#ff5a6e;animation:rxshake .3s}
  .sd button:nth-child(9n+3),.sd button:nth-child(9n+6){margin-right:2px} .sd button:nth-child(n+19):nth-child(-n+27),.sd button:nth-child(n+46):nth-child(-n+54){margin-bottom:2px}
  .sd.win button{animation:rxwin .6s both} @keyframes rxwin{50%{background:#1f8a4c;transform:scale(1.08)}}
  .pad{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;width:min(100%,460px);margin:0 auto}
  .pad button{border:1px solid var(--line);background:var(--surface2);color:var(--fg);border-radius:12px;min-height:50px;font:800 20px var(--body);cursor:pointer}
  .pad button:active{background:var(--accent);color:#1b1400}
  /* Nonogramm */
  .nn{display:grid;width:min(100%,520px);margin:0 auto;gap:2px;user-select:none;-webkit-user-select:none;touch-action:none}
  .nn .cl{font:800 11px var(--body);color:var(--muted);display:flex;align-items:flex-end;justify-content:center;gap:2px;flex-direction:column;text-align:center;line-height:1.1;padding-bottom:3px}
  .nn .cr{flex-direction:row;align-items:center;justify-content:flex-end;padding:0 4px 0 0;gap:4px}
  .nn .cl.ok{color:#3dff8a}
  .nn .c{aspect-ratio:1;border-radius:4px;background:#3a3158;box-shadow:inset 0 0 0 1px #4a4070;transition:background .12s,transform .12s;position:relative}
  .nn .c.f{background:linear-gradient(160deg,#ffb547,#ff7a3d);transform:scale(.94)} .nn .c.x::after{content:"✕";position:absolute;inset:0;display:grid;place-items:center;color:#6c5f8a;font-weight:900}
  .nn .c.b5{margin-right:3px} .nn .c.r5{margin-bottom:3px}
  .nn.win .c.f{animation:rxwin .8s both;background:linear-gradient(160deg,#3dff8a,#22c4ff)}
  .rx-mode{display:flex;gap:6px;justify-content:center}
  .rx-mode button{border:1px solid var(--line);background:var(--bg);color:var(--fg);border-radius:99px;padding:8px 16px;font:800 14px var(--body)} .rx-mode button.on{background:var(--accent);color:#1b1400}
  /* Verbindungen */
  .vb{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}
  .vb button{border:0;border-radius:12px;min-height:64px;padding:6px;background:#e9e0cc;color:#2a2238;font:800 clamp(12px,3.2vw,16px) var(--body);cursor:pointer;transition:transform .15s,background .15s;word-break:break-word;hyphens:auto}
  .vb button.on{background:#5a3d8a;color:#fff;transform:scale(.96)} .vb.shake button.on{animation:rxshake .4s}
  .vg{border-radius:14px;padding:12px;text-align:center;color:#1b1400;animation:rxpop .5s both}
  .vg b{display:block;font-size:13px;text-transform:uppercase;letter-spacing:.06em} .vg span{font-weight:700}
  .vg.c0{background:#f9df6d}.vg.c1{background:#a0c35a}.vg.c2{background:#b0c4ef}.vg.c3{background:#ba81c5}
  .vmiss{display:flex;gap:6px;justify-content:center;align-items:center;color:var(--muted);font-size:14px}.vmiss i{width:12px;height:12px;border-radius:50%;background:var(--accent)}.vmiss i.x{background:var(--line)}
  /* Mathe-Blitz */
  .mb-q{font:400 clamp(44px,13vw,84px) var(--display);text-align:center;letter-spacing:.02em;animation:rxpop .25s both}
  .mb-in{font:400 clamp(34px,9vw,54px) var(--display);text-align:center;color:var(--accent);min-height:1.2em;border-bottom:3px solid var(--line);width:min(70%,280px);margin:0 auto}
  .mb-in.ok{color:#3dff8a}
  .mb-bar{height:10px;border-radius:99px;background:var(--bg);overflow:hidden}.mb-bar i{display:block;height:100%;background:linear-gradient(90deg,#3dff8a,#ffd23f,#ff4d6d);transition:width .2s linear}
  .mb-sc{text-align:center;font-weight:800;color:var(--muted)}
  /* Tieftauchen */
  .tf-dots{display:flex;gap:6px;justify-content:center}.tf-dots i{width:12px;height:12px;border-radius:50%;background:var(--line)}.tf-dots i.on{background:#22c4ff;box-shadow:0 0 10px #22c4ff}
  .tf-q{font:400 clamp(22px,6vw,32px) var(--display);text-align:center;animation:rxpop .35s both}
  .tf-f{display:flex;gap:8px}.tf-f input{flex:1;min-width:0;font:700 18px var(--body);padding:12px 14px;border-radius:12px;border:2px solid var(--line);background:var(--bg);color:var(--fg)}
  .tf-f input.no{border-color:#ff5a6e;animation:rxshake .3s}
  .tf-l{display:flex;flex-direction:column;gap:5px}.tf-l p{margin:0;display:flex;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:10px;background:var(--bg);font-size:14px}
  .tf-l p small{color:var(--muted);display:block}.tf-t0{color:#9fd3ff}.tf-t1{color:#3dff8a}.tf-t2{color:#ffb547}.tf-t3{color:#ff6bd6}
  .tf-depth{background:linear-gradient(180deg,#22c4ff 0%,#0b3a6e 60%,#050a1f 100%);height:10px;border-radius:99px}
  /* Memory */
  .mm{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;width:min(100%,440px);margin:0 auto}
  .mm button{aspect-ratio:1;border:0;border-radius:10px;padding:0;background:linear-gradient(160deg,#6a4aa0,#2d1f4a);box-shadow:inset 0 0 0 2px #ffffff22;font-size:clamp(20px,6.5vw,32px);cursor:pointer;line-height:1}
  .mm button::before{content:"?";color:#ffffff40;font:800 clamp(14px,4vw,20px) var(--body)} .mm button.up::before,.mm button.ok::before{content:none}
  .mm button.up{background:#f3ead6;animation:mmflip .25s both} .mm button.ok{background:#1f5a3c;box-shadow:inset 0 0 0 2px #3dff8a88;cursor:default} .mm button.no{background:#ffd0d6;animation:rxshake .3s}
  @keyframes mmflip{from{transform:scaleX(0)}to{transform:none}}
  .mm-info{display:flex;justify-content:center;gap:18px;font-weight:800;color:var(--muted)}
  /* Buchstabenkasten */
  .kb-svg{width:min(100%,330px);margin:0 auto;display:block;touch-action:manipulation;user-select:none;-webkit-user-select:none}
  .kb-svg .sq{fill:var(--bg);stroke:var(--fg);stroke-width:3}
  .kb-svg .dot{fill:var(--bg);stroke:var(--fg);stroke-width:2.5} .kb-svg .dot.u{fill:#ffb547;stroke:#ffb547} .kb-svg .dot.c{fill:#ff6bd6;stroke:#ff6bd6}
  .kb-svg text{fill:var(--fg);font:800 22px var(--body);text-anchor:middle;dominant-baseline:central;cursor:pointer} .kb-svg text.u{fill:var(--muted)}
  .kb-svg .hit{fill:transparent;cursor:pointer}
  .kb-svg .ln{stroke:#ffb547;stroke-width:3;fill:none;stroke-linejoin:round;stroke-linecap:round;opacity:.75} .kb-svg .ln.c{stroke:#ff6bd6;stroke-dasharray:7 5;opacity:1}
  .kb-cur{font:400 clamp(22px,6.5vw,36px) var(--display);word-break:break-all;text-align:center;letter-spacing:.08em;min-height:1.3em;color:#ff6bd6}
  .kb-cur.no{animation:rxshake .3s}
  .kb-words{text-align:center;font-weight:800;color:var(--muted);word-break:break-word}
  /* Mini-Kreuzworträtsel */
  .kw{display:grid;gap:3px;width:min(100%,360px);margin:0 auto;background:#cfc4e6;padding:3px;border-radius:10px}
  .kw div{aspect-ratio:1;background:#f3ead6;color:#1b1400;position:relative;display:grid;place-items:center;font:800 clamp(22px,7vw,32px) var(--body);cursor:pointer;border-radius:3px;text-transform:uppercase}
  .kw div.blk{background:#1b1630;cursor:default} .kw div.wd{background:#b9d6ff} .kw div.sel{background:#ffb547} .kw div.bad{color:#e0213a}
  .kw div small{position:absolute;left:3px;top:1px;font:800 10px var(--body);color:#5a4f70}
  .kw.win div:not(.blk){animation:rxwin .6s both}
  .kw-clue{background:#2a3d6a;border-radius:12px;padding:10px 12px;font-weight:700;min-height:2.6em;display:flex;align-items:center;gap:8px}
  .kw-clue b{color:#ffb547;white-space:nowrap}
  .kw-list{display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:13.5px} @media (max-width:520px){.kw-list{grid-template-columns:1fr}}
  .kw-list p{margin:2px 0;padding:4px 6px;border-radius:8px;cursor:pointer} .kw-list p.on{background:#2a3d6a} .kw-list p.ok{color:var(--muted);text-decoration:line-through}
  .kbd{display:flex;flex-direction:column;gap:5px;width:min(100%,460px);margin:0 auto}
  .kbd div{display:flex;gap:4px;justify-content:center}
  .kbd button{flex:1;max-width:42px;min-height:44px;border:1px solid var(--line);background:var(--surface2);color:var(--fg);border-radius:8px;font:800 16px var(--body);padding:0;cursor:pointer}
  .kbd button.w{max-width:64px;flex:1.6}
  .kbd button:active{background:var(--accent);color:#1b1400}
    `;
  const KINDS = [['sudoku', '🔢', 'Sudoku'], ['nono', '🖼️', 'Nonogramm'], ['verb', '🧩', 'Verbindungen'], ['mathe', '⚡', 'Mathe-Blitz'], ['tief', '🤿', 'Tieftauchen'], ['mwoche', '🏋️', 'Wochen-<wbr>Mathe'], ['memory', '🃏', 'Memory'], ['kasten', '🔤', 'Buch&shy;staben&shy;kasten'], ['kreuz', '✏️', 'Kreuzwort']];
  const INFO = {
    mwoche: 'Die Mathe-Wochenprüfung: 90 Sekunden mit schwereren Aufgaben – größere Zahlen und viel Mal und Geteilt. Nur ein Versuch pro Woche (Montag bis Sonntag), dafür gibt es 150 EP und eine eigene Wochen-Rangliste.',
    memory: 'Decke immer zwei Karten auf und finde die 18 Paare. Wer heute mit den wenigsten Zügen fertig wird, steht oben – bei Gleichstand zählt die Zeit. Alle bekommen dieselbe Kartenlage!',
    kasten: 'Bilde Wörter (mind. 3 Buchstaben) aus den Buchstaben am Kasten. Zwei Buchstaben direkt nacheinander dürfen nicht von derselben Seite kommen, und jedes Wort beginnt mit dem letzten Buchstaben des vorigen. Benutze alle 12 Buchstaben – mit möglichst wenigen Wörtern! Buchstaben dürfen mehrfach vorkommen.',
    kreuz: 'Ein kleines Kreuzworträtsel mit deutschen Hinweisen – waagrecht und senkrecht. Tippe ein Feld an (nochmal tippen wechselt die Richtung) und schreib los. Ä, Ö, Ü und ß kommen nicht vor. „Prüfen“ zeigt falsche Buchstaben (+10 s).',
    tief: 'Nenne zu 7 Kategorien je einen Begriff – aber einen möglichst UNBEKANNTEN! Bekannte Antworten bringen 10 Punkte (🦐 Plankton), seltene bis zu 100 (🦑 Tiefsee). Pro Kategorie hast du 30 Sekunden, jeder Punkt = 10 m Tiefe.',
    sudoku: 'Fülle das Feld so, dass in jeder Zeile, jeder Spalte und jedem 3×3-Kasten jede Zahl von 1 bis 9 genau einmal steht. Unsicher? „Fehler prüfen“ markiert falsche Zahlen (kostet 15 s).',
    nono: 'Die Zahlen sagen dir, wie viele Kästchen in einer Reihe hintereinander ausgefüllt sind. Daraus entsteht ein Bild!',
    verb: 'Finde vier Gruppen aus je vier Wörtern, die etwas gemeinsam haben. Du darfst dich höchstens viermal irren.',
    mathe: '60 Sekunden Kopfrechnen – so viele Aufgaben wie möglich. Die richtige Zahl tippen, schon kommt die nächste.',
  };
  let page = null, S = null, tab = 'sudoku', T = {}, tick = null;
  const weekLeft = ms => { const hh = Math.max(0, Math.round((ms || 0) / 36e5)); return hh >= 48 ? `${Math.round(hh / 24)} Tagen` : `${hh} Stunden`; };
  const fmt = ms => { const s = Math.floor((ms || 0) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const me = () => (konto() || {}).name;

  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function mathe(seed, n = 80) { // gleiche Aufgaben wie auf dem Server
    const R = rng(seed), out = [];
    for (let i = 0; i < n; i++) {
      const lv = Math.min(4, Math.floor(i / 6)), k = Math.floor(R() * 4), ri = (a, b) => a + Math.floor(R() * (b - a + 1)); let a, b, op, res;
      if (k === 0) { a = ri(2, 10 + lv * 20); b = ri(2, 10 + lv * 20); op = '+'; res = a + b; }
      else if (k === 1) { a = ri(5, 15 + lv * 20); b = ri(1, a); op = '−'; res = a - b; }
      else if (k === 2) { a = ri(2, 6 + lv * 2); b = ri(2, 9 + lv); op = '×'; res = a * b; }
      else { b = ri(2, 9 + lv); res = ri(2, 9 + lv); a = b * res; op = ':'; }
      out.push([a, op, b, res]);
    }
    return out;
  }

  function matheHard(seed, n = 80) { // gleiche Aufgaben wie auf dem Server (Wochenprüfung)
    const R = rng(seed), out = [];
    for (let i = 0; i < n; i++) {
      const lv = Math.min(4, Math.floor(i / 5)), x = R(), ri = (a, b) => a + Math.floor(R() * (b - a + 1)); let a, b, op, res;
      if (x < 0.2) { a = ri(20 + lv * 30, 99 + lv * 100); b = ri(20, 99 + lv * 60); op = '+'; res = a + b; }
      else if (x < 0.4) { a = ri(50 + lv * 40, 150 + lv * 120); b = ri(15, a - 5); op = '−'; res = a - b; }
      else if (x < 0.7) { a = ri(6, 12 + lv * 3); b = ri(6, 9 + lv * 2); op = '×'; res = a * b; }
      else { b = ri(3, 9 + lv * 2); res = ri(6, 12 + lv * 3); a = b * res; op = ':'; }
      out.push([a, op, b, res]);
    }
    return out;
  }
  const isMB = k => k === 'mathe' || k === 'mwoche', mbK = () => (tab === 'mwoche' ? 'mw' : 'mb');
  function topHTML(kind) {
    const L = (S && S.top && S.top[kind]) || [];
    const val = x => (kind === 'tief' ? `${(x.sc || 0) * 10} m` : isMB(kind) ? `${x.sc} richtig` : kind === 'memory' ? `${x.sc} Züge · ${fmt(x.ms)}` : kind === 'kasten' ? `${x.sc} Wörter · ${fmt(x.ms)}` : kind === 'verb' ? `${x.miss ? x.miss + ' Fehler · ' : ''}${fmt(x.ms)}` : fmt(x.ms));
    return `<b>🏆 Rangliste ${kind === 'mwoche' ? 'diese Woche' : 'heute'}</b><div class="rx-top10">${L.length ? L.map((x, i) => `<p class="${x.name === me() ? 'me' : ''}"><span>${['🥇', '🥈', '🥉'][i] || i + 1 + '.'} ${h(x.name)}</span><b>${val(x)}</b></p>`).join('') : '<p class="note" style="background:none">Noch niemand – sei die oder der Erste!</p>'}</div>`;
  }
  function render() {
    if (!page) return;
    const head = `<div class="rx-top"><button class="btn ghost small" data-rx="back">‹ Spiele</button><h2>Tagesrätsel${S ? ` <small class="note">Nr. ${S.nr}</small>` : ''}</h2></div>
      <div class="rx-tabs" style="--n:${KINDS.length};--m:${Math.ceil(KINDS.length / 2)}">${KINDS.map(([k, e, n]) => `<button class="${tab === k ? 'on' : ''} ${S && S.mine[k].done ? 'ok' : ''}" data-rxt="${k}"><span>${e}</span>${n}</button>`).join('')}</div>`;
    if (!S) { page.innerHTML = head + '<div class="rx-card"><p class="note">Wird geladen …</p></div>'; return; }
    if (tab === 'sudoku' && T.endless) { page.innerHTML = `${head}<div class="rx-card">${esHTML()}</div>`; return esAfter(); }
    const M = S.mine[tab];
    let body;
    if (M.done || (tab === 'verb' && M.failed)) body = doneHTML(M);
    else if (!M.started) body = `<div class="rx-start"><div class="ico">${KINDS.find(k => k[0] === tab)[1]}</div><h2>${KINDS.find(k => k[0] === tab)[2]}</h2><p class="note">${INFO[tab]}</p><button class="btn" data-rx="start">${tab === 'mathe' ? '⚡ 60 Sekunden starten' : tab === 'mwoche' ? '🏋️ 90 Sekunden starten' : '▶ Starten – die Zeit läuft'}</button><small class="note">${tab === 'mwoche' ? `Ein Versuch pro Woche · die nächste Prüfung kommt in ${weekLeft(M.weekLeft)}` : 'Ein Versuch pro Tag zählt für die Rangliste.'}</small>${tab === 'kasten' && M.yest ? `<small class="note">Lösung von gestern: <b>${M.yest.map(h).join(' – ')}</b></small>` : ''}${tab === 'sudoku' ? ES_BTN : ''}</div>`;
    else body = playHTML(M);
    page.innerHTML = `${head}<div class="rx-card">${body}</div><div class="rx-card">${topHTML(tab)}</div>`;
    after(M);
  }
  function doneHTML(M) {
    if (tab === 'verb' && M.failed && !M.done) return `<div class="rx-done"><div class="big" style="color:#ff6b8b">Knapp daneben!</div><p class="note">Hier ist die Auflösung:</p></div>${(M.groups || []).map((g, i) => `<div class="vg c${i}"><b>${h(g.n)}</b><span>${g.w.map(h).join(', ')}</span></div>`).join('')}<p class="note" style="text-align:center">Morgen gibt es neue Verbindungen.</p>`;
    let extra = tab === 'sudoku' ? ES_BTN : '';
    if (tab === 'nono' && M.bits) extra = `<p class="note">Das Bild: <b>${h(M.name)}</b></p><div class="nn win" style="grid-template-columns:repeat(10,1fr);width:min(60%,240px)">${M.bits.map(b => `<div class="c ${b ? 'f' : ''}"></div>`).join('')}</div>`;
    if (tab === 'tief') return `<div class="rx-done"><div style="font-size:54px">🤿</div><div class="big">${(M.sc || 0) * 10} m tief</div><p class="note">${M.sc || 0} Punkte · Morgen gibt es neue Kategorien.</p></div>${tfList(M, true)}`;
    if (tab === 'memory') return `<div class="rx-done"><div style="font-size:54px">🃏</div><div class="big">${M.sc} Züge</div><p class="note">alle 18 Paare in ${fmt(M.ms)} · Morgen gibt es eine neue Kartenlage.</p></div>`;
    if (tab === 'kasten') return `<div class="rx-done"><div style="font-size:54px">🔤</div><div class="big">${M.sc} ${M.sc === 1 ? 'Wort' : 'Wörter'}</div><p class="note">in ${fmt(M.ms)}: <b>${(M.words || []).map(h).join(' – ')}</b></p>${M.sol ? `<p class="note">Unsere Lösung: <b>${M.sol.map(h).join(' – ')}</b></p>` : ''}${kbSVG(M, '')}<p class="note">Morgen gibt es einen neuen Kasten.</p></div>`;
    if (tab === 'kreuz' && M.sol) extra = `<div class="kw win" style="grid-template-columns:repeat(${M.cols},1fr);width:min(70%,260px)">${[...M.sol].map((c, i) => (c === '#' ? '<div class="blk"></div>' : `<div>${M.num[i] ? `<small>${M.num[i]}</small>` : ''}${h(c)}</div>`)).join('')}</div>`;
    if (tab === 'verb' && M.groups) extra = M.groups.map((g, i) => `<div class="vg c${i}" style="width:100%"><b>${h(g.n)}</b><span>${g.w.map(h).join(', ')}</span></div>`).join('');
    if (tab === 'mwoche') return `<div class="rx-done"><div style="font-size:54px">🏋️</div><div class="big">${M.sc} richtig!</div><p class="note">in 90 Sekunden · Die nächste Wochenprüfung gibt es in ${weekLeft(M.weekLeft)}.</p></div>`;
    return `<div class="rx-done"><div style="font-size:54px">🎉</div><div class="big">${isMB(tab) ? `${M.sc} richtig!` : fmt(M.ms)}</div><p class="note">${tab === 'mathe' ? 'in 60 Sekunden' : tab === 'verb' ? `gelöst mit ${M.miss || 0} Fehler${M.miss === 1 ? '' : 'n'}` : (tab === 'sudoku' || tab === 'kreuz') && M.pen ? `gelöst (inkl. +${Math.round(M.pen / 1000)} s Strafzeit)!` : 'gelöst!'} · Morgen gibt es ein neues Rätsel.</p>${extra}</div>`;
  }
  function playHTML(M) {
    if (tab === 'sudoku') {
      const g = T.sd || (T.sd = { g: M.puz.slice(), sel: -1, base: M.puz.slice(), wrong: new Set() });
      return `<div class="rx-time" data-rxclock></div><div class="sd" data-sd>${g.g.map((v, i) => `<button data-sdi="${i}" class="${g.base[i] ? 'g' : ''}">${v || ''}</button>`).join('')}</div>
        <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-sdn="${n}">${n}</button>`).join('')}<button data-sdn="0">⌫</button></div>
        <div class="row" style="justify-content:center;gap:8px;align-items:center"><button class="btn ghost small" data-sdx="check">🔍 Fehler prüfen (+15 s)</button>${M.pen ? `<small class="note">Strafzeit: +${Math.round(M.pen / 1000)} s</small>` : ''}</div>`;
    }
    if (tab === 'nono') {
      const N = T.nn || (T.nn = { g: Array(100).fill(0), mode: 1 });
      const mx = Math.max(...M.cols.map(c => c.length)), cells = [];
      cells.push('<div></div>'); for (let c = 0; c < 10; c++) cells.push(`<div class="cl" data-nnc="${c}">${M.cols[c].map(x => `<span>${x}</span>`).join('')}</div>`);
      for (let r = 0; r < 10; r++) { cells.push(`<div class="cl cr" data-nnr="${r}">${M.rows[r].map(x => `<span>${x}</span>`).join('')}</div>`); for (let c = 0; c < 10; c++) { const i = r * 10 + c; cells.push(`<div class="c ${N.g[i] === 1 ? 'f' : N.g[i] === 2 ? 'x' : ''} ${c === 4 ? 'b5' : ''} ${r === 4 ? 'r5' : ''}" data-nni="${i}"></div>`); } }
      return `<div class="rx-time" data-rxclock></div><div class="rx-mode"><button class="${N.mode === 1 ? 'on' : ''}" data-nnm="1">■ Ausfüllen</button><button class="${N.mode === 2 ? 'on' : ''}" data-nnm="2">✕ Markieren</button></div>
        <div class="nn" data-nn style="grid-template-columns:${Math.max(38, mx * 12)}px repeat(10,1fr);grid-template-rows:${Math.max(30, mx * 14)}px repeat(10,auto)">${cells.join('')}</div><p class="note" style="text-align:center">Tipp: Wischen füllt mehrere Kästchen auf einmal.</p>`;
    }
    if (tab === 'verb') {
      const V = T.vb || (T.vb = { sel: [], order: null });
      const found = new Set(M.found.flatMap(g => g.w)); const rest = (V.order || M.words).filter(w => !found.has(w));
      return `<div class="rx-time" data-rxclock></div>${M.found.map((g, i) => `<div class="vg c${i}"><b>${h(g.n)}</b><span>${g.w.map(h).join(', ')}</span></div>`).join('')}
        <div class="vb" data-vb>${rest.map(w => `<button class="${V.sel.includes(w) ? 'on' : ''}" data-vw="${h(w)}">${h(w)}</button>`).join('')}</div>
        <div class="vmiss">Fehler übrig: ${[0, 1, 2, 3].map(i => `<i class="${i < M.missLeft ? '' : 'x'}"></i>`).join('')}</div>
        <div class="row" style="justify-content:center;gap:8px"><button class="btn ghost small" data-vbx="mix">🔀 Mischen</button><button class="btn ghost small" data-vbx="clear">Abwählen</button><button class="btn small" data-vbx="go" ${V.sel.length === 4 ? '' : 'disabled'}>Prüfen</button></div>`;
    }
    if (tab === 'tief') {
      return `<div class="tf-dots">${[...Array(M.n)].map((_, i) => `<i class="${i < M.i ? 'on' : ''}"></i>`).join('')}</div>
        <div class="mb-bar"><i data-tfbar style="width:100%"></i></div>
        <p class="note" style="text-align:center;margin:0">Kategorie ${M.i + 1} von ${M.n} – je unbekannter, desto tiefer!</p>
        <div class="tf-q">${h(M.q || '')}</div>
        <form class="tf-f" data-tf autocomplete="off"><input data-tfin maxlength="60" placeholder="Deine seltene Antwort …" enterkeyhint="go" autocapitalize="sentences"><button class="btn" type="submit">🤿</button></form>
        <div class="row" style="justify-content:center"><button class="btn ghost small" data-tfx="skip">Weiß nichts – überspringen</button></div>${tfList(M, false)}`;
    }
    if (isMB(tab)) {
      const B = T[mbK()] || (T[mbK()] = { P: tab === 'mwoche' ? matheHard(M.seed) : mathe(M.seed), dur: M.dur, i: 0, inp: '', ans: [], t0: Date.now() - (M.dur - (M.left || 0)) });
      const P = B.P[B.i];
      return `<div class="mb-bar"><i data-mbbar style="width:100%"></i></div><div class="mb-sc">✓ ${B.i} richtig</div><div class="mb-q" data-mbq>${P[0]} ${P[1]} ${P[2]}</div><div class="mb-in" data-mbin>${B.inp || '?'}</div>
        <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button data-mbn="${n}">${n}</button>`).join('')}<button data-mbn="back" style="grid-column:span 5">⌫ Löschen</button></div>`;
    }
    if (tab === 'memory') {
      T.mm = T.mm || { tmp: {}, busy: false };
      return `<div class="rx-time" data-rxclock></div><div class="mm-info"><span data-mmz>Züge: ${M.moves}</span><span data-mmp>Paare: ${Object.keys(M.found).length / 2} / 18</span></div><div class="mm" data-mm>${[...Array(M.n)].map((_, i) => `<button data-mmi="${i}"></button>`).join('')}</div>`;
    }
    if (tab === 'kasten') {
      const K = T.kb || (T.kb = { cur: '' }); kbFix(M);
      return `<div class="rx-time" data-rxclock></div>${kbSVG(M, K.cur)}<div class="kb-cur" data-kbcur>${h(K.cur) || '&nbsp;'}</div>
        <div class="kb-words">${M.words.length ? M.words.map(h).join(' – ') : 'Noch keine Wörter'} · ${kbLeft(M, K.cur)} Buchstaben fehlen</div>
        <div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap"><button class="btn ghost small" data-kbx="back">⌫ Löschen</button><button class="btn small" data-kbx="go">↩ Eingabe</button></div>
        <div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap"><button class="btn ghost small" data-kbx="undo" ${M.words.length ? '' : 'disabled'}>↶ Letztes Wort weg</button><button class="btn ghost small" data-kbx="reset" ${M.words.length ? '' : 'disabled'}>Neu beginnen</button></div>`;
    }
    if (tab === 'kreuz') {
      const W = T.kw || (T.kw = { g: M.black.map(() => ''), sel: M.black.indexOf(0), dir: 'a', bad: new Set() });
      const C = kwClue(M), on = new Set(C ? C.cells : []);
      const grid = M.black.map((b, i) => (b ? '<div class="blk"></div>' : `<div data-kwi="${i}" class="${i === W.sel ? 'sel' : on.has(i) ? 'wd' : ''} ${W.bad.has(i) ? 'bad' : ''}">${M.num[i] ? `<small>${M.num[i]}</small>` : ''}${h(W.g[i])}</div>`)).join('');
      const list = d => M.clues.filter(c => c.dir === d).map(c => `<p data-kwc="${c.n}${c.dir}" class="${C === c ? 'on' : ''} ${c.cells.every(i => W.g[i]) ? 'ok' : ''}"><b>${c.n}</b> ${h(c.c)} (${c.len})</p>`).join('');
      const kb = ['QWERTZUIOP', 'ASDFGHJKL', 'YXCVBNM'].map((r, j) => `<div>${[...r].map(ch => `<button data-kwk="${ch}">${ch}</button>`).join('')}${j === 2 ? '<button class="w" data-kwk="back">⌫</button>' : ''}</div>`).join('');
      return `<div class="rx-time" data-rxclock></div><div class="kw-clue">${C ? `<b>${C.n} ${C.dir === 'a' ? 'waagrecht' : 'senkrecht'}</b><span>${h(C.c)}</span>` : ''}</div>
        <div class="kw" style="grid-template-columns:repeat(${M.cols},1fr)">${grid}</div>
        <div class="kbd">${kb}</div>
        <div class="row" style="justify-content:center;gap:8px;align-items:center"><button class="btn ghost small" data-kwx="dir">⇄ Richtung</button><button class="btn ghost small" data-kwx="check">🔍 Prüfen (+10 s)</button>${M.pen ? `<small class="note">Strafzeit: +${Math.round(M.pen / 1000)} s</small>` : ''}</div>
        <div class="kw-list"><div><b>Waagrecht</b>${list('a')}</div><div><b>Senkrecht</b>${list('d')}</div></div>`;
    }
    return '';
  }
  /* Memory */
  function mmPaint() {
    const M = S.mine.memory, box = page.querySelector('[data-mm]'); if (!box || !T.mm) return;
    [...box.children].forEach((b, i) => {
      const f = M.found[i], o = M.open && M.open.i === i ? M.open.s : null, t = T.mm.tmp[i];
      const s = f || o || t; b.textContent = s || ''; b.className = f ? 'ok' : t && T.mm.no ? 'up no' : s ? 'up' : '';
    });
    const z = page.querySelector('[data-mmz]'); if (z) z.textContent = `Züge: ${M.moves}`;
    const p = page.querySelector('[data-mmp]'); if (p) p.textContent = `Paare: ${Object.keys(M.found).length / 2} / 18`;
  }
  async function mmFlip(i) {
    const M = S.mine.memory, X = T.mm; if (!X || X.busy || M.found[i] || (M.open && M.open.i === i)) return;
    if (Object.keys(X.tmp).length) { X.tmp = {}; X.no = false; clearTimeout(X.to); }
    X.busy = true; X.tmp[i] = '…'; mmPaint();
    const r = await call('rx_submit', { kind: 'memory', i }); X.busy = false; delete X.tmp[i];
    if (r.error) { mmPaint(); return say(r.error); }
    S.mine.memory = r;
    if (r.pair && !r.match) { X.tmp = { [r.pair[0]]: r.pairS[0], [r.pair[1]]: r.pairS[1] }; X.no = true; X.to = setTimeout(() => { X.tmp = {}; X.no = false; mmPaint(); }, 900); }
    mmPaint();
    if (r.done) setTimeout(load, 900);
  }
  /* Buchstabenkasten */
  const KB_POS = [[[90, 60], [150, 60], [210, 60]], [[240, 90], [240, 150], [240, 210]], [[210, 240], [150, 240], [90, 240]], [[60, 210], [60, 150], [60, 90]]];
  const KB_OUT = [[0, -26], [26, 0], [0, 26], [-26, 0]];
  function kbPos(M) { const P = {}; M.sides.forEach((s, si) => [...s].forEach((c, k) => { P[c] = { x: KB_POS[si][k][0], y: KB_POS[si][k][1], s: si, k }; })); return P; }
  function kbSVG(M, cur) {
    const P = kbPos(M), used = new Set((M.words.join('') + (cur || '')).split('')), line = (w, c) => (w.length > 1 ? `<polyline class="ln ${c}" points="${[...w].map(ch => `${P[ch].x},${P[ch].y}`).join(' ')}"/>` : '');
    const last = cur ? cur[cur.length - 1] : '';
    return `<svg class="kb-svg" viewBox="0 0 300 300" data-kb><rect class="sq" x="60" y="60" width="180" height="180" rx="4"/>${M.words.map(w => line(w, '')).join('')}${cur ? line(cur, 'c') : ''}
      ${Object.entries(P).map(([ch, p]) => `<g data-kbl="${ch}"><circle class="hit" cx="${p.x + KB_OUT[p.s][0] / 2}" cy="${p.y + KB_OUT[p.s][1] / 2}" r="26"/><circle class="dot ${ch === last ? 'c' : used.has(ch) ? 'u' : ''}" cx="${p.x}" cy="${p.y}" r="8"/><text class="${used.has(ch) ? 'u' : ''}" x="${p.x + KB_OUT[p.s][0]}" y="${p.y + KB_OUT[p.s][1]}">${ch}</text></g>`).join('')}</svg>`;
  }
  const kbLeft = (M, cur) => { const u = new Set((M.words.join('') + (cur || '')).split('')); return M.sides.join('').split('').filter(c => !u.has(c)).length; };
  function kbFix(M) { const K = T.kb, l = M.words[M.words.length - 1]; if (l && !K.cur) K.cur = l[l.length - 1]; if (!l && K.lock) K.cur = ''; K.lock = !!l; }
  const kbUpd = () => render();
  function kbAdd(ch) {
    const M = S.mine.kasten, K = T.kb; if (!K || M.done) return; const P = kbPos(M); if (!P[ch]) return;
    const last = K.cur[K.cur.length - 1];
    if (last && P[last].s === P[ch].s) { const e = page.querySelector('[data-kbcur]'); if (e) { e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); } return; }
    if (K.cur.length < 18) K.cur += ch; kbUpd();
  }
  function kbBack() { const K = T.kb; if (!K) return; if (K.cur.length > (K.lock ? 1 : 0)) K.cur = K.cur.slice(0, -1); kbUpd(); }
  async function kbSend(body) {
    if (T.kbBusy) return; T.kbBusy = true;
    const r = await call('rx_submit', { kind: 'kasten', ...body }); T.kbBusy = false;
    if (r.error) return say(r.error);
    if (r.reject) { say(r.reject); const e = page.querySelector('[data-kbcur]'); if (e) { e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); } return; }
    S.mine.kasten = r; T.kb.cur = ''; T.kb.lock = false;
    if (r.done) { say(`Geschafft mit ${r.sc} Wort${r.sc === 1 ? '' : 'en'}!`); return load(); }
    render();
  }
  /* Mini-Kreuzworträtsel */
  function kwClue(M) { const W = T.kw; return M.clues.find(c => c.dir === W.dir && c.cells.includes(W.sel)) || M.clues.find(c => c.cells.includes(W.sel)); }
  function kwSel(i) {
    const M = S.mine.kreuz, W = T.kw; if (M.black[i]) return;
    if (W.sel === i) W.dir = W.dir === 'a' ? 'd' : 'a'; else W.sel = i;
    if (!M.clues.some(c => c.dir === W.dir && c.cells.includes(i))) W.dir = W.dir === 'a' ? 'd' : 'a';
    render();
  }
  function kwKey(k) {
    const M = S.mine.kreuz, W = T.kw; if (!W || W.sel < 0) return; const C = kwClue(M); if (!C) return; W.dir = C.dir;
    const pos = C.cells.indexOf(W.sel);
    if (k === 'back') { if (W.g[W.sel]) W.g[W.sel] = ''; else if (pos > 0) { W.sel = C.cells[pos - 1]; W.g[W.sel] = ''; } W.bad.delete(W.sel); return render(); }
    W.g[W.sel] = k; W.bad.delete(W.sel);
    if (pos < C.cells.length - 1) W.sel = C.cells[pos + 1];
    else { const i = M.clues.indexOf(C), nx = M.clues.slice(i + 1).concat(M.clues.slice(0, i + 1)).find(c => c.cells.some(j => !W.g[j])); if (nx) { W.dir = nx.dir; W.sel = nx.cells.find(j => !W.g[j]); } }
    render();
    if (M.black.every((b, i) => b || W.g[i]) && W.full !== W.g.join(',')) { W.full = W.g.join(','); kwCheck(true); }
  }
  async function kwCheck(auto) {
    const M = S.mine.kreuz, W = T.kw; if (!W) return;
    if (!auto && !W.g.some(Boolean)) return say('Trag zuerst ein paar Buchstaben ein.');
    const r = await call('rx_submit', { kind: 'kreuz', g: W.g.map((c, i) => (M.black[i] ? '#' : c || ' ')).join('') }); if (r.error) return say(r.error);
    if (r.done) { S.mine.kreuz = r; const g = page.querySelector('.kw'); if (g) g.classList.add('win'); setTimeout(load, 900); return; }
    W.bad = new Set(r.bad || []); S.mine.kreuz = { ...S.mine.kreuz, pen: r.pen, el: r.el };
    say(W.bad.size ? `${W.bad.size} falsche${W.bad.size === 1 ? 'r Buchstabe' : ' Buchstaben'} rot markiert (+10 s).` : auto ? 'Noch nicht ganz richtig (+10 s).' : 'Alles richtig bisher! (+10 s)');
    render();
  }
  function tfList(M, done) {
    if (!M.ans || !M.ans.length) return '';
    const TI = M.tiers || [];
    return `<div class="tf-l">${M.ans.map(a => `<p><span>${h(a.q)}<small>${a.a ? h(a.a) : '– keine Antwort –'}${done && a.ex && a.ex.length ? ` · selten wäre z. B.: ${a.ex.map(h).join(', ')}` : ''}</small></span><b class="tf-t${a.t}">${a.t >= 0 && TI[a.t] ? `${TI[a.t].e} ${TI[a.t].n} +${TI[a.t].p}` : '0'}</b></p>`).join('')}</div>`;
  }
  async function tfSend(body) {
    if (T.tfBusy) return; T.tfBusy = true;
    const r = await call('rx_submit', { kind: 'tief', ...body }); T.tfBusy = false;
    if (r.error) return say(r.error);
    if (r.reject) { const i = page.querySelector('[data-tfin]'); if (i) { i.classList.remove('no'); void i.offsetWidth; i.classList.add('no'); i.select(); } say('Kenne ich nicht oder passt nicht – versuch etwas anderes!'); return; }
    if (r.hit) { const t = (r.tiers || [])[r.hit.t]; if (t) say(`${t.e} ${t.n}! „${r.hit.a}“ bringt ${t.p} Punkte.`); }
    if (r.late) say('Zeit abgelaufen – 0 Punkte für diese Kategorie.');
    S.mine.tief = r; if (r.done) return load(); render();
  }
  function after(M) {
    clearInterval(tick); tick = null;
    if (!M.started || M.done || M.failed) return;
    const ck = tab + ':' + M.el; if (!T.clk || T.clk.k !== ck) T.clk = { k: ck, t0: Date.now() - (M.el || 0) }; const t0 = T.clk.t0; // Uhr springt beim Neuzeichnen nicht zurück
    if (isMB(tab)) { tick = setInterval(mbTick, 100); return; }
    if (tab === 'tief') {
      const end = Date.now() + (M.left || 0), inp = page.querySelector('[data-tfin]'); if (inp) inp.focus();
      tick = setInterval(() => { const left = end - Date.now(), bar = page.querySelector('[data-tfbar]'); if (bar) bar.style.width = Math.max(0, left / (M.dur || 30000) * 100) + '%'; if (left <= 0 && !T.tfBusy) { clearInterval(tick); tfSend({ skip: 1 }); } }, 100);
      return;
    }
    const clk = () => { const e = page && page.querySelector('[data-rxclock]'); if (e) e.textContent = '⏱ ' + fmt(Date.now() - t0); };
    clk(); tick = setInterval(clk, 500);
    if (tab === 'sudoku') sdPaint();
    if (tab === 'nono') nnCheck(false);
    if (tab === 'memory') mmPaint();
  }
  /* Endlos-Sudoku (Spieler-Idee v91): beliebig viele neue Sudokus, im Browser erzeugt – ohne Rangliste und ohne EP */
  const sdG = () => (T.endless ? T.es : T.sd);
  const ES_DIFF = { leicht: ['🙂 Leicht', 40], mittel: ['🤔 Mittel', 32], schwer: ['🔥 Schwer', 26] };
  const ES_BTN = '<button class="btn ghost" data-es="open">♾️ Endlos-Sudoku</button><small class="note">Beliebig viele neue Sudokus zum Üben – ohne Rangliste und ohne EP.</small>';
  const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const esDiff = () => (ES_DIFF[lsGet('fsg.rx.endlosDiff', 'mittel')] ? lsGet('fsg.rx.endlosDiff', 'mittel') : 'mittel');
  function sdOk(g, i, v) { const r = (i / 9) | 0, c = i % 9, br = r - (r % 3), bc = c - (c % 3); for (let k = 0; k < 9; k++) { if (g[r * 9 + k] === v || g[k * 9 + c] === v || g[(br + ((k / 3) | 0)) * 9 + bc + (k % 3)] === v) return false; } return true; }
  const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function sdFill(g) { const i = g.indexOf(0); if (i < 0) return true; for (const v of shuf([1, 2, 3, 4, 5, 6, 7, 8, 9])) { if (sdOk(g, i, v)) { g[i] = v; if (sdFill(g)) return true; g[i] = 0; } } return false; }
  function sdCount(g, lim = 2) { // wie viele Lösungen (höchstens lim) – sucht immer das Feld mit den wenigsten Möglichkeiten
    let bi = -1, bc = null; for (let i = 0; i < 81; i++) { if (g[i]) continue; const c = []; for (let v = 1; v <= 9; v++) if (sdOk(g, i, v)) c.push(v); if (!c.length) return 0; if (!bc || c.length < bc.length) { bi = i; bc = c; if (c.length === 1) break; } }
    if (bi < 0) return 1; let n = 0; for (const v of bc) { g[bi] = v; n += sdCount(g, lim - n); g[bi] = 0; if (n >= lim) break; } return n;
  }
  function sdMake(diff) { // gleiche Idee wie das Tages-Sudoku auf dem Server: volle Lösung, dann Zahlen entfernen, solange die Lösung eindeutig bleibt
    const sol = Array(81).fill(0); sdFill(sol); const puz = sol.slice(), target = ES_DIFF[diff][1];
    for (const i of shuf([...Array(81).keys()])) { if (puz.filter(Boolean).length <= target) break; const v = puz[i]; puz[i] = 0; if (sdCount(puz.slice()) !== 1) puz[i] = v; }
    return { puz, sol };
  }
  function esSave() { const E = T.es; if (E) lsSet('fsg.rx.endlosCur', { diff: E.diff, puz: E.base, sol: E.sol, g: E.g, ms: Date.now() - E.t0, won: !!E.won }); }
  function esOpen() {
    T.endless = true;
    if (!T.es) { const c = lsGet('fsg.rx.endlosCur', null); if (c && Array.isArray(c.puz) && c.puz.length === 81 && !c.won && ES_DIFF[c.diff]) T.es = { diff: c.diff, base: c.puz, sol: c.sol, g: c.g, sel: -1, wrong: new Set(), t0: Date.now() - (c.ms || 0) }; }
    if (!T.es) return esNew(esDiff());
    render();
  }
  function esNew(diff) {
    if (T.es && !T.es.won && T.es.g.some((v, i) => v && !T.es.base[i]) && !confirm('Neues Sudoku anfangen? Dein aktuelles geht verloren.')) return;
    lsSet('fsg.rx.endlosDiff', diff); T.endless = true;
    page.querySelector('.rx-card').innerHTML = '<p class="note" style="text-align:center">Neues Sudoku wird erzeugt …</p>';
    setTimeout(() => { const { puz, sol } = sdMake(diff); T.es = { diff, base: puz, sol, g: puz.slice(), sel: -1, wrong: new Set(), t0: Date.now() }; esSave(); render(); }, 30);
  }
  function esHTML() {
    const E = T.es, cnt = lsGet('fsg.rx.endlos', {}), tot = Object.values(cnt).reduce((a, b) => a + (Number(b) || 0), 0);
    if (!E) return '<p class="note">Wird erzeugt …</p>';
    const tabs = `<div class="rx-mode">${Object.entries(ES_DIFF).map(([k, [n]]) => `<button class="${E.diff === k ? 'on' : ''}" data-esd="${k}">${n}</button>`).join('')}</div>`;
    const stat = `<p class="note" style="text-align:center;margin:0">♾️ Endlos-Sudoku · gelöst: <b>${tot}</b>${tot ? ` (${Object.entries(ES_DIFF).map(([k, [n]]) => `${n.split(' ')[1]} ${cnt[k] || 0}`).join(' · ')})` : ''} · ohne Rangliste und EP</p>`;
    const back = '<div class="row" style="justify-content:center;gap:8px"><button class="btn ghost small" data-es="close">‹ Zurück zum Tages-Sudoku</button><button class="btn ghost small" data-es="new">🔄 Neues Sudoku</button></div>';
    if (E.won) return `${stat}<div class="rx-done"><div style="font-size:54px">🎉</div><div class="big">${fmt(E.ms)}</div><p class="note">${ES_DIFF[E.diff][0]} gelöst!</p><button class="btn" data-es="new">♾️ Nächstes Sudoku</button></div>${tabs}${back}`;
    return `${stat}${tabs}<div class="rx-time" data-rxclock></div><div class="sd" data-sd>${E.g.map((v, i) => `<button data-sdi="${i}" class="${E.base[i] ? 'g' : ''}">${v || ''}</button>`).join('')}</div>
      <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-sdn="${n}">${n}</button>`).join('')}<button data-sdn="0">⌫</button></div>
      <div class="row" style="justify-content:center"><button class="btn ghost small" data-sdx="check">🔍 Fehler prüfen</button></div>${back}`;
  }
  function esAfter() {
    clearInterval(tick); tick = null; const E = T.es; if (!E || E.won) return;
    const clk = () => { const e = page && page.querySelector('[data-rxclock]'); if (e) e.textContent = '⏱ ' + fmt(Date.now() - E.t0); };
    clk(); tick = setInterval(clk, 500); sdPaint();
  }
  function esChanged() {
    const E = T.es; esSave(); if (!E.g.every(Boolean)) return;
    if (E.g.every((v, i) => v === E.sol[i])) {
      E.won = true; E.ms = Date.now() - E.t0; const cnt = lsGet('fsg.rx.endlos', {}); cnt[E.diff] = (Number(cnt[E.diff]) || 0) + 1; lsSet('fsg.rx.endlos', cnt); esSave();
      const box = page.querySelector('[data-sd]'); if (box) box.classList.add('win'); setTimeout(render, 900);
    } else { E.wrong = new Set(E.g.map((v, i) => (v !== E.sol[i] && !E.base[i] ? i : -1)).filter(i => i >= 0)); sdPaint(); say(`Noch nicht ganz – ${E.wrong.size} Feld${E.wrong.size === 1 ? '' : 'er'} rot markiert.`); }
  }
  function esCheck() { const E = T.es; if (!E) return; E.wrong = new Set(E.g.map((v, i) => (v && v !== E.sol[i] && !E.base[i] ? i : -1)).filter(i => i >= 0)); sdPaint(); say(E.wrong.size ? `${E.wrong.size} falsche Zahl${E.wrong.size === 1 ? '' : 'en'} rot markiert.` : 'Alles richtig bisher!'); }
  /* Sudoku */
  function sdPaint() {
    const g = sdG(); if (!g) return; const box = page.querySelector('[data-sd]'); if (!box) return;
    const sr = (g.sel / 9) | 0, sc = g.sel % 9, sv = g.g[g.sel];
    [...box.children].forEach((b, i) => {
      const r = (i / 9) | 0, c = i % 9, same = sv && g.g[i] === sv;
      const hl = g.sel >= 0 && (r === sr || c === sc || (((r / 3) | 0) === ((sr / 3) | 0) && ((c / 3) | 0) === ((sc / 3) | 0)));
      let bad = false; const v = g.g[i]; if (v && !g.base[i]) for (let k = 0; k < 81; k++) { if (k === i || g.g[k] !== v) continue; const r2 = (k / 9) | 0, c2 = k % 9; if (r2 === r || c2 === c || (((r2 / 3) | 0) === ((r / 3) | 0) && ((c2 / 3) | 0) === ((c / 3) | 0))) { bad = true; break; } }
      if (g.wrong && g.wrong.has(i)) bad = true;
      b.className = `${g.base[i] ? 'g' : ''} ${i === g.sel ? 'sel' : same ? 'same' : hl ? 'hl' : ''} ${bad ? 'bad' : ''}`; b.textContent = v || '';
    });
  }
  async function sdSet(n) {
    const g = sdG(); if (!g || g.sel < 0 || g.base[g.sel]) return;
    g.g[g.sel] = n; if (g.wrong) g.wrong.delete(g.sel); sdPaint();
    if (T.endless) return esChanged();
    if (g.g.every(Boolean)) { const r = await call('rx_submit', { kind: 'sudoku', g: g.g }); if (r.wrong) { sdMark(r); say(r.bad && r.bad.length ? `Noch nicht ganz – ${r.bad.length} Feld${r.bad.length === 1 ? '' : 'er'} rot markiert (+15 s).` : 'Noch nicht ganz – irgendwo stimmt etwas nicht.'); return; } if (r.done) { page.querySelector('[data-sd]').classList.add('win'); setTimeout(() => load(), 900); } }
  }
  // Falsche Zahlen (Abgleich mit der Lösung auf dem Server) rot markieren, Strafzeit in die Uhr übernehmen
  function sdMark(r) {
    const g = T.sd; if (!g || !r || !Array.isArray(r.bad)) return;
    g.wrong = new Set(r.bad.filter(i => !g.base[i])); S.mine.sudoku = { ...S.mine.sudoku, ...r }; delete S.mine.sudoku.bad; delete S.mine.sudoku.wrong;
    render();
  }
  async function sdCheck() {
    const g = T.sd; if (!g) return; if (!g.g.some((v, i) => v && !g.base[i])) return say('Trag zuerst ein paar Zahlen ein.');
    const r = await call('rx_check', { kind: 'sudoku', g: g.g }); if (r.error) return say(r.error);
    sdMark(r); say(r.bad.length ? `${r.bad.length} falsche Zahl${r.bad.length === 1 ? '' : 'en'} rot markiert (+15 s).` : 'Alles richtig bisher! (+15 s)');
  }
  /* Nonogramm */
  let nnDrag = null;
  function nnPaint(i, val) { const N = T.nn; N.g[i] = val; const c = page.querySelector(`[data-nni="${i}"]`); if (c) c.className = `c ${val === 1 ? 'f' : val === 2 ? 'x' : ''} ${i % 10 === 4 ? 'b5' : ''} ${((i / 10) | 0) === 4 ? 'r5' : ''}`; }
  function runs(a) { const o = []; let n = 0; for (const b of a) { if (b === 1) n++; else if (n) { o.push(n); n = 0; } } if (n) o.push(n); return o.length ? o : [0]; }
  async function nnCheck(submit = true) {
    const M = S.mine.nono, N = T.nn; let all = true;
    for (let r = 0; r < 10; r++) { const ok = JSON.stringify(runs(N.g.slice(r * 10, r * 10 + 10))) === JSON.stringify(M.rows[r]); const e = page.querySelector(`[data-nnr="${r}"]`); if (e) e.classList.toggle('ok', ok); all = all && ok; }
    for (let c = 0; c < 10; c++) { const ok = JSON.stringify(runs([...Array(10)].map((_, r) => N.g[r * 10 + c]))) === JSON.stringify(M.cols[c]); const e = page.querySelector(`[data-nnc="${c}"]`); if (e) e.classList.toggle('ok', ok); all = all && ok; }
    if (all && submit) { const r = await call('rx_submit', { kind: 'nono', g: N.g.map(x => (x === 1 ? 1 : 0)) }); if (r.done) { page.querySelector('[data-nn]').classList.add('win'); setTimeout(() => load(), 1200); } }
  }
  /* Mathe-Blitz */
  function mbTick() {
    const B = T[mbK()]; if (!B) return; const dur = B.dur || 60000, left = Math.max(0, dur - (Date.now() - B.t0));
    const bar = page.querySelector('[data-mbbar]'); if (bar) bar.style.width = (left / dur * 100) + '%';
    if (left <= 0 && !B.sent) { B.sent = true; clearInterval(tick); call('rx_submit', { kind: tab, a: B.ans }).then(() => load()); }
  }
  // Läuft eine Mathe-Runde in einem anderen Reiter ab, wird sie trotzdem pünktlich abgegeben
  setInterval(() => { for (const [k, kind] of [['mb', 'mathe'], ['mw', 'mwoche']]) { const B = T[k]; if (!B || B.sent || kind === tab || Date.now() - B.t0 < (B.dur || 60000)) continue; B.sent = true; call('rx_submit', { kind, a: B.ans }).then(() => load()); } }, 1000);
  function mbKey(n) {
    const B = T[mbK()]; if (!B || B.sent) return;
    if (n === 'back') B.inp = B.inp.slice(0, -1); else if (B.inp.length < 5) B.inp += n;
    const P = B.P[B.i], el = page.querySelector('[data-mbin]');
    if (Number(B.inp) === P[3]) { B.ans.push(P[3]); B.i++; B.inp = ''; if (el) { el.textContent = '✓'; el.classList.add('ok'); } setTimeout(() => { if (!page.querySelector('[data-mbq]')) return; const Q = B.P[B.i]; const q2 = page.querySelector('[data-mbq]'); q2.textContent = `${Q[0]} ${Q[1]} ${Q[2]}`; q2.style.animation = 'none'; void q2.offsetWidth; q2.style.animation = ''; const i2 = page.querySelector('[data-mbin]'); i2.classList.remove('ok'); i2.textContent = '?'; page.querySelector('.mb-sc').textContent = `✓ ${B.i} richtig`; }, 120); }
    else if (el) el.textContent = B.inp || '?';
  }
  async function load() {
    const r = await call('rx_state'); if (r.error) { say(r.error); if (r.login) close(); return; }
    if (!S || S.nr !== r.nr) T = {}; S = r; render();
  }
  async function start() {
    const r = await call('rx_start', { kind: tab }); if (r.error) { say(r.error); return; }
    S.mine[tab] = r; delete T[{ sudoku: 'sd', nono: 'nn', verb: 'vb', mathe: 'mb', mwoche: 'mw', tief: 'tf', memory: 'mm', kasten: 'kb', kreuz: 'kw' }[tab]]; render();
  }
  function open(kind) {
    if (!page) {
      const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      page = document.createElement('main'); page.id = 'raetsel'; page.hidden = true; document.body.insertBefore(page, q('#picker'));
      page.addEventListener('click', async e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.rx === 'back') return close();
        if (b.dataset.rx === 'start') return start();
        if (b.dataset.rxt) { if (b.dataset.rxt === 'sudoku' && tab === 'sudoku') T.endless = false; tab = b.dataset.rxt; return render(); }
        if (b.dataset.sdi) { sdG().sel = Number(b.dataset.sdi); return sdPaint(); }
        if (b.dataset.sdn) return sdSet(Number(b.dataset.sdn));
        if (b.dataset.sdx === 'check') return T.endless ? esCheck() : sdCheck();
        if (b.dataset.es === 'open') return esOpen();
        if (b.dataset.es === 'close') { T.endless = false; return render(); }
        if (b.dataset.es === 'new') return esNew(T.es ? T.es.diff : esDiff());
        if (b.dataset.esd) return esNew(b.dataset.esd);
        if (b.dataset.nnm) { T.nn.mode = Number(b.dataset.nnm); page.querySelectorAll('[data-nnm]').forEach(x => x.classList.toggle('on', x === b)); return; }
        if (b.dataset.vw) { const V = T.vb, w = b.dataset.vw; if (V.sel.includes(w)) V.sel = V.sel.filter(x => x !== w); else if (V.sel.length < 4) V.sel.push(w); return render(); }
        if (b.dataset.vbx === 'clear') { T.vb.sel = []; return render(); }
        if (b.dataset.vbx === 'mix') { const a = (T.vb.order || S.mine.verb.words).slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } T.vb.order = a; return render(); }
        if (b.dataset.vbx === 'go') {
          const r = await call('rx_submit', { kind: 'verb', w: T.vb.sel }); if (r.error) return say(r.error);
          if (r.dup) return say('Diese Kombination hast du schon probiert.');
          if (r.hit) { T.vb.sel = []; S.mine.verb = r; render(); if (r.done) setTimeout(load, 700); }
          else { const box = page.querySelector('[data-vb]'); box.classList.add('shake'); setTimeout(() => { S.mine.verb = r; render(); }, 450); say(r.one ? 'Eins daneben!' : 'Leider nicht.'); }
          return;
        }
        if (b.dataset.mbn) return mbKey(b.dataset.mbn);
        if (b.dataset.tfx === 'skip') return tfSend({ skip: 1 });
        if (b.dataset.mmi) return mmFlip(Number(b.dataset.mmi));
        if (b.dataset.kbx === 'back') return kbBack();
        if (b.dataset.kbx === 'go') { const K = T.kb; if (!K || K.cur.length < 3) return say('Mindestens 3 Buchstaben.'); return kbSend({ w: K.cur }); }
        if (b.dataset.kbx === 'undo') return kbSend({ undo: 1 });
        if (b.dataset.kbx === 'reset') { if (confirm('Alle Wörter löschen und neu beginnen? (Die Zeit läuft weiter.)')) kbSend({ reset: 1 }); return; }
        if (b.dataset.kwk) return kwKey(b.dataset.kwk);
        if (b.dataset.kwx === 'dir') { T.kw.dir = T.kw.dir === 'a' ? 'd' : 'a'; if (!S.mine.kreuz.clues.some(c => c.dir === T.kw.dir && c.cells.includes(T.kw.sel))) T.kw.dir = T.kw.dir === 'a' ? 'd' : 'a'; return render(); }
        if (b.dataset.kwx === 'check') return kwCheck(false);
      });
      page.addEventListener('click', e => {
        const l = e.target.closest('[data-kbl]'); if (l) return kbAdd(l.dataset.kbl);
        const c = e.target.closest('[data-kwi]'); if (c) return kwSel(Number(c.dataset.kwi));
        const p = e.target.closest('[data-kwc]'); if (p && T.kw) { const C = S.mine.kreuz.clues.find(x => x.n + x.dir === p.dataset.kwc); if (C) { T.kw.dir = C.dir; T.kw.sel = C.cells.find(j => !T.kw.g[j]) ?? C.cells[0]; render(); } }
      });
      page.addEventListener('submit', e => { const f = e.target.closest('[data-tf]'); if (!f) return; e.preventDefault(); const v = f.querySelector('input').value.trim(); if (v) tfSend({ a: v }); });
      page.addEventListener('pointerdown', e => { const c = e.target.closest('[data-nni]'); if (!c || !T.nn) return; e.preventDefault(); const i = Number(c.dataset.nni), cur = T.nn.g[i]; nnDrag = cur === T.nn.mode ? 0 : T.nn.mode; nnPaint(i, nnDrag); });
      page.addEventListener('pointermove', e => { if (nnDrag == null) return; const el = document.elementFromPoint(e.clientX, e.clientY); const c = el && el.closest && el.closest('[data-nni]'); if (c) { const i = Number(c.dataset.nni); if (T.nn.g[i] !== nnDrag) nnPaint(i, nnDrag); } });
      addEventListener('pointerup', () => { if (nnDrag != null) { nnDrag = null; nnCheck(true); } });
    }
    if (kind) tab = kind;
    const hub = q('#hub'); if (hub) hub.hidden = true;
    page.hidden = false; scrollTo(0, 0); render(); load();
  }
  function close() { clearInterval(tick); if (page) page.hidden = true; const hub = q('#hub'); if (hub) hub.hidden = false; }
  document.addEventListener('keydown', e => {
    if (!page || page.hidden || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
    const sg = tab === 'sudoku' && sdG();
    if (sg) { if (/^[1-9]$/.test(e.key)) sdSet(Number(e.key)); else if (e.key === 'Backspace' || e.key === 'Delete') sdSet(0);
      else if (e.key.startsWith('Arrow')) { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[e.key]; sg.sel = Math.max(0, Math.min(80, (sg.sel < 0 ? 0 : sg.sel) + d)); sdPaint(); e.preventDefault(); } }
    if (isMB(tab) && T[mbK()]) { if (/^[0-9]$/.test(e.key)) mbKey(e.key); else if (e.key === 'Backspace') mbKey('back'); }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (tab === 'kasten' && T.kb && S && !S.mine.kasten.done) { if (/^[a-zA-Z]$/.test(e.key)) kbAdd(e.key.toUpperCase()); else if (e.key === 'Backspace') { kbBack(); e.preventDefault(); } else if (e.key === 'Enter' && T.kb.cur.length >= 3) kbSend({ w: T.kb.cur }); }
    if (tab === 'kreuz' && T.kw && S && !S.mine.kreuz.done) {
      if (/^[a-zA-Z]$/.test(e.key)) kwKey(e.key.toUpperCase()); else if (e.key === 'Backspace') { kwKey('back'); e.preventDefault(); }
      else if (e.key === ' ' || e.key === 'Tab') { T.kw.dir = T.kw.dir === 'a' ? 'd' : 'a'; if (!S.mine.kreuz.clues.some(c => c.dir === T.kw.dir && c.cells.includes(T.kw.sel))) T.kw.dir = T.kw.dir === 'a' ? 'd' : 'a'; render(); e.preventDefault(); }
      else if (e.key.startsWith('Arrow')) { const M = S.mine.kreuz, d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -M.cols, ArrowDown: M.cols }[e.key]; let i = T.kw.sel; do { i += d; } while (i >= 0 && i < M.black.length && M.black[i] && !(Math.abs(d) === 1 && Math.floor(i / M.cols) !== Math.floor(T.kw.sel / M.cols))); if (i >= 0 && i < M.black.length && !M.black[i] && !(Math.abs(d) === 1 && Math.floor(i / M.cols) !== Math.floor(T.kw.sel / M.cols))) { T.kw.sel = i; T.kw.dir = Math.abs(d) === 1 ? 'a' : 'd'; if (!M.clues.some(c => c.dir === T.kw.dir && c.cells.includes(i))) T.kw.dir = T.kw.dir === 'a' ? 'd' : 'a'; render(); } e.preventDefault(); }
    }
  });
  document.addEventListener('click', e => { const b = e.target.closest('[data-rx-open]'); if (b) open(b.dataset.rxOpen || null); });
  window.Raetsel = { open, isOpen: () => !!(page && !page.hidden) };
})();
