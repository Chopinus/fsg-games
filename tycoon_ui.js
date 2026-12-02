'use strict';
// Stadtbaron – Browser-Seite (Spieler-Idee v89). Nutzt die Helfer aus app.js (room, act, send, esc, isHost, dieHTML, toast, renderRoom).
// Das Brett wird einmal aufgebaut und danach nur aktualisiert, damit die Figuren Feld für Feld laufen können.
(function () {
  const css = `
.ty{width:100%;max-width:1160px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr) minmax(270px,340px);gap:14px;align-items:start;text-align:left}
@media (max-width:860px){.ty{grid-template-columns:1fr}}
.ty-main{container-type:inline-size;width:100%;max-width:min(780px,calc(100dvh - 120px));min-width:min(100%,300px);margin:0 auto}
.ty-board{position:relative;display:grid;grid-template-columns:1.6fr repeat(9,1fr) 1.6fr;grid-template-rows:1.6fr repeat(9,1fr) 1.6fr;gap:1px;aspect-ratio:1;width:100%;background:#4a3a26;border:3px solid #4a3a26;border-radius:12px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.45);user-select:none;-webkit-user-select:none;font-size:max(5px,1.32cqw)}
.ty-c{background:#f6ecd4;color:#2a2016;display:flex;overflow:hidden;position:relative;min-width:0;min-height:0;cursor:pointer}
.ty-c:hover{background:#fff6df}.ty-c.sel{outline:3px solid var(--accent);outline-offset:-3px;z-index:1}
.ty-c.b{flex-direction:column}.ty-c.t{flex-direction:column-reverse}.ty-c.l{flex-direction:row-reverse}.ty-c.r{flex-direction:row}
.ty-c .band{flex:none;background:var(--gc);display:flex;align-items:center;justify-content:center;gap:4%;padding:0 4%}
.ty-c.b .band,.ty-c.t .band{height:22%}.ty-c.l .band,.ty-c.r .band{width:22%;flex-direction:column;padding:4% 0}
.ty-c .band i{display:block;width:20%;aspect-ratio:1;background:#2fb35a;border:1px solid #0b3a19;border-radius:2px}
.ty-c.l .band i,.ty-c.r .band i{width:auto;height:20%}
.ty-c .band i.ht{width:55%;aspect-ratio:2/1;background:#d8342c;border-color:#5a0e0b}
.ty-c.l .band i.ht,.ty-c.r .band i.ht{width:auto;height:55%;aspect-ratio:1/2}
.ty-in{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:3% 4%;text-align:center;line-height:1.05}
.ty-in b{font-weight:800;overflow-wrap:anywhere;hyphens:auto}.ty-in small{font-size:.92em;color:#6b5a40;font-weight:700}
.ty-in .ic{font-size:2.1em;line-height:1}
.ty-c.k .ty-in{font-size:1.18em}.ty-c.k .ic{font-size:2.6em}
.ty-c.mo{background:repeating-linear-gradient(45deg,#e6d9bb 0 5px,#d4c5a3 5px 10px)}.ty-c.mo .ty-in{opacity:.55}
.ty-c .ow{position:absolute;right:4%;bottom:4%;width:22%;max-width:14px;aspect-ratio:1;border-radius:50%;background:var(--oc);border:1.5px solid #fff;box-shadow:0 0 0 1px #0005}
.ty-c.l .ow{right:auto;left:4%}.ty-c.t .ow{bottom:auto;top:4%}
.ty-mid{grid-row:2/11;grid-column:2/11;position:relative;background:radial-gradient(circle at 50% 38%,#2f6d5c,#173a33 70%,#10261f);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.6cqw;padding:3cqw;color:#f4ede1;text-align:center;overflow:hidden}
.ty-mid:before{content:"";position:absolute;inset:2.2cqw;border:1px dashed rgba(255,220,150,.25);border-radius:10px;pointer-events:none}
.ty-logo{font:400 max(18px,6.2cqw)/1 var(--display);color:#ffd27a;letter-spacing:.04em;text-shadow:0 3px 0 #7a4a10,0 0 24px rgba(255,190,90,.35);transform:rotate(-4deg)}
.ty-logo small{display:block;font:700 max(9px,1.6cqw) var(--body);letter-spacing:.3em;color:#cfe8dc;margin-top:.8cqw;text-shadow:none}
.ty-ctr{display:flex;flex-direction:column;align-items:center;gap:1.4cqw;font-size:max(12px,2.2cqw);max-width:100%;z-index:1}
.ty-ctr .st{font-weight:800;font-size:1.15em;text-wrap:balance;margin:0}.ty-ctr .sub{margin:0;color:#cfe8dc;font-size:.9em;text-wrap:balance}
.ty-ctr .row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.ty-ctr .btn{font-size:max(13px,1.9cqw);min-height:0;padding:max(7px,1.1cqw) max(12px,2cqw)}
.ty-dice{display:flex;gap:1.6cqw}.ty-dice .die{width:max(34px,7.4cqw);height:max(34px,7.4cqw);padding:max(5px,1cqw);border-radius:max(7px,1.4cqw)}
.ty-dice .die.roll{animation:tyroll .55s ease-out}
@keyframes tyroll{0%{transform:rotate(-200deg) scale(.5)}60%{transform:rotate(20deg) scale(1.12)}100%{transform:none}}
.ty-toks{position:absolute;inset:0;pointer-events:none}
.ty-tok{position:absolute;width:max(17px,4.4cqw);height:max(17px,4.4cqw);border-radius:50%;background:var(--c);border:2px solid #fff;box-shadow:0 3px 6px rgba(0,0,0,.5);transform:translate(-50%,-50%);display:grid;place-items:center;font-size:max(10px,2.5cqw);line-height:1;transition:left .13s ease-out,top .13s ease-out;z-index:2}
.ty-tok.turn{z-index:3;animation:tybob 1s ease-in-out infinite}
.ty-tok.hop{animation:tyhop .15s ease-out}
@keyframes tybob{50%{transform:translate(-50%,-62%)}}
@keyframes tyhop{50%{transform:translate(-50%,-85%) scale(1.15)}}
.ty-card{position:absolute;inset:0;display:grid;place-items:center;z-index:4;background:rgba(8,20,16,.55);cursor:pointer}
.ty-card>div{width:min(78%,360px);background:#fbf3de;color:#2a2016;border-radius:12px;border:3px solid var(--kc);box-shadow:0 14px 40px rgba(0,0,0,.6);padding:14px 16px;animation:tycard .45s cubic-bezier(.2,1.4,.4,1)}
.ty-card h4{margin:-14px -16px 10px;padding:8px;background:var(--kc);color:#fff;font:400 16px var(--display);border-radius:8px 8px 0 0;text-align:center}
.ty-card p{margin:0;font-size:15px;font-weight:600;text-align:center}
@keyframes tycard{0%{transform:rotateY(90deg) scale(.6)}100%{transform:none}}
.ty-side{display:flex;flex-direction:column;gap:10px;min-width:0}
.ty-box{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;gap:6px}
.ty-box h3{margin:0;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.ty-pl{display:flex;align-items:center;gap:8px;padding:5px 6px;border-radius:10px;font-size:14px}
.ty-pl.turn{background:rgba(255,181,71,.12);box-shadow:0 0 0 1px var(--accent) inset}
.ty-pl.out{opacity:.45}.ty-pl.out .n{text-decoration:line-through}
.ty-pl .tk{width:26px;height:26px;border-radius:50%;background:var(--c);border:2px solid #fff;display:grid;place-items:center;font-size:14px;flex:none}
.ty-pl .n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}
.ty-pl .m{font-weight:800;color:#ffd27a;white-space:nowrap}
.ty-pl small{color:var(--muted);font-weight:600}
.ty-my{display:flex;flex-direction:column;gap:4px;max-height:300px;overflow:auto}
.ty-my .it{display:flex;align-items:center;gap:6px;font-size:13px;padding:3px 0;border-bottom:1px solid var(--line)}
.ty-my .it:last-child{border:0}
.ty-my .cc{width:10px;height:22px;border-radius:3px;background:var(--gc);flex:none}
.ty-my .nn{flex:1;min-width:0;cursor:pointer}.ty-my .nn small{color:var(--muted)}
.ty-sb{border:1px solid var(--line);background:var(--surface2);color:var(--fg);border-radius:8px;padding:4px 7px;font-size:12px;font-weight:700;min-width:30px}
.ty-sb:disabled{opacity:.35}
.ty-log{font-size:13px;color:var(--muted);display:flex;flex-direction:column;gap:3px;max-height:220px;overflow:auto}
.ty-log p{margin:0}.ty-log p:first-child{color:var(--fg)}
.ty-tr{font-size:13px;display:flex;flex-direction:column;gap:6px}
.ty-tr summary{cursor:pointer;font-weight:800;font-size:14px}
.ty-tr .cols{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ty-tr .col{display:flex;flex-direction:column;gap:3px;min-width:0}
.ty-tr label{display:flex;gap:5px;align-items:center;font-size:12px;text-transform:none;letter-spacing:0;font-weight:600;color:var(--fg);margin:0}
.ty-tr small.note{display:block}
.ty-tr input[type=checkbox]{width:auto;flex:none;margin:0;min-height:0}
.ty-tr input[type=number],.ty-tr select{width:100%;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:6px;font:inherit}
.ty-tr .offer{background:rgba(255,181,71,.1);border:1px solid var(--accent);border-radius:10px;padding:8px}
.ty-pop{position:fixed;inset:0;z-index:30;background:rgba(10,8,15,.7);display:grid;place-items:center;padding:16px}
.ty-deed{width:min(330px,100%);background:#fbf3de;color:#2a2016;border-radius:14px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.6);animation:tycard .35s ease-out}
.ty-deed .hd{background:var(--gc);color:#fff;padding:12px;text-align:center;text-shadow:0 1px 2px #0008}
.ty-deed .hd b{display:block;font:400 20px var(--display)}.ty-deed .hd small{font-weight:700;opacity:.9}
.ty-deed .bd{padding:12px 16px;display:flex;flex-direction:column;gap:6px;font-size:14px}
.ty-deed table{width:100%;border-collapse:collapse}.ty-deed td{padding:2px 0}.ty-deed td:last-child{text-align:right;font-weight:800}
.ty-deed tr.cur td{color:#b0350f}
.ty-deed .acts{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;padding:0 12px 14px}
.ty-deed .acts .btn{font-size:13px;min-height:36px;padding:6px 12px}
.ty-deed .acts .btn.ghost{color:#2a2016;border-color:#c9b48a}
.ty-res{display:flex;flex-direction:column;gap:3px;font-size:max(12px,2cqw);min-width:min(260px,60cqw)}
.ty-res p{margin:0;display:flex;justify-content:space-between;gap:12px}.ty-res p.w{color:#ffd27a;font-weight:800}
.ty-lobby{margin-top:14px;padding:14px;border-radius:14px;background:var(--surface);border:1px solid var(--line);display:flex;flex-direction:column;gap:8px;align-items:center}
.ty-lobby .row{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
`;
  const stl = document.createElement('style'); stl.textContent = css; document.head.appendChild(stl);

  const U = { id: null, v: null, disp: [], tmr: {}, moving: new Set(), rollN: -1, cardN: -1, mvN: -1, sel: null, tr: { to: -1, give: [], get: [], gm: 0, wm: 0 }, trOpen: false, opt: { bots: 3, lim: 't60' } };
  try { Object.assign(U.opt, JSON.parse(localStorage.getItem('fsg.ty.opt') || '{}')); } catch {}
  const fmt = n => Math.round(n).toLocaleString('de-DE') + ' T';
  const E = [0]; for (let k = 0; k < 11; k++) E.push(E[k] + (k === 0 || k === 10 ? 1.6 : 1));
  const rc = i => (i <= 10 ? [10, 10 - i] : i <= 20 ? [20 - i, 0] : i <= 30 ? [0, i - 20] : [i - 30, 10]);
  const sideOf = i => (i % 10 === 0 ? 'k' : i < 10 ? 'b' : i < 20 ? 'l' : i < 30 ? 't' : 'r');
  const ctr = k => ((E[k] + E[k + 1]) / 2 / E[11]) * 100;
  const OFF = [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1.5], [0, 1.5]];
  const ICON = { go: '➜', ere: '❓', gem: '🎁', tax: '💰', kerker: '⛓️', park: '☕', gok: '👮' };
  const BUYABLE = t => t === 'st' || t === 'bahn' || t === 'werk';
  const tokPos = (v, i, f) => {
    const [r, c] = rc(f), o = OFF[i % 6], d = f % 10 === 0 ? 2.2 : 1.3;
    let x = ctr(c) + o[0] * d, y = ctr(r) + o[1] * d;
    if (f === 10) { const inJ = v.pl[i].jail > 0; x += inJ ? 2.4 : -2.6; y += inJ ? -2.4 : 2.6; }
    return [x, y];
  };
  // Regeln wie auf dem Server (nur fürs Anzeigen der Knöpfe – der Server prüft selbst)
  const grp = (v, g) => v.B.map((f, i) => (f.t === 'st' && f.g === g ? i : -1)).filter(i => i >= 0);
  const full = (v, f) => grp(v, v.B[f].g).every(i => v.own[i] === v.own[f]);
  const gHouses = (v, f) => v.B[f].t === 'st' && grp(v, v.B[f].g).some(i => v.h[i] > 0);
  const canBuild = (v, f) => { const b = v.B[f], me = v.me; if (b.t !== 'st' || v.own[f] !== me || v.h[f] >= 5 || !full(v, f)) return false; const g = grp(v, b.g); return !g.some(x => v.mort[x]) && v.h[f] <= Math.min(...g.map(x => v.h[x])) && v.pl[me].money >= b.hc; };
  const canSell = (v, f) => v.B[f].t === 'st' && v.own[f] === v.me && v.h[f] > 0 && v.h[f] >= Math.max(...grp(v, v.B[f].g).map(x => v.h[x]));
  const canMort = (v, f) => BUYABLE(v.B[f].t) && v.own[f] === v.me && !v.mort[f] && !gHouses(v, f);
  const unCost = (v, f) => Math.ceil(v.B[f].p / 2 * 1.1);
  const canUn = (v, f) => v.own[f] === v.me && v.mort[f] && v.pl[v.me].money >= unCost(v, f);
  const gcol = (v, f) => { const b = v.B[f]; return b.t === 'st' ? v.GRP[b.g][1] : b.t === 'bahn' ? '#5b4a33' : b.t === 'werk' ? '#6a8aa0' : '#5b4a33'; };
  const pName = (v, i) => (v.pl[i] ? esc(v.pl[i].name) : '?');

  function build(stage, v) {
    stage.dataset.mode = 'tycoon'; U.id = room.id; U.disp = []; U.rollN = v.rollN; U.cardN = v.card ? v.card.n : -1; U.mvN = v.mv ? v.mv.n : -1;
    Object.values(U.tmr).forEach(clearTimeout); U.tmr = {}; U.moving.clear();
    let cells = '';
    v.B.forEach((b, i) => {
      const [r, c] = rc(i), sd = sideOf(i);
      const band = b.t === 'st' ? `<span class="band" style="--gc:${v.GRP[b.g][1]}"></span>` : '';
      const ic = b.t === 'st' ? '' : `<span class="ic">${b.i || ICON[b.t] || ''}</span>`;
      const pr = BUYABLE(b.t) ? `<small>${b.p} T</small>` : b.t === 'tax' ? `<small>${b.p} T</small>` : b.t === 'go' ? `<small>+${v.go} T</small>` : b.t === 'kerker' ? '<small>nur zu Besuch</small>' : '';
      cells += `<div class="ty-c ${sd}" data-tyf="${i}" style="grid-row:${r + 1};grid-column:${c + 1}" title="${esc(b.n)}">${band}<div class="ty-in">${ic}<b lang="de">${esc(b.n)}</b>${pr}</div><span class="ow" hidden></span></div>`;
    });
    stage.innerHTML = `<div class="ty"><div class="ty-main"><div class="ty-board">${cells}
      <div class="ty-mid"><div class="ty-logo">Stadtbaron<small>KAUFEN · BAUEN · KASSIEREN</small></div><div class="ty-ctr" data-tyc></div><div class="ty-card" data-tycard hidden></div></div>
      <div class="ty-toks" data-tytoks></div></div></div>
      <div class="ty-side"><div class="ty-box"><h3>Spieler</h3><div data-typl></div></div><div class="ty-box" data-tytr hidden></div><div class="ty-box" data-tymyb hidden><h3>Deine Grundstücke</h3><div class="ty-my" data-tymy></div></div><div class="ty-box"><h3>Spielverlauf</h3><div class="ty-log" data-tylog></div></div></div></div>`;
    stage.querySelector('[data-tytoks]').innerHTML = v.pl.map((p, i) => `<span class="ty-tok" data-tyt="${i}" style="--c:${p.col}" title="${esc(p.name)}">${p.tok}</span>`).join('');
  }
  function placeTok(v, i, f, hop) {
    const el = document.querySelector(`[data-tyt="${i}"]`); if (!el) return;
    const [x, y] = tokPos(v, i, f); el.style.left = x + '%'; el.style.top = y + '%';
    if (hop) { el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); }
  }
  function tokens(v) {
    const mv = v.mv && v.mv.n !== U.mvN ? v.mv : null; if (v.mv) U.mvN = v.mv.n;
    v.pl.forEach((p, i) => {
      const el = document.querySelector(`[data-tyt="${i}"]`); if (!el) return;
      el.hidden = p.out; el.classList.toggle('turn', room.status === 'playing' && v.turn === i && !U.moving.has(i));
      const from = U.disp[i];
      if (from == null || (mv && mv.i === i && mv.jump)) { clearTimeout(U.tmr[i]); U.moving.delete(i); U.disp[i] = p.pos; placeTok(v, i, p.pos); return; }
      if (from === p.pos && !U.moving.has(i)) { placeTok(v, i, p.pos); return; }
      if (from === p.pos) return;
      const back = mv && mv.i === i && mv.steps < 0;
      const dist = back ? (from - p.pos + 40) % 40 : (p.pos - from + 40) % 40;
      clearTimeout(U.tmr[i]); U.moving.add(i); el.classList.remove('turn');
      const dt = dist > 14 ? 75 : 150;
      const step = () => {
        const v2 = U.v; if (!v2 || !document.querySelector(`[data-tyt="${i}"]`)) { U.moving.delete(i); return; }
        const tgt = v2.pl[i].pos;
        if (U.disp[i] === tgt) { U.moving.delete(i); placeTok(v2, i, tgt); el.classList.toggle('turn', room && room.status === 'playing' && v2.turn === i); center(v2); showCard(v2); return; }
        U.disp[i] = (U.disp[i] + (back ? 39 : 1)) % 40; placeTok(v2, i, U.disp[i], true);
        U.tmr[i] = setTimeout(step, dt);
      };
      step();
    });
  }
  function cells(v) {
    document.querySelectorAll('[data-tyf]').forEach(el => {
      const f = Number(el.dataset.tyf), o = v.own[f];
      const k = o + '|' + v.h[f] + '|' + v.mort[f] + '|' + (U.sel === f);
      if (el.dataset.k === k) return; el.dataset.k = k;
      el.classList.toggle('mo', !!v.mort[f]); el.classList.toggle('sel', U.sel === f);
      const ow = el.querySelector('.ow'); ow.hidden = o < 0; if (o >= 0) ow.style.setProperty('--oc', v.pl[o].col);
      const band = el.querySelector('.band'); if (band) band.innerHTML = v.h[f] === 5 ? '<i class="ht"></i>' : '<i></i>'.repeat(v.h[f]);
    });
  }
  const busy = v => U.moving.has(v.turn);
  function center(v) {
    const el = document.querySelector('[data-tyc]'); if (!el) return;
    const me = v.me, my = me >= 0 && v.turn === me && room.status === 'playing', p = v.pl[v.turn], P = v.pl[me];
    const dice = `<div class="ty-dice">${dieHTML(v.dice[0] || 0, 'disabled tabindex="-1"', '')}${dieHTML(v.dice[1] || 0, 'disabled tabindex="-1"', '')}</div>`;
    let h = '';
    if (room.status === 'ended' || v.phase === 'end') {
      const w = v.winner != null ? v.pl[v.winner] : null;
      h = `<p class="st">🏆 ${w ? (v.winner === me ? 'Du gewinnst!' : pName(v, v.winner) + ' gewinnt!') : 'Spiel beendet'}</p><p class="sub">${esc(v.why)}</p>
        <div class="ty-res">${(v.res || []).map((x, k) => `<p class="${k === 0 && x.w >= 0 ? 'w' : ''}"><span>${k + 1}. ${v.pl[x.i].tok} ${pName(v, x.i)}</span><span>${x.w >= 0 ? fmt(x.w) : 'pleite'}</span></p>`).join('')}</div>
        ${isHost() ? '<div class="row"><button class="btn" data-tygo="1">Neue Runde</button></div>' : `<p class="sub">${esc((room.players.find(x => x.id === room.host) || {}).name || 'Der Gastgeber')} kann eine neue Runde starten.</p>`}`;
    } else if (my && busy(v)) {
      h = dice + `<p class="st">${p.tok} unterwegs …</p>`;
    } else if (my) {
      const f = P.pos, b = v.B[f];
      if (v.phase === 'roll') h = dice + '<p class="st">Du bist dran!</p><div class="row"><button class="btn" data-tya="roll">🎲 Würfeln</button></div>';
      else if (v.phase === 'jail') h = dice + `<p class="st">⛓️ Du sitzt im Kerker</p><p class="sub">Würfle einen Pasch (Versuch ${P.jail} von 3), zahle ${v.fee} T oder nutze einen Freibrief.</p>
        <div class="row"><button class="btn" data-tya="roll">🎲 Pasch versuchen</button><button class="btn ghost" data-tya="jailpay" ${P.money < v.fee ? 'disabled' : ''}>💰 ${v.fee} T zahlen</button>${P.free ? '<button class="btn ghost" data-tya="jailcard">📜 Freibrief</button>' : ''}</div>`;
      else if (v.phase === 'buy') h = dice + `<p class="st">${esc(b.n)} kaufen?</p><p class="sub">Preis ${fmt(b.p)} · du hast ${fmt(P.money)} · <a href="#" data-tyinfo="${f}" style="color:#ffd27a">Details</a></p>
        <div class="row"><button class="btn" data-tya="buy">🏠 Kaufen</button><button class="btn ghost" data-tya="pass">Nicht kaufen</button></div>`;
      else if (v.phase === 'done') h = dice + (v.again && !P.jail ? '<p class="st">Pasch! Du darfst nochmal.</p><div class="row"><button class="btn" data-tya="roll">🎲 Nochmal würfeln</button></div>'
        : '<p class="sub">Jetzt bauen, Hypotheken verwalten oder handeln – dann:</p><div class="row"><button class="btn" data-tya="end">Zug beenden ➜</button></div>');
      else if (v.phase === 'debt') h = dice + `<p class="st">💸 Du musst ${fmt(v.debt.amt)} zahlen</p><p class="sub">Du hast ${fmt(P.money)}. Verkaufe Häuser oder nimm Hypotheken auf (tippe auf deine Felder) – oder gib auf.</p>
        <div class="row"><button class="btn" data-tya="paydebt" ${P.money < v.debt.amt ? 'disabled' : ''}>Bezahlen</button><button class="btn danger" data-tya="giveup">Aufgeben</button></div>`;
      if (v.phase !== 'debt') h += '<p class="sub" style="font-size:.8em">⏱ <span data-cd></span> s</p>';
    } else {
      const what = { roll: 'würfelt gleich', jail: 'sitzt im Kerker', buy: 'überlegt, ob gekauft wird', done: 'ist am Zug', debt: 'muss Schulden begleichen' }[v.phase] || '';
      h = dice + `<p class="st">${p.tok} ${pName(v, v.turn)} ${what}</p><p class="sub">${p.bot ? '🤖 Bot' : p.away ? '💤 abwesend – spielt automatisch' : '⏱ <span data-cd></span> s'}${me < 0 ? ' · Du schaust zu' : ''}</p>`;
    }
    const info = v.endLeft != null && room.status === 'playing' ? `<p class="sub" style="font-size:.8em">Runde ${v.round} · noch ${Math.ceil(v.endLeft / 60000)} min</p>` : v.lim === 'r25' && room.status === 'playing' ? `<p class="sub" style="font-size:.8em">Runde ${v.round} von 25</p>` : room.status === 'playing' ? `<p class="sub" style="font-size:.8em">Runde ${v.round}</p>` : '';
    const key = h + info + '|' + v.rollN;
    if (el.dataset.k === key) return; el.dataset.k = key;
    el.innerHTML = h + info;
    if (v.rollN !== U.rollN) { U.rollN = v.rollN; el.querySelectorAll('.ty-dice .die').forEach(d => d.classList.add('roll')); }
  }
  function showCard(v) {
    if (room.status === 'ended') { const c = document.querySelector('[data-tycard]'); if (c) c.hidden = true; return; }
    if (!v.card || !v.card.x || v.card.n === U.cardN || busy(v)) return;
    U.cardN = v.card.n;
    const el = document.querySelector('[data-tycard]'); if (!el) return;
    const ere = v.card.d === 'ere';
    el.innerHTML = `<div style="--kc:${ere ? '#d0508f' : '#2b8a6e'}"><h4>${ere ? '❓ Ereignis' : '🎁 Gemeinschaft'}</h4><p>${esc(v.card.x)}</p><p style="font-size:12px;color:#6b5a40;margin-top:8px">${pName(v, v.card.i)} · tippen zum Schließen</p></div>`;
    el.hidden = false; clearTimeout(U.cardT); U.cardT = setTimeout(() => { el.hidden = true; }, 4200);
  }
  function side(v) {
    const pl = document.querySelector('[data-typl]');
    pl.innerHTML = v.pl.map((p, i) => {
      const n = v.own.filter(o => o === i).length;
      return `<div class="ty-pl ${room.status === 'playing' && v.turn === i ? 'turn' : ''} ${p.out ? 'out' : ''}"><span class="tk" style="--c:${p.col}">${p.tok}</span>
        <span class="n">${esc(p.name)}${i === v.me ? ' (du)' : ''} <small>${p.out ? 'pleite' : `${n} Felder${p.jail ? ' · ⛓️' : ''}${p.free ? ' · 📜' : ''}${p.away ? ' · 💤' : ''}`}</small></span><span class="m">${p.out ? '' : fmt(p.money)}</span></div>`;
    }).join('');
    // Eigene Grundstücke
    const myb = document.querySelector('[data-tymyb]'), my = document.querySelector('[data-tymy]');
    const mine = v.me >= 0 ? v.B.map((b, f) => f).filter(f => v.own[f] === v.me) : [];
    myb.hidden = !mine.length || room.status !== 'playing';
    if (!myb.hidden) {
      mine.sort((a, b) => (v.B[a].t === 'st' ? v.B[a].g : 9) - (v.B[b].t === 'st' ? v.B[b].g : 9) || a - b);
      const html = mine.map(f => { const b = v.B[f];
        return `<div class="it"><span class="cc" style="--gc:${gcol(v, f)}"></span><span class="nn" data-tyinfo="${f}">${esc(b.n)} <small>${v.mort[f] ? '· Hypothek' : v.h[f] === 5 ? '· Palast' : v.h[f] ? `· ${v.h[f]} 🏠` : b.t === 'st' && full(v, f) ? '· volle Gruppe' : ''}</small></span>
          ${b.t === 'st' ? `<button class="ty-sb" data-tya="build" data-f="${f}" ${canBuild(v, f) ? '' : 'disabled'} title="Haus bauen (${b.hc} T)">🏠+</button><button class="ty-sb" data-tya="sell" data-f="${f}" ${canSell(v, f) ? '' : 'disabled'} title="Haus verkaufen">−</button>` : ''}
          ${v.mort[f] ? `<button class="ty-sb" data-tya="unmort" data-f="${f}" ${canUn(v, f) ? '' : 'disabled'} title="Hypothek ablösen (${unCost(v, f)} T)">Ablösen</button>` : `<button class="ty-sb" data-tya="mort" data-f="${f}" ${canMort(v, f) ? '' : 'disabled'} title="Hypothek: +${b.p / 2} T">Hypo</button>`}</div>`; }).join('');
      if (my.dataset.h !== html) { my.innerHTML = html; my.dataset.h = html; }
    }
    trade(v);
    const lg = document.querySelector('[data-tylog]'); const lh = v.log.slice().reverse().map(x => `<p>${esc(x)}</p>`).join('');
    if (lg.dataset.h !== lh) { lg.innerHTML = lh; lg.dataset.h = lh; }
  }
  function trade(v) {
    const box = document.querySelector('[data-tytr]'), me = v.me;
    box.hidden = me < 0 || v.pl[me].out || room.status !== 'playing';
    if (box.hidden) return;
    const T = v.trade, tradable = i => v.B.map((b, f) => f).filter(f => v.own[f] === i && !gHouses(v, f));
    const list = fs => fs.map(f => esc(v.B[f].n));
    const desc = t => `<b>${pName(v, t.from)}</b> gibt: ${[...list(t.give), t.gm ? fmt(t.gm) : ''].filter(Boolean).join(', ') || 'nichts'}<br><b>${pName(v, t.to)}</b> gibt: ${[...list(t.get), t.wm ? fmt(t.wm) : ''].filter(Boolean).join(', ') || 'nichts'}`;
    let h, key;
    if (T && T.to === me) { key = 'in' + JSON.stringify(T); h = `<h3>🤝 Handelsangebot</h3><div class="ty-tr"><div class="offer">${desc(T)}</div><div class="row" style="display:flex;gap:6px"><button class="btn small" data-tya="accept">Annehmen</button><button class="btn ghost small" data-tya="decline">Ablehnen</button></div></div>`; }
    else if (T && T.from === me) { key = 'out' + JSON.stringify(T); h = `<h3>🤝 Dein Angebot</h3><div class="ty-tr"><div class="offer">${desc(T)}</div><p class="note" style="margin:0">Warte auf ${pName(v, T.to)} …</p><button class="btn ghost small" data-tya="cancel">Zurückziehen</button></div>`; }
    else if (T) { key = 'x' + T.from + T.to; h = `<h3>🤝 Handel</h3><p class="note" style="margin:0">${pName(v, T.from)} verhandelt mit ${pName(v, T.to)} …</p>`; }
    else {
      const others = v.pl.map((p, i) => i).filter(i => i !== me && !v.pl[i].out);
      if (!others.includes(U.tr.to)) U.tr.to = others[0] ?? -1;
      const a = tradable(me), b = U.tr.to >= 0 ? tradable(U.tr.to) : [];
      U.tr.give = U.tr.give.filter(f => a.includes(f)); U.tr.get = U.tr.get.filter(f => b.includes(f));
      key = 'f' + JSON.stringify([others, a, b, U.tr.to, U.trOpen]);
      const chk = (fs, k) => fs.length ? fs.map(f => `<label><input type="checkbox" data-tytrc="${k}" value="${f}" ${U.tr[k].includes(f) ? 'checked' : ''}><span style="width:8px;height:14px;border-radius:2px;background:${gcol(v, f)};flex:none"></span>${esc(v.B[f].n)}${v.mort[f] ? ' (Hyp.)' : ''}</label>`).join('') : '<small class="note">keine Felder</small>';
      h = `<details class="ty-tr" data-tytrd ${U.trOpen ? 'open' : ''}><summary>🤝 Handeln</summary>
        <label>Mit <select data-tytrto>${others.map(i => `<option value="${i}" ${i === U.tr.to ? 'selected' : ''}>${esc(v.pl[i].name)}</option>`).join('')}</select></label>
        <div class="cols"><div class="col"><b>Du gibst</b>${chk(a, 'give')}<input type="number" min="0" step="10" placeholder="Taler" data-tytrm="gm" value="${U.tr.gm || ''}"></div>
        <div class="col"><b>Du bekommst</b>${chk(b, 'get')}<input type="number" min="0" step="10" placeholder="Taler" data-tytrm="wm" value="${U.tr.wm || ''}"></div></div>
        <button class="btn small" data-tya="offer">Angebot senden</button><small class="note">Felder mit Häusern in der Farbgruppe kann man nicht tauschen.</small></details>`;
    }
    if (box.dataset.k !== key) { box.dataset.k = key; box.innerHTML = h; }
  }
  function popup(v, f) {
    let el = document.querySelector('.ty-pop');
    if (f == null || !v) { if (el) el.remove(); U.sel = null; return; }
    U.sel = f;
    if (!el) { el = document.createElement('div'); el.className = 'ty-pop'; document.body.appendChild(el); }
    const b = v.B[f], o = v.own[f], mine = o === v.me && v.me >= 0 && room.status === 'playing';
    let bd = '';
    if (b.t === 'st') {
      const lv = v.mort[f] ? -1 : v.h[f] ? v.h[f] + 1 : o >= 0 && full(v, f) ? 1 : 0;
      const rows = [['Miete', b.r[0]], ['… mit voller Farbgruppe', b.r[0] * 2], ['mit 1 Haus', b.r[1]], ['mit 2 Häusern', b.r[2]], ['mit 3 Häusern', b.r[3]], ['mit 4 Häusern', b.r[4]], ['mit Palast', b.r[5]]];
      bd = `<table>${rows.map(([t, x], k) => `<tr class="${o >= 0 && k === lv ? 'cur' : ''}"><td>${t}</td><td>${x} T</td></tr>`).join('')}</table><div>Haus/Palast bauen: <b>${b.hc} T</b> pro Stück · Hypothek: <b>${b.p / 2} T</b></div>`;
    } else if (b.t === 'bahn') bd = `<table>${[1, 2, 3, 4].map(n => `<tr><td>Besitzt ${n} Verkehrsmittel</td><td>${25 * 2 ** (n - 1)} T</td></tr>`).join('')}</table><div>Hypothek: <b>${b.p / 2} T</b></div>`;
    else if (b.t === 'werk') bd = `<div>Besitzt man ein Werk: Miete = 4 × Augensumme.<br>Beide Werke: 10 × Augensumme.</div><div>Hypothek: <b>${b.p / 2} T</b></div>`;
    else bd = `<div>${{ go: `Wer hier vorbeikommt, bekommt ${v.go} T.`, ere: 'Ziehe eine Ereigniskarte.', gem: 'Ziehe eine Gemeinschaftskarte.', tax: `Zahle ${b.p} T an die Bank.`, kerker: `Hier sitzt man fest, bis man einen Pasch würfelt, ${v.fee} T zahlt oder einen Freibrief nutzt. Wer nur vorbeikommt, ist zu Besuch.`, park: 'Hier passiert nichts – kurz verschnaufen.', gok: 'Ab in den Kerker! Nicht über Start, keine 200 T.' }[b.t] || ''}</div>`;
    const who = BUYABLE(b.t) ? `<div>Besitzer: <b>${o >= 0 ? pName(v, o) : 'noch frei'}</b>${v.mort[f] ? ' · mit Hypothek belastet' : ''}${v.h[f] ? ` · ${v.h[f] === 5 ? 'Palast' : v.h[f] + ' Häuser'}` : ''}</div>` : '';
    const acts = mine ? `<div class="acts">${b.t === 'st' ? `<button class="btn small" data-tya="build" data-f="${f}" ${canBuild(v, f) ? '' : 'disabled'}>🏠 ${v.h[f] === 4 ? 'Palast' : 'Haus'} bauen (${b.hc} T)</button><button class="btn ghost small" data-tya="sell" data-f="${f}" ${canSell(v, f) ? '' : 'disabled'}>Verkaufen (+${b.hc / 2} T)</button>` : ''}
      ${v.mort[f] ? `<button class="btn ghost small" data-tya="unmort" data-f="${f}" ${canUn(v, f) ? '' : 'disabled'}>Hypothek ablösen (${unCost(v, f)} T)</button>` : `<button class="btn ghost small" data-tya="mort" data-f="${f}" ${canMort(v, f) ? '' : 'disabled'}>Hypothek (+${b.p / 2} T)</button>`}</div>` : '';
    const html = `<div class="ty-deed"><div class="hd" style="--gc:${b.t === 'st' ? v.GRP[b.g][1] : '#5b4a33'}"><small>${b.t === 'st' ? 'Grundstück' : b.t === 'bahn' ? 'Verkehrsmittel' : b.t === 'werk' ? 'Werk' : 'Feld'}${BUYABLE(b.t) ? ' · ' + b.p + ' T' : ''}</small><b>${b.i || ICON[b.t] || ''} ${esc(b.n)}</b></div>
      <div class="bd">${bd}${who}</div>${acts}<div class="acts"><button class="btn ghost small" data-typop="x">Schließen</button></div></div>`;
    if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; }
    cells(v);
  }

  function tycoon(stage, v) {
    const sig = v.pl.map(p => p.id).join();
    if (stage.dataset.mode !== 'tycoon' || U.id !== room.id || U.sig !== sig || !stage.querySelector('.ty-board')) { build(stage, v); U.sig = sig; }
    U.v = v;
    cells(v); tokens(v); center(v); showCard(v); side(v);
    if (U.sel != null) popup(v, U.sel);
  }

  // Klicks
  document.addEventListener('click', e => {
    if (!room || room.game !== 'tycoon') { const pp = document.querySelector('.ty-pop'); if (pp) pp.remove(); return; }
    const go = e.target.closest('[data-tygo]'); if (go) { if (isHost()) send({ t: 'start', bots: U.opt.bots, lim: U.opt.lim }); return; }
    const ob = e.target.closest('[data-tyob]'); if (ob) { U.opt.bots = Number(ob.dataset.tyob); saveOpt(); renderRoom(); return; }
    const ol = e.target.closest('[data-tyol]'); if (ol) { U.opt.lim = ol.dataset.tyol; saveOpt(); renderRoom(); return; }
    const v = U.v; if (!v) return;
    if (e.target.closest('[data-typop]') || e.target.classList.contains('ty-pop')) { popup(v, null); cells(v); return; }
    const cd = e.target.closest('[data-tycard]'); if (cd) { cd.hidden = true; return; }
    const inf = e.target.closest('[data-tyinfo]'); if (inf) { e.preventDefault(); popup(v, Number(inf.dataset.tyinfo)); return; }
    const a = e.target.closest('[data-tya]');
    if (a) {
      if (a.disabled) return; const t = a.dataset.tya;
      if (t === 'giveup' && !confirm('Wirklich aufgeben? Du bist dann raus.')) return;
      if (t === 'offer') { const x = U.tr; if (!x.give.length && !x.get.length) { toast('Wähle mindestens ein Grundstück aus.'); return; } act({ type: 'offer', to: x.to, give: x.give, get: x.get, gm: x.gm, wm: x.wm }); U.tr.give = []; U.tr.get = []; U.tr.gm = 0; U.tr.wm = 0; return; }
      act(a.dataset.f != null ? { type: t, f: Number(a.dataset.f) } : { type: t }); return;
    }
    const c = e.target.closest('[data-tyf]'); if (c) popup(v, Number(c.dataset.tyf));
  });
  document.addEventListener('change', e => {
    if (!room || room.game !== 'tycoon') return;
    const to = e.target.closest('[data-tytrto]'); if (to) { U.tr.to = Number(to.value); U.tr.get = []; if (U.v) trade(U.v); return; }
    const c = e.target.closest('[data-tytrc]'); if (c) { const k = c.dataset.tytrc, f = Number(c.value); U.tr[k] = c.checked ? [...new Set([...U.tr[k], f])] : U.tr[k].filter(x => x !== f); }
  });
  document.addEventListener('input', e => { const m = e.target.closest && e.target.closest('[data-tytrm]'); if (m) U.tr[m.dataset.tytrm] = Math.max(0, Math.floor(Number(m.value) || 0)); });
  document.addEventListener('toggle', e => { if (e.target.matches && e.target.matches('[data-tytrd]')) U.trOpen = e.target.open; }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.querySelector('.ty-pop')) { popup(U.v, null); if (U.v) cells(U.v); } });

  // Lobby: Bots und Spielende
  const saveOpt = () => { try { localStorage.setItem('fsg.ty.opt', JSON.stringify(U.opt)); } catch {} };
  const LIMS = [['none', 'Ohne Limit'], ['t30', '30 min'], ['t60', '60 min'], ['r25', '25 Runden']];
  function lobby() {
    const n = Math.min(6, room.players.length), maxB = 6 - n;
    if (U.opt.bots > maxB) U.opt.bots = maxB;
    if (!isHost()) return `<div class="ty-lobby"><b>🏙️ Stadtbaron</b><small class="note">2–6 Spieler, der Gastgeber kann Bots dazunehmen. Jeder startet mit 1.500 Talern Spielgeld (nur für diese Runde).</small></div>`;
    return `<div class="ty-lobby"><b>🏙️ Stadtbaron – Einstellungen</b>
      <small class="note">Bots</small><div class="row">${Array.from({ length: maxB + 1 }, (_, k) => `<button class="btn ${U.opt.bots === k ? '' : 'ghost'} small" data-tyob="${k}">${k ? '🤖 ' + k : 'Keine'}</button>`).join('')}</div>
      <small class="note">Spielende</small><div class="row">${LIMS.map(([k, t]) => `<button class="btn ${U.opt.lim === k ? '' : 'ghost'} small" data-tyol="${k}">${t}</button>`).join('')}</div>
      <small class="note">Ohne Limit gewinnt, wer als Letzte(r) nicht pleite ist. Mit Limit gewinnt am Ende das größte Vermögen (Geld + Grundstücke + Häuser). Bis zu 6 spielen mit, weitere schauen zu.</small>
      ${n < 2 && U.opt.bots > 0 ? `<button class="btn" data-tygo="1">▶ Mit ${U.opt.bots} Bot${U.opt.bots > 1 ? 's' : ''} starten</button>` : n < 2 ? '<small class="note">Allein? Wähle mindestens einen Bot.</small>' : ''}</div>`;
  }
  window.LobbyExtra = Object.assign(window.LobbyExtra || {}, { tycoon: lobby });
  window.LobbyOpt = Object.assign(window.LobbyOpt || {}, { tycoon: () => ({ bots: U.opt.bots, lim: U.opt.lim }) });
  const S2 = window.Spiele2 || (window.Spiele2 = { cast() {} });
  S2.tycoon = tycoon;
})();
