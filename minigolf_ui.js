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
  .mg-3d{border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.25);color:#fff;border-radius:99px;padding:3px 9px;font:800 12px var(--body);cursor:pointer;white-space:nowrap}.mg-3d:hover{background:rgba(255,255,255,.12)}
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
  const G = { id: null, v: null, vAt: 0, cv: null, ctx: null, k: 1, bg: null, bgKey: '', anim: {}, parts: [], aim: null, pend: 0, hole: -1, ovKey: '', lastPos: {}, p3: null, flat: null, deco: null, rails: null };
  const { W, H, BR, CUP, FPS, HOLES } = M;

  /* ---------- Töne (klein, mit WebAudio) ---------- */
  let AC = null;
  function tone(f, d, type = 'sine', vol = 0.15, slide = 0) {
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
      o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d); } catch {}
  }
  const sfx = { hit: p => tone(300 + p * 500, 0.08, 'triangle', 0.2), cup: () => { tone(520, 0.12, 'sine', 0.2); setTimeout(() => tone(780, 0.25, 'sine', 0.18), 110); }, splash: () => tone(240, 0.35, 'sawtooth', 0.06, -180), tele: () => tone(300, 0.3, 'sine', 0.12, 900) };


  /* ---------- Welten (Spieler-Idee v98): jede Bahn hat ihre eigene 3D-Welt ---------- */
  // g0/g1 = Boden drumherum (Mitte/Rand), sky = Himmel oben/unten, far = Hintergrund, deco = Dinge neben der Bahn,
  // rail = Bande (dunkel, hell, Glanz), wall = Mauern (oben, Seite, Kante), glow = Leuchtfarbe
  const THEMES = [
    { n: 'Sommerwiese', e: '🌳', g0: '#2f7a3c', g1: '#1b4a24', sky: ['#5fb4f5', '#d4efff'], far: 'hills', farC: '#3d8a48', deco: ['tree', 'tree', 'bush', 'flower'], rail: ['#5a3820', '#9a6738', 'rgba(255,220,170,.35)'], wall: ['#c08a52', '#8a5a32', '#5a3820'] },
    { n: 'Wüstenoase', e: '🌵', g0: '#e6c27c', g1: '#b98f4b', sky: ['#ff9f5a', '#ffe7c0'], far: 'dunes', farC: '#d6a05c', deco: ['cactus', 'cactus', 'rock', 'palm'], rail: ['#7a4e2a', '#c9965a', 'rgba(255,240,200,.4)'], wall: ['#e7b874', '#a87840', '#6a4a2a'] },
    { n: 'Tulpenfeld', e: '🌷', g0: '#3f9440', g1: '#245a22', sky: ['#78c4ff', '#eaf7ff'], far: 'mills', farC: '#2e6a33', deco: ['tulip', 'tulip', 'tulip', 'bush'], rail: ['#4a3a6a', '#f4ede1', 'rgba(255,255,255,.5)'], wall: ['#f4ede1', '#c0392b', '#7a1f16'] },
    { n: 'Dschungel', e: '🌴', g0: '#25703a', g1: '#0e3418', sky: ['#2fae9c', '#c6f5e2'], far: 'canopy', farC: '#155a2d', deco: ['palm', 'fern', 'palm', 'fern'], rail: ['#3a2a14', '#7a5a2a', 'rgba(200,255,170,.25)'], wall: ['#8a7a4a', '#5a4a2a', '#2a2010'] },
    { n: 'Weltraumstation', e: '🪐', g0: '#2a1f55', g1: '#0b0820', sky: ['#020108', '#1b1040'], far: 'space', farC: '#3a2a7a', deco: ['crystal', 'crystal', 'crystal', 'rock2'], rail: ['#1e1250', '#7a4cff', 'rgba(200,170,255,.7)'], wall: ['#a58cff', '#5a3cc0', '#2a1a6a'], glow: '#a07cff' },
    { n: 'Schneegipfel', e: '🏔️', g0: '#f2f7fb', g1: '#b5c7d6', sky: ['#7fbfff', '#eef7ff'], far: 'mountains', farC: '#8aa2b8', deco: ['pine', 'pine', 'pine', 'snowman'], rail: ['#4a5a6a', '#b4cde2', 'rgba(255,255,255,.7)'], wall: ['#e6f1fa', '#9ab4cc', '#5a6e82'] },
    { n: 'Neon-Arcade', e: '🕹️', g0: '#21143e', g1: '#0a0716', sky: ['#0d0420', '#ff3fa4'], far: 'synth', farC: '#ff3fa4', deco: ['neon', 'neon', 'neon', 'crystal'], rail: ['#2a0a3a', '#ff3fa4', 'rgba(255,190,235,.8)'], wall: ['#3ff0ff', '#127a9a', '#0a2a3a'], glow: '#ff3fa4' },
    { n: 'Tempelruinen', e: '🏛️', g0: '#a8925c', g1: '#6a5a34', sky: ['#ff8f5f', '#ffe1b0'], far: 'pyramids', farC: '#b0864a', deco: ['column', 'column', 'rock', 'palm'], rail: ['#5a5040', '#c4b48e', 'rgba(255,250,230,.45)'], wall: ['#e0d0a8', '#a09070', '#605440'] },
    { n: 'Vulkankrater', e: '🌋', g0: '#3c2822', g1: '#150b09', sky: ['#2a0606', '#ff6a2a'], far: 'volcano', farC: '#2a1612', deco: ['lavarock', 'lavarock', 'fire', 'rock'], rail: ['#1a1010', '#4f3933', 'rgba(255,120,40,.7)'], wall: ['#5e4841', '#3a2a26', '#1a1010'], glow: '#ff6a2a', lava: 1 },
  ];
  const theme = () => THEMES[(G.v ? G.v.hole : 0) % THEMES.length];
  // Böden aus dem Taler-Laden (Spieler-Idee v97) – gelten nur auf dem eigenen Gerät
  const FLOORS = { wueste: { t: '#d9b46a', s: 'rgba(255,255,255,.08)' }, eis: { t: '#a9dcf0', s: 'rgba(255,255,255,.2)', fx: 'eis' }, nacht: { t: '#141c34', s: 'rgba(80,200,255,.05)', fx: 'grid' },
    candy: { t: '#ffb0d6', s: 'rgba(255,255,255,.2)', fx: 'sprinkle' }, lava: { t: '#3a2826', s: 'rgba(0,0,0,.14)', fx: 'crack' }, all: { t: '#1c1444', s: 'rgba(255,255,255,.04)', fx: 'stars' } };
  let mode3d = true; try { mode3d = localStorage.getItem('fsg.mg3d') !== '0'; } catch {}

  /* ---------- Aufbau ---------- */
  function build(stage) {
    stage.dataset.mode = 'minigolf';
    stage.innerHTML = `<div class="mg"><div class="mg-hud" data-mghud></div>
      <div class="mg-cv"><canvas></canvas><div class="mg-ov" data-mgov></div><div data-mgfx></div></div>
      <div class="mg-chips" data-mgchips></div><p class="mg-tip" data-mgtip></p><div data-mgagain></div></div>`;
    G.cv = stage.querySelector('canvas'); G.ctx = G.cv.getContext('2d'); G.bgKey = ''; G.p3 = null;
    const box = G.cv;
    // Bildschirmpunkt → Bahn-Koordinaten (in 3D über die Kamera zurückgerechnet)
    const pt = e => { const r = box.getBoundingClientRect(), lx = (e.clientX - r.left) / r.width * W, ly = (e.clientY - r.top) / r.height * logH(); return mode3d && G.p3 ? unproj(lx, ly) : [lx, ly]; };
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
  function shotOf(a) { const dx = a.sx - a.cx, dy = a.sy - a.cy, L = Math.hypot(dx, dy), pow = Math.min(1, L / (mode3d ? 150 : 170)); return pow < 0.05 ? null : { ang: Math.atan2(dy, dx), pow }; }
  const logH = () => (mode3d && G.p3 ? G.p3.LH : H);
  function size() {
    if (!G.cv) return;
    if (mode3d && !G.p3) setup3D();
    const LH = logH();
    const wrap = G.cv.closest('.mg'); const cw = Math.min(wrap ? wrap.clientWidth : 400, 600);
    const mh = Math.max(320, window.innerHeight - 200);
    const k = Math.max(0.45, Math.min(cw / W, mh / LH)); const kChanged = Math.abs(k - G.k) > 1e-6; G.k = k;
    const pw = Math.round(W * k * dpr()), ph = Math.round(LH * k * dpr());
    if (G.cv.width !== pw || G.cv.height !== ph || kChanged) { G.cv.width = pw; G.cv.height = ph; G.cv.style.width = Math.round(W * k) + 'px'; G.cv.style.height = Math.round(LH * k) + 'px'; G.bgKey = ''; if (mode3d) rows3D(); }
  }
  const myBall = () => (G.v && G.v.me >= 0 ? G.v.balls[G.v.me] : null);
  function canShoot() {
    const v = G.v, b = myBall(); if (!v || !b || v.phase !== 'play' || b.done) return false;
    if (G.anim[v.me] || (G.pend && Date.now() - G.pend < 3000)) return false;
    return b.b - (Date.now() - G.vAt) <= 0;
  }

  /* ---------- 3D-Kamera: schräg von hinten über dem Abschlag ---------- */
  // Welt: x nach rechts, y zur Kamera hin (unten auf der Bahn), z nach oben. Ein echtes Lochkamera-Modell,
  // damit Mauern, Bäume und Bälle Höhe bekommen und der Boden perspektivisch kleiner wird.
  function setup3D() {
    const th = 0.92, Dc = 1050, sn = Math.sin(th), cs = Math.cos(th);
    const raw = (x, y, z) => { const X = x - W / 2, Y = H / 2 - y, dep = Y * cs - z * sn + Dc; return [X / dep, (Y * sn + z * cs) / dep, dep]; };
    const nl = raw(0, H, 0), nr = raw(W, H, 0), far = raw(0, 0, 0);
    const F = (W * 0.98) / (nr[0] - nl[0]), top = 92;
    const oy = top + F * far[1], yNear = oy - F * nl[1];
    G.p3 = { sn, cs, Dc, F, ox: W / 2, oy, yFar: top, yNear, LH: Math.ceil(yNear + 10), depN: nl[2] };
  }
  function proj(x, y, z) { const P = G.p3, X = x - W / 2, Y = H / 2 - y, dep = Y * P.cs - z * P.sn + P.Dc; return [P.ox + P.F * X / dep, P.oy - P.F * (Y * P.sn + z * P.cs) / dep, P.F / dep]; }
  function unproj(sx, sy) { const P = G.p3, cx = (sx - P.ox) / P.F, cy = (P.oy - sy) / P.F, Y = cy * P.Dc / (P.sn - cy * P.cs), dep = Y * P.cs + P.Dc; return [cx * dep + W / 2, H / 2 - Y]; }
  // Bodenstreifen: jede Bildschirmzeile zeigt genau eine Zeile der flachen Bahn (eine Tiefe) – vorab berechnet
  function rows3D() {
    const P = G.p3; if (!P) return; const L = G.k * dpr(), gs = Math.min(3, (P.F / P.depN) * L * 1.05); P.gs = gs;
    const y0 = Math.floor(P.yFar * L), y1 = Math.ceil(P.yNear * L), step = 2, R = [];
    for (let py = y0; py < y1; py += step) {
      const a = unproj(P.ox, py / L)[1], b = unproj(P.ox, (py + step) / L)[1], mid = unproj(P.ox, (py + step / 2) / L)[1];
      if (b < 0 || a > H) continue;
      const dep = (H / 2 - mid) * P.cs + P.Dc, hw = P.F * (W / 2) / dep;
      R.push([Math.max(0, a) * gs, Math.max(1, (Math.min(H, b) - Math.max(0, a)) * gs), (P.ox - hw) * L, 2 * hw * L, py, step]);
    }
    P.rows = R;
  }

  /* ---------- Darstellung ---------- */
  function minigolf(stage, v) {
    const fresh = stage.dataset.mode !== 'minigolf' || G.id !== room.id;
    G.v = v; G.vAt = Date.now();
    if (fresh) { G.id = room.id; G.anim = {}; G.parts = []; G.hole = -1; G.ovKey = ''; build(stage); }
    if (v.hole !== G.hole) { G.hole = v.hole; G.anim = {}; G.pend = 0; G.aim = null; G.lastPos = {}; G.deco = null; G.rails = null; if (v.phase === 'play') banner(); }
    const h = HOLES[v.hole], me = myBall(), T = theme();
    stage.querySelector('[data-mghud]').innerHTML = `<span>Bahn ${v.hole + 1}/${HOLES.length} · <b>${esc(h.name)}</b> · Par ${h.par}</span>
      <span>${me ? `Schlag ${me.s}` : '👀 Zuschauer'}</span><button class="mg-3d" data-mg3d title="Ansicht wechseln">${mode3d ? '🗺️ 2D' : '🧊 3D'}</button><span class="cd" data-mgcd></span>`;
    stage.querySelector('[data-mgchips]').innerHTML = v.balls.map((b, i) => `<span class="${i === v.me ? 'me' : ''} ${b.off ? 'off' : ''} ${b.in ? 'in' : ''}" style="--c:${b.c}"><i></i>${esc(b.n)}${i === v.me ? ' (du)' : ''} · ${b.in ? '✓' : b.done ? '✗' : '⛳'} ${b.s} · Σ ${b.tot}</span>`).join('');
    stage.querySelector('[data-mgtip]').textContent = v.me < 0 ? `Du schaust zu – die Bälle aller Spieler rollen live über die Bahn. Welt: ${T.e} ${T.n}`
      : v.phase !== 'play' ? '' : me.in ? 'Eingelocht! Warte, bis die anderen fertig sind.' : me.done ? 'Maximum erreicht (8 Schläge) – warte auf die anderen.'
      : 'Zieh vom Ball weg (wie eine Schleuder) und lass los. Je weiter du ziehst, desto fester der Schlag.';
    overlay(stage, v);
    const ag = stage.querySelector('[data-mgagain]');
    ag.innerHTML = v.phase === 'end' ? `<div style="text-align:center">${isHost() ? '<button class="btn" data-mgstart="1">Neue Runde</button>' : `<p class="note">${esc(nameOf(room.host))} kann eine neue Runde starten.</p>`}</div>` : '';
    size();
    loop();
  }
  function banner() {
    const fx = document.querySelector('[data-mgfx]'); if (!fx || !G.v) return; const h = HOLES[G.v.hole], T = theme();
    fx.innerHTML = `<div class="mg-ban"><b>Bahn ${G.v.hole + 1}</b><small>${T.e} ${esc(T.n)} · ${esc(h.name)} · Par ${h.par}</small></div>`;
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
      const h = HOLES[v.hole], pt = parTo(v.hole + 1), nT = THEMES[(v.hole + 1) % THEMES.length];
      ov.innerHTML = `<div class="mg-card"><h3>Bahn ${v.hole + 1} geschafft</h3><table><tr><th>#</th><th>Name</th><th>Bahn</th><th>Gesamt</th><th>Par</th></tr>
        ${order.map((b, r) => { const s = b.card[v.hole]; const lb = M.label(s, h.par); return `<tr class="${b.i === v.me ? 'me' : ''}"><td>${r + 1}.</td><td class="n">${esc(b.n)}</td><td>${s}<span class="lb ${s > h.par ? 'o' : ''}">${s >= M.MAXS && !b.in ? 'Max' : lb}</span></td><td>${b.tot}</td><td class="${b.tot - pt < 0 ? 'u' : b.tot - pt > 0 ? 'o' : ''}">${rel(b.tot - pt)}</td></tr>`; }).join('')}</table>
        <p class="note" style="margin:10px 0 4px">Nächste Bahn: <b>${esc(HOLES[v.hole + 1].name)}</b> (Par ${HOLES[v.hole + 1].par}) · ${nT.e} ${esc(nT.n)} in <span data-mgnx></span> s</p>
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

  /* ---------- Statischer Hintergrund (pro Bahn einmal gezeichnet; in 3D die flache Bahn als Bodentextur) ---------- */
  const zonePath = (c, z) => { c.beginPath(); if (z.length === 3) c.arc(z[0], z[1], z[2], 0, Math.PI * 2); else c.rect(z[0], z[1], z[2], z[3]); };
  const polyPath = (c, P) => { c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function buildBg() {
    const v = G.v, h = HOLES[v.hole], T = theme(), td = mode3d && G.p3;
    const s = td ? G.p3.gs : G.k * dpr(), key = [v.hole, G.cv.width, G.cv.height, td ? 1 : 0, v.fl || '', s.toFixed(3)].join(':');
    if (G.bgKey === key) return; G.bgKey = key;
    const cv = G.bg || (G.bg = document.createElement('canvas')); cv.width = td ? Math.ceil(W * s) : G.cv.width; cv.height = td ? Math.ceil(H * s) : G.cv.height;
    const c = cv.getContext('2d'), R = rng(v.hole * 977 + 13);
    c.setTransform(s, 0, 0, s, 0, 0);
    // Boden drumherum (je nach Welt)
    const gr = c.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, td ? 195 : 420); gr.addColorStop(0, T.g0); gr.addColorStop(1, T.g1); // 3D: Rand = Farbe drumherum (nahtlos)
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { c.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.06)'; c.fillRect(R() * W, R() * H, 1.2, 2.4); }
    if (T.lava) { c.save(); c.shadowColor = '#ff6a2a'; c.shadowBlur = 8 * s; c.strokeStyle = '#ff7a2a'; c.lineWidth = 2.2; for (let i = 0; i < 14; i++) { let x = R() * W, y = R() * H; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - 0.5) * 40; y += (R() - 0.5) * 40; c.lineTo(x, y); } c.stroke(); } c.restore(); }
    if (T.far === 'space' || T.far === 'synth') { for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,255,255,${0.2 + R() * 0.6})`; c.fillRect(R() * W, R() * H, 1.2, 1.2); } }
    if (T.far === 'synth') { c.strokeStyle = 'rgba(255,63,164,.25)'; c.lineWidth = 1; for (let x = 0; x <= W; x += 25) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y <= H; y += 25) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } }
    if (!td) { // 2D: flache Büsche in Weltfarben (in 3D stehen echte Bäume, Kakteen … daneben)
      for (let n = 0, tries = 0; n < 12 && tries < 300; tries++) {
        const x = R() * W, y = R() * H, r = 9 + R() * 12;
        let ok = true; for (let a = 0; a < 8 && ok; a++) { const px = x + Math.cos(a * 0.785) * (r + 16), py = y + Math.sin(a * 0.785) * (r + 16); if (M.inPoly(h.poly, px, py)) ok = false; } if (!ok || M.inPoly(h.poly, x, y)) continue;
        n++;
        c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(x + 4, y + 5, r, 0, 7); c.fill();
        c.fillStyle = shade(T.farC); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
        c.fillStyle = T.farC; for (let b = 0; b < 4; b++) { c.beginPath(); c.arc(x - r * 0.3 + R() * r * 0.5, y - r * 0.3 + R() * r * 0.4, r * 0.45, 0, 7); c.fill(); }
        if (R() < 0.5) { c.fillStyle = ['#ff7ad9', '#ffe27a', '#ffffff', '#ff6b6b'][Math.floor(R() * 4)]; for (let b = 0; b < 5; b++) { c.beginPath(); c.arc(x - r * 0.6 + R() * r * 1.2, y - r * 0.6 + R() * r * 1.2, 1.6, 0, 7); c.fill(); } }
      }
    }
    // Schatten der Bahn, Bande (2D: flach gezeichnet; 3D: nur der Schatten, die Bande steht als Körper)
    c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 14 * s; c.shadowOffsetX = 5 * s; c.shadowOffsetY = 8 * s;
    c.lineJoin = 'round'; c.lineWidth = td ? 16 : 20; c.strokeStyle = td ? 'rgba(0,0,0,.35)' : T.rail[0]; polyPath(c, h.poly); c.stroke(); c.restore();
    if (!td) { c.lineJoin = 'round'; c.lineWidth = 14; c.strokeStyle = T.rail[1]; polyPath(c, h.poly); c.stroke();
      c.lineWidth = 3; c.strokeStyle = T.rail[2]; c.save(); c.translate(-1.5, -1.5); polyPath(c, h.poly); c.stroke(); c.restore(); }
    // Belag mit Mähstreifen (oder gekaufter Boden)
    const FL = FLOORS[v.fl] || null;
    c.save(); polyPath(c, h.poly); c.clip();
    c.fillStyle = FL ? FL.t : '#3d9c48'; c.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 48) { c.fillStyle = FL ? FL.s : 'rgba(255,255,255,.05)'; c.fillRect(0, y, W, 24); }
    for (let i = 0; i < 2600; i++) { c.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.05)'; c.fillRect(R() * W, R() * H, 1, 1); }
    if (FL && FL.fx) floorFx(c, FL.fx, R, s);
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
    // Wasser (Grund) – in der Vulkanwelt ist es Lava
    for (const z of h.water) { const g = c.createLinearGradient(0, z[1] - (z.length === 3 ? z[2] : 0), 0, z[1] + (z.length === 3 ? z[2] : z[3])); g.addColorStop(0, T.lava ? '#ff8a2a' : '#2f8fd6'); g.addColorStop(1, T.lava ? '#c0300a' : '#1b5f9e'); c.fillStyle = g; zonePath(c, z); c.fill(); c.save(); zonePath(c, z); c.clip(); c.lineWidth = 6; c.strokeStyle = T.lava ? 'rgba(80,10,0,.45)' : 'rgba(0,30,70,.4)'; zonePath(c, z); c.stroke(); c.restore(); }
    if (h.bridge) { const [x, y, w, hh] = h.bridge; c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 6 * s; c.shadowOffsetY = 3 * s; c.fillStyle = '#a8763f'; c.fillRect(x, y, w, hh); c.restore();
      for (let yy = y; yy < y + hh; yy += 8) { c.fillStyle = (yy / 8) % 2 ? '#b98549' : '#a06b35'; c.fillRect(x, yy, w, 7); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, yy + 7, w, 1); } }
    c.lineWidth = 10; c.strokeStyle = 'rgba(0,0,0,.18)'; polyPath(c, h.poly); c.stroke();
    // Abschlag
    const [sx, sy] = h.start; c.fillStyle = 'rgba(20,70,30,.55)'; c.beginPath(); c.roundRect ? c.roundRect(sx - 18, sy - 12, 36, 24, 5) : c.rect(sx - 18, sy - 12, 36, 24); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(sx - 12, sy, 1.8, 0, 7); c.arc(sx + 12, sy, 1.8, 0, 7); c.fill();
    // Teleporter-Grund
    for (const tp of h.tele) for (const [p, col] of [[tp.a, '#7a3cff'], [tp.b, '#22c4ff']]) { const g = c.createRadialGradient(p[0], p[1], 2, p[0], p[1], 17); g.addColorStop(0, '#05030f'); g.addColorStop(0.7, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(p[0], p[1], 17, 0, 7); c.fill(); }
    c.restore();
    // Mauern (nur 2D – in 3D stehen sie als Körper auf der Bahn; hier nur ihr Schatten)
    for (const P of h.blocks) {
      if (td) { c.save(); c.fillStyle = 'rgba(0,0,0,.32)'; c.translate(5, 7); polyPath(c, P); c.fill(); c.restore(); continue; }
      c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 6 * s; c.shadowOffsetX = 3 * s; c.shadowOffsetY = 5 * s; c.fillStyle = T.wall[1]; polyPath(c, P); c.fill(); c.restore();
      const ys = P.map(p => p[1]), g = c.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys)); g.addColorStop(0, T.wall[0]); g.addColorStop(1, T.wall[1]);
      c.fillStyle = g; polyPath(c, P); c.fill(); c.lineWidth = 1.5; c.strokeStyle = T.wall[2]; c.stroke();
      c.save(); polyPath(c, P); c.clip(); c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 1; for (let x = -H; x < W; x += 9) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + H, H); c.stroke(); } c.restore();
    }
    // Loch
    const [cx, cy] = h.cup;
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(cx, cy, CUP + 2, 0, 7); c.fill();
    const g = c.createRadialGradient(cx - 2, cy - 3, 1, cx, cy, CUP); g.addColorStop(0, '#000'); g.addColorStop(0.75, '#111'); g.addColorStop(1, '#3a3a3a');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, CUP, 0, 7); c.fill();
  }
  function floorFx(c, fx, R, s) {
    if (fx === 'eis') { c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 0.8; for (let i = 0; i < 40; i++) { let x = R() * W, y = R() * H; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 3; k++) { x += (R() - 0.5) * 30; y += (R() - 0.5) * 30; c.lineTo(x, y); } c.stroke(); } }
    else if (fx === 'grid') { c.save(); c.shadowColor = '#22e3ff'; c.shadowBlur = 4 * s; c.strokeStyle = 'rgba(34,227,255,.35)'; c.lineWidth = 1; for (let x = 0; x <= W; x += 20) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y <= H; y += 20) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.restore(); }
    else if (fx === 'sprinkle') { const cols = ['#fff', '#7ad9ff', '#ffe27a', '#9dff8a', '#ff5a8a']; for (let i = 0; i < 500; i++) { c.save(); c.translate(R() * W, R() * H); c.rotate(R() * 3.14); c.fillStyle = cols[Math.floor(R() * cols.length)]; c.fillRect(-2, -0.6, 4, 1.2); c.restore(); } }
    else if (fx === 'crack') { c.save(); c.shadowColor = '#ff6a2a'; c.shadowBlur = 6 * s; c.strokeStyle = '#ff7a2a'; c.lineWidth = 1.4; for (let i = 0; i < 26; i++) { let x = R() * W, y = R() * H; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (R() - 0.5) * 34; y += (R() - 0.5) * 34; c.lineTo(x, y); } c.stroke(); } c.restore(); }
    else if (fx === 'stars') { for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; const r = R() < 0.1 ? 1.4 : 0.7; c.beginPath(); c.arc(R() * W, R() * H, r, 0, 7); c.fill(); } c.fillStyle = 'rgba(160,100,255,.12)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(R() * W, R() * H, 30 + R() * 50, 0, 7); c.fill(); } }
  }

  /* ---------- Bälle (Spieler-Idee v97: Bälle aus dem Taler-Laden) ---------- */
  function drawBall(c, x, y, r, b, mine, t) {
    const sk = b.sk || '';
    c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.save(); c.clip();
    const rad = (c0, c1, c2) => { const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.08, x, y, r); g.addColorStop(0, c0); g.addColorStop(0.45, c1); g.addColorStop(1, c2); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
    if (sk === 'gold') rad('#fffbe0', '#ffd23f', '#a36a00');
    else if (sk === 'eis') rad('#ffffff', '#bdf0ff', '#3a9ccc');
    else if (sk === 'feuer') { rad('#fff6a0', '#ff9a1f', '#b31800'); }
    else if (sk === 'galax') { rad('#a07cff', '#3a1a8a', '#0a0420'); c.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { const a = i * 2.4 + t * 0.6, d = r * (0.2 + (i % 3) * 0.25); c.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.12, r * 0.12); } }
    else if (sk === 'regen') { const cols = ['#ff4d4d', '#ffb347', '#ffe14d', '#4dff88', '#4dc3ff', '#b04dff']; for (let i = 0; i < 6; i++) { c.fillStyle = cols[i]; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, t * 2 + i * 1.047, t * 2 + (i + 1) * 1.047); c.fill(); } rad('rgba(255,255,255,.55)', 'rgba(255,255,255,0)', 'rgba(0,0,0,.25)'); }
    else if (sk === 'fussball') { rad('#ffffff', '#f2f2f2', '#9a9a9a'); c.fillStyle = '#111'; c.beginPath(); for (let i = 0; i < 5; i++) { const a = -1.57 + i * 1.2566; c.lineTo(x + Math.cos(a) * r * 0.38, y + Math.sin(a) * r * 0.38); } c.fill(); for (let i = 0; i < 5; i++) { const a = -1.57 + i * 1.2566 + 0.63; c.beginPath(); c.arc(x + Math.cos(a) * r * 1.02, y + Math.sin(a) * r * 1.02, r * 0.32, 0, 7); c.fill(); } }
    else if (sk === 'smiley') { rad('#fff7a0', '#ffd400', '#c08a00'); c.fillStyle = '#3a2a00'; c.beginPath(); c.arc(x - r * 0.33, y - r * 0.2, r * 0.13, 0, 7); c.arc(x + r * 0.33, y - r * 0.2, r * 0.13, 0, 7); c.fill(); c.strokeStyle = '#3a2a00'; c.lineWidth = r * 0.12; c.beginPath(); c.arc(x, y + r * 0.02, r * 0.5, 0.35, 2.8); c.stroke(); }
    else if (sk === 'disco') { rad('#ffffff', '#b8c0cc', '#4a5260'); c.strokeStyle = 'rgba(40,50,70,.55)'; c.lineWidth = Math.max(0.5, r * 0.07); for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(x - r, y + k * r * 0.3); c.lineTo(x + r, y + k * r * 0.3); c.stroke(); c.beginPath(); c.moveTo(x + k * r * 0.3, y - r); c.lineTo(x + k * r * 0.3, y + r); c.stroke(); } const f = (Math.sin(t * 6) + 1) / 2; c.fillStyle = `hsla(${(t * 120) % 360},100%,70%,${0.35 + f * 0.4})`; c.beginPath(); c.arc(x + r * 0.3, y - r * 0.3, r * 0.35, 0, 7); c.fill(); }
    else rad('#ffffff', b.c, shade(b.c));
    c.restore();
    if (sk === 'feuer' || sk === 'eis' || sk === 'galax') { c.shadowColor = sk === 'feuer' ? '#ff7a1f' : sk === 'eis' ? '#7ad9ff' : '#a07cff'; c.shadowBlur = r * 1.6; }
    c.lineWidth = Math.max(1, r * 0.17); c.strokeStyle = sk ? b.c : (mine ? '#fff' : b.c); c.stroke(); // farbiger Ring: so erkennt man auch Laden-Bälle
    c.restore();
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
    delete G.anim[i]; const v = G.v, n = a.p.length / 2 - 1, x = a.p[n * 2], y = a.p[n * 2 + 1], mine = i === v.me, h = HOLES[v.hole], T = theme();
    if (a.o === 'in') { burst(x, y, ['#ffe27a', '#ff5a5f', '#3dd6ff', '#5dff8a', '#fff', '#ff7ad9'], mine ? 70 : 28, 3); if (mine) { sfx.cup(); pop(M.label(a.s, h.par) + (a.s === 1 ? ' 🎉' : ' ⛳')); if (navigator.vibrate) navigator.vibrate([40, 60, 40]); } }
    else if (a.o === 'water') { burst(x, y, T.lava ? ['#ffb03a', '#ff5a1f', '#fff2a0'] : ['#9fdcff', '#ffffff', '#3d9be0'], mine ? 40 : 16, 2.2); if (mine) { sfx.splash(); pop(T.lava ? 'Zisch! Lava · +1 Strafschlag' : 'Platsch! +1 Strafschlag', true); } }
    else if (a.o === 'out' && mine) pop('Aus! Zurück zum letzten Punkt', true);
    else if (mine && v.balls[i] && v.balls[i].done && !v.balls[i].in) pop('8 Schläge – Maximum', true);
  }
  function burst(x, y, cols, n, sp) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = (0.4 + Math.random()) * sp; G.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, col: cols[i % cols.length], r: 1 + Math.random() * 2 }); } }
  const shotPreview = me => (me && G.aim ? shotOf(G.aim) : null);
  // Boden-Ebene: Wasser, Schrägen, Teleporter, Schatten, Zielhilfe, Teilchen (in 2D direkt, in 3D in die Bodentextur)
  function drawGround(c, h, t, now, td, pos) {
    const T = theme();
    for (const z of h.water) { c.save(); zonePath(c, z); c.clip(); c.strokeStyle = T.lava ? 'rgba(255,240,150,.35)' : 'rgba(255,255,255,.22)'; c.lineWidth = 1.5;
      const x0 = z[0] - (z.length === 3 ? z[2] : 0), y0 = z[1] - (z.length === 3 ? z[2] : 0), w = z.length === 3 ? z[2] * 2 : z[2], hh = z.length === 3 ? z[2] * 2 : z[3];
      for (let yy = y0 + 6; yy < y0 + hh; yy += 12) { c.beginPath(); for (let xx = x0; xx <= x0 + w; xx += 4) { const yy2 = yy + Math.sin(xx / 9 + t * 2 + yy) * 2; xx === x0 ? c.moveTo(xx, yy2) : c.lineTo(xx, yy2); } c.stroke(); } c.restore(); }
    for (const sl of h.slopes) { const z = sl.z, L = Math.hypot(sl.ax, sl.ay) || 1, ux = sl.ax / L, uy = sl.ay / L; c.save(); zonePath(c, z); c.clip(); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 2.5; c.lineCap = 'round';
      const off = (t * 18) % 40; for (let gx = z[0] - 40; gx < z[0] + z[2] + 40; gx += 40) for (let gy = z[1] - 40; gy < z[1] + z[3] + 40; gy += 40) { const px = gx + 20 + ux * off, py = gy + 20 + uy * off; c.beginPath(); c.moveTo(px - ux * 6 - uy * 6, py - uy * 6 + ux * 6); c.lineTo(px, py); c.lineTo(px - ux * 6 + uy * 6, py - uy * 6 - ux * 6); c.stroke(); } c.restore(); }
    for (const tp of h.tele) for (const [p, col, dir] of [[tp.a, '#c9a6ff', 1], [tp.b, '#9fe9ff', -1]]) { c.save(); c.translate(p[0], p[1]); c.rotate(t * 3 * dir); c.strokeStyle = col; c.lineWidth = 2; for (let k = 0; k < 3; k++) { c.rotate(2.094); c.beginPath(); c.arc(0, 0, 9 + k * 2, 0, 1.6); c.stroke(); } c.restore(); }
    if (td) { // Schatten der stehenden Dinge
      c.fillStyle = 'rgba(0,0,0,.3)';
      for (const b of h.bump) { c.beginPath(); c.ellipse(b[0] + 4, b[1] + 6, b[2], b[2] * 0.9, 0, 0, 7); c.fill(); }
      for (const m of h.movers) { const [ox, oy] = M.moverAt(m, t); c.fillRect(m.r[0] + ox + 4, m.r[1] + oy + 6, m.r[2], m.r[3]); }
      for (const m of h.mills) { const a = M.millAng(m, t); c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 7; c.lineCap = 'round'; for (let b = 0; b < m.n; b++) { const ba = a + b * 2 * Math.PI / m.n; c.beginPath(); c.moveTo(m.x + 5, m.y + 7); c.lineTo(m.x + Math.cos(ba) * m.len + 5, m.y + Math.sin(ba) * m.len + 7); c.stroke(); } c.beginPath(); c.arc(m.x + 5, m.y + 8, 11, 0, 7); c.fill(); }
      const [cx, cy] = h.cup; c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 26, cy + 30); c.stroke();
      for (const i in pos) { const p = pos[i]; c.globalAlpha = Number(i) === G.v.me ? 1 : 0.5; c.beginPath(); c.ellipse(p[0] + 3, p[1] + 4, BR, BR * 0.8, 0, 0, 7); c.fill(); } c.globalAlpha = 1;
    }
    // Wo darf ich schlagen? Pulsierender Ring · Zielen
    const me = G.v.me >= 0 ? pos[G.v.me] : null;
    if (me && canShoot() && !G.aim) { const r = 11 + Math.sin(now / 250) * 2.5; c.strokeStyle = 'rgba(255,226,122,.9)'; c.lineWidth = 2.2; c.beginPath(); c.arc(me[0], me[1], r, 0, 7); c.stroke(); }
    const sh = shotPreview(me);
    if (sh) { const ux = Math.cos(sh.ang), uy = Math.sin(sh.ang), L = 30 + sh.pow * 150, col = `hsl(${120 - sh.pow * 120},90%,60%)`;
      c.setLineDash([2, 6]); c.lineCap = 'round'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.moveTo(me[0] + ux * 10, me[1] + uy * 10); c.lineTo(me[0] + ux * L, me[1] + uy * L); c.stroke(); c.setLineDash([]);
      const ex = me[0] + ux * L, ey = me[1] + uy * L; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(ex + ux * 8, ey + uy * 8); c.lineTo(ex - uy * 5, ey + ux * 5); c.lineTo(ex + uy * 5, ey - ux * 5); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(me[0], me[1]); c.lineTo(me[0] - ux * sh.pow * 60, me[1] - uy * sh.pow * 60); c.stroke();
      c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(me[0], me[1], 16, 0, 6.283); c.stroke();
      c.strokeStyle = col; c.beginPath(); c.arc(me[0], me[1], 16, -Math.PI / 2, -Math.PI / 2 + sh.pow * 6.283); c.stroke(); }
    G.parts = G.parts.filter(p => (p.life -= 0.02) > 0);
    for (const p of G.parts) { p.x += p.vx; p.y += p.vy; p.vx *= 0.95; p.vy *= 0.95; c.globalAlpha = p.life; c.fillStyle = p.col; c.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); }
    c.globalAlpha = 1;
  }
  function powText(c, x, y, sh) { const col = `hsl(${120 - sh.pow * 120},90%,60%)`, tx = Math.round(sh.pow * 100) + ' %'; c.font = '800 11px Figtree, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)'; c.strokeText(tx, x, y); c.fillStyle = col; c.fillText(tx, x, y); }
  function nameTag(c, x, y, b, mine) { c.font = '700 9px Figtree, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; const nm = b.n.length > 10 ? b.n.slice(0, 9) + '…' : b.n; c.strokeText(nm, x, y); c.fillStyle = mine ? '#ffe27a' : '#fff'; c.fillText(nm, x, y); }
  function clock() {
    const v = G.v, wall = Date.now();
    const cd = document.querySelector('[data-mgcd]'); if (cd) { const l = deadline && v.phase === 'play' ? Math.max(0, Math.ceil((deadline - wall) / 1000)) : null; const tx = l == null ? '' : `⏱ ${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}`; if (cd.textContent !== tx) { cd.textContent = tx; cd.classList.toggle('low', l != null && l <= 15); } }
    const nx = document.querySelector('[data-mgnx]'); if (nx && deadline) { const tx = String(Math.max(0, Math.ceil((deadline - wall) / 1000))); if (nx.textContent !== tx) nx.textContent = tx; }
  }
  function ballsNow(now) {
    const v = G.v, pos = {}, order = v.balls.map((_, i) => i).filter(i => i !== v.me); if (v.me >= 0) order.push(v.me);
    for (const i of order) { const b = v.balls[i]; if (b.off && !G.anim[i]) continue; const p = ballPos(i, now); if (p) pos[i] = p; }
    return { pos, order };
  }
  function draw() {
    const v = G.v; if (!v || !G.ctx) return;
    size();
    if (mode3d && G.p3) draw3D(); else draw2D();
    clock();
  }
  function draw2D() {
    const v = G.v, c = G.ctx; buildBg();
    const h = HOLES[v.hole], s = G.k * dpr(), now = performance.now(), wall = Date.now();
    const t = (v.el + (wall - G.vAt)) / 1000; // Bahnzeit in Sekunden (wie auf dem Server)
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(G.bg, 0, 0);
    c.setTransform(s, 0, 0, s, 0, 0);
    const { pos, order } = ballsNow(now);
    drawGround(c, h, t, now, false, pos);
    for (const b of h.bump) { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(b[0] + 3, b[1] + 4, b[2], 0, 7); c.fill();
      const g = c.createRadialGradient(b[0] - b[2] * 0.3, b[1] - b[2] * 0.3, 1, b[0], b[1], b[2]); g.addColorStop(0, '#ff9a9a'); g.addColorStop(1, '#c0262c'); c.fillStyle = g; c.beginPath(); c.arc(b[0], b[1], b[2], 0, 7); c.fill();
      c.lineWidth = 2.5; c.strokeStyle = '#fff'; c.beginPath(); c.arc(b[0], b[1], b[2] * 0.55, 0, 7); c.stroke(); }
    for (const m of h.movers) { const [ox, oy] = M.moverAt(m, t), x = m.r[0] + ox, y = m.r[1] + oy; c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x + 3, y + 5, m.r[2], m.r[3]);
      c.fillStyle = '#f2be1a'; c.fillRect(x, y, m.r[2], m.r[3]); c.save(); c.beginPath(); c.rect(x, y, m.r[2], m.r[3]); c.clip(); c.fillStyle = '#222'; for (let xx = x - 20; xx < x + m.r[2] + 20; xx += 14) { c.beginPath(); c.moveTo(xx, y + m.r[3]); c.lineTo(xx + 7, y + m.r[3]); c.lineTo(xx + 7 + m.r[3], y); c.lineTo(xx + m.r[3], y); c.fill(); } c.restore();
      c.lineWidth = 1.2; c.strokeStyle = '#6b4a00'; c.strokeRect(x, y, m.r[2], m.r[3]); }
    const [cx, cy] = h.cup, wv = Math.sin(t * 5) * 3;
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 22, cy - 10); c.stroke();
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.moveTo(cx + 22, cy - 10); c.lineTo(cx + 36, cy - 12 + wv * 0.5); c.lineTo(cx + 18, cy - 4); c.fill();
    for (const i of order) { const p = pos[i]; if (!p) continue; const b = v.balls[i], mine = i === v.me;
      c.globalAlpha = mine ? 1 : 0.5;
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(p[0] + 2, p[1] + 3, BR, BR * 0.85, 0, 0, 7); c.fill();
      drawBall(c, p[0], p[1], BR + 0.5, b, mine, t);
      if (!mine || v.balls.length > 1) nameTag(c, p[0], p[1] - 10, b, mine);
      c.globalAlpha = 1; }
    c.strokeStyle = '#eee'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx, cy - 36); c.stroke();
    c.fillStyle = '#e5484d'; c.beginPath(); c.moveTo(cx, cy - 36); c.quadraticCurveTo(cx + 9, cy - 36 + wv, cx + 18, cy - 31 + wv); c.lineTo(cx, cy - 25); c.fill();
    const me = v.me >= 0 ? pos[v.me] : null, sh = shotPreview(me);
    if (sh) powText(c, me[0] - Math.cos(sh.ang) * 30, me[1] - Math.sin(sh.ang) * 30 + 4, sh);
    for (const m of h.mills) { const a = M.millAng(m, t);
      for (const [dx, dy, col] of [[5, 8, 'rgba(0,0,0,.3)'], [0, 0, null]]) for (let b = 0; b < m.n; b++) { const ba = a + b * 2 * Math.PI / m.n, tx = m.x + Math.cos(ba) * m.len, ty = m.y + Math.sin(ba) * m.len;
        c.lineCap = 'round'; c.lineWidth = 7; c.strokeStyle = col || (b % 2 ? '#f4ede1' : '#c0392b'); c.beginPath(); c.moveTo(m.x + dx, m.y + dy); c.lineTo(tx + dx, ty + dy); c.stroke();
        if (!col) { c.lineWidth = 1; c.strokeStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.moveTo(m.x + Math.cos(ba) * 10, m.y + Math.sin(ba) * 10); c.lineTo(tx, ty); c.stroke(); } }
      const g = c.createRadialGradient(m.x - 2, m.y - 2, 1, m.x, m.y, 9); g.addColorStop(0, '#ffe9b0'); g.addColorStop(1, '#8a5a32'); c.fillStyle = g; c.beginPath(); c.arc(m.x, m.y, 9, 0, 7); c.fill(); }
  }

  /* ---------- 3D-Welt ---------- */
  // Bande als Körper: jede Kante wird in kurze Stücke geteilt (für die richtige Reihenfolge beim Zeichnen)
  function railsOf(h) {
    if (G.rails) return G.rails;
    const P = h.poly, out = [], T = 9, N = P.length;
    const nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; let nx = -dy / L, ny = dx / L; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (M.inPoly(P, mx + nx * 3, my + ny * 3)) { nx = -nx; ny = -ny; } return [nx, ny]; };
    const ns = P.map((a, i) => nrm(a, P[(i + 1) % N]));
    for (let i = 0; i < N; i++) {
      const a = P[i], b = P[(i + 1) % N], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), [nx, ny] = ns[i], n = Math.max(1, Math.ceil(L / 24));
      for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 1) / n, p0 = [a[0] + dx * u0, a[1] + dy * u0], p1 = [a[0] + dx * u1, a[1] + dy * u1];
        const q = [p0, p1, [p1[0] + nx * T, p1[1] + ny * T], [p0[0] + nx * T, p0[1] + ny * T]]; out.push({ q, k: Math.min(...q.map(p => p[1])) }); }
      // Eckpfosten: schließt die Lücke an der Außenecke
      const pn = ns[(i + N - 1) % N], cx = a[0] + (nx + pn[0]) * T / 2, cy = a[1] + (ny + pn[1]) * T / 2, r = T / 2 + 0.5;
      out.push({ q: [[cx - r, cy - r], [cx + r, cy - r], [cx + r, cy + r], [cx - r, cy + r]], k: cy - r });
    }
    return (G.rails = out);
  }
  const path3 = (c, pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
  // Prisma: Grundfläche Q (Welt), von z0 bis z1. Seiten von hinten nach vorn, dann der Deckel.
  function prism(c, Q, z0, z1, top, side, edge) {
    const lo = Q.map(p => proj(p[0], p[1], z0)), hi = Q.map(p => proj(p[0], p[1], z1)), n = Q.length;
    const faces = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; faces.push({ i, j, k: (Q[i][1] + Q[j][1]) / 2, dx: Q[j][0] - Q[i][0] }); }
    faces.sort((a, b) => a.k - b.k);
    for (const f of faces) { path3(c, [lo[f.i], lo[f.j], hi[f.j], hi[f.i]]); c.fillStyle = side; c.fill(); const shadeX = Math.abs(f.dx) < 1 ? 0.18 : 0; if (shadeX) { c.fillStyle = `rgba(0,0,0,${shadeX})`; c.fill(); } }
    path3(c, hi); c.fillStyle = top; c.fill(); if (edge) { c.lineWidth = 0.8; c.strokeStyle = edge; c.stroke(); }
    return hi;
  }
  function decoOf(h) {
    if (G.deco) return G.deco;
    const T = theme(), R = rng(G.v.hole * 7919 + 3), out = [];
    for (let tries = 0; out.length < 26 && tries < 900; tries++) {
      const x = -70 + R() * (W + 140), y = -60 + R() * (H - 20), r = 14;
      let ok = !M.inPoly(h.poly, x, y); for (let a = 0; a < 8 && ok; a++) if (M.inPoly(h.poly, x + Math.cos(a * 0.785) * (r + 16), y + Math.sin(a * 0.785) * (r + 16))) ok = false;
      if (!ok || out.some(d => Math.hypot(d.x - x, d.y - y) < 26)) continue;
      const [sx] = proj(x, y, 0); if (sx < -20 || sx > W + 20) continue;
      out.push({ x, y, k: y, ty: T.deco[Math.floor(R() * T.deco.length)], v: R() });
    }
    return (G.deco = out);
  }
  // Dinge neben der Bahn: an der Fußstelle (sx, sy) mit Maßstab s (Bildpunkte je Bahn-Einheit)
  function prop(c, d, t) {
    const [x, y, s] = proj(d.x, d.y, 0), u = s, va = d.v;
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(4 * u, 2 * u, 12 * u, 4 * u, 0, 0, 7); c.fill();
    const blob = (bx, by, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(bx * u, by * u, r * u, 0, 7); c.fill(); };
    switch (d.ty) {
      case 'tree': { const hh = 30 + va * 16; c.fillStyle = '#6b4423'; c.fillRect(-2.5 * u, -hh * 0.55 * u, 5 * u, hh * 0.55 * u); blob(0, -hh * 0.7, 12 + va * 4, '#1f6b2a'); blob(-6, -hh * 0.6, 9, '#2a8a36'); blob(6, -hh * 0.78, 9, '#38a344'); blob(-2, -hh * 0.92, 7, '#46b852'); break; }
      case 'bush': blob(-5, -5, 7, '#1f6b2a'); blob(5, -6, 8, '#2a8a36'); blob(0, -10, 7, '#38a344'); if (va < 0.5) { c.fillStyle = '#ff7ad9'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc((-6 + i * 4) * u, (-8 - (i % 2) * 4) * u, 1.3 * u, 0, 7); c.fill(); } } break;
      case 'flower': for (let i = 0; i < 5; i++) { const fx = (-8 + i * 4) * u, fh = (6 + (i % 3) * 3) * u; c.strokeStyle = '#2a8a36'; c.lineWidth = 1 * u; c.beginPath(); c.moveTo(fx, 0); c.lineTo(fx, -fh); c.stroke(); c.fillStyle = ['#ff7ad9', '#ffe27a', '#fff', '#ff6b6b', '#b07cff'][(i + Math.floor(va * 5)) % 5]; c.beginPath(); c.arc(fx, -fh, 2 * u, 0, 7); c.fill(); } break;
      case 'tulip': for (let i = 0; i < 6; i++) { const fx = (-12 + i * 5) * u, fh = (8 + (i % 2) * 3) * u, col = ['#ff3b5c', '#ffd23f', '#ff7a1f', '#ff7ad9'][Math.floor(va * 4 + i / 3) % 4]; c.strokeStyle = '#2f8a2f'; c.lineWidth = 1.2 * u; c.beginPath(); c.moveTo(fx, 0); c.lineTo(fx, -fh); c.stroke(); c.fillStyle = col; c.beginPath(); c.moveTo(fx - 2.4 * u, -fh); c.lineTo(fx - 2.4 * u, -fh - 4 * u); c.lineTo(fx - 0.8 * u, -fh - 2.6 * u); c.lineTo(fx, -fh - 4.4 * u); c.lineTo(fx + 0.8 * u, -fh - 2.6 * u); c.lineTo(fx + 2.4 * u, -fh - 4 * u); c.lineTo(fx + 2.4 * u, -fh); c.closePath(); c.fill(); } break;
      case 'cactus': { const hh = 22 + va * 14; c.fillStyle = '#2f8f4a'; c.strokeStyle = '#1d5e30'; c.lineWidth = 1 * u; const col = (x0, y0, w, h2) => { c.beginPath(); c.roundRect ? c.roundRect(x0 * u, y0 * u, w * u, h2 * u, w * u / 2) : c.rect(x0 * u, y0 * u, w * u, h2 * u); c.fill(); c.stroke(); };
        col(-3.5, -hh, 7, hh); col(-11, -hh * 0.7, 5, hh * 0.35); col(-11, -hh * 0.42, 9, 4); col(6, -hh * 0.85, 5, hh * 0.4); col(2, -hh * 0.5, 9, 4); if (va > 0.6) blob(0, -hh, 2.5, '#ff7ad9'); break; }
      case 'rock': case 'rock2': { c.fillStyle = d.ty === 'rock2' ? '#4a3d7a' : '#8a8478'; c.beginPath(); c.moveTo(-10 * u, 0); c.lineTo(-8 * u, -8 * u); c.lineTo(-1 * u, -12 * u); c.lineTo(8 * u, -7 * u); c.lineTo(10 * u, 0); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(-8 * u, -8 * u); c.lineTo(-1 * u, -12 * u); c.lineTo(0, -5 * u); c.closePath(); c.fill(); break; }
      case 'palm': { const hh = 34 + va * 12, bend = (va - 0.5) * 14; c.strokeStyle = '#8a5a32'; c.lineWidth = 3.4 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(bend * 0.3 * u, -hh * 0.5 * u, bend * u, -hh * u); c.stroke();
        c.strokeStyle = '#2a9a3a'; c.lineWidth = 2.6 * u; const sw = Math.sin(t * 1.5 + va * 6) * 0.08; for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.55 + sw; c.beginPath(); c.moveTo(bend * u, -hh * u); c.quadraticCurveTo((bend + Math.cos(a) * 9) * u, (-hh + Math.sin(a) * 9 - 4) * u, (bend + Math.cos(a) * 16) * u, (-hh + Math.sin(a) * 10 + 6) * u); c.stroke(); } blob(bend - 1, -hh + 2, 2, '#6b4423'); blob(bend + 2, -hh + 3, 2, '#6b4423'); break; }
      case 'fern': { c.strokeStyle = '#2f9a3f'; c.lineWidth = 1.6 * u; for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.32; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(a) * 8 * u, (Math.sin(a) * 12 - 2) * u, Math.cos(a) * 15 * u, Math.sin(a) * 10 * u); c.stroke(); } break; }
      case 'crystal': { const col = va < 0.5 ? '#a07cff' : '#22e3ff', gl = 0.6 + Math.sin(t * 2 + va * 9) * 0.4; c.shadowColor = col; c.shadowBlur = 12 * u * gl; for (const [ox, hh, w] of [[-5, 18, 5], [3, 26, 6], [9, 14, 4]]) { c.fillStyle = col; c.beginPath(); c.moveTo((ox - w) * u, 0); c.lineTo(ox * u, -hh * u); c.lineTo((ox + w) * u, 0); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo((ox - w) * u, 0); c.lineTo(ox * u, -hh * u); c.lineTo(ox * u, 0); c.closePath(); c.fill(); } break; }
      case 'pine': { const hh = 30 + va * 18; c.fillStyle = '#6b4423'; c.fillRect(-2 * u, -6 * u, 4 * u, 6 * u); for (let i = 0; i < 3; i++) { const yb = -6 - i * hh * 0.26, w = 12 - i * 3; c.fillStyle = '#1d5a3a'; c.beginPath(); c.moveTo(-w * u, yb * u); c.lineTo(0, (yb - hh * 0.42) * u); c.lineTo(w * u, yb * u); c.closePath(); c.fill(); c.fillStyle = '#f4f9ff'; c.beginPath(); c.moveTo(-w * 0.45 * u, (yb - hh * 0.24) * u); c.lineTo(0, (yb - hh * 0.42) * u); c.lineTo(w * 0.45 * u, (yb - hh * 0.24) * u); c.closePath(); c.fill(); } break; }
      case 'snowman': blob(0, -6, 7, '#f4f9ff'); blob(0, -16, 5, '#ffffff'); c.fillStyle = '#ff7a1f'; c.fillRect(0, -17 * u, 4 * u, 1.4 * u); c.fillStyle = '#222'; c.fillRect(-1.8 * u, -18.5 * u, 1.2 * u, 1.2 * u); c.fillRect(0.8 * u, -18.5 * u, 1.2 * u, 1.2 * u); c.fillRect(-4 * u, -22 * u, 8 * u, 1.5 * u); c.fillRect(-2.6 * u, -27 * u, 5.2 * u, 5 * u); break;
      case 'neon': { const col = va < 0.5 ? '#ff3fa4' : '#22e3ff', hh = 24 + va * 16, f = 0.7 + Math.sin(t * 3 + va * 7) * 0.3; c.shadowColor = col; c.shadowBlur = 14 * u * f; c.strokeStyle = col; c.lineWidth = 2.2 * u; c.strokeRect(-4 * u, -hh * u, 8 * u, hh * u); c.beginPath(); c.arc(0, -hh * u - 6 * u, 5 * u, 0, 7); c.stroke(); break; }
      case 'column': { const hh = va < 0.35 ? 14 + va * 20 : 34 + va * 10; c.fillStyle = '#d8c8a0'; c.fillRect(-5 * u, -hh * u, 10 * u, hh * u); c.fillStyle = 'rgba(0,0,0,.16)'; for (let i = -3; i <= 3; i += 2) c.fillRect(i * u, -hh * u, 1 * u, hh * u); c.fillStyle = '#e8dcbc'; c.fillRect(-7 * u, -2 * u, 14 * u, 2 * u); if (va >= 0.35) c.fillRect(-7 * u, (-hh - 3) * u, 14 * u, 3 * u); break; }
      case 'lavarock': { c.fillStyle = '#2a1c18'; c.beginPath(); c.moveTo(-11 * u, 0); c.lineTo(-7 * u, -11 * u); c.lineTo(2 * u, -15 * u); c.lineTo(10 * u, -6 * u); c.lineTo(11 * u, 0); c.closePath(); c.fill(); const f = 0.6 + Math.sin(t * 2.5 + va * 8) * 0.4; c.shadowColor = '#ff6a2a'; c.shadowBlur = 8 * u * f; c.strokeStyle = `rgba(255,${110 + f * 60},40,${0.6 + f * 0.4})`; c.lineWidth = 1.2 * u; c.beginPath(); c.moveTo(-6 * u, -3 * u); c.lineTo(-1 * u, -9 * u); c.lineTo(4 * u, -4 * u); c.stroke(); break; }
      case 'fire': { const f = Math.sin(t * 9 + va * 5) * 0.15 + 1; c.fillStyle = '#3a2a24'; c.fillRect(-6 * u, -2 * u, 12 * u, 2 * u); c.shadowColor = '#ff7a1f'; c.shadowBlur = 14 * u; for (const [col, sc] of [['#ff4a1a', 1], ['#ffb03a', 0.65], ['#fff2a0', 0.32]]) { const hh = 16 * sc * f; c.fillStyle = col; c.beginPath(); c.moveTo(-6 * sc * u, -2 * u); c.quadraticCurveTo(-5 * sc * u, -hh * 0.6 * u, 0, -hh * u); c.quadraticCurveTo(5 * sc * u, -hh * 0.6 * u, 6 * sc * u, -2 * u); c.closePath(); c.fill(); } break; }
    }
    c.restore();
  }
  // Himmel und Hintergrund über dem hinteren Bahnende
  function backdrop(c, T, t) {
    const P = G.p3, LH = P.LH, top = P.yFar;
    c.fillStyle = T.g1; c.fillRect(0, 0, W, LH);
    const g = c.createLinearGradient(0, 0, 0, top); g.addColorStop(0, T.sky[0]); g.addColorStop(1, T.sky[1]); c.fillStyle = g; c.fillRect(0, 0, W, top - 6);
    const base = top - 6, R = rng(G.v.hole * 31 + 7);
    c.save();
    switch (T.far) {
      case 'hills': case 'mills': case 'canopy': {
        c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 3; i++) { const cx = ((R() * W + t * (4 + i * 2)) % (W + 80)) - 40, cy = 12 + R() * 26; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(cx + k * 9, cy + (k % 2) * -4, 8 + (k % 2) * 3, 0, 7); c.fill(); } }
        c.fillStyle = shade2(T.farC, 0.8); c.beginPath(); c.moveTo(0, base); for (let x = 0; x <= W; x += 10) c.lineTo(x, base - 18 - Math.sin(x / 47) * 9 - Math.sin(x / 19 + 2) * 4); c.lineTo(W, base); c.fill();
        c.fillStyle = T.farC; c.beginPath(); c.moveTo(0, base); for (let x = 0; x <= W; x += 10) c.lineTo(x, base - 8 - Math.sin(x / 33 + 1) * 6); c.lineTo(W, base); c.fill();
        if (T.far === 'mills') for (const mx of [60, 250, 340]) { const my = base - 16; c.fillStyle = '#5a4a6a'; c.beginPath(); c.moveTo(mx - 5, my + 10); c.lineTo(mx - 3, my - 10); c.lineTo(mx + 3, my - 10); c.lineTo(mx + 5, my + 10); c.fill(); c.strokeStyle = '#f4ede1'; c.lineWidth = 2; for (let k = 0; k < 4; k++) { const a = t * 0.8 + k * 1.571 + mx; c.beginPath(); c.moveTo(mx, my - 10); c.lineTo(mx + Math.cos(a) * 14, my - 10 + Math.sin(a) * 14); c.stroke(); } }
        if (T.far === 'canopy') { c.fillStyle = '#0e3a1c'; for (let x = -10; x < W + 20; x += 22) { c.beginPath(); c.arc(x, base - 6, 16 + Math.sin(x) * 4, 0, 7); c.fill(); } }
        break; }
      case 'dunes': { c.fillStyle = 'rgba(255,240,170,.9)'; c.beginPath(); c.arc(W * 0.78, 30, 16, 0, 7); c.fill(); c.fillStyle = shade2(T.farC, 0.85); c.beginPath(); c.moveTo(0, base); for (let x = 0; x <= W; x += 8) c.lineTo(x, base - 14 - Math.sin(x / 60) * 10); c.lineTo(W, base); c.fill(); c.fillStyle = T.farC; c.beginPath(); c.moveTo(0, base); for (let x = 0; x <= W; x += 8) c.lineTo(x, base - 5 - Math.sin(x / 41 + 2) * 5); c.lineTo(W, base); c.fill(); break; }
      case 'pyramids': { c.fillStyle = 'rgba(255,230,160,.9)'; c.beginPath(); c.arc(W * 0.2, 34, 14, 0, 7); c.fill(); for (const [px, ph] of [[110, 40], [180, 52], [300, 34]]) { c.fillStyle = shade2(T.farC, 0.9); c.beginPath(); c.moveTo(px - ph, base); c.lineTo(px, base - ph); c.lineTo(px + ph, base); c.fill(); c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.moveTo(px, base - ph); c.lineTo(px + ph, base); c.lineTo(px + ph * 0.3, base); c.fill(); } break; }
      case 'mountains': { for (const [k, col, hm] of [[0, shade2(T.farC, 1.05), 54], [1, T.farC, 38]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, base); let x = 0; const R2 = rng(99 + k * 5); while (x <= W) { const pk = 20 + R2() * hm; c.lineTo(x + 18, base - pk); x += 36; c.lineTo(x, base - 6 - R2() * 10); } c.lineTo(W, base); c.fill(); } c.fillStyle = '#fff'; const R3 = rng(99); let x = 0; while (x <= W) { const pk = 20 + R3() * 54; c.beginPath(); c.moveTo(x + 18, base - pk); c.lineTo(x + 18 - 7, base - pk + 10); c.lineTo(x + 18 + 7, base - pk + 10); c.fill(); x += 36; R3(); } break; }
      case 'space': { for (let i = 0; i < 70; i++) { const tw = 0.4 + Math.sin(t * 2 + i) * 0.3; c.fillStyle = `rgba(255,255,255,${tw})`; c.fillRect(R() * W, R() * (base - 4), 1.3, 1.3); } const gp = c.createRadialGradient(W * 0.75 - 6, 26, 2, W * 0.75, 32, 22); gp.addColorStop(0, '#ffcf8a'); gp.addColorStop(1, '#b0466a'); c.fillStyle = gp; c.beginPath(); c.arc(W * 0.75, 32, 20, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,220,180,.7)'; c.lineWidth = 2; c.beginPath(); c.ellipse(W * 0.75, 32, 32, 7, -0.3, 0, 7); c.stroke(); c.fillStyle = '#ddd'; c.beginPath(); c.arc(W * 0.2, 22, 6, 0, 7); c.fill(); break; }
      case 'synth': { const sx = W / 2, sy = base - 6; const gs = c.createLinearGradient(0, sy - 44, 0, sy); gs.addColorStop(0, '#ffe14d'); gs.addColorStop(1, '#ff3fa4'); c.fillStyle = gs; c.beginPath(); c.arc(sx, sy, 44, Math.PI, 0); c.fill(); c.fillStyle = T.sky[1]; for (let i = 0; i < 5; i++) c.fillRect(sx - 46, sy - 6 - i * 8 - ((t * 6) % 8), 92, 2 + i * 0.5); c.fillStyle = '#1a0a2a'; c.beginPath(); c.moveTo(0, base); for (let x = 0; x <= W; x += 20) c.lineTo(x, base - 6 - ((x * 7) % 13)); c.lineTo(W, base); c.fill(); break; }
      case 'volcano': { const vx = W * 0.62; c.fillStyle = '#1e100c'; c.beginPath(); c.moveTo(vx - 90, base); c.lineTo(vx - 18, base - 58); c.lineTo(vx + 18, base - 58); c.lineTo(vx + 90, base); c.fill(); c.shadowColor = '#ff6a2a'; c.shadowBlur = 14; c.fillStyle = '#ff6a2a'; c.beginPath(); c.ellipse(vx, base - 58, 18, 4, 0, 0, 7); c.fill(); c.strokeStyle = '#ff8a2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(vx - 6, base - 57); c.lineTo(vx - 14, base - 30); c.lineTo(vx - 9, base - 12); c.stroke(); c.shadowBlur = 0;
        for (let i = 0; i < 6; i++) { const ph = (t * 0.25 + i / 6) % 1; c.fillStyle = `rgba(70,50,50,${0.5 * (1 - ph)})`; c.beginPath(); c.arc(vx + Math.sin(i * 3 + t) * 8 + ph * 20, base - 62 - ph * 60, 8 + ph * 18, 0, 7); c.fill(); }
        for (let i = 0; i < 8; i++) { const ph = (t * 0.7 + i / 8) % 1; c.fillStyle = `rgba(255,${140 + i * 10},40,${1 - ph})`; c.fillRect(vx - 10 + i * 3 + Math.sin(i * 7) * ph * 30, base - 60 - Math.sin(ph * Math.PI) * 40, 2.2, 2.2); }
        c.fillStyle = '#2a1612'; c.beginPath(); c.moveTo(0, base); for (let x = 0; x <= W; x += 14) c.lineTo(x, base - 6 - ((x * 13) % 9)); c.lineTo(W, base); c.fill(); break; }
    }
    c.restore();
    const fade = c.createLinearGradient(0, base - 2, 0, top + 2); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, T.g1); c.fillStyle = fade; c.fillRect(0, base - 2, W, top - base + 4);
  }
  function draw3D() {
    const v = G.v, c = G.ctx, P = G.p3; if (!P.rows) rows3D();
    buildBg();
    const h = HOLES[v.hole], T = theme(), now = performance.now(), wall = Date.now(), d = dpr(), L = G.k * d;
    const t = (v.el + (wall - G.vAt)) / 1000;
    const { pos, order } = ballsNow(now);
    // 1) flache Bahn mit allem, was auf dem Boden passiert
    const FC = G.flat || (G.flat = document.createElement('canvas')); if (FC.width !== G.bg.width || FC.height !== G.bg.height) { FC.width = G.bg.width; FC.height = G.bg.height; }
    const f = FC.getContext('2d'); f.setTransform(1, 0, 0, 1, 0, 0); f.drawImage(G.bg, 0, 0); f.setTransform(P.gs, 0, 0, P.gs, 0, 0);
    drawGround(f, h, t, now, true, pos);
    // 2) Himmel, dann der Boden Zeile für Zeile in Perspektive
    c.setTransform(L, 0, 0, L, 0, 0); backdrop(c, T, t);
    c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true;
    const fh = FC.height;
    for (const r of P.rows) { const sy = Math.min(Math.max(0, r[0]), fh - r[1]); c.drawImage(FC, 0, sy, FC.width, r[1], r[2], r[4], r[3], r[5] + 0.6); }
    // 3) alles, was steht – von hinten nach vorn
    c.setTransform(L, 0, 0, L, 0, 0);
    const items = [];
    for (const r of railsOf(h)) items.push({ k: r.k, f: () => prism(c, r.q, 0, 11, T.rail[1], T.rail[0], T.rail[2]) });
    for (const Q of h.blocks) items.push({ k: Q.reduce((a, p) => a + p[1], 0) / Q.length, f: () => { const hi = prism(c, Q, 0, 16, T.wall[0], T.wall[1], T.wall[2]); if (T.glow) { c.save(); c.shadowColor = T.glow; c.shadowBlur = 10; path3(c, hi); c.strokeStyle = T.glow; c.lineWidth = 1.2; c.stroke(); c.restore(); } } });
    for (const m of h.movers) { const [ox, oy] = M.moverAt(m, t), x = m.r[0] + ox, y = m.r[1] + oy, Q = [[x, y], [x + m.r[2], y], [x + m.r[2], y + m.r[3]], [x, y + m.r[3]]];
      items.push({ k: y + m.r[3] / 2, f: () => { const hi = prism(c, Q, 0, 10, '#f2be1a', '#b88a0a', '#6b4a00'); c.save(); path3(c, hi); c.clip(); c.strokeStyle = '#222'; c.lineWidth = 3; const a = hi[0], b = hi[1]; for (let k = 0; k < 8; k++) { const u = k / 8; c.beginPath(); c.moveTo(a[0] + (b[0] - a[0]) * u, a[1] - 8); c.lineTo(a[0] + (b[0] - a[0]) * u + 8, a[1] + 14); c.stroke(); } c.restore(); } }); }
    for (const b of h.bump) items.push({ k: b[1], f: () => { const [x0, y0, s0] = proj(b[0], b[1], 0), [x1, y1, s1] = proj(b[0], b[1], 8); c.fillStyle = '#f4ede1'; c.fillRect(x0 - b[2] * 0.45 * s0, y1, b[2] * 0.9 * s0, y0 - y1);
      const rx = b[2] * s1, ry = rx * 0.62; const g = c.createRadialGradient(x1 - rx * 0.3, y1 - ry * 0.6, 1, x1, y1, rx); g.addColorStop(0, '#ff9a9a'); g.addColorStop(1, '#b0161c'); c.fillStyle = g; c.beginPath(); c.ellipse(x1, y1 - ry * 0.35, rx, ry * 1.25, 0, Math.PI, 0); c.ellipse(x1, y1 - ry * 0.35, rx, ry * 0.55, 0, 0, Math.PI); c.fill();
      c.fillStyle = '#fff'; for (const [dx, dy] of [[-0.4, -0.7], [0.3, -0.9], [0.05, -0.35]]) { c.beginPath(); c.ellipse(x1 + dx * rx, y1 + dy * ry, rx * 0.16, ry * 0.2, 0, 0, 7); c.fill(); } } });
    for (const m of h.mills) { const a = M.millAng(m, t);
      for (let b = 0; b < m.n; b++) { const ba = a + b * 2 * Math.PI / m.n, ux = Math.cos(ba), uy = Math.sin(ba), px = -uy * 3.5, py = ux * 3.5, tx = m.x + ux * m.len, ty = m.y + uy * m.len, Q = [[m.x + px, m.y + py], [tx + px, ty + py], [tx - px, ty - py], [m.x - px, m.y - py]];
        items.push({ k: m.y + uy * m.len * 0.5, f: () => prism(c, Q, 2, 9, b % 2 ? '#f4ede1' : '#e0443a', b % 2 ? '#b8b0a0' : '#8a2018', 'rgba(0,0,0,.35)') }); }
      items.push({ k: m.y + 0.5, f: () => { const ring = []; for (let i = 0; i < 12; i++) ring.push([m.x + Math.cos(i * 0.5236) * 9, m.y + Math.sin(i * 0.5236) * 9]); const hi = prism(c, ring, 0, 20, '#c08a52', '#9a6738', null); const [tx2, ty2] = proj(m.x, m.y, 36); let lo2 = hi[0], hi2 = hi[0]; for (const p of hi) { if (p[0] < lo2[0]) lo2 = p; if (p[0] > hi2[0]) hi2 = p; } c.fillStyle = '#7a2a1a'; c.beginPath(); c.moveTo(tx2, ty2); c.lineTo(lo2[0] - 3, lo2[1]); c.lineTo(hi2[0] + 3, hi2[1]); c.closePath(); c.fill(); c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.moveTo(tx2, ty2); c.lineTo((lo2[0] + hi2[0]) / 2, (lo2[1] + hi2[1]) / 2 + 2); c.lineTo(hi2[0] + 3, hi2[1]); c.closePath(); c.fill(); } }); }
    const [cx, cy] = h.cup;
    items.push({ k: cy, f: () => { const [x0, y0] = proj(cx, cy, 0), [x1, y1, s1] = proj(cx, cy, 44), wv = Math.sin(t * 5) * 3 * s1; c.strokeStyle = '#eee'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      c.fillStyle = '#e5484d'; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(x1 + 10 * s1, y1 + wv, x1 + 20 * s1, y1 + 5 * s1 + wv); c.lineTo(x1, y1 + 12 * s1); c.fill(); } });
    for (const dd of decoOf(h)) items.push({ k: dd.k, f: () => prop(c, dd, t) });
    for (const i of order) { const p = pos[i]; if (!p) continue; const b = v.balls[i], mine = i === v.me;
      items.push({ k: p[1], f: () => { const [x, y, s] = proj(p[0], p[1], BR); c.globalAlpha = mine ? 1 : 0.55; drawBall(c, x, y, (BR + 0.5) * s, b, mine, t); c.globalAlpha = 1; } }); }
    items.sort((a, b) => a.k - b.k);
    for (const it of items) it.f();
    // Namen und Stärke-Anzeige obenauf
    for (const i of order) { const p = pos[i]; if (!p) continue; const b = v.balls[i], mine = i === v.me; if (mine && v.balls.length < 2) continue; const [x, y] = proj(p[0], p[1], BR * 2 + 7); nameTag(c, x, y, b, mine); }
    const me = v.me >= 0 ? pos[v.me] : null, sh = shotPreview(me);
    if (sh) { const [x, y] = proj(me[0] - Math.cos(sh.ang) * 30, me[1] - Math.sin(sh.ang) * 30, 14); powText(c, x, y, sh); }
  }
  function shade(hex) { const n = parseInt(hex.slice(1), 16); return `rgb(${((n >> 16) * 0.55) | 0},${(((n >> 8) & 255) * 0.55) | 0},${((n & 255) * 0.55) | 0})`; }
  function shade2(hex, k) { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }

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
    <b>⛳ 9 Bahnen in 9 Welten · alle spielen gleichzeitig</b><small class="note" style="text-align:center">In 3D von der Sommerwiese über Wüste, Dschungel und Weltraumstation bis in den Vulkankrater. Jeder hat seinen eigenen Ball, die anderen siehst du halb durchsichtig. 90 Sekunden pro Bahn, höchstens 8 Schläge. Wasser (und Lava) kostet einen Strafschlag. Bälle und Böden gibt es im Taler-Laden des Hubs.</small>
    ${isHost() && room.players.length < 2 ? '<button class="btn" data-mgstart="1">⛳ Allein spielen</button>' : ''}</div>`;
  document.addEventListener('click', e => {
    if (!room || room.game !== 'minigolf') return;
    const st = e.target.closest('[data-mgstart]'); if (st && isHost()) { send({ t: 'start', solo: 1 }); return; }
    const nx = e.target.closest('[data-mgnext]'); if (nx && isHost()) { act({ type: 'next' }); return; }
    const m3 = e.target.closest('[data-mg3d]'); if (m3) { mode3d = !mode3d; try { localStorage.setItem('fsg.mg3d', mode3d ? '1' : '0'); } catch {} G.p3 = null; G.bgKey = ''; G.aim = null; m3.textContent = mode3d ? '🗺️ 2D' : '🧊 3D'; size(); }
  });
  window.addEventListener('resize', () => { if (G.cv) size(); });
  window.LobbyExtra = Object.assign(window.LobbyExtra || {}, { minigolf: lobby });
  const S2 = window.Spiele2 || (window.Spiele2 = { cast() {} });
  const oldCast = S2.cast.bind(S2);
  Object.assign(S2, { minigolf, cast(d) { if (d && d.g === 'golf') cast(d); else oldCast(d); } });
})();
