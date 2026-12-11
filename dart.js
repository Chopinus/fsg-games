// Dart (Spieler-Idee v109): Echte Dartscheibe mit wackelndem Fadenkreuz.
// Finger/Maus auf die Scheibe drücken, zielen (das Kreuz wackelt, je länger du hältst, desto stärker) und loslassen = Wurf.
// Modi: 301 (genau auf 0), Punktejagd (10 Aufnahmen à 3 Pfeile) und Rund um die Uhr (1 bis 20 der Reihe nach). Bestwerte im Browser.
(() => {
  const q = s => document.querySelector(s);
  const css = `
  #dart{max-width:760px;margin:0 auto;padding:max(12px,env(safe-area-inset-top)) 12px 30px;display:flex;flex-direction:column;gap:10px}
  .dt-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.dt-top h2{flex:1;margin:0}
  .dt-modes{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.dt-modes button.on{border-color:var(--accent)!important;color:var(--accent)}
  .dt-hud{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.dt-hud span{background:var(--surface);border:1px solid var(--line);border-radius:99px;padding:6px 12px;font-weight:800;font-size:14px}
  .dt-hud span.big{font:400 20px var(--display);color:var(--accent)}
  .dt-cv{position:relative;margin:0 auto;width:min(100%,560px);aspect-ratio:1;border-radius:20px;overflow:hidden;background:radial-gradient(circle,#2b2440,#120f1c);box-shadow:0 18px 50px rgba(0,0,0,.45);touch-action:none;user-select:none;-webkit-user-select:none;cursor:crosshair}
  .dt-cv canvas{display:block;width:100%;height:100%}
  .dt-ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgba(10,8,20,.78);color:#fff;text-align:center;padding:20px}
  .dt-ov h2{margin:0;font-size:clamp(24px,6vw,40px)}
  .dt-pop{position:absolute;left:50%;top:12%;transform:translateX(-50%);font:400 clamp(22px,6vw,38px) var(--display);color:#ffd23f;text-shadow:0 0 16px rgba(255,180,0,.7),0 3px 0 #6a3d00;pointer-events:none;animation:dtpop 1.1s ease-out forwards}
  @keyframes dtpop{0%{opacity:0;transform:translate(-50%,10px) scale(1.6)}20%{opacity:1;transform:translate(-50%,0) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-20px)}}
  .dt-log{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;min-height:30px}.dt-log b{background:var(--surface2);border:1px solid var(--line);border-radius:10px;padding:4px 10px;min-width:46px;text-align:center}
  `;
  const NUMS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  // Radien relativ zum äußeren Doppelring (= 1), nach echten Maßen (170 mm)
  const R = { bull: 6.35 / 170, obull: 15.9 / 170, tin: 99 / 170, tout: 107 / 170, din: 162 / 170, dout: 1 };
  const MODES = {
    '301': { n: '301', d: 'Von 301 genau auf 0 – wer drüber wirft, überwirft sich (Aufnahme zählt nicht).' },
    jagd: { n: 'Punktejagd', d: '10 Aufnahmen à 3 Pfeile – so viele Punkte wie möglich (max. 1800).' },
    uhr: { n: 'Rund um die Uhr', d: 'Triff 1, 2, 3 … bis 20 der Reihe nach, dann das Bull – mit möglichst wenigen Pfeilen.' },
  };
  let page = null, cv, ctx, raf = null, mode = '301', S = null, aim = null, DPR = 1, size = 400;
  const best = {}; try { Object.assign(best, JSON.parse(localStorage.getItem('fsg.dart') || '{}')); } catch {}
  const saveBest = () => { try { localStorage.setItem('fsg.dart', JSON.stringify(best)); } catch {} };
  function score(x, y) { // x, y relativ zur Mitte, Einheit = Doppelring-Radius
    const r = Math.hypot(x, y);
    if (r <= R.bull) return { p: 50, s: 'Bull', n: 25, m: 2 };
    if (r <= R.obull) return { p: 25, s: '25', n: 25, m: 1 };
    if (r > R.dout) return { p: 0, s: 'Daneben', n: 0, m: 0 };
    let a = Math.atan2(x, -y) * 180 / Math.PI; a = (a + 360 + 9) % 360; const n = NUMS[Math.floor(a / 18)];
    if (r >= R.din) return { p: n * 2, s: 'D' + n, n, m: 2 };
    if (r >= R.tin && r <= R.tout) return { p: n * 3, s: 'T' + n, n, m: 3 };
    return { p: n, s: String(n), n, m: 1 };
  }
  function newGame() {
    S = { rest: 301, total: 0, visit: 1, darts: [], visitPts: 0, visitStart: 301, thrown: 0, target: 1, over: false, log: [] };
    hud(); page.querySelectorAll('.dt-ov').forEach(o => o.remove());
  }
  function pop(t) { const el = document.createElement('div'); el.className = 'dt-pop'; el.textContent = t; page.querySelector('.dt-cv').appendChild(el); setTimeout(() => el.remove(), 1100); }
  function finish(msg, val, better) {
    S.over = true; let rec = '';
    if (val != null && (best[mode] == null || better(val, best[mode]))) { best[mode] = val; saveBest(); rec = '<p style="color:#ffd23f;font-weight:800">🏆 Neuer Bestwert!</p>'; }
    const ov = document.createElement('div'); ov.className = 'dt-ov'; ov.innerHTML = `<h2>🎯 ${msg}</h2>${rec}<button class="btn" data-dt="new">Nochmal</button>`;
    setTimeout(() => { if (page && S.over) page.querySelector('.dt-cv').appendChild(ov); }, 700); hud();
  }
  function endVisit() { S.busy = false; S.darts = []; S.visit++; S.visitPts = 0; S.visitStart = S.rest; S.log = []; }
  function throwAt(x, y) {
    if (!S || S.over || S.busy || S.darts.length >= 3) return;
    const sc = score(x, y); S.darts.push({ x, y, t: performance.now() }); S.thrown++; S.log.push(sc.s);
    if (navigator.vibrate) navigator.vibrate(sc.p ? 25 : 60);
    if (mode === '301') {
      const nr = S.rest - sc.p;
      if (nr < 0) { S.busy = true; pop('Überworfen!'); S.rest = S.visitStart; S.log.push('✖'); setTimeout(() => { if (S && !S.over) { endVisit(); hud(); } }, 900); hud(); return; }
      S.rest = nr; pop(sc.p ? (sc.m === 3 ? 'Triple! ' : sc.m === 2 && sc.n !== 25 ? 'Doppel! ' : '') + sc.p : 'Daneben');
      if (nr === 0) { finish(`Geschafft in ${S.thrown} Pfeilen!`, S.thrown, (a, b) => a < b); return; }
    } else if (mode === 'jagd') {
      S.total += sc.p; S.visitPts += sc.p; pop(sc.p ? '+' + sc.p : 'Daneben');
      if (S.darts.length === 3 && S.visit >= 10) { finish(`${S.total} Punkte!`, S.total, (a, b) => a > b); return; }
    } else {
      const want = S.target <= 20 ? S.target : 25;
      if (sc.n === want) { S.target++; pop(want === 25 ? 'Bull!' : '✔ ' + want); if (S.target > 21) { finish(`Rund um die Uhr in ${S.thrown} Pfeilen!`, S.thrown, (a, b) => a < b); return; } }
      else pop(sc.p ? sc.s : 'Daneben');
    }
    if (S.darts.length === 3) S.busy = true;
    if (S.darts.length === 3) setTimeout(() => { if (S && !S.over) { endVisit(); hud(); } }, 900);
    hud();
  }
  function hud() {
    if (!page || !S) return;
    const el = page.querySelector('[data-dthud]'), M = MODES[mode];
    const b = best[mode] != null ? `<span>⭐ Bestwert: ${best[mode]}${mode === 'jagd' ? ' Pkt.' : ' Pfeile'}</span>` : '';
    const left = 3 - S.darts.length;
    if (mode === '301') el.innerHTML = `<span class="big">${S.rest}</span><span>Aufnahme ${S.visit}</span><span>🎯 ${left} Pfeil${left === 1 ? '' : 'e'}</span>${b}`;
    else if (mode === 'jagd') el.innerHTML = `<span class="big">${S.total}</span><span>Aufnahme ${Math.min(10, S.visit)}/10</span><span>🎯 ${left} Pfeil${left === 1 ? '' : 'e'}</span>${b}`;
    else el.innerHTML = `<span class="big">Ziel: ${S.target <= 20 ? S.target : 'Bull'}</span><span>${S.thrown} Pfeile</span>${b}`;
    page.querySelector('[data-dtlog]').innerHTML = S.log.map(x => `<b>${x}</b>`).join('');
    page.querySelector('[data-dtdesc]').textContent = M.d;
    page.querySelectorAll('[data-dtmode]').forEach(x => x.classList.toggle('on', x.dataset.dtmode === mode));
  }
  // Wackeln: zwei überlagerte Schwingungen, wird mit der Haltezeit stärker
  function wobble(t, t0) {
    const held = (t - t0) / 1000, A = 0.045 + Math.max(0, held - 1.2) * 0.05, s = t / 1000;
    return [A * (Math.sin(s * 2.3) * 0.75 + Math.sin(s * 5.7 + 1) * 0.35), A * (Math.cos(s * 1.9) * 0.75 + Math.sin(s * 4.3 + 2) * 0.35)];
  }
  function toBoard(e) { const r = cv.getBoundingClientRect(), k = (r.width / 2) * 0.82; return [(e.clientX - r.left - r.width / 2) / k, (e.clientY - r.top - r.height / 2) / k]; }
  function draw(t) {
    const W = cv.width, c = ctx, cx = W / 2, k = (W / 2) * 0.82;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, W);
    c.save(); c.translate(cx, cx);
    c.fillStyle = '#111'; c.beginPath(); c.arc(0, 0, k * 1.18, 0, 7); c.fill();
    const ring = (r0, r1, colA, colB) => { for (let i = 0; i < 20; i++) { const a0 = (i * 18 - 9 - 90) * Math.PI / 180, a1 = a0 + 18 * Math.PI / 180; c.fillStyle = i % 2 ? colB : colA; c.beginPath(); c.arc(0, 0, r1 * k, a0, a1); c.arc(0, 0, r0 * k, a1, a0, true); c.closePath(); c.fill(); } };
    ring(R.din, R.dout, '#d22f2f', '#1f9a4a'); ring(R.tout, R.din, '#1a1a1a', '#f1e4c3'); ring(R.tin, R.tout, '#d22f2f', '#1f9a4a'); ring(R.obull, R.tin, '#1a1a1a', '#f1e4c3');
    c.fillStyle = '#1f9a4a'; c.beginPath(); c.arc(0, 0, R.obull * k, 0, 7); c.fill(); c.fillStyle = '#d22f2f'; c.beginPath(); c.arc(0, 0, R.bull * k, 0, 7); c.fill();
    c.strokeStyle = 'rgba(200,200,200,.55)'; c.lineWidth = Math.max(1, k * 0.006);
    for (const r of [R.obull, R.tin, R.tout, R.din, R.dout]) { c.beginPath(); c.arc(0, 0, r * k, 0, 7); c.stroke(); }
    for (let i = 0; i < 20; i++) { const a = (i * 18 - 9 - 90) * Math.PI / 180; c.beginPath(); c.moveTo(Math.cos(a) * R.obull * k, Math.sin(a) * R.obull * k); c.lineTo(Math.cos(a) * k, Math.sin(a) * k); c.stroke(); }
    c.fillStyle = '#fff'; c.font = `700 ${Math.round(k * 0.1)}px Figtree, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    NUMS.forEach((n, i) => { const a = (i * 18 - 90) * Math.PI / 180; c.fillText(n, Math.cos(a) * k * 1.09, Math.sin(a) * k * 1.09); });
    // Ziel bei „Rund um die Uhr“ hervorheben
    if (mode === 'uhr' && S && !S.over && S.target <= 20) { const i = NUMS.indexOf(S.target), a0 = (i * 18 - 9 - 90) * Math.PI / 180, a1 = a0 + 18 * Math.PI / 180; c.fillStyle = 'rgba(255,210,63,.25)'; c.beginPath(); c.arc(0, 0, k, a0, a1); c.arc(0, 0, R.obull * k, a1, a0, true); c.closePath(); c.fill(); }
    // Pfeile
    if (S) for (const d of S.darts) {
      const age = Math.min(1, (t - d.t) / 120), x = d.x * k, y = d.y * k, s = k * 0.05 * (1.8 - age * 0.8);
      c.strokeStyle = '#ffd23f'; c.lineWidth = Math.max(2, k * 0.012); c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * 1.4, y + s * 1.4); c.stroke();
      c.fillStyle = '#3dd6ff'; c.beginPath(); c.moveTo(x + s * 1.4, y + s * 1.4); c.lineTo(x + s * 2.2, y + s * 1.2); c.lineTo(x + s * 1.9, y + s * 1.9); c.lineTo(x + s * 1.2, y + s * 2.2); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, Math.max(2, k * 0.012), 0, 7); c.fill();
    }
    // Fadenkreuz
    if (aim && S && !S.over) {
      const [wx, wy] = wobble(t, aim.t0), x = (aim.x + wx) * k, y = (aim.y + wy) * k, r = k * 0.06;
      c.strokeStyle = '#fff'; c.lineWidth = Math.max(2, k * 0.008); c.shadowColor = '#000'; c.shadowBlur = 6;
      c.beginPath(); c.arc(x, y, r, 0, 7); c.moveTo(x - r * 1.6, y); c.lineTo(x - r * 0.4, y); c.moveTo(x + r * 0.4, y); c.lineTo(x + r * 1.6, y); c.moveTo(x, y - r * 1.6); c.lineTo(x, y - r * 0.4); c.moveTo(x, y + r * 0.4); c.lineTo(x, y + r * 1.6); c.stroke();
      c.shadowBlur = 0; c.fillStyle = '#ff3f5a'; c.beginPath(); c.arc(x, y, Math.max(2, k * 0.008), 0, 7); c.fill();
    }
    c.restore();
  }
  function frame(t) { if (!page || page.hidden) { raf = null; return; } draw(t); raf = requestAnimationFrame(frame); }
  function resize() { if (!cv) return; DPR = Math.min(2, window.devicePixelRatio || 1); size = cv.parentElement.clientWidth; cv.width = cv.height = Math.round(size * DPR); }
  function open() {
    if (!page) {
      const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      page = document.createElement('main'); page.id = 'dart'; page.hidden = true; document.body.insertBefore(page, q('#picker'));
      page.innerHTML = `<div class="dt-top"><button class="btn ghost small" data-dt="back">‹ Spiele</button><h2>🎯 Dart</h2></div>
        <div class="dt-modes">${Object.entries(MODES).map(([k, M]) => `<button class="btn small ghost" data-dtmode="${k}">${M.n}</button>`).join('')}</div>
        <p class="note" style="text-align:center;margin:0" data-dtdesc></p>
        <div class="dt-hud" data-dthud></div>
        <div class="dt-cv"><canvas></canvas></div>
        <div class="dt-log" data-dtlog></div>
        <p class="note" style="text-align:center">Auf die Scheibe drücken und halten, mit dem Finger zielen, loslassen = werfen. Das Fadenkreuz wackelt – und je länger du zielst, desto zittriger wird die Hand!</p>`;
      cv = page.querySelector('canvas'); ctx = cv.getContext('2d');
      const box = page.querySelector('.dt-cv');
      box.addEventListener('pointerdown', e => { if (!S || S.over || S.busy || S.darts.length >= 3 || e.target.closest('.dt-ov')) return; e.preventDefault(); try { box.setPointerCapture(e.pointerId); } catch {} const [x, y] = toBoard(e); aim = { x, y, t0: performance.now(), id: e.pointerId }; });
      box.addEventListener('pointermove', e => { if (!aim || e.pointerId !== aim.id) return; const [x, y] = toBoard(e); aim.x = x; aim.y = y; });
      const release = e => { if (!aim || e.pointerId !== aim.id) return; const t = performance.now(), [wx, wy] = wobble(t, aim.t0), g = () => (Math.random() + Math.random() + Math.random() - 1.5) * 0.012; const x = aim.x + wx + g(), y = aim.y + wy + g(); aim = null; throwAt(x, y); };
      box.addEventListener('pointerup', release);
      box.addEventListener('pointercancel', e => { if (aim && e.pointerId === aim.id) aim = null; });
      page.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.dtmode) { mode = b.dataset.dtmode; newGame(); return; }
        if (b.dataset.dt === 'back') close(); else if (b.dataset.dt === 'new') newGame();
      });
      addEventListener('resize', resize);
      newGame();
    }
    const hub = q('#hub'); if (hub) hub.hidden = true;
    page.hidden = false; scrollTo(0, 0); resize(); hud(); if (!raf) raf = requestAnimationFrame(frame);
  }
  function close() { aim = null; if (page) page.hidden = true; const hub = q('#hub'); if (hub) hub.hidden = false; }
  document.addEventListener('click', e => { if (e.target.closest('[data-dt-open]')) open(); });
  window.Dart = { open, isOpen: () => !!(page && !page.hidden), _dbg: () => ({ S, score, throwAt }) };
})();
