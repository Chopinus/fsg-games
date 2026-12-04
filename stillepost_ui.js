'use strict';
// Game Hub – Montagsmaler im Modus „Stille Post“ (Spieler-Idee v99, wie Gartic Phone). Regeln: maler_post.js
// Hängt sich vor die normale Montagsmaler-Anzeige (spiele2.js): Ansichten mit mode === 'post' landen hier.
(function () {
  const S2 = window.Spiele2; if (!S2 || !S2.maler) return;
  const css = `
  .sp{display:flex;flex-direction:column;gap:12px;width:min(100%,760px);margin:0 auto}
  .sp-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
  .sp-head h2{margin:0}.sp-steps{display:flex;gap:4px}.sp-steps i{width:18px;height:6px;border-radius:99px;background:var(--line)}.sp-steps i.d{background:var(--accent)}.sp-steps i.c{background:#3dff8a}
  .sp-task{padding:14px;border-radius:16px;background:var(--surface);border:1px solid var(--line);display:flex;flex-direction:column;gap:10px}
  .sp-task .big{font:400 clamp(20px,5vw,28px) var(--display);color:var(--accent);overflow-wrap:anywhere}
  .sp-task input{font-size:17px;padding:12px 14px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--fg);width:100%;box-sizing:border-box}
  .sp-cv{position:relative;border-radius:14px;overflow:hidden;background:#fff;box-shadow:0 10px 30px rgba(0,0,0,.35)}
  .sp-cv canvas{display:block;width:100%;height:auto;aspect-ratio:4/3}.sp-cv canvas.can{touch-action:none;cursor:crosshair}
  .sp-who{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.sp-who span{padding:4px 10px;border-radius:99px;background:var(--surface);border:1px solid var(--line);font-size:13px;font-weight:700}
  .sp-who span.d{border-color:#3dff8a;color:#7dffb0}.sp-who span.off{opacity:.4}
  .sp-wait{text-align:center;padding:24px 12px;border-radius:16px;background:var(--surface);border:1px dashed var(--line)}
  .sp-album{display:flex;flex-direction:column;gap:10px}
  .sp-e{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:14px;background:var(--surface);border:1px solid var(--line);animation:spin .45s cubic-bezier(.2,.9,.3,1.2) both}
  .sp-e small{color:var(--muted);font-weight:700}.sp-e .tx{font-size:19px;font-weight:800;overflow-wrap:anywhere}.sp-e canvas{width:100%;max-width:520px;aspect-ratio:4/3;border-radius:10px;background:#fff;align-self:center}
  .sp-e.w .tx{color:var(--accent)}
  @keyframes spin{0%{opacity:0;transform:translateY(14px) scale(.96)}100%{opacity:1;transform:none}}
  .sp-mode{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.sp-mode .btn.on{outline:3px solid var(--accent)}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const COLORS = ['#17131f', '#e5484d', '#f28c28', '#f2be1a', '#27a06a', '#3b7ad6', '#8b5cf6', '#8a5a3c', '#f4a6c0', '#ffffff'];
  const WIDTHS = [4, 10, 24];
  const P = { key: '', strokes: [], color: 0, width: 1, cur: null, buf: [], flushT: null, cv: null, ctx: null, v: null, txT: null, showKey: '' };
  let mode = 'classic'; try { mode = localStorage.getItem('fsg.malerMode') === 'post' ? 'post' : 'classic'; } catch {}
  const q = s => document.querySelector(s);

  function paint(ctx, strokes) {
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 800, 600);
    for (const s of strokes || []) stroke(ctx, s, 0);
  }
  function stroke(ctx, s, from) {
    const [c, w, p] = s; ctx.strokeStyle = ctx.fillStyle = COLORS[c] || '#000'; ctx.lineWidth = WIDTHS[w] || 4; ctx.lineCap = ctx.lineJoin = 'round';
    if (p.length === 2) { ctx.beginPath(); ctx.arc(p[0], p[1], ctx.lineWidth / 2, 0, 7); ctx.fill(); return; }
    const k = Math.max(0, from - 2); ctx.beginPath(); ctx.moveTo(p[k], p[k + 1]); for (let i = k + 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.stroke();
  }
  const canDraw = () => P.v && P.v.phase === 'work' && P.v.k === 'draw' && P.v.me && !P.v.me.done;
  function flush() { if (P.cur == null || !P.buf.length) return; const s = P.strokes[P.cur]; act({ type: 'ppts', i: P.cur, c: s[0], w: s[1], p: P.buf }); P.buf = []; }
  function bind(cv) {
    P.cv = cv; P.ctx = cv.getContext('2d');
    const pos = e => { const r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 800), Math.round((e.clientY - r.top) / r.height * 600)]; };
    cv.addEventListener('pointerdown', e => { if (!canDraw()) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch {}
      const [x, y] = pos(e); P.cur = P.strokes.length; P.strokes.push([P.color, P.width, [x, y]]); P.buf = [x, y]; stroke(P.ctx, P.strokes[P.cur], 0); clearInterval(P.flushT); P.flushT = setInterval(flush, 120); });
    cv.addEventListener('pointermove', e => { if (P.cur == null) return; e.preventDefault(); const s = P.strokes[P.cur], p = s[2], before = p.length;
      for (const ev of (e.getCoalescedEvents ? e.getCoalescedEvents() : [e])) { const [x, y] = pos(ev), lx = p[p.length - 2], ly = p[p.length - 1]; if (Math.abs(x - lx) + Math.abs(y - ly) < 3) continue; p.push(x, y); P.buf.push(x, y); }
      if (p.length > before) stroke(P.ctx, s, before); if (P.buf.length >= 380) flush(); });
    const up = () => { if (P.cur == null) return; flush(); clearInterval(P.flushT); P.cur = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
  }
  const KIND = { write: '✍️ Schreib einen Satz', draw: '🎨 Male', guess: '🔍 Was ist das?' };
  function steps(v) { return `<div class="sp-steps">${Array.from({ length: v.steps }, (_, i) => `<i class="${i < v.step ? 'd' : i === v.step && v.phase === 'work' ? 'c' : ''}"></i>`).join('')}</div>`; }
  function who(v) { return `<div class="sp-who">${v.players.map(p => `<span class="${p.done ? 'd' : ''} ${p.off ? 'off' : ''}">${p.done ? '✓ ' : ''}${esc(p.n)}</span>`).join('')}</div>`; }
  function post(stage, v) {
    P.v = v;
    if (v.phase === 'work') return work(stage, v);
    return album(stage, v);
  }
  function work(stage, v) {
    const key = room.id + ':' + v.step;
    const head = `<div class="sp-head"><div><h2>📞 Stille Post</h2><span class="note">Schritt ${v.step + 1} von ${v.steps}</span></div>${steps(v)}<span class="cd">⏱ <span data-cd></span> s</span></div>`;
    if (!v.me) { stage.dataset.mode = 'sp-watch'; stage.innerHTML = `<div class="sp">${head}<div class="sp-wait"><p class="qtext small">Die anderen ${v.k === 'draw' ? 'malen' : 'schreiben'} gerade …</p><p class="note">Du schaust zu und siehst am Ende alle Ketten.</p></div>${who(v)}</div>`; return; }
    const doneCnt = v.players.filter(p => p.done).length, live = v.players.filter(p => !p.off).length;
    if (stage.dataset.mode !== 'sp-work' || P.key !== key) { // neuer Schritt: Aufbau
      stage.dataset.mode = 'sp-work'; P.key = key; P.strokes = (v.me.st || []).map(s => [s[0], s[1], [...s[2]]]); P.cur = null;
      const pr = v.prompt;
      let task = '';
      if (v.k === 'write') task = `<p class="note">Schreib einen lustigen Satz oder eine kleine Szene. Jemand anderes muss ihn malen!</p><input data-sptx maxlength="80" placeholder="z. B. Ein Pinguin fährt Skateboard" autocomplete="off" enterkeyhint="done" value="${esc(v.me.x || '')}">`;
      else if (v.k === 'draw') task = `<p class="note">${esc(pr ? pr.n : '')} hat geschrieben:</p><div class="big">${esc(pr ? pr.x : '')}</div>
        <div class="sp-cv"><canvas data-spcv width="800" height="600" class="can"></canvas></div>
        <div class="ml-tools" data-sptools>${COLORS.map((c, i) => `<button class="ml-col" data-spc="${i}" style="background:${c}" aria-label="Farbe ${i + 1}">${i === 9 ? '⌫' : ''}</button>`).join('')}<span class="ml-sep"></span>
          ${WIDTHS.map((w, i) => `<button class="ml-w" data-spw="${i}" aria-label="Strichstärke ${i + 1}"><i style="width:${Math.max(6, w * 0.8)}px;height:${Math.max(6, w * 0.8)}px"></i></button>`).join('')}<span class="ml-sep"></span>
          <button class="btn ghost small" data-spt="undo">↶ Zurück</button><button class="btn ghost small" data-spt="clear">Alles löschen</button></div>`;
      else task = `<p class="note">${esc(pr ? pr.n : '')} hat das gemalt. Beschreib es in einem Satz:</p><div class="sp-cv"><canvas data-spprev width="800" height="600"></canvas></div>
        <input data-sptx maxlength="80" placeholder="Ich glaube, das ist …" autocomplete="off" enterkeyhint="done" value="${esc(v.me.x || '')}">`;
      stage.innerHTML = `<div class="sp">${head}<div class="sp-task"><b>${KIND[v.k]}</b>${task}<div class="row" style="justify-content:center;gap:8px" data-spbtn></div></div><div data-spwho></div><div class="row" style="justify-content:center" data-sphost></div></div>`;
      const cv = stage.querySelector('[data-spcv]'); if (cv) { bind(cv); paint(P.ctx, P.strokes); }
      const pv = stage.querySelector('[data-spprev]'); if (pv) paint(pv.getContext('2d'), pr && pr.st);
      const inp = stage.querySelector('[data-sptx]');
      if (inp) { inp.addEventListener('input', () => { clearTimeout(P.txT); P.txT = setTimeout(() => act({ type: 'ptxt', text: inp.value }), 500); });
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); done(true); } }); setTimeout(() => { try { inp.focus(); } catch {} }, 50); }
    }
    const inp = stage.querySelector('[data-sptx]'); if (inp) inp.disabled = !!v.me.done;
    const cv = stage.querySelector('[data-spcv]'); if (cv) cv.classList.toggle('can', !v.me.done);
    const tools = stage.querySelector('[data-sptools]'); if (tools) { tools.style.opacity = v.me.done ? 0.4 : 1; tools.querySelectorAll('[data-spc]').forEach(b => b.classList.toggle('on', Number(b.dataset.spc) === P.color)); tools.querySelectorAll('[data-spw]').forEach(b => b.classList.toggle('on', Number(b.dataset.spw) === P.width)); }
    stage.querySelector('[data-spbtn]').innerHTML = v.me.done ? `<span class="note">✓ Fertig – warte auf die anderen (${doneCnt}/${live})</span><button class="btn ghost small" data-spdone="0">Bearbeiten</button>`
      : `<button class="btn" data-spdone="1">Fertig ✓</button><span class="note">${doneCnt}/${live} fertig</span>`;
    stage.querySelector('[data-spwho]').innerHTML = who(v);
    stage.querySelector('[data-sphost]').innerHTML = isHost() ? '<button class="btn ghost small" data-spskip>⏩ Zeit jetzt beenden</button> <button class="btn ghost small" data-mt="stop">Spiel beenden</button>' : '';
  }
  function done(on) {
    const v = P.v; if (!v || !v.me) return;
    if (v.k === 'draw') { flush(); act({ type: 'pdone', done: on }); return; }
    const inp = q('[data-sptx]'), t = inp ? inp.value.trim() : '';
    if (on && !t) { toast('Schreib zuerst etwas.'); return; }
    clearTimeout(P.txT); act({ type: 'ptxt', text: t, done: on });
  }
  function entryHTML(e, i) {
    if (e.k === 'draw') return `<div class="sp-e"><small>🎨 ${esc(e.n)} hat gemalt:</small><canvas width="800" height="600" data-spst="${i}"></canvas></div>`;
    return `<div class="sp-e ${e.k === 'write' ? 'w' : ''}"><small>${e.k === 'write' ? `✍️ ${esc(e.n)} hat angefangen${e.auto ? ' (Zufallssatz)' : ''}:` : `🔍 ${esc(e.n)} meint:`}</small><div class="tx">${esc(e.x)}</div></div>`;
  }
  function album(stage, v) {
    const end = v.phase === 'end';
    const list = end ? v.chains : [v.chains[v.show.c]], key = room.id + ':' + v.phase + ':' + JSON.stringify(v.show) + ':' + list.map(c => c.e.length).join(',');
    if (stage.dataset.mode === 'sp-album' && P.showKey === key) return;
    stage.dataset.mode = 'sp-album'; P.showKey = key;
    const all = []; const body = list.map(ch => `<div class="sp-album"><h3 style="margin:6px 0 0">📜 Kette von ${esc(ch.by || '?')}</h3>${ch.e.map(e => { all.push(e); return entryHTML(e, all.length - 1); }).join('')}</div>`).join('');
    const ctl = end ? `<div class="sp-mode">${isHost() ? `<button class="btn" data-spagain="post">📞 Nochmal Stille Post</button><button class="btn ghost" data-spagain="classic">🎨 Klassisch spielen</button>` : `<p class="note">${esc(nameOf(room.host))} kann eine neue Runde starten.</p>`}</div>`
      : isHost() ? `<div class="row" style="justify-content:center"><button class="btn" data-spnext>${v.show.e < v.steps ? 'Weiter ›' : v.show.c < v.chains.length - 1 ? 'Nächste Kette ›' : 'Zum Album ›'}</button></div><p class="note" style="text-align:center">Geht sonst nach ein paar Sekunden von allein weiter.</p>` : `<p class="note" style="text-align:center">${esc(nameOf(room.host))} deckt auf …</p>`;
    stage.innerHTML = `<div class="sp"><div class="sp-head"><div><h2>${end ? '📚 Alle Ketten' : '🎬 Aufdecken'}</h2><span class="note">${end ? 'So ist aus euren Sätzen geworden, was es geworden ist.' : `Kette ${v.show.c + 1} von ${v.chains.length}`}</span></div></div>${body}${ctl}</div>`;
    stage.querySelectorAll('[data-spst]').forEach(c => paint(c.getContext('2d'), all[Number(c.dataset.spst)].st));
    if (!end) { const els = stage.querySelectorAll('.sp-e'); els.forEach((el, i) => { if (i < els.length - 1) el.style.animation = 'none'; }); const lastEl = els[els.length - 1]; if (lastEl && v.show.e > 1) lastEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  }

  /* ---------- Klicks ---------- */
  document.getElementById('room').addEventListener('click', e => {
    if (!room || room.game !== 'maler') return;
    const t = e.target; let b;
    if ((b = t.closest('[data-spmode]'))) { mode = b.dataset.spmode; try { localStorage.setItem('fsg.malerMode', mode); } catch {} window.renderRoom && renderRoom(); return; }
    if ((b = t.closest('[data-spagain]'))) { mode = b.dataset.spagain; try { localStorage.setItem('fsg.malerMode', mode); } catch {} if (isHost()) send({ t: 'start', mode }); return; }
    if ((b = t.closest('[data-spc]'))) { P.color = Number(b.dataset.spc); if (P.color === 9 && P.width < 2) P.width = 2; post(q('#stage'), room.view); return; }
    if ((b = t.closest('[data-spw]'))) { P.width = Number(b.dataset.spw); post(q('#stage'), room.view); return; }
    if ((b = t.closest('[data-spt]'))) { if (!canDraw()) return; if (b.dataset.spt === 'undo') { P.strokes.pop(); act({ type: 'pundo' }); } else { P.strokes = []; act({ type: 'pclear' }); } paint(P.ctx, P.strokes); return; }
    if ((b = t.closest('[data-spdone]'))) { done(b.dataset.spdone === '1'); return; }
    if (t.closest('[data-spskip]')) { if (confirm('Zeit für alle jetzt beenden?')) act({ type: 'pskip' }); return; }
    if (t.closest('[data-spnext]')) { act({ type: 'pnext' }); return; }
  });

  /* ---------- Lobby: Modus wählen ---------- */
  const lobby = () => `<div style="margin-top:14px;padding:14px;border-radius:14px;background:var(--surface);border:1px solid var(--line);display:flex;flex-direction:column;gap:8px;align-items:center">
    <b>Spielmodus</b>${isHost() ? `<div class="sp-mode"><button class="btn small ${mode === 'classic' ? 'on' : 'ghost'}" data-spmode="classic">🎨 Klassisch</button><button class="btn small ${mode === 'post' ? 'on' : 'ghost'}" data-spmode="post">📞 Stille Post</button></div>` : ''}
    <small class="note" style="text-align:center">${mode === 'post' || !isHost() ? '<b>📞 Stille Post</b> (wie Gartic Phone): Alle schreiben einen Satz, dann wandern die Blätter weiter – malen, raten, malen … Am Ende deckt ihr die Ketten gemeinsam auf. Ab 3 Spielern am lustigsten.' : ''}${isHost() && mode === 'classic' ? '<b>🎨 Klassisch:</b> Einer zeichnet, alle raten – wer schneller rät, bekommt mehr Punkte.' : ''}</small></div>`;
  window.LobbyExtra = Object.assign(window.LobbyExtra || {}, { maler: lobby });
  window.LobbyOpt = Object.assign(window.LobbyOpt || {}, { maler: () => ({ mode }) });
  const classic = S2.maler;
  S2.maler = (stage, v) => (v && v.mode === 'post' ? post(stage, v) : classic(stage, v));
})();
