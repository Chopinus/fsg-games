'use strict';
// Game Hub – Minigolf (Browser-Seite). Bahnen & Physik: minigolf_bahnen.js · Regeln: minigolf.js
// Nutzt die Helfer aus app.js (room, act, send, esc, isHost, deadline, toast).
(function () {
  const M = window.MinigolfBahnen; if (!M) return;
  const css = `
  .mg{width:100%;max-width:600px;margin:0 auto;display:flex;flex-direction:column;gap:8px;align-items:center;user-select:none;-webkit-user-select:none}
  .mg-hud{width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-radius:14px;background:linear-gradient(135deg,#1f5a2c,#163f20);border:1px solid #2f7a3d;font-weight:700;font-size:14px;color:#eafbe8}
  .mg-hud span{white-space:nowrap}.mg-hud span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis}
  @media (max-width:420px){.mg-hud{font-size:12.5px;padding:7px 10px;gap:6px}.mg-hud .cd{font-size:16px;min-width:44px}}
  .mg-hud b{font-family:var(--display);font-weight:400;letter-spacing:.5px;color:#ffe27a}
  .mg-hud .cd{font:400 18px var(--display);color:#fff;min-width:52px;text-align:right}
  .mg-hud .cd.low{color:#ff6b6b;animation:mgpulse .8s ease-in-out infinite}
  @keyframes mgpulse{50%{opacity:.45}}
  .mg-cv{position:relative;border-radius:16px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.55),0 0 0 1px #2c5a33;touch-action:none;background:#23582f}
  .mg-cv canvas{display:block}
  .mg-ov{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;padding:12px}
  .mg-ban{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);text-align:center;pointer-events:none;color:#fff;white-space:nowrap;animation:mgban 2.6s ease-out both}
  .mg-ban b{display:block;font:400 clamp(26px,8vw,44px) var(--display);color:#ffe27a;text-shadow:0 3px 0 #6b4423,0 8px 24px rgba(0,0,0,.6)}
  .mg-ban small{display:inline-block;margin-top:6px;font-weight:800;font-size:15px;padding:3px 12px;border-radius:99px;background:rgba(0,0,0,.5)}
  @keyframes mgban{0%{opacity:0;transform:translate(-50%,-50%) scale(1.6)}15%{opacity:1;transform:translate(-50%,-50%) scale(1)}75%{opacity:1}100%{opacity:0;transform:translate(-50%,-60%)}}
  .mg-pop{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);font:400 clamp(28px,9vw,52px) var(--display);color:#fff;text-shadow:0 0 20px rgba(255,226,122,.9),0 4px 0 #6b4423;pointer-events:none;white-space:nowrap;animation:mgpop 1.8s ease-out both}
  .mg-pop.bad{color:#9fdcff;text-shadow:0 0 18px rgba(60,160,255,.9),0 4px 0 #0d3a66;font-size:clamp(22px,7vw,40px)}
  @keyframes mgpop{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}20%{opacity:1;transform:translate(-50%,-50%) scale(1.15)}35%{transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-80%)}}
  .mg-card{pointer-events:auto;background:rgba(14,30,18,.93);border:2px solid #c89b5a;border-radius:16px;padding:14px;max-width:100%;max-height:100%;overflow:auto;box-shadow:0 12px 40px rgba(0,0,0,.6);color:#f4ede1;text-align:center}
  .mg-card h3{margin:0 0 8px;font:400 20px var(--display);color:#ffe27a}
  .mg-card table{border-collapse:collapse;margin:0 auto;font-size:14px}
  .mg-card td,.mg-card th{padding:4px 6px;border-bottom:1px solid rgba(255,255,255,.08);white-space:nowrap}
  .mg-card th{color:#c8b48a;font-size:12px;font-weight:700}
  .mg-card td.n{text-align:left;max-width:110px;overflow:hidden;text-overflow:ellipsis}
  .mg-card tr.me td{color:#ffe27a;font-weight:800}
  .mg-card .lb{font-size:11px;font-weight:800;padding:1px 6px;border-radius:99px;background:#2f7a3d;margin-left:4px}
  .mg-card .lb.o{background:#7a4a2f}
  .mg-card .sc{font-size:12px}.mg-card .sc td,.mg-card .sc th{padding:3px 4px}
  .mg-card .u{color:#7dff9a}.mg-card .o{color:#ffb08a}
  .mg-chips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
  .mg-chips span{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:99px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);font-size:13px;font-weight:700}
  .mg-chips span i{width:11px;height:11px;border-radius:50%;background:var(--c);box-shadow:0 0 0 2px rgba(0,0,0,.4)}
  .mg-chips span.me{border-color:#ffe27a}.mg-chips span.off{opacity:.45}
  .mg-chips span.in{background:rgba(61,200,100,.15);border-color:#3dc864}
  .mg-tip{font-size:13px;color:var(--muted);text-align:center;margin:0}
  .mg-art{position:relative;width:96px;height:56px;border-radius:10px;background:repeating-linear-gradient(90deg,#3e9e4a 0 12px,#47ad54 12px 24px);box-shadow:inset 0 0 0 4px #8a5a32}
  .mg-art i{position:absolute;left:62px;top:30px;width:12px;height:12px;border-radius:50%;background:#111;box-shadow:inset 0 2px 2px #000}
  .mg-art b{position:absolute;left:67px;top:4px;width:2px;height:31px;background:#eee}
  .mg-art b::after{content:"";position:absolute;left:2px;top:0;border-left:16px solid #e5484d;border-top:6px solid transparent;border-bottom:6px solid transparent}
  .mg-art s{position:absolute;left:20px;top:32px;width:10px;height:10px;border-radius:50%;background:#fff;box-shadow:2px 3px 2px rgba(0,0,0,.35)}
  `;
  const stl = document.createElement('style'); stl.textContent = css; document.head.appendChild(stl);
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  const G = { id: null, v: null, vAt: 0, cv: null, ctx: null, k: 1, bg: null, bgKey: '', anim: {}, parts: [], aim: null, pend: 0, hole: -1, ovKey: '', lastPos: {} };
  const { W, H, BR, CUP, FPS, HOLES } = M;

  /* ---------- Töne (klein, mit WebAudio) ---------- */
  let AC = null;
  function tone(f, d, type = 'sine', vol = 0.15, slide = 0) {
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
      o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d); } catch {}
  }
  const sfx = { hit: p => tone(300 + p * 500, 0.08, 'triangle', 0.2), cup: () => { tone(520, 0.12, 'sine', 0.2); setTimeout(() => tone(780, 0.25, 'sine', 0.18), 110); }, splash: () => tone(240, 0.35, 'sawtooth', 0.06, -180), tele: () => tone(300, 0.3, 'sine', 0.12, 900) };

  /* ---------- Aufbau ---------- */
  function build(stage) {
    stage.dataset.mode = 'minigolf';
    stage.innerHTML = `<div class="mg"><div class="mg-hud" data-mghud></div>
      <div class="mg-cv"><canvas></canvas><div class="mg-ov" data-mgov></div><div data-mgfx></div></div>
      <div class="mg-chips" data-mgchips></div><p class="mg-tip" data-mgtip></p><div data-mgagain></div></div>`;
    G.cv = stage.querySelector('canvas'); G.ctx = G.cv.getContext('2d'); G.bgKey = '';
    const box = G.cv;
    const pt = e => { const r = box.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    box.addEventListener('pointerdown', e => {
      if (!canShoot()) return; e.preventDefault();
      const [x, y] = pt(e); G.aim = { sx: x, sy: y, cx: x, cy: y, id: e.pointerId }; try { box.setPointerCapture(e.pointerId); } catch {}
    });
    box.addEventListener('pointermove', e => { if (G.aim && e.pointerId === G.aim.id) { const [x, y] = pt(e); G.aim.cx = x; G.aim.cy = y; } });
    const up = e => {
      const a = G.aim; if (!a || e.pointerId !== a.id) return; G.aim = null;
      const s = shotOf(a); if (!s || e.type === 'pointercancel' || !canShoot()) return;
      G.pend = Date.now(); act({ type: 'shot', ang: s.ang, pow: s.pow });
    };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    size();
  }
  // Zurückziehen wie bei einer Schleuder: der Ball fliegt entgegen der Zugrichtung
  function shotOf(a) { const dx = a.sx - a.cx, dy = a.sy - a.cy, L = Math.hypot(dx, dy), pow = Math.min(1, L / 170); return pow < 0.05 ? null : { ang: Math.atan2(dy, dx), pow }; }
  function size() {
    if (!G.cv) return;
    const wrap = G.cv.closest('.mg'); const cw = Math.min(wrap ? wrap.clientWidth : 400, 600);
    const mh = Math.max(320, window.innerHeight - 200);
    const k = Math.max(0.45, Math.min(cw / W, mh / H)); G.k = k;
    const pw = Math.round(W * k * dpr()), ph = Math.round(H * k * dpr());
    if (G.cv.width !== pw || G.cv.height !== ph) { G.cv.width = pw; G.cv.height = ph; G.cv.style.width = Math.round(W * k) + 'px'; G.cv.style.height = Math.round(H * k) + 'px'; G.bgKey = ''; }
  }
  const myBall = () => (G.v && G.v.me >= 0 ? G.v.balls[G.v.me] : null);
  function canShoot() {
    const v = G.v, b = myBall(); if (!v || !b || v.phase !== 'play' || b.done) return false;
    if (G.anim[v.me] || (G.pend && Date.now() - G.pend < 3000)) return false;
    return b.b - (Date.now() - G.vAt) <= 0;
  }

  /* ---------- Darstellung ---------- */
  function minigolf(stage, v) {
    const fresh = stage.dataset.mode !== 'minigolf' || G.id !== room.id;
    G.v = v; G.vAt = Date.now();
    if (fresh) { G.id = room.id; G.anim = {}; G.parts = []; G.hole = -1; G.ovKey = ''; build(stage); }
    if (v.hole !== G.hole) { G.hole = v.hole; G.anim = {}; G.pend = 0; G.aim = null; G.lastPos = {}; if (v.phase === 'play') banner(); }
    const h = HOLES[v.hole], me = myBall();
    stage.querySelector('[data-mghud]').innerHTML = `<span>Bahn ${v.hole + 1}/${HOLES.length} · <b>${esc(h.name)}</b> · Par ${h.par}</span>
      <span>${me ? `Schlag ${me.s}` : '👀 Zuschauer'}</span><span class="cd" data-mgcd></span>`;
    stage.querySelector('[data-mgchips]').innerHTML = v.balls.map((b, i) => `<span class="${i === v.me ? 'me' : ''} ${b.off ? 'off' : ''} ${b.in ? 'in' : ''}" style="--c:${b.c}"><i></i>${esc(b.n)}${i === v.me ? ' (du)' : ''} · ${b.in ? '✓' : b.done ? '✗' : '⛳'} ${b.s} · Σ ${b.tot}</span>`).join('');
    stage.querySelector('[data-mgtip]').textContent = v.me < 0 ? 'Du schaust zu – die Bälle aller Spieler rollen live über die Bahn.'
      : v.phase !== 'play' ? '' : me.in ? 'Eingelocht! Warte, bis die anderen fertig sind.' : me.done ? 'Maximum erreicht (8 Schläge) – warte auf die anderen.'
      : 'Zieh vom Ball weg (wie eine Schleuder) und lass los. Je weiter du ziehst, desto fester der Schlag.';
    overlay(stage, v);
    const ag = stage.querySelector('[data-mgagain]');
    ag.innerHTML = v.phase === 'end' ? `<div style="text-align:center">${isHost() ? '<button class="btn" data-mgstart="1">Neue Runde</button>' : `<p class="note">${esc(nameOf(room.host))} kann eine neue Runde starten.</p>`}</div>` : '';
    size();
    loop();
  }
  function banner() {
    const fx = document.querySelector('[data-mgfx]'); if (!fx || !G.v) return; const h = HOLES[G.v.hole];
    fx.innerHTML = `<div class="mg-ban"><b>Bahn ${G.v.hole + 1}</b><small>${esc(h.name)} · Par ${h.par}</small></div>`;
  }
  function pop(txt, bad) {
    const fx = document.querySelector('[data-mgfx]'); if (!fx) return;
    const d = document.createElement('div'); d.className = 'mg-pop' + (bad ? ' bad' : ''); d.textContent = txt; fx.appendChild(d); setTimeout(() => d.remove(), 1900);
  }
  const rel = n => (n > 0 ? '+' + n : n === 0 ? '±0' : String(n));
  function overlay(stage, v) {
    const ov = stage.querySelector('[data-mgov]');
    const key = v.phase + v.hole + JSON.stringify(v.balls.map(b => [b.tot, b.card.length, b.off])) + (v.phase === 'score' && isHost() ? 'h' : '');
    if (key === G.ovKey) return; G.ovKey = key;
    if (v.phase === 'play') { ov.innerHTML = ''; return; }
    const parTo = n => HOLES.slice(0, n).reduce((a, h) => a + h.par, 0);
    const order = v.balls.map((b, i) => ({ ...b, i })).sort((a, b) => a.tot - b.tot);
    if (v.phase === 'score') {
      const h = HOLES[v.hole], pt = parTo(v.hole + 1);
      ov.innerHTML = `<div class="mg-card"><h3>Bahn ${v.hole + 1} geschafft</h3><table><tr><th>#</th><th>Name</th><th>Bahn</th><th>Gesamt</th><th>Par</th></tr>
        ${order.map((b, r) => { const s = b.card[v.hole]; const lb = M.label(s, h.par); return `<tr class="${b.i === v.me ? 'me' : ''}"><td>${r + 1}.</td><td class="n">${esc(b.n)}</td><td>${s}<span class="lb ${s > h.par ? 'o' : ''}">${s >= M.MAXS && !b.in ? 'Max' : lb}</span></td><td>${b.tot}</td><td class="${b.tot - pt < 0 ? 'u' : b.tot - pt > 0 ? 'o' : ''}">${rel(b.tot - pt)}</td></tr>`; }).join('')}</table>
        <p class="note" style="margin:10px 0 4px">Nächste Bahn: <b>${esc(HOLES[v.hole + 1].name)}</b> (Par ${HOLES[v.hole + 1].par}) in <span data-mgnx></span> s</p>
        ${isHost() ? '<button class="btn small" data-mgnext="1">Weiter ›</button>' : ''}</div>`;
    } else {
      const best = order.length ? order[0].tot : 0, win = order.filter(b => b.tot === best && !b.off);
      const pt = parTo(HOLES.length);
      ov.innerHTML = `<div class="mg-card"><h3>🏆 ${win.length ? win.map(b => esc(b.n)).join(' & ') : '–'} ${win.length > 1 ? 'gewinnen' : 'gewinnt'}!</h3>
        <p class="note" style="margin:0 0 8px">${best} Schläge (${rel(best - pt)} zum Par)</p>
        <table class="sc"><tr><th>Name</th>${HOLES.map((_, i) => `<th>${i + 1}</th>`).join('')}<th>Σ</th></tr>
        <tr><th>Par</th>${HOLES.map(h => `<th>${h.par}</th>`).join('')}<th>${pt}</th></tr>
        ${order.map(b => `<tr class="${b.i === v.me ? 'me' : ''}"><td class="n">${esc(b.n)}</td>${HOLES.map((h, i) => { const s = b.card[i]; return `<td class="${s < h.par ? 'u' : s > h.par ? 'o' : ''}">${s == null ? '–' : s}</td>`; }).join('')}<td><b>${b.tot}</b></td></tr>`).join('')}</table></div>`;
    }
  }

  /* ---------- Statischer Hintergrund (pro Bahn einmal gezeichnet) ---------- */
  const zonePath = (c, z) => { c.beginPath(); if (z.length === 3) c.arc(z[0], z[1], z[2], 0, Math.PI * 2); else c.rect(z[0], z[1], z[2], z[3]); };
  const polyPath = (c, P) => { c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function buildBg() {
    const v = G.v, h = HOLES[v.hole], key = v.hole + ':' + G.cv.width;
    if (G.bgKey === key) return; G.bgKey = key;
    const cv = G.bg || (G.bg = document.createElement('canvas')); cv.width = G.cv.width; cv.height = G.cv.height;
    const c = cv.getContext('2d'), s = G.k * dpr(), R = rng(v.hole * 977 + 13);
    c.setTransform(s, 0, 0, s, 0, 0);
    // Wiese drumherum
    const gr = c.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, 420); gr.addColorStop(0, '#2b6a37'); gr.addColorStop(1, '#173f20');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { c.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.10)' : 'rgba(160,255,140,.06)'; c.fillRect(R() * W, R() * H, 1.2, 2.4); }
    // Büsche und Blumen außerhalb der Bahn
    for (let n = 0, tries = 0; n < 12 && tries < 300; tries++) {
      const x = R() * W, y = R() * H, r = 9 + R() * 12;
      let ok = true; for (let a = 0; a < 8 && ok; a++) { const px = x + Math.cos(a * 0.785) * (r + 16), py = y + Math.sin(a * 0.785) * (r + 16); if (M.inPoly(h.poly, px, py)) ok = false; } if (!ok || M.inPoly(h.poly, x, y)) continue;
      n++;
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(x + 4, y + 5, r, 0, 7); c.fill();
      c.fillStyle = '#1e5a28'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      c.fillStyle = '#2d7a37'; for (let b = 0; b < 4; b++) { c.beginPath(); c.arc(x - r * 0.3 + R() * r * 0.5, y - r * 0.3 + R() * r * 0.4, r * 0.45, 0, 7); c.fill(); }
      if (R() < 0.5) { c.fillStyle = ['#ff7ad9', '#ffe27a', '#ffffff', '#ff6b6b'][Math.floor(R() * 4)]; for (let b = 0; b < 5; b++) { c.beginPath(); c.arc(x - r * 0.6 + R() * r * 1.2, y - r * 0.6 + R() * r * 1.2, 1.6, 0, 7); c.fill(); } }
    }
    // Schatten der Bahn, Holzbande
    c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 14 * s; c.shadowOffsetX = 5 * s; c.shadowOffsetY = 8 * s;
    c.lineJoin = 'round'; c.lineWidth = 20; c.strokeStyle = '#5a3820'; polyPath(c, h.poly); c.stroke(); c.restore();
    c.lineJoin = 'round'; c.lineWidth = 14; c.strokeStyle = '#9a6738'; polyPath(c, h.poly); c.stroke();
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,220,170,.35)'; c.save(); c.translate(-1.5, -1.5); polyPath(c, h.poly); c.stroke(); c.restore();
    // Kunstrasen mit Mähstreifen
    c.save(); polyPath(c, h.poly); c.clip();
    c.fillStyle = '#3d9c48'; c.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 48) { c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(0, y, W, 24); }
    for (let i = 0; i < 2600; i++) { c.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.05)'; c.fillRect(R() * W, R() * H, 1, 1); }
    // Schrägen: Farbverlauf in Gefällerichtung
    for (const sl of h.slopes) {
      const z = sl.z, L = Math.hypot(sl.ax, sl.ay) || 1, ux = sl.ax / L, uy = sl.ay / L, mx = z[0] + z[2] / 2, my = z[1] + z[3] / 2, e = Math.max(z[2], z[3]) / 2;
      const g = c.createLinearGradient(mx - ux * e, my - uy * e, mx + ux * e, my + uy * e); g.addColorStop(0, 'rgba(255,255,200,.14)'); g.addColorStop(1, 'rgba(0,30,0,.22)');
      c.fillStyle = g; zonePath(c, z); c.fill();
    }
    // Sand
    for (const z of h.sand) {
      c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 4 * s; c.fillStyle = '#e3c983'; zonePath(c, z); c.fill(); c.restore();
      c.save(); zonePath(c, z); c.clip(); for (let i = 0; i < 160; i++) { c.fillStyle = R() < 0.5 ? 'rgba(140,100,40,.35)' : 'rgba(255,250,220,.5)'; c.fillRect((z.length === 3 ? z[0] - z[2] : z[0]) + R() * (z.length === 3 ? z[2] * 2 : z[2]), (z.length === 3 ? z[1] - z[2] : z[1]) + R() * (z.length === 3 ? z[2] * 2 : z[3]), 1.2, 1.2); }
      c.lineWidth = 4; c.strokeStyle = 'rgba(150,110,50,.35)'; zonePath(c, z); c.stroke(); c.restore();
    }
    // Wasser (Grund)
    for (const z of h.water) { const g = c.createLinearGradient(0, z[1] - (z.length === 3 ? z[2] : 0), 0, z[1] + (z.length === 3 ? z[2] : z[3])); g.addColorStop(0, '#2f8fd6'); g.addColorStop(1, '#1b5f9e'); c.fillStyle = g; zonePath(c, z); c.fill(); c.save(); zonePath(c, z); c.clip(); c.lineWidth = 6; c.strokeStyle = 'rgba(0,30,70,.4)'; zonePath(c, z); c.stroke(); c.restore(); }
    if (h.bridge) { const [x, y, w, hh] = h.bridge; c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 6 * s; c.shadowOffsetY = 3 * s; c.fillStyle = '#a8763f'; c.fillRect(x, y, w, hh); c.restore();
      for (let yy = y; yy < y + hh; yy += 8) { c.fillStyle = (yy / 8) % 2 ? '#b98549' : '#a06b35'; c.fillRect(x, yy, w, 7); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, yy + 7, w, 1); } }
    c.lineWidth = 10; c.strokeStyle = 'rgba(0,0,0,.18)'; polyPath(c, h.poly); c.stroke();
    // Abschlag
    const [sx, sy] = h.start; c.fillStyle = 'rgba(20,70,30,.55)'; c.beginPath(); c.roundRect ? c.roundRect(sx - 18, sy - 12, 36, 24, 5) : c.rect(sx - 18, sy - 12, 36, 24); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(sx - 12, sy, 1.8, 0, 7); c.arc(sx + 12, sy, 1.8, 0, 7); c.fill();
    // Teleporter-Grund
    for (const tp of h.tele) for (const [p, col] of [[tp.a, '#7a3cff'], [tp.b, '#22c4ff']]) { const g = c.createRadialGradient(p[0], p[1], 2, p[0], p[1], 17); g.addColorStop(0, '#05030f'); g.addColorStop(0.7, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(p[0], p[1], 17, 0, 7); c.fill(); }
    c.restore();
    // Mauern
    for (const P of h.blocks) {
      c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 6 * s; c.shadowOffsetX = 3 * s; c.shadowOffsetY = 5 * s; c.fillStyle = '#7a4c2a'; polyPath(c, P); c.fill(); c.restore();
      const ys = P.map(p => p[1]), g = c.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys)); g.addColorStop(0, '#c08a52'); g.addColorStop(1, '#8a5a32');
      c.fillStyle = g; polyPath(c, P); c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#5a3820'; c.stroke();
      c.save(); polyPath(c, P); c.clip(); c.strokeStyle = 'rgba(70,40,20,.35)'; c.lineWidth = 1; for (let x = -H; x < W; x += 9) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + H, H); c.stroke(); } c.restore();
    }
    // Loch
    const [cx, cy] = h.cup;
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(cx, cy, CUP + 2, 0, 7); c.fill();
    const g = c.createRadialGradient(cx - 2, cy - 3, 1, cx, cy, CUP); g.addColorStop(0, '#000'); g.addColorStop(0.75, '#111'); g.addColorStop(1, '#3a3a3a');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, CUP, 0, 7); c.fill();
  }

  /* ---------- Zeichnen pro Bild ---------- */
  let raf = null;
  function loop() { if (raf) return; const go = () => { raf = null; if (!room || room.game !== 'minigolf' || !G.cv || !G.cv.isConnected) return; draw(); raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); }
  function ballPos(i, now) {
    const v = G.v, a = G.anim[i], b = v.balls[i];
    if (a) {
      const f = (now - a.t0) / 1000 * FPS, n = a.p.length / 2 - 1;
      if (f >= n) { endAnim(i, a); return a.o === 'in' ? null : a.o === 'stop' ? [a.p[n * 2], a.p[n * 2 + 1]] : [b.x, b.y]; }
      const k = Math.floor(f), u = f - k, k2 = Math.min(n, k + 1);
      if (a.j.includes(k2) && !a.tp?.[k2]) { (a.tp = a.tp || {})[k2] = 1; sfx.tele(); burst(a.p[k2 * 2], a.p[k2 * 2 + 1], ['#22c4ff', '#b07cff', '#fff'], 18, 1.6); }
      if (a.j.includes(k2)) return [a.p[k * 2], a.p[k * 2 + 1]];
      return [a.p[k * 2] + (a.p[k2 * 2] - a.p[k * 2]) * u, a.p[k * 2 + 1] + (a.p[k2 * 2 + 1] - a.p[k * 2 + 1]) * u];
    }
    if (b.in) return null;
    return [b.x, b.y];
  }
  function endAnim(i, a) {
    delete G.anim[i]; const v = G.v, n = a.p.length / 2 - 1, x = a.p[n * 2], y = a.p[n * 2 + 1], mine = i === v.me, h = HOLES[v.hole];
    if (a.o === 'in') { burst(x, y, ['#ffe27a', '#ff5a5f', '#3dd6ff', '#5dff8a', '#fff', '#ff7ad9'], mine ? 70 : 28, 3); if (mine) { sfx.cup(); pop(M.label(a.s, h.par) + (a.s === 1 ? ' 🎉' : ' ⛳')); if (navigator.vibrate) navigator.vibrate([40, 60, 40]); } }
    else if (a.o === 'water') { burst(x, y, ['#9fdcff', '#ffffff', '#3d9be0'], mine ? 40 : 16, 2.2); if (mine) { sfx.splash(); pop('Platsch! +1 Strafschlag', true); } }
    else if (a.o === 'out' && mine) pop('Aus! Zurück zum letzten Punkt', true);
    else if (mine && v.balls[i] && v.balls[i].done && !v.balls[i].in) pop('8 Schläge – Maximum', true);
  }
  function burst(x, y, cols, n, sp) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = (0.4 + Math.random()) * sp; G.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, col: cols[i % cols.length], r: 1 + Math.random() * 2 }); } }
  function draw() {
    const v = G.v, c = G.ctx; if (!v || !c) return;
    size(); buildBg();
    const h = HOLES[v.hole], s = G.k * dpr(), now = performance.now(), wall = Date.now();
    const t = (v.el + (wall - G.vAt)) / 1000; // Bahnzeit in Sekunden (wie auf dem Server)
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(G.bg, 0, 0);
    c.setTransform(s, 0, 0, s, 0, 0);
    // Wasser glitzert
    for (const z of h.water) { c.save(); zonePath(c, z); c.clip(); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1.5;
      const x0 = z[0] - (z.length === 3 ? z[2] : 0), y0 = z[1] - (z.length === 3 ? z[2] : 0), w = z.length === 3 ? z[2] * 2 : z[2], hh = z.length === 3 ? z[2] * 2 : z[3];
      for (let yy = y0 + 6; yy < y0 + hh; yy += 12) { c.beginPath(); for (let xx = x0; xx <= x0 + w; xx += 4) { const yy2 = yy + Math.sin(xx / 9 + t * 2 + yy) * 2; xx === x0 ? c.moveTo(xx, yy2) : c.lineTo(xx, yy2); } c.stroke(); } c.restore(); }
    // Schrägen: wandernde Pfeile
    for (const sl of h.slopes) { const z = sl.z, L = Math.hypot(sl.ax, sl.ay) || 1, ux = sl.ax / L, uy = sl.ay / L; c.save(); zonePath(c, z); c.clip(); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 2.5; c.lineCap = 'round';
      const off = (t * 18) % 40; for (let gx = z[0] - 40; gx < z[0] + z[2] + 40; gx += 40) for (let gy = z[1] - 40; gy < z[1] + z[3] + 40; gy += 40) { const px = gx + 20 + ux * off, py = gy + 20 + uy * off; c.beginPath(); c.moveTo(px - ux * 6 - uy * 6, py - uy * 6 + ux * 6); c.lineTo(px, py); c.lineTo(px - ux * 6 + uy * 6, py - uy * 6 - ux * 6); c.stroke(); } c.restore(); }
    // Teleporter
    for (const tp of h.tele) for (const [p, col, dir] of [[tp.a, '#c9a6ff', 1], [tp.b, '#9fe9ff', -1]]) { c.save(); c.translate(p[0], p[1]); c.rotate(t * 3 * dir); c.strokeStyle = col; c.lineWidth = 2; for (let k = 0; k < 3; k++) { c.rotate(2.094); c.beginPath(); c.arc(0, 0, 9 + k * 2, 0, 1.6); c.stroke(); } c.restore(); }
    // Pilze
    for (const b of h.bump) { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(b[0] + 3, b[1] + 4, b[2], 0, 7); c.fill();
      const g = c.createRadialGradient(b[0] - b[2] * 0.3, b[1] - b[2] * 0.3, 1, b[0], b[1], b[2]); g.addColorStop(0, '#ff9a9a'); g.addColorStop(1, '#c0262c'); c.fillStyle = g; c.beginPath(); c.arc(b[0], b[1], b[2], 0, 7); c.fill();
      c.lineWidth = 2.5; c.strokeStyle = '#fff'; c.beginPath(); c.arc(b[0], b[1], b[2] * 0.55, 0, 7); c.stroke(); }
    // Schieber
    for (const m of h.movers) { const [ox, oy] = M.moverAt(m, t), x = m.r[0] + ox, y = m.r[1] + oy; c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x + 3, y + 5, m.r[2], m.r[3]);
      c.fillStyle = '#f2be1a'; c.fillRect(x, y, m.r[2], m.r[3]); c.save(); c.beginPath(); c.rect(x, y, m.r[2], m.r[3]); c.clip(); c.fillStyle = '#222'; for (let xx = x - 20; xx < x + m.r[2] + 20; xx += 14) { c.beginPath(); c.moveTo(xx, y + m.r[3]); c.lineTo(xx + 7, y + m.r[3]); c.lineTo(xx + 7 + m.r[3], y); c.lineTo(xx + m.r[3], y); c.fill(); } c.restore();
      c.lineWidth = 1.2; c.strokeStyle = '#6b4a00'; c.strokeRect(x, y, m.r[2], m.r[3]); }
    // Fahne (vor den Bällen, damit eingelochte Bälle dahinter verschwinden)
    const [cx, cy] = h.cup, wv = Math.sin(t * 5) * 3;
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 22, cy - 10); c.stroke();
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.moveTo(cx + 22, cy - 10); c.lineTo(cx + 36, cy - 12 + wv * 0.5); c.lineTo(cx + 18, cy - 4); c.fill();
    // Bälle
    const order = v.balls.map((_, i) => i).filter(i => i !== v.me); if (v.me >= 0) order.push(v.me);
    const pos = {};
    for (const i of order) { const b = v.balls[i]; if (b.off && !G.anim[i]) continue; const p = ballPos(i, now); if (!p) continue; pos[i] = p; const mine = i === v.me;
      c.globalAlpha = mine ? 1 : 0.5;
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(p[0] + 2, p[1] + 3, BR, BR * 0.85, 0, 0, 7); c.fill();
      const g = c.createRadialGradient(p[0] - 2, p[1] - 2, 0.5, p[0], p[1], BR + 0.5); g.addColorStop(0, '#fff'); g.addColorStop(0.35, b.c); g.addColorStop(1, shade(b.c)); c.fillStyle = g; c.beginPath(); c.arc(p[0], p[1], BR + 0.5, 0, 7); c.fill();
      c.lineWidth = 1; c.strokeStyle = mine ? '#fff' : b.c; c.stroke();
      if (!mine || v.balls.length > 1) { c.font = '700 9px Figtree, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; const nm = b.n.length > 10 ? b.n.slice(0, 9) + '…' : b.n; c.strokeText(nm, p[0], p[1] - 10); c.fillStyle = mine ? '#ffe27a' : '#fff'; c.fillText(nm, p[0], p[1] - 10); }
      c.globalAlpha = 1; }
    // Flagge (Stange + Tuch)
    c.strokeStyle = '#eee'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx, cy - 36); c.stroke();
    c.fillStyle = '#e5484d'; c.beginPath(); c.moveTo(cx, cy - 36); c.quadraticCurveTo(cx + 9, cy - 36 + wv, cx + 18, cy - 31 + wv); c.lineTo(cx, cy - 25); c.fill();
    // Wo darf ich schlagen? Pulsierender Ring
    const me = v.me >= 0 ? pos[v.me] : null;
    if (me && canShoot() && !G.aim) { const r = 11 + Math.sin(now / 250) * 2.5; c.strokeStyle = 'rgba(255,226,122,.85)'; c.lineWidth = 2; c.beginPath(); c.arc(me[0], me[1], r, 0, 7); c.stroke(); }
    // Zielen
    if (me && G.aim) { const sh = shotOf(G.aim);
      if (sh) { const ux = Math.cos(sh.ang), uy = Math.sin(sh.ang), L = 30 + sh.pow * 150, col = `hsl(${120 - sh.pow * 120},90%,60%)`;
        c.setLineDash([2, 6]); c.lineCap = 'round'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.moveTo(me[0] + ux * 10, me[1] + uy * 10); c.lineTo(me[0] + ux * L, me[1] + uy * L); c.stroke(); c.setLineDash([]);
        const ex = me[0] + ux * L, ey = me[1] + uy * L; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(ex + ux * 8, ey + uy * 8); c.lineTo(ex - uy * 5, ey + ux * 5); c.lineTo(ex + uy * 5, ey - ux * 5); c.fill();
        // Schläger-Zug (Gummiband nach hinten) und Stärke-Ring
        c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(me[0], me[1]); c.lineTo(me[0] - ux * sh.pow * 60, me[1] - uy * sh.pow * 60); c.stroke();
        c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(me[0], me[1], 16, 0, 6.283); c.stroke();
        c.strokeStyle = col; c.beginPath(); c.arc(me[0], me[1], 16, -Math.PI / 2, -Math.PI / 2 + sh.pow * 6.283); c.stroke();
        c.font = '800 11px Figtree, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)'; const tx = Math.round(sh.pow * 100) + ' %'; c.strokeText(tx, me[0] - ux * 30, me[1] - uy * 30 + 4); c.fillStyle = col; c.fillText(tx, me[0] - ux * 30, me[1] - uy * 30 + 4);
      } }
    // Windmühlen (über den Bällen – die Flügel drehen sich darüber)
    for (const m of h.mills) { const a = M.millAng(m, t);
      for (const [dx, dy, col] of [[5, 8, 'rgba(0,0,0,.3)'], [0, 0, null]]) for (let b = 0; b < m.n; b++) { const ba = a + b * 2 * Math.PI / m.n, tx = m.x + Math.cos(ba) * m.len, ty = m.y + Math.sin(ba) * m.len;
        c.lineCap = 'round'; c.lineWidth = 7; c.strokeStyle = col || (b % 2 ? '#f4ede1' : '#c0392b'); c.beginPath(); c.moveTo(m.x + dx, m.y + dy); c.lineTo(tx + dx, ty + dy); c.stroke();
        if (!col) { c.lineWidth = 1; c.strokeStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.moveTo(m.x + Math.cos(ba) * 10, m.y + Math.sin(ba) * 10); c.lineTo(tx, ty); c.stroke(); } }
      const g = c.createRadialGradient(m.x - 2, m.y - 2, 1, m.x, m.y, 9); g.addColorStop(0, '#ffe9b0'); g.addColorStop(1, '#8a5a32'); c.fillStyle = g; c.beginPath(); c.arc(m.x, m.y, 9, 0, 7); c.fill(); }
    // Teilchen
    G.parts = G.parts.filter(p => (p.life -= 0.02) > 0);
    for (const p of G.parts) { p.x += p.vx; p.y += p.vy; p.vx *= 0.95; p.vy *= 0.95; c.globalAlpha = p.life; c.fillStyle = p.col; c.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); }
    c.globalAlpha = 1;
    // Uhr
    const cd = document.querySelector('[data-mgcd]'); if (cd) { const l = deadline && v.phase === 'play' ? Math.max(0, Math.ceil((deadline - wall) / 1000)) : null; const tx = l == null ? '' : `⏱ ${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}`; if (cd.textContent !== tx) { cd.textContent = tx; cd.classList.toggle('low', l != null && l <= 15); } }
    const nx = document.querySelector('[data-mgnx]'); if (nx && deadline) { const tx = String(Math.max(0, Math.ceil((deadline - wall) / 1000))); if (nx.textContent !== tx) nx.textContent = tx; }
  }
  function shade(hex) { const n = parseInt(hex.slice(1), 16); return `rgb(${((n >> 16) * 0.55) | 0},${(((n >> 8) & 255) * 0.55) | 0},${((n & 255) * 0.55) | 0})`; }

  /* ---------- Schläge vom Server ---------- */
  function cast(d) {
    if (!G.v || !room || room.game !== 'minigolf' || d.h !== G.v.hole) return;
    const old = G.anim[d.i]; if (old) endAnim(d.i, old);
    G.anim[d.i] = { p: d.p, j: d.j || [], o: d.o, s: d.s, t0: performance.now() };
    if (d.i === G.v.me) { G.pend = 0; const n = d.p.length; sfx.hit(n > 3 ? Math.min(1, Math.hypot(d.p[2] - d.p[0], d.p[3] - d.p[1]) / 20) : 0.2); }
    loop();
  }

  /* ---------- Lobby & Knöpfe ---------- */
  const lobby = () => `<div class="rt-lobby" style="margin-top:14px;padding:14px;border-radius:14px;background:var(--surface);border:1px solid var(--line);display:flex;flex-direction:column;gap:8px;align-items:center">
    <b>⛳ 9 Bahnen · alle spielen gleichzeitig</b><small class="note" style="text-align:center">Jeder hat seinen eigenen Ball, die anderen siehst du halb durchsichtig. 90 Sekunden pro Bahn, höchstens 8 Schläge. Wasser kostet einen Strafschlag. Wer am Ende die wenigsten Schläge hat, gewinnt.</small>
    ${isHost() && room.players.length < 2 ? '<button class="btn" data-mgstart="1">⛳ Allein spielen</button>' : ''}</div>`;
  document.addEventListener('click', e => {
    if (!room || room.game !== 'minigolf') return;
    const st = e.target.closest('[data-mgstart]'); if (st && isHost()) { send({ t: 'start', solo: 1 }); return; }
    const nx = e.target.closest('[data-mgnext]'); if (nx && isHost()) act({ type: 'next' });
  });
  window.addEventListener('resize', () => { if (G.cv) size(); });
  window.LobbyExtra = Object.assign(window.LobbyExtra || {}, { minigolf: lobby });
  const S2 = window.Spiele2 || (window.Spiele2 = { cast() {} });
  const oldCast = S2.cast.bind(S2);
  Object.assign(S2, { minigolf, cast(d) { if (d && d.g === 'golf') cast(d); else oldCast(d); } });
})();
