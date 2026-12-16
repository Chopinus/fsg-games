// Dart (Spieler-Ideen v109, v113): Echte Dartscheibe mit Wischwurf.
// Finger/Maus halten = zielen (das Kreuz sitzt über dem Finger), dann schnell nach oben wischen und loslassen = Wurf.
// Tempo und Richtung des Wischens zählen: zu schwach = zu tief, zu fest = zu hoch, schief = daneben. Loslassen ohne Schwung wirft nicht.
// Solo: 301, Punktejagd und Rund um die Uhr (Bestwerte im Browser). Online: 2–4 Spieler (Regeln in dart_srv.js).
(() => {
  const q = s => document.querySelector(s);
  const css = `
  #dart{max-width:760px;margin:0 auto;padding:max(12px,env(safe-area-inset-top)) 12px 30px;display:flex;flex-direction:column;gap:10px}
  .dt-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.dt-top h2{flex:1;margin:0}
  .dt-modes{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.dt-modes button.on{border-color:var(--accent)!important;color:var(--accent)}
  .dt-hud{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.dt-hud span{background:var(--surface);border:1px solid var(--line);border-radius:99px;padding:6px 12px;font-weight:800;font-size:14px}
  .dt-hud span.big{font:400 20px var(--display);color:var(--accent)}
  .dt-cv{position:relative;margin:0 auto;width:min(100%,560px);aspect-ratio:1/1.24;border-radius:20px;overflow:hidden;background:radial-gradient(circle,#2b2440,#120f1c);box-shadow:0 18px 50px rgba(0,0,0,.45);touch-action:none;user-select:none;-webkit-user-select:none;cursor:crosshair}
  .dt-cv canvas{display:block;width:100%;height:100%}
  .dt-ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgba(10,8,20,.78);color:#fff;text-align:center;padding:20px}
  .dt-ov h2{margin:0;font-size:clamp(24px,6vw,40px)}
  .dt-pop{position:absolute;left:50%;top:12%;transform:translateX(-50%);font:400 clamp(22px,6vw,38px) var(--display);color:#ffd23f;text-shadow:0 0 16px rgba(255,180,0,.7),0 3px 0 #6a3d00;pointer-events:none;animation:dtpop 1.1s ease-out forwards}
  @keyframes dtpop{0%{opacity:0;transform:translate(-50%,10px) scale(1.6)}20%{opacity:1;transform:translate(-50%,0) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-20px)}}
  .dt-log{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;min-height:30px}.dt-log b{background:var(--surface2);border:1px solid var(--line);border-radius:10px;padding:4px 10px;min-width:46px;text-align:center}
  .dt-tip{position:absolute;left:0;right:0;bottom:10px;text-align:center;color:#fff;font-weight:800;font-size:14px;text-shadow:0 2px 6px #000;pointer-events:none;padding:0 12px}
  .dt-ps{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.dt-ps div{background:var(--surface);border:2px solid var(--line);border-radius:14px;padding:6px 14px;text-align:center;min-width:84px;font-weight:700;font-size:13px}.dt-ps div.on{border-color:var(--accent)}.dt-ps div.off{opacity:.45}.dt-ps b{display:block;font:400 24px var(--display);color:var(--accent)}
  .dt-room{max-width:620px;width:100%;margin:0 auto;display:flex;flex-direction:column;gap:10px}
  `;
  let cssOn = false; const addCss = () => { if (cssOn) return; cssOn = true; const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); };
  // Aussehen aus dem Taler-Laden (nur Optik): a/b = Felder, r/g = Ringe, bg = Rand, num = Zahlen
  const BOARDS = {
    std: { a: '#1a1a1a', b: '#f1e4c3', r: '#d22f2f', g: '#1f9a4a', bg: '#111', num: '#fff' },
    holz: { a: '#5a3516', b: '#d9a866', r: '#8e2f1c', g: '#4f6b2a', bg: '#2e1a0a', num: '#ffe2b0' },
    eis: { a: '#1d4e79', b: '#dff4ff', r: '#3aa0d8', g: '#7fe0e8', bg: '#0c2a44', num: '#dff4ff' },
    neon: { a: '#0b0b1e', b: '#1b1440', r: '#ff2fa0', g: '#22e3ff', bg: '#05050f', num: '#7cffcb', glow: 1 },
    candy: { a: '#ff8fc4', b: '#fff2f9', r: '#b04cff', g: '#48d6b8', bg: '#7a2a5a', num: '#fff' },
    vulkan: { a: '#1c1210', b: '#5a2a1c', r: '#ff5a1c', g: '#ffb020', bg: '#0d0605', num: '#ffb86a', glow: 1 },
    all: { a: '#0d0f2e', b: '#3a3f8a', r: '#b07cff', g: '#ffd23f', bg: '#05061a', num: '#cfd6ff', stars: 1 },
  };
  const DARTS = {
    std: { s: '#ffd23f', f: '#3dd6ff' }, rot: { s: '#d8dde6', f: '#ff3f5a' }, eis: { s: '#bfeaff', f: '#5fc8ff', tr: '#bff0ff' }, gold: { s: '#ffe27a', f: '#ffb400', tr: '#ffe27a' },
    feuer: { s: '#ff9a3d', f: '#ff3b1c', tr: '#ff7a1c' }, neon: { s: '#7cffcb', f: '#ff2fa0', tr: '#22e3ff' }, regen: { s: '#ffffff', f: 'regen', tr: 'regen' }, galax: { s: '#cfc0ff', f: '#7a3cff', tr: '#b07cff' },
  };
  const myLook = () => (window.HubLook && window.HubLook()) || {};
  const NUMS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  // Radien relativ zum äußeren Doppelring (= 1), nach echten Maßen (170 mm)
  const R = { bull: 6.35 / 170, obull: 15.9 / 170, tin: 99 / 170, tout: 107 / 170, din: 162 / 170, dout: 1 };
  const MODES = {
    '301': { n: '301', d: 'Von 301 genau auf 0 – wer drüber wirft, überwirft sich (Aufnahme zählt nicht).' },
    jagd: { n: 'Punktejagd', d: '10 Aufnahmen à 3 Pfeile – so viele Punkte wie möglich (max. 1800).' },
    uhr: { n: 'Rund um die Uhr', d: 'Triff 1, 2, 3 … bis 20 der Reihe nach, dann das Bull – mit möglichst wenigen Pfeilen.' },
  };
  let page = null, B = null, mode = '301', S = null;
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
    if (B) B.clear(); hud(); page.querySelectorAll('.dt-ov').forEach(o => o.remove());
  }
  function pop(t) { const el = document.createElement('div'); el.className = 'dt-pop'; el.textContent = t; page.querySelector('.dt-cv').appendChild(el); setTimeout(() => el.remove(), 1100); }
  function finish(msg, val, better) {
    S.over = true; let rec = '';
    if (val != null && (best[mode] == null || better(val, best[mode]))) { best[mode] = val; saveBest(); rec = '<p style="color:#ffd23f;font-weight:800">🏆 Neuer Bestwert!</p>'; }
    const ov = document.createElement('div'); ov.className = 'dt-ov'; ov.innerHTML = `<h2>🎯 ${msg}</h2>${rec}<button class="btn" data-dt="new">Nochmal</button>`;
    setTimeout(() => { if (page && S.over) page.querySelector('.dt-cv').appendChild(ov); }, 700); hud();
  }
  function endVisit() { S.busy = false; S.darts = []; if (B) B.clear(); S.visit++; S.visitPts = 0; S.visitStart = S.rest; S.log = []; }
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
  // ---------- Die Scheibe: zeichnen, zielen, werfen (solo und online gleich) ----------
  // opt: can() = darf gerade werfen, hit(x, y) = Pfeil steckt, look() = { db, dp }, target() = hervorgehobene Zahl
  const CY = 1.2, HH = 3.02, WW = 2.44, LIFT = 0.55; // in Radien: Mitte der Scheibe, Höhe und Breite der Fläche, Abstand Kreuz–Finger
  const FLY = 260;
  function makeBoard(box, opt) {
    const cv = box.querySelector('canvas'), ctx = cv.getContext('2d'); let k = 100, raf = null, aim = null, fly = null, darts = [], msg = '', msgT = 0, bg = null, bgKey = '';
    const tipEl = box.querySelector('.dt-tip');
    const resize = () => { const w = box.clientWidth; if (!w) return; const d = Math.min(2, window.devicePixelRatio || 1), W = Math.round(w * d); if (cv.width !== W) { cv.width = W; cv.height = Math.round(W * HH / WW); bg = null; } k = W / WW; };
    const pos = e => { const r = cv.getBoundingClientRect(), s = r.width / WW; return [(e.clientX - r.left) / s - WW / 2, (e.clientY - r.top) / s - CY]; };
    // ruhige Hand am Anfang, nach 2,5 Sekunden wird sie zittriger
    const wobble = (t, t0) => { const A = 0.018 + Math.max(0, (t - t0) / 1000 - 2.5) * 0.02, s = t / 1000; return [A * (Math.sin(s * 2.3) * 0.75 + Math.sin(s * 5.7 + 1) * 0.35), A * (Math.cos(s * 1.9) * 0.75 + Math.sin(s * 4.3 + 2) * 0.35)]; };
    const cross = (x, y, t, t0) => { const [wx, wy] = wobble(t, t0); return [x + wx, y - LIFT + wy]; };
    const say = t => { msg = t; msgT = performance.now(); };
    // Wurf aus der Bewegung berechnen. pts = [[t, x, y] …]; gibt null zurück, wenn kein Schwung dabei war
    function flick(pts, t0, tEnd) {
      const last = pts[pts.length - 1]; let i = pts.length - 1; while (i > 0 && last[0] - pts[i - 1][0] <= 90) i--;
      const dt = (tEnd - pts[i][0]) / 1000; if (dt < 0.008 || pts.length < 2) return null;
      const vx = (last[1] - pts[i][1]) / dt, vy = (pts[i][2] - last[2]) / dt, v = Math.hypot(vx, vy); // Radien pro Sekunde, nach oben positiv
      if (vy < 1 || vy < Math.abs(vx) * 0.6) return null;
      // Ziel = wo das Kreuz stand, bevor der Schwung begann
      let j = pts.length - 1; while (j > 0) { const a = pts[j - 1], b = pts[j], d = Math.max(1, b[0] - a[0]) / 1000; if ((a[2] - b[2]) / d < 0.9) break; j--; }
      const [ax, ay] = cross(pts[j][1], pts[j][2], pts[j][0], t0);
      const p = Math.log2(v / 5.5), over = Math.sign(p) * Math.max(0, Math.abs(p) - 0.75), ang = Math.atan2(vx, vy), side = Math.sign(ang) * Math.max(0, Math.abs(ang) - 0.2);
      const g = () => (Math.random() + Math.random() + Math.random() - 1.5) * 0.06;
      const dx = Math.max(-0.4, Math.min(0.4, side * 0.4)), dy = Math.max(-0.4, Math.min(0.4, over * 0.17));
      return { x: ax + dx + g(), y: ay - dy + g(), why: Math.abs(dx) > 0.07 && Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'Schief – nach rechts verzogen' : 'Schief – nach links verzogen') : dy > 0.05 ? 'Zu fest – zu hoch' : dy < -0.05 ? 'Zu schwach – zu tief' : 'Sauberer Wurf!' };
    }
    function launch(x, y, sk, done) { fly = { x, y, sk, t: performance.now(), done }; run(); }
    const col = (c, t) => (c === 'regen' ? `hsl(${(t / 6) % 360} 95% 62%)` : c);
    function dart(c, x, y, s, sk, t) { // Spitze bei x, y
      const D = DARTS[sk] || DARTS.std; c.lineCap = 'round';
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = s * 0.22; c.beginPath(); c.moveTo(x + s * 0.25, y + s * 0.2); c.lineTo(x + s * 0.9, y + s * 1.9); c.stroke();
      c.strokeStyle = '#dfe5ee'; c.lineWidth = s * 0.1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * 0.2, y + s * 0.7); c.stroke();
      c.strokeStyle = D.s; c.lineWidth = s * 0.24; c.beginPath(); c.moveTo(x + s * 0.2, y + s * 0.7); c.lineTo(x + s * 0.42, y + s * 1.45); c.stroke();
      c.fillStyle = col(D.f, t); c.beginPath(); c.moveTo(x + s * 0.42, y + s * 1.45); c.lineTo(x + s * 0.12, y + s * 2.0); c.lineTo(x + s * 0.2, y + s * 2.4); c.lineTo(x + s * 0.65, y + s * 2.2); c.lineTo(x + s * 1.1, y + s * 2.15); c.lineTo(x + s * 0.95, y + s * 1.75); c.closePath(); c.fill();
    }
    function scheibe(L) { // die Scheibe ändert sich kaum: einmal malen, dann nur kopieren
      const W = cv.width, H = cv.height; bg = document.createElement('canvas'); bg.width = W; bg.height = H; const c = bg.getContext('2d');
      c.translate(W / 2, CY * k); c.fillStyle = L.bg; c.beginPath(); c.arc(0, 0, k * 1.18, 0, 7); c.fill();
      const ring = (r0, r1, colA, colB) => { for (let i = 0; i < 20; i++) { const a0 = (i * 18 - 99) * Math.PI / 180, a1 = a0 + 18 * Math.PI / 180; c.fillStyle = i % 2 ? colB : colA; c.beginPath(); c.arc(0, 0, r1 * k, a0, a1); c.arc(0, 0, r0 * k, a1, a0, true); c.closePath(); c.fill(); } };
      ring(R.tout, R.din, L.a, L.b); ring(R.obull, R.tin, L.a, L.b);
      if (L.glow) { c.shadowColor = L.r; c.shadowBlur = k * 0.05; } ring(R.din, R.dout, L.r, L.g); ring(R.tin, R.tout, L.r, L.g);
      c.fillStyle = L.g; c.beginPath(); c.arc(0, 0, R.obull * k, 0, 7); c.fill(); c.fillStyle = L.r; c.beginPath(); c.arc(0, 0, R.bull * k, 0, 7); c.fill(); c.shadowBlur = 0;
      if (L.stars) { const rnd = (n => () => (n = n * 16807 % 2147483647) / 2147483647)(77); c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 90; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * k * 1.15; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, k * 0.004 * (1 + rnd()), 0, 7); c.fill(); } }
      c.strokeStyle = 'rgba(200,200,200,.55)'; c.lineWidth = Math.max(1, k * 0.006);
      for (const r of [R.obull, R.tin, R.tout, R.din, R.dout]) { c.beginPath(); c.arc(0, 0, r * k, 0, 7); c.stroke(); }
      for (let i = 0; i < 20; i++) { const a = (i * 18 - 99) * Math.PI / 180; c.beginPath(); c.moveTo(Math.cos(a) * R.obull * k, Math.sin(a) * R.obull * k); c.lineTo(Math.cos(a) * k, Math.sin(a) * k); c.stroke(); }
      c.fillStyle = L.num; c.font = `700 ${Math.round(k * 0.1)}px Figtree, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      NUMS.forEach((n, i) => { const a = (i * 18 - 90) * Math.PI / 180; c.fillText(n, Math.cos(a) * k * 1.09, Math.sin(a) * k * 1.09); });
    }
    function draw(t) {
      const c = ctx, W = cv.width, look = opt.look(), key = (BOARDS[look.db] ? look.db : 'std') + W;
      if (!bg || bgKey !== key) { bgKey = key; scheibe(BOARDS[look.db] || BOARDS.std); }
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, cv.height); c.drawImage(bg, 0, 0); c.translate(W / 2, CY * k);
      const tg = opt.target ? opt.target() : 0;
      if (tg) { c.fillStyle = 'rgba(255,210,63,.28)'; c.beginPath(); if (tg === 25) c.arc(0, 0, R.obull * k * 1.5, 0, 7); else { const a0 = (NUMS.indexOf(tg) * 18 - 99) * Math.PI / 180, a1 = a0 + 18 * Math.PI / 180; c.arc(0, 0, k, a0, a1); c.arc(0, 0, R.obull * k, a1, a0, true); } c.closePath(); c.fill(); }
      for (const d of darts) dart(c, d.x * k, d.y * k, k * 0.1, d.sk, t);
      const can = opt.can() && !fly;
      if (fly) {
        const p = Math.min(1, (t - fly.t) / FLY), e = 1 - (1 - p) * (1 - p), sx = fly.x * 0.4, sy = HH - CY - 0.25, x = sx + (fly.x - sx) * e, y = sy + (fly.y - sy) * e - Math.sin(p * Math.PI) * 0.12, tr = (DARTS[fly.sk] || DARTS.std).tr;
        if (tr) { c.strokeStyle = col(tr, t); c.globalAlpha = 0.5; c.lineWidth = k * 0.05; c.beginPath(); c.moveTo(x * k, (y + 0.1) * k); c.lineTo((x + (sx - x) * 0.35) * k, (y + (sy - y) * 0.35 + 0.1) * k); c.stroke(); c.globalAlpha = 1; }
        dart(c, x * k, y * k, k * (0.24 - 0.14 * e), fly.sk, t);
        if (p >= 1) { const f = fly; fly = null; darts.push({ x: f.x, y: f.y, sk: f.sk }); if (f.done) f.done(); }
      } else if (aim && can) {
        const [ax, ay] = cross(aim.x, aim.y, t, aim.t0), x = ax * k, y = ay * k, r = k * 0.06;
        c.strokeStyle = '#fff'; c.lineWidth = Math.max(2, k * 0.008); c.shadowColor = '#000'; c.shadowBlur = 6;
        c.beginPath(); c.arc(x, y, r, 0, 7); c.moveTo(x - r * 1.6, y); c.lineTo(x - r * 0.4, y); c.moveTo(x + r * 0.4, y); c.lineTo(x + r * 1.6, y); c.moveTo(x, y - r * 1.6); c.lineTo(x, y - r * 0.4); c.moveTo(x, y + r * 0.4); c.lineTo(x, y + r * 1.6); c.stroke();
        c.shadowBlur = 0; c.fillStyle = '#ff3f5a'; c.beginPath(); c.arc(x, y, Math.max(2, k * 0.008), 0, 7); c.fill();
        dart(c, aim.x * k, (aim.y - 0.3) * k, k * 0.24, look.dp, t);
      } else if (can) dart(c, 0, (HH - CY - 0.72) * k, k * 0.2, look.dp, t);
      const tip = msg && t - msgT < 1500 ? msg : !can ? '' : aim ? 'Jetzt schnell nach oben wischen!' : 'Halten und zielen'; if (tipEl && tipEl.textContent !== tip) tipEl.textContent = tip;
    }
    function run() { if (raf) return; const go = t => { raf = null; if (!box.isConnected || !box.clientWidth) { aim = null; const f = fly; fly = null; if (f && f.done) f.done(); return; } resize(); draw(t); raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); }
    box.addEventListener('pointerdown', e => { if (aim || fly || !opt.can() || e.target.closest('.dt-ov')) return; e.preventDefault(); try { box.setPointerCapture(e.pointerId); } catch {} const [x, y] = pos(e), t = performance.now(); aim = { x, y, t0: t, id: e.pointerId, pts: [[t, x, y]] }; });
    box.addEventListener('pointermove', e => { if (!aim || e.pointerId !== aim.id) return; const [x, y] = pos(e); aim.x = x; aim.y = y; aim.pts.push([performance.now(), x, y]); if (aim.pts.length > 80) aim.pts.shift(); });
    box.addEventListener('pointerup', e => {
      if (!aim || e.pointerId !== aim.id) return; const a = aim, t = performance.now(), [x, y] = pos(e); aim = null; if (!opt.can()) return;
      const l = a.pts[a.pts.length - 1]; if (Math.hypot(x - l[1], y - l[2]) > 0.002) a.pts.push([t, x, y]);
      const f = flick(a.pts, a.t0, t); if (!f) return say('Kein Schwung – wisch schnell nach oben!');
      say(f.why); launch(f.x, f.y, opt.look().dp, () => opt.hit(f.x, f.y));
    });
    box.addEventListener('pointercancel', e => { if (aim && e.pointerId === aim.id) aim = null; });
    return { run, launch, flick, flying: () => !!fly, clear: () => { darts = []; fly = null; }, get darts() { return darts; } };
  }
  const boxHTML = '<div class="dt-cv"><canvas></canvas><div class="dt-tip"></div></div>';

  // ---------- Online-Runde (Raum) ----------
  let O = null, pick = '301';
  const OM = { 301: ['301', 'Von 301 genau auf 0'], 501: ['501', 'Die lange Partie'], jagd: ['Punktejagd', '7 Aufnahmen, meiste Punkte'] };
  const escH = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function renderOnline(st, v) {
    addCss();
    if (st.dataset.mode !== 'dart' || !O || O.st !== st || !st.querySelector('.dt-room')) {
      st.dataset.mode = 'dart'; st.innerHTML = `<div class="dt-room"><div class="dt-ps"></div><p class="status" style="margin:0"></p>${boxHTML}<div class="dt-log"></div><div class="row" style="justify-content:center" data-dtend></div></div>`;
      O = { st, v, visit: -1, n: 0 };
      O.b = makeBoard(st.querySelector('.dt-cv'), { can: () => { const w = O.v; return w.phase === 'play' && w.me === w.turn && O.visit === w.visit && w.darts.length < 3 && O.b.darts.length === w.darts.length; }, hit: (x, y) => { act({ type: 'throw', x, y }); }, look: () => ({ db: O.v.board, dp: O.v.me >= 0 ? O.v.ps[O.v.me].sk : '' }) });
    }
    O.v = v; const b = O.b, cur = v.ps[v.turn], mine = v.me === v.turn;
    if (O.visit !== v.visit) { O.visit = v.visit; O.n = 0; b.clear(); }
    // neue Pfeile: eigene stecken schon, fremde fliegen herein
    for (; O.n < v.darts.length; O.n++) { const [x, y] = v.darts[O.n]; if (mine && b.darts.length > O.n) continue; if (b.flying() || O.n < v.darts.length - 1) b.darts.push({ x, y, sk: cur.sk }); else b.launch(x, y, cur.sk); }
    b.run();
    st.querySelector('.dt-ps').innerHTML = v.ps.map((p, i) => `<div class="${i === v.turn && v.phase !== 'end' ? 'on' : ''} ${p.off ? 'off' : ''}">${escH(p.n)}${i === v.me ? ' (du)' : ''}<b>${p.pts}</b><small>${v.mode === 'jagd' ? `${Math.min(v.rounds, p.v)}/${v.rounds} Aufnahmen` : p.t + ' Pfeile'}</small></div>`).join('');
    const names = v.ps.filter(p => v.win.includes(p.id)).map(p => escH(p.n));
    st.querySelector('.status').innerHTML = v.phase === 'end' ? (v.me >= 0 && v.win.includes(v.ps[v.me].id) ? (v.win.length > 1 ? 'Unentschieden!' : '🏆 Du gewinnst!') : names.length ? `🏆 ${names.join(' und ')} gewinnt!` : 'Runde beendet.') : v.phase === 'pause' ? (v.log.includes('✖') ? 'Überworfen!' : '…') : mine ? `Du bist dran! ${v.left != null ? '<span data-cd></span> s' : ''}` : `${escH(cur.n)} wirft …`;
    st.querySelector('.dt-log').innerHTML = v.log.map(x => `<b>${x}</b>`).join('');
    st.querySelector('[data-dtend]').innerHTML = v.phase === 'end' ? againHTML('Noch eine Runde') : '';
  }
  const lobby = () => { addCss(); const host = typeof isHost === 'function' && isHost(); return host ? `<div class="dt-modes" style="margin-top:14px">${Object.entries(OM).map(([m, x]) => `<button class="btn small ghost ${pick === m ? 'on' : ''}" data-dtpick="${m}">${x[0]}</button>`).join('')}</div><p class="note">${OM[pick][1]} · Aufnahmen à 3 Pfeile, abwechselnd auf dieselbe Scheibe.</p>` : '<p class="note">Halten und zielen, dann schnell nach oben wischen – so fliegt der Pfeil.</p>'; };
  document.addEventListener('click', e => { const b = e.target.closest('[data-dtpick]'); if (b) { pick = b.dataset.dtpick; if (typeof room !== 'undefined' && room && room.game === 'dart') renderRoom(); } });
  window.LobbyExtra = Object.assign(window.LobbyExtra || {}, { dart: lobby });
  window.LobbyOpt = Object.assign(window.LobbyOpt || {}, { dart: () => ({ mode: pick }) });
  function online() { // neue Online-Runde eröffnen
    close(); if (typeof needNick === 'function' && !needNick()) return;
    send({ t: 'create', game: 'dart' });
  }

  function open() {
    if (!page) {
      addCss();
      page = document.createElement('main'); page.id = 'dart'; page.hidden = true; document.body.insertBefore(page, q('#picker'));
      page.innerHTML = `<div class="dt-top"><button class="btn ghost small" data-dt="back">‹ Spiele</button><h2>🎯 Dart</h2></div>
        <div class="dt-modes"><button class="btn small" data-dt="online">👥 Online spielen</button><button class="btn ghost small" data-dt="shop">🛒 Pfeile & Scheiben</button></div>
        <div class="dt-modes">${Object.entries(MODES).map(([k, M]) => `<button class="btn small ghost" data-dtmode="${k}">${M.n}</button>`).join('')}</div>
        <p class="note" style="text-align:center;margin:0" data-dtdesc></p>
        <div class="dt-hud" data-dthud></div>
        ${boxHTML}
        <div class="dt-log" data-dtlog></div>
        <p class="note" style="text-align:center">Halten und zielen, dann schnell nach oben wischen und loslassen = werfen. Gleichmäßiger Schwung trifft genau: zu schwach landet zu tief, zu fest zu hoch, schief daneben. Loslassen ohne Schwung wirft nicht.</p>`;
      B = makeBoard(page.querySelector('.dt-cv'), { can: () => !!S && !S.over && !S.busy && S.darts.length < 3, hit: throwAt, look: myLook, target: () => (mode === 'uhr' && S && !S.over ? (S.target <= 20 ? S.target : 25) : 0) });
      page.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.dtmode) { mode = b.dataset.dtmode; newGame(); return; }
        if (b.dataset.dt === 'back') close(); else if (b.dataset.dt === 'online') online(); else if (b.dataset.dt === 'shop') { if (!window.HubShop || !window.HubShop('dp')) toast('Melde dich im Game Hub an, um den Taler-Laden zu öffnen.'); } else if (b.dataset.dt === 'new') newGame();
      });
      newGame();
    }
    const hub = q('#hub'); if (hub) hub.hidden = true;
    page.hidden = false; scrollTo(0, 0); hud(); B.run();
  }
  function close() { if (page) page.hidden = true; const hub = q('#hub'); if (hub) hub.hidden = false; }
  document.addEventListener('click', e => { if (e.target.closest('[data-dt-open]')) open(); });
  window.Dart = { open, render: renderOnline, isOpen: () => !!(page && !page.hidden), _dbg: () => ({ S, score, throwAt, B, O }) };
})();
