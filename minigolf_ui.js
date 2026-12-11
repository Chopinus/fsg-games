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
  .mg{max-width:900px}
  .mg-cv{width:100%;background:#0b1a10}
  .mg-cv canvas{width:100%;height:100%;touch-action:none}
  .mg-load{position:absolute;inset:0;display:grid;place-items:center;color:#fff;font:800 16px var(--body)}
  .mg-cam{position:absolute;right:10px;top:10px;display:flex;flex-direction:column;gap:6px;z-index:2}
  .mg-cam button{width:42px;height:42px;border-radius:14px;border:1px solid rgba(255,255,255,.25);background:rgba(10,16,12,.6);color:#fff;font-size:18px;cursor:pointer;backdrop-filter:blur(6px)}
  .mg.mg-full{position:fixed;inset:0;z-index:9999;max-width:none;width:100vw;height:100dvh;margin:0;padding:6px;gap:6px;background:#0b1a10;box-sizing:border-box}
  html.mg-noscroll,html.mg-noscroll body{overflow:hidden;overscroll-behavior:none;touch-action:none;position:fixed;width:100%;height:100%}
  .mg.mg-full{touch-action:none;overscroll-behavior:none}
  .mg.mg-full .mg-tip{display:none} .mg.mg-full .mg-cv{border-radius:12px}
  .mg-cam button[data-mgfull]{font-size:20px}
  .mg-watch{position:absolute;left:10px;top:10px;z-index:2;max-width:calc(100% - 80px);padding:7px 12px;border-radius:12px;background:rgba(10,16,12,.65);border:1px solid rgba(255,255,255,.2);color:#fff;font-size:13px;font-weight:700;backdrop-filter:blur(6px)}
  .mg-watch[hidden]{display:none} .mg-watch b{color:#ffe27a}
  .mg-chips span[data-mgw]{cursor:pointer} .mg-chips span.watch{border-color:#ffe27a;box-shadow:0 0 0 2px rgba(255,226,122,.45)}
  .mg-fly{position:absolute;left:12px;right:12px;bottom:12px;display:flex;justify-content:space-between;align-items:flex-end;pointer-events:none;z-index:2}
  .mg-fly[hidden]{display:none}
  .mg-fly .joy{pointer-events:auto;width:110px;height:110px;border-radius:50%;background:rgba(10,16,12,.45);border:2px solid rgba(255,255,255,.35);position:relative;touch-action:none;backdrop-filter:blur(4px)}
  .mg-fly .joy i{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,226,122,.9);box-shadow:0 4px 12px rgba(0,0,0,.4)}
  .mg-fly .ud{pointer-events:auto;display:flex;flex-direction:column;gap:8px}
  .mg-fly .ud button{width:52px;height:52px;border-radius:16px;border:1px solid rgba(255,255,255,.3);background:rgba(10,16,12,.55);font-size:22px;touch-action:none;cursor:pointer}
  .mg-cam button.on{background:rgba(255,226,122,.85);color:#2a1a00}
  .mg-pw{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);width:min(60%,280px);height:14px;border-radius:99px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.3);overflow:hidden;display:none;pointer-events:none}
  .mg-pw i{display:block;height:100%;background:linear-gradient(90deg,#5dff8a,#ffd23f,#ff5a5f)}
  .mg-pw b{position:absolute;inset:0;display:grid;place-items:center;font:800 10px var(--body);color:#fff;text-shadow:0 1px 2px #000}
  .mg-areas{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;width:100%}
  .mg-areas button{position:relative;border:2px solid transparent;border-radius:16px;padding:12px 10px;color:#fff;cursor:pointer;text-align:left;font:800 15px var(--body);box-shadow:0 6px 16px rgba(0,0,0,.35);overflow:hidden}
  .mg-areas button span{font-size:30px;display:block;margin-bottom:2px}
  .mg-areas button small{display:block;font-weight:600;font-size:11.5px;opacity:.9;line-height:1.3;margin-top:3px}
  .mg-areas button.on{border-color:#ffe27a;box-shadow:0 0 0 3px rgba(255,226,122,.35),0 6px 16px rgba(0,0,0,.35)}
  .mg-build .its button .nm{font-size:11px} @media (max-width:560px){.mg-build .its button .nm{display:none}}
  .mg-build{position:absolute;left:8px;right:60px;top:8px;z-index:3;background:rgba(14,10,26,.88);border:1px solid rgba(255,255,255,.18);border-radius:16px;padding:10px;color:#fff;backdrop-filter:blur(8px)}
  .mg-build b{display:block;font-size:14px;margin-bottom:6px} .mg-build .its{display:flex;gap:6px;flex-wrap:wrap}
  .mg-build .its button,.mg-build .ctl button{border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;border-radius:12px;padding:8px 10px;font:800 13px var(--body);cursor:pointer}
  .mg-build .its button.on{background:linear-gradient(135deg,#ff5fa2,#7a4dff);border-color:transparent}
  .mg-build small{display:block;opacity:.8;margin-top:6px;font-size:12px} .mg-build .ctl{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}
  .mg-build .ctl .ok{background:#27c46a;border-color:transparent}
  .mg-modes{display:flex;gap:8px;width:100%} .mg-modes button{flex:1;border:2px solid transparent;border-radius:14px;padding:10px;font:800 14px var(--body);color:#fff;background:rgba(255,255,255,.08);cursor:pointer}
  .mg-modes button.on{border-color:#ffe27a;background:rgba(255,226,122,.15)} .mg-modes button small{display:block;font-weight:600;font-size:11px;opacity:.85;margin-top:2px}
  .mg-areas button em{position:absolute;right:8px;top:8px;font-style:normal;font-size:11px;background:rgba(0,0,0,.4);padding:2px 7px;border-radius:99px}
  `;
  const stl = document.createElement('style'); stl.textContent = css; document.head.appendChild(stl);
  const { W, H, BR, CUP, FPS, AREAS } = M;
  const G = { id: null, v: null, vAt: 0, anim: {}, aim: null, pend: 0, hole: -1, ovKey: '', cam: 'top', orb: 0, free: null, full: 0, zoom: 1, three: null, holeKey: '' };
  const holes = () => { const L = M.course(G.v ? G.v.course : 'garten'); return G.v && G.v.n && G.v.n < L.length ? L.slice(0, G.v.n) : L; }; // v108: gewählte Bahnanzahl
  const curHole = () => holes()[G.v ? G.v.hole : 0];

  /* ---------- Töne ---------- */
  let AC = null;
  function tone(f, d, type = 'sine', vol = 0.15, slide = 0) {
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
      o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d); } catch {}
  }
  const sfx = { hit: p => tone(300 + p * 500, 0.08, 'triangle', 0.2), cup: () => { tone(520, 0.12, 'sine', 0.2); setTimeout(() => tone(780, 0.25, 'sine', 0.18), 110); }, splash: () => tone(240, 0.35, 'sawtooth', 0.06, -180), tele: () => tone(300, 0.3, 'sine', 0.12, 900), bump: () => tone(180, 0.1, 'square', 0.06, 200) };

  /* ---------- Stil der Gebiete ---------- */
  const STY = {
    garten: { sky: ['#4fb4ff', '#d8f1ff'], fog: '#cbe9ff', ground: '#4f9f3f', ground2: '#5cae48', turf: '#5cc15f', turf2: '#52b457', wall: '#7a4a28', wall2: '#f2e6cf', cap: '#c9874a', block: '#d9b47a', water: '#2f9ae8', sand: '#f3dea6', props: ['tree', 'tree', 'bush', 'flower', 'flower', 'mushroom', 'tree2'], sun: 1.25, hemi: ['#ffffff', '#4a7a2a'], flag: '#ff4d5a', bumpC: '#ff4d5a', millC: '#fff6e8', clouds: 1 },
    pirat: { sky: ['#ff9f5a', '#ffe2b8'], fog: '#ffdcb5', ground: '#1f8fc4', ground2: '#2aa0d4', turf: '#b07a42', turf2: '#a06e3a', wall: '#4a2e18', wall2: '#e8d2a8', cap: '#8a5a30', block: '#6a4426', water: '#1b8cc8', sand: '#f4d9a0', props: ['palm', 'palm', 'barrel', 'crate', 'rock', 'chest'], sun: 1.2, hemi: ['#fff1dc', '#2a6a8a'], flag: '#111111', bumpC: '#7a4a22', millC: '#e8d8b8', planks: 1, seaGround: 1, clouds: 1 },
    wueste: { sky: ['#ff8a3a', '#ffe6b0'], fog: '#ffd9a6', ground: '#e8b86a', ground2: '#dba95c', turf: '#e3b06a', turf2: '#d9a660', wall: '#8a5a2a', wall2: '#f0dcb0', cap: '#c08a4a', block: '#c7955a', water: '#2ec3cf', sand: '#f6dc9c', props: ['cactus', 'cactus', 'pyramid', 'rock', 'palm', 'column'], sun: 1.3, hemi: ['#fff0d8', '#9a6a3a'], flag: '#2a6ad6', bumpC: '#e09a3a', millC: '#f0dcb0' },
    eis: { sky: ['#7cc0ff', '#eef8ff'], fog: '#e3f2ff', ground: '#eef6fc', ground2: '#e2eef8', turf: '#c6ebfa', turf2: '#b9e3f6', wall: '#6a9cc4', wall2: '#ffffff', cap: '#9fd0f0', block: '#a6dcf4', water: '#14558a', sand: '#ffffff', props: ['pine', 'pine', 'snowman', 'iceberg', 'pine', 'crystalIce'], sun: 1.1, hemi: ['#ffffff', '#8aa8c8'], flag: '#ff4d8a', bumpC: '#ffffff', millC: '#e6f4ff', shiny: 1, clouds: 1 },
    all: { sky: ['#040210', '#2a1258'], fog: '#150a30', ground: '#120a2a', ground2: '#1a1038', turf: '#2c2066', turf2: '#271c5c', wall: '#2a1e6a', wall2: '#b08cff', cap: '#3ff0ff', block: '#6a46d8', water: '#05000a', sand: '#8a7ab8', props: ['crystal', 'crystal', 'planet', 'rock2', 'antenna', 'crystal'], sun: 0.75, hemi: ['#c0aeff', '#100820'], flag: '#3ff0ff', bumpC: '#ff3fa4', millC: '#3ff0ff', glow: 1, stars: 1 },
    vulkan: { sky: ['#1e0404', '#ff5a1a'], fog: '#4a1408', ground: '#241410', ground2: '#2e1a14', turf: '#4e3830', turf2: '#46322b', wall: '#140c0c', wall2: '#6a524a', cap: '#ff6a2a', block: '#3e2c28', water: '#ff5a10', sand: '#6e5e54', props: ['lavarock', 'lavarock', 'rock', 'fire', 'deadtree', 'lavarock'], sun: 0.9, hemi: ['#ffb08a', '#2a0a00'], flag: '#ffb000', bumpC: '#ff6a2a', millC: '#6a524a', lava: 1 },
    hoch: { sky: ['#5aa8ff', '#e8f4ff'], fog: '#d6ecff', ground: '#6f9a58', ground2: '#82ab66', turf: '#6cc46a', turf2: '#62b860', wall: '#5a6470', wall2: '#eef2f6', cap: '#ff8a3a', block: '#9aa6b2', water: '#2f9ae8', sand: '#f3dea6', props: ['pine', 'rock', 'pine', 'tree', 'rock'], sun: 1.25, hemi: ['#ffffff', '#5a7a8a'], flag: '#ff8a3a', bumpC: '#ff8a3a', millC: '#ffffff', clouds: 1, chasm: 1 },
  };
  const baseC = c => String(c || 'garten').replace(/:g$/, '');
  const sty = () => STY[baseC(G.v ? G.v.course : 'garten')] || STY.garten;

  /* ---------- Three.js nachladen ---------- */
  let threeP = null;
  const loadThree = () => threeP || (threeP = window.THREE ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'three.min.js?v=158'; s.onload = ok; s.onerror = no; document.head.appendChild(s); }));

  /* ---------- Aufbau ---------- */
  function build(stage) {
    stage.dataset.mode = 'minigolf';
    stage.innerHTML = `<div class="mg"><div class="mg-hud" data-mghud></div>
      <div class="mg-cv" data-mgcv><div class="mg-load">⛳ Lade 3D-Bahn …</div><div class="mg-ov" data-mgov></div><div data-mgfx></div>
        <div class="mg-cam"><button data-mgcam="free" title="Freie Kamera">🕹️</button><button data-mgcam="ball" title="Ball-Kamera">🎥</button><button data-mgcam="top" title="Draufsicht">🗺️</button><button data-mgfull title="Vollbild">⛶</button></div><div class="mg-watch" data-mgwl hidden></div><div class="mg-pw" data-mgpw><i></i><b></b></div><div class="mg-fly" data-mgfly hidden><div class="joy" data-mgjoy><i></i></div><div class="ud"><button data-mgud="1" title="Höher">⬆️</button><button data-mgud="-1" title="Tiefer">⬇️</button></div></div></div>
      <div class="mg-chips" data-mgchips></div><p class="mg-tip" data-mgtip></p><div data-mgagain></div></div>`;
    G.three = null; G.holeKey = '';
    loadThree().then(() => { if (stage.isConnected && G.v) init3D(stage.querySelector('[data-mgcv]')); }).catch(() => { const l = stage.querySelector('.mg-load'); if (l) l.textContent = '3D konnte nicht geladen werden.'; });
    size();
  }
  function size() {
    const box = document.querySelector('[data-mgcv]'); if (!box) return;
    const w = box.clientWidth || 360, hMax = Math.max(300, window.innerHeight - 220), h = G.full ? Math.max(200, Math.round(window.innerHeight - box.getBoundingClientRect().top - 46)) : Math.round(Math.min(hMax, w * 1.25));
    box.style.height = h + 'px';
    const T = G.three; if (T) { T.r.setSize(w, h, false); T.cam.aspect = w / h; T.cam.updateProjectionMatrix(); }
  }
  const myBall = () => (G.v && G.v.me >= 0 ? G.v.balls[G.v.me] : null);
  function canShoot() {
    const v = G.v, b = myBall(); if (!v || !b || v.phase !== 'play' || b.done) return false;
    if (G.anim[v.me] || (G.pend && Date.now() - G.pend < 3000)) return false;
    return b.b - (Date.now() - G.vAt) <= 0;
  }

  /* ---------- 3D-Szene ---------- */
  const X = x => x - W / 2, Z = y => y - H / 2; // Bahn → Welt
  function init3D(box) {
    if (G.three) return;
    const T3 = window.THREE; let r;
    try { r = new T3.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' }); } catch { box.querySelector('.mg-load').textContent = 'Dein Gerät kann kein 3D (WebGL).'; return; }
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = T3.PCFSoftShadowMap; r.outputColorSpace = T3.SRGBColorSpace; r.toneMapping = T3.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
    box.insertBefore(r.domElement, box.firstChild); const ld = box.querySelector('.mg-load'); if (ld) ld.remove();
    const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(42, 1, 5, 6000);
    const hemi = new T3.HemisphereLight(0xffffff, 0x444444, 1.1); scene.add(hemi);
    const sun = new T3.DirectionalLight(0xffffff, 1.1); sun.position.set(-260, 520, 300); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 50, far: 1600 }); sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.6; sun.shadow.radius = 4; scene.add(sun); const fill = new T3.DirectionalLight(0xffffff, 0.35); fill.position.set(300, 200, -300); scene.add(fill); scene.add(sun.target);
    G.three = { T3, r, scene, cam, hemi, sun, hole: null, balls: [], tags: [], parts: [], camPos: new T3.Vector3(0, 600, 700), camLook: new T3.Vector3(), ray: new T3.Raycaster(), plane: new T3.Plane(new T3.Vector3(0, 1, 0), -0.5) };
    bindInput(r.domElement); bindFly(box.closest('.mg') || document); size(); loop();
  }
  const mats = {};
  function mat(key, make) { return mats[key] || (mats[key] = make()); }
  function canvasTex(w, h, draw, rep) { const T3 = G.three.T3, c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = T3.RepeatWrapping; } t.anisotropy = 4; return t; }
  function turfTex(S) {
    return canvasTex(256, 256, (c, w, h) => {
      if (S.planks) { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? S.turf : S.turf2; c.fillRect(0, i * 32, w, 32); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, i * 32, w, 2); c.fillRect(((i * 97) % 200) + 20, i * 32, 2, 32); } for (let k = 0; k < 300; k++) { c.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; c.fillRect(Math.random() * w, Math.random() * h, 12, 1); } return; }
      c.fillStyle = S.turf; c.fillRect(0, 0, w, h); c.fillStyle = S.turf2; c.fillRect(0, 0, w / 2, h);
      for (let k = 0; k < 2500; k++) { c.fillStyle = `rgba(${S.glow ? '160,140,255' : '0,0,0'},${Math.random() * (S.glow ? 0.12 : 0.07)})`; c.fillRect(Math.random() * w, Math.random() * h, 1.5, 2.5); }
      if (S.glow) { c.strokeStyle = 'rgba(160,124,255,.35)'; c.lineWidth = 1.5; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); } }
      if (S.shiny) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; for (let k = 0; k < 14; k++) { c.beginPath(); const x = Math.random() * w, y = Math.random() * h; c.moveTo(x, y); c.lineTo(x + 30 * (Math.random() - 0.3), y + 20 * (Math.random() - 0.5)); c.stroke(); } }
      if (S.lava) { c.strokeStyle = 'rgba(255,90,20,.35)'; c.lineWidth = 1.2; for (let k = 0; k < 10; k++) { c.beginPath(); let x = Math.random() * w, y = Math.random() * h; c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (Math.random() - 0.5) * 40; y += (Math.random() - 0.5) * 40; c.lineTo(x, y); } c.stroke(); } }
    }, true);
  }
  function shapeOf(T3, P) { const s = new T3.Shape(); P.forEach((p, i) => (i ? s.lineTo(X(p[0]), Z(p[1])) : s.moveTo(X(p[0]), Z(p[1])))); return s; }
  function zoneMesh(T3, z, y, m) { const hh0 = G.v ? curHole() : null; if (hh0 && hh0.h3d) { const cx0 = z.length === 3 ? z[0] : z[0] + z[2] / 2, cy0 = z.length === 3 ? z[1] : z[1] + z[3] / 2; y += Math.max(0, gz(hh0, cx0, cy0)); } let g; if (z.length === 3) { g = new T3.CircleGeometry(z[2], 40); } else { g = new T3.PlaneGeometry(z[2], z[3]); } const me = new T3.Mesh(g, m); me.rotation.x = -Math.PI / 2; me.position.set(z.length === 3 ? X(z[0]) : X(z[0] + z[2] / 2), y, z.length === 3 ? Z(z[1]) : Z(z[1] + z[3] / 2)); me.receiveShadow = true; return me; }
  const rngS = seed => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
  function buildHole() {
    const T = G.three, T3 = T.T3, v = G.v, h = curH(), S = sty(), key = v.course + ':' + v.hole + ':' + (v.fl || '') + ':' + JSON.stringify(v.extras || []);
    if (T.holeKey === key) return; T.holeKey = key;
    if (T.hole) { T.scene.remove(T.hole); T.hole.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    const grp = new T3.Group(); T.hole = grp; T.scene.add(grp); T.dyn = { mills: [], movers: [], tele: [], water: [], slopes: [], flag: null, cupRing: null };
    // Himmel, Nebel, Licht
    T.scene.background = canvasTex(4, 256, (c, w, hh) => { const g = c.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, S.sky[0]); g.addColorStop(1, S.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, hh); });
    T.scene.fog = new T3.Fog(S.fog, h.long ? 1300 : 900, h.long ? 3800 : 2600); T.hemi.color.set(S.hemi[0]); T.hemi.groundColor.set(S.hemi[1]); T.sun.intensity = S.sun;
    // Boden ringsum
    const gtex = canvasTex(128, 128, (c, w, hh) => { c.fillStyle = S.ground; c.fillRect(0, 0, w, hh); for (let k = 0; k < 900; k++) { c.fillStyle = Math.random() < 0.5 ? S.ground2 : 'rgba(0,0,0,.06)'; const sz = 2 + Math.random() * 6; c.globalAlpha = 0.35; c.beginPath(); c.arc(Math.random() * w, Math.random() * hh, sz, 0, 7); c.fill(); } c.globalAlpha = 1; }, true); gtex.repeat.set(60, 60);
    const bb0 = M.bbox(h.poly), ext0 = Math.max(bb0.x1 - bb0.x0, bb0.y1 - bb0.y0), gnd = new T3.Mesh(new T3.CircleGeometry(Math.max(2400, ext0 * 2.6), 48), new T3.MeshLambertMaterial({ map: gtex })); gtex.repeat.set(60 * Math.max(1, ext0 * 2.6 / 2400), 60 * Math.max(1, ext0 * 2.6 / 2400));
    if (S.clouds) { const ct = canvasTex(128, 64, (c, w, hh) => { for (let k = 0; k < 7; k++) { const g = c.createRadialGradient(20 + k * 14, 34 + Math.sin(k) * 6, 2, 20 + k * 14, 34 + Math.sin(k) * 6, 22); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, hh); } }); const R0 = rngS(v.hole + 99);
      for (let k = 0; k < 9; k++) { const sp = new T3.Sprite(new T3.SpriteMaterial({ map: ct, transparent: true, depthWrite: false, fog: false, opacity: 0.9 })); const a = R0() * 6.28, d = 900 + R0() * 700; sp.position.set(Math.cos(a) * d * (h.long ? 1.6 : 1), (h.long ? 1100 : 260) + R0() * 300, Math.sin(a) * d * (h.long ? 1.6 : 1)); sp.scale.set(420, 210, 1); grp.add(sp); } } gnd.rotation.x = -Math.PI / 2; gnd.position.set(X((bb0.x0 + bb0.x1) / 2), -14, Z((bb0.y0 + bb0.y1) / 2)); gnd.receiveShadow = true; grp.add(gnd);
    if (S.stars) { const g = new T3.BufferGeometry(), n = 900, a = new Float32Array(n * 3), R = rngS(7); for (let i = 0; i < n; i++) { const th = R() * Math.PI * 2, ph = R() * Math.PI * 0.45, d = 2200; a[i * 3] = Math.cos(th) * Math.sin(ph) * d; a[i * 3 + 1] = Math.cos(ph) * d * 0.6 + 200; a[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * d; } g.setAttribute('position', new T3.BufferAttribute(a, 3)); grp.add(new T3.Points(g, new T3.PointsMaterial({ color: 0xffffff, size: 4, fog: false }))); }
    // Bahnfläche (Plattform)
    const FL = { wueste: '#d9b46a', eis: '#a9dcf0', nacht: '#141c34', candy: '#ffb0d6', lava: '#3a2826', all: '#1c1444' }[v.fl];
    const tex = turfTex(FL ? { ...S, turf: FL, turf2: FL, planks: 0 } : S); tex.repeat.set(1 / 64, 1 / 64);
    const top = new T3.MeshStandardMaterial({ map: tex, roughness: S.shiny ? 0.25 : 0.9, metalness: 0 });
    const side = new T3.MeshStandardMaterial({ color: S.wall, roughness: 0.8 });
    const shp = shapeOf(T3, h.poly); for (const g of h.gaps || []) shp.holes.push(shapeOf(T3, [[g[0], g[1]], [g[0] + g[2], g[1]], [g[0] + g[2], g[1] + g[3]], [g[0], g[1] + g[3]]]));
    const plat = new T3.Mesh(new T3.ExtrudeGeometry(shp, { depth: 14, bevelEnabled: false }), [top, side]); plat.rotation.x = Math.PI / 2; plat.receiveShadow = true; grp.add(plat);
    for (const g of h.gaps || []) { const ab = new T3.Mesh(new T3.BoxGeometry(g[2], 120, g[3]), new T3.MeshStandardMaterial({ color: '#1a2230', side: T3.BackSide })); ab.position.set(X(g[0] + g[2] / 2), -74, Z(g[1] + g[3] / 2)); grp.add(ab);
      const fl = new T3.Mesh(new T3.PlaneGeometry(g[2], g[3]), new T3.MeshBasicMaterial({ map: canvasTex(4, 64, (c, w, hh) => { const gr = c.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, '#05070d'); gr.addColorStop(1, '#141b2a'); c.fillStyle = gr; c.fillRect(0, 0, w, hh); }) })); fl.rotation.x = -Math.PI / 2; fl.position.set(X(g[0] + g[2] / 2), -13.6, Z(g[1] + g[3] / 2)); grp.add(fl); }
    const sideM = new T3.MeshStandardMaterial({ color: S.wall, roughness: 0.85 });
    const topHi = top.clone(); topHi.color = new T3.Color('#f2fff0'); for (const pl of h.plats || []) { const m = new T3.Mesh(new T3.ExtrudeGeometry(shapeOf(T3, pl.p), { depth: pl.z + 14, bevelEnabled: false }), [pl.z > 0 ? topHi : top, sideM]); m.rotation.x = Math.PI / 2; m.position.y = pl.z; m.receiveShadow = m.castShadow = true; grp.add(m); }
    for (const rp of h.ramps || []) grp.add(rampMesh(T3, rp, top, sideM));
    // Banden
    const capM = new T3.MeshStandardMaterial({ color: S.cap, roughness: 0.35, metalness: 0.1, emissive: S.glow || S.lava ? S.cap : '#000', emissiveIntensity: S.glow || S.lava ? 0.6 : 0 });
    const wallM = new T3.MeshStandardMaterial({ color: S.wall2, roughness: 0.6, emissive: S.glow ? S.wall2 : '#000', emissiveIntensity: S.glow ? 0.35 : 0 });
    if (h.h3d) wallStrip(T3, h, grp, wallM, capM);
    else h.poly.forEach((p, i) => { const q = h.poly[(i + 1) % h.poly.length], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      const wh = 9, m = new T3.Mesh(new T3.BoxGeometry(L + 6, wh, 6), wallM); m.position.set(X((p[0] + q[0]) / 2) + uy * 3, wh / 2, Z((p[1] + q[1]) / 2) - ux * 3); m.rotation.y = -Math.atan2(dy, dx); m.castShadow = m.receiveShadow = true; grp.add(m);
      const cap = new T3.Mesh(new T3.CylinderGeometry(3.4, 3.4, L + 4, 10), capM); cap.rotation.z = Math.PI / 2; cap.rotation.y = -Math.atan2(dy, dx); cap.position.set(X((p[0] + q[0]) / 2) + uy * 3, wh + 0.5, Z((p[1] + q[1]) / 2) - ux * 3); cap.castShadow = true; grp.add(cap);
      const post = new T3.Mesh(new T3.SphereGeometry(4.6, 12, 8), capM); post.position.set(X(p[0]), wh + 0.8, Z(p[1])); grp.add(post); });
    // Zonen
    const sandM = mat('sand' + S.sand, () => new T3.MeshStandardMaterial({ map: canvasTex(64, 64, (c, w, hh) => { c.fillStyle = S.sand; c.fillRect(0, 0, w, hh); for (let k = 0; k < 400; k++) { c.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; c.fillRect(Math.random() * w, Math.random() * hh, 1, 1); } }, true), roughness: 1 }));
    for (const z of h.sand) grp.add(zoneMesh(T3, z, 0.25, sandM));
    for (const z of h.ice) { const m = zoneMesh(T3, z, 0.2, new T3.MeshStandardMaterial({ color: '#dff6ff', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.85 })); grp.add(m); }
    const watM = new T3.MeshStandardMaterial({ color: S.water, roughness: 0.15, metalness: 0.1, emissive: S.lava ? '#ff3a00' : S.glow ? '#2a0a5a' : '#000', emissiveIntensity: S.lava ? 0.9 : 0.4, transparent: !S.lava, opacity: S.lava ? 1 : 0.9 });
    for (const z of h.water) { const m = zoneMesh(T3, z, 0.18, watM); grp.add(m); T.dyn.water.push(m); const rim = zoneMesh(T3, z.length === 3 ? [z[0], z[1], z[2] + 2] : [z[0] - 2, z[1] - 2, z[2] + 4, z[3] + 4], 0.1, new T3.MeshBasicMaterial({ color: S.lava ? '#1a0a05' : '#20506a' })); grp.add(rim); }
    if (h.bridge) { const b = h.bridge, m = new T3.Mesh(new T3.BoxGeometry(b[2], 2, b[3]), new T3.MeshStandardMaterial({ map: turfTex({ ...S, planks: 1, turf: '#9a6a38', turf2: '#8a5c2e' }), roughness: 0.9 })); m.material.map.repeat.set(b[2] / 64, b[3] / 64); m.position.set(X(b[0] + b[2] / 2), 0.6, Z(b[1] + b[3] / 2)); m.receiveShadow = m.castShadow = true; grp.add(m); }
    for (const sl of h.slopes) { const z = sl.z, ang = Math.atan2(sl.ay, sl.ax), t = canvasTex(64, 64, (c, w, hh) => { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(18, 14); c.lineTo(40, 32); c.lineTo(18, 50); c.stroke(); }, true);
      t.center.set(0.5, 0.5); t.rotation = -ang; t.repeat.set(z[2] / 40, z[3] / 40); const m = zoneMesh(T3, z, 0.3, new T3.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.6, depthWrite: false })); grp.add(m); T.dyn.slopes.push({ t, ux: Math.cos(ang), uy: Math.sin(ang) }); }
    // Blöcke
    const blkM = new T3.MeshStandardMaterial({ color: S.block, roughness: 0.7, emissive: S.glow ? S.block : '#000', emissiveIntensity: S.glow ? 0.3 : 0 });
    const islM = new T3.MeshStandardMaterial({ color: S.wall2, roughness: 0.6, emissive: S.glow || S.lava ? S.cap : '#000', emissiveIntensity: S.glow || S.lava ? 0.15 : 0 });
    for (const b of h.blocks) { if (h.pillars && h.pillars.includes(b)) continue; const bb2 = M.bbox(b), big = (bb2.x1 - bb2.x0) * (bb2.y1 - bb2.y0) > 3000; const m = new T3.Mesh(new T3.ExtrudeGeometry(shapeOf(T3, b), { depth: big ? 24 : 12, bevelEnabled: true, bevelSize: 1, bevelThickness: 1, bevelSegments: 1 }), big ? islM : blkM); m.rotation.x = -Math.PI / 2; m.scale.z = 1; m.position.y = Math.max(0, gz(h, (bb2.x0 + bb2.x1) / 2, (bb2.y0 + bb2.y1) / 2)); m.castShadow = m.receiveShadow = true;
      m.geometry.scale(1, -1, 1); grp.add(m); }
    // Pilze / Bumper
    for (const b of h.bump) grp.add(bumper(T3, S, b));
    // Windmühlen
    for (const ml of h.mills) { const g = new T3.Group(); g.position.set(X(ml.x), Math.max(0, gz(h, ml.x, ml.y)), Z(ml.y)); const hub = new T3.Mesh(new T3.CylinderGeometry(7, 8, 22, 16), new T3.MeshStandardMaterial({ color: S.millC, roughness: 0.6 })); hub.position.y = 11; hub.castShadow = true; g.add(hub);
      const cap = new T3.Mesh(new T3.ConeGeometry(10, 12, 16), new T3.MeshStandardMaterial({ color: S.lava ? '#ff6a2a' : S.bumpC, emissive: S.lava || S.glow ? S.bumpC : '#000', emissiveIntensity: 0.5 })); cap.position.y = 28; cap.castShadow = true; g.add(cap);
      const rot = new T3.Group(); rot.position.y = 6; for (let k = 0; k < ml.n; k++) { const bl = new T3.Mesh(new T3.BoxGeometry(ml.len, 6, 5), new T3.MeshStandardMaterial({ color: S.lava ? '#3a2a26' : '#f4ede1', roughness: 0.5 })); bl.position.x = ml.len / 2; const arm = new T3.Group(); arm.rotation.y = -k * 2 * Math.PI / ml.n; bl.castShadow = true; arm.add(bl); rot.add(arm); }
      g.add(rot); grp.add(g); T.dyn.mills.push({ m: ml, rot }); }
    // Schieber
    for (const mv of h.movers) { const m = new T3.Mesh(new T3.BoxGeometry(mv.r[2], 11, mv.r[3]), new T3.MeshStandardMaterial({ color: S.planks ? '#7a4a22' : S.lava ? '#5a2a1a' : S.block, roughness: 0.6, emissive: S.glow ? '#ff3fa4' : '#000', emissiveIntensity: S.glow ? 0.4 : 0 })); m.castShadow = m.receiveShadow = true; grp.add(m); T.dyn.movers.push({ m: mv, mesh: m }); }
    // Teleporter
    for (const tp of h.tele) for (const [p, col] of [[tp.a, '#c9a6ff'], [tp.b, '#7af0ff']]) { const g = new T3.Group(); g.position.set(X(p[0]), 0.5, Z(p[1])); const disc = new T3.Mesh(new T3.CircleGeometry(12, 32), new T3.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55 })); disc.rotation.x = -Math.PI / 2; g.add(disc);
      for (let k = 0; k < 3; k++) { const ring = new T3.Mesh(new T3.TorusGeometry(12 - k * 3, 0.8, 8, 32), new T3.MeshBasicMaterial({ color: col })); ring.rotation.x = Math.PI / 2; ring.position.y = 2 + k * 5; g.add(ring); } grp.add(g); T.dyn.tele.push(g); }
    // Wand mit Öffnungen und die farbigen Ausgänge
    if (h.doors && h.doors.length) doorMeshes(T3, h, grp, S, wallM, capM);
    // Chaos: von Spielern gesetzte Fähigkeiten
    T.dyn.extras = []; for (const e of v.extras || []) { const o = extraMesh(T3, e, S); if (o) { grp.add(o); T.dyn.extras.push(o); } }
    T.exKey = JSON.stringify(v.extras || []);
    // Loch & Fahne
    const [cx, cy] = h.cup, cz = gz(h, cx, cy); const hole = new T3.Mesh(new T3.CircleGeometry(CUP, 32), new T3.MeshBasicMaterial({ color: '#050505' })); hole.rotation.x = -Math.PI / 2; hole.position.set(X(cx), cz + 0.35, Z(cy)); grp.add(hole);
    const rim = new T3.Mesh(new T3.RingGeometry(CUP, CUP + 1.6, 32), new T3.MeshBasicMaterial({ color: '#ffffff' })); rim.rotation.x = -Math.PI / 2; rim.position.set(X(cx), cz + 0.36, Z(cy)); grp.add(rim);
    const pole = new T3.Mesh(new T3.CylinderGeometry(0.7, 0.7, 46, 8), new T3.MeshStandardMaterial({ color: '#f2f2f2' })); pole.position.set(X(cx), cz + 23, Z(cy)); pole.castShadow = true; grp.add(pole);
    const fg = new T3.PlaneGeometry(20, 12, 10, 1); fg.translate(10, 0, 0); const flag = new T3.Mesh(fg, new T3.MeshStandardMaterial({ color: S.flag, side: T3.DoubleSide, emissive: S.glow ? S.flag : '#000', emissiveIntensity: 0.4 })); flag.position.set(X(cx), cz + 40, Z(cy)); flag.castShadow = true; grp.add(flag); T.dyn.flag = flag;
    // Abschlag
    const tee = new T3.Mesh(new T3.CircleGeometry(10, 24), new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35 })); tee.rotation.x = -Math.PI / 2; tee.position.set(X(h.start[0]), gz(h, h.start[0], h.start[1]) + 0.3, Z(h.start[1])); grp.add(tee);
    // Deko rund um die Bahn
    const R = rngS(v.hole * 131 + v.course.length * 7 + 3); let placed = 0;
    const bbP = M.bbox(h.poly); for (let k = 0; k < 500 && placed < (h.long ? 170 : h.big ? 110 : 70); k++) { const x = bbP.x0 - 260 + R() * (bbP.x1 - bbP.x0 + 520), y = bbP.y0 - 260 + R() * (bbP.y1 - bbP.y0 + 520); if (M.inPoly(h.poly, x, y) || near(h.poly, x, y, h.long ? 75 : 40)) continue; if (!h.long) { const dx0 = h.start[0] - h.cup[0], dy0 = h.start[1] - h.cup[1], L0 = Math.hypot(dx0, dy0) || 1, ux0 = dx0 / L0, uy0 = dy0 / L0, rx = x - h.start[0], ry = y - h.start[1], fw = rx * ux0 + ry * uy0, lat = Math.abs(-rx * uy0 + ry * ux0); if (fw > 0 && fw < 700 && lat < 150 + fw * 0.5) continue; } /* nichts zwischen Kamera und Bahn */ const kind = S.props[Math.floor(R() * S.props.length)], o = prop(T3, kind, R, S); if (!o) continue; o.position.set(X(x), -14, Z(y)); o.rotation.y = R() * 6.28; const sc = 0.8 + R() * 0.6; o.scale.setScalar(sc); grp.add(o); placed++; }
    // Ziel-Hilfe
    const arrow = new T3.Mesh(new T3.PlaneGeometry(1, 6), new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false })); arrow.rotation.x = -Math.PI / 2; arrow.visible = false; grp.add(arrow); T.dyn.arrow = arrow;
    const ring = new T3.Mesh(new T3.RingGeometry(9, 11.5, 32), new T3.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.9, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.visible = false; grp.add(ring); T.dyn.ring = ring;
    // Kamera für die Übersicht
    let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9; for (const p of h.poly) { mnx = Math.min(mnx, p[0]); mxx = Math.max(mxx, p[0]); mny = Math.min(mny, p[1]); mxy = Math.max(mxy, p[1]); }
    T.bbox = { cx: (mnx + mxx) / 2, cy: (mny + mxy) / 2, w: mxx - mnx, h: mxy - mny };
    { const ext = Math.max(T.bbox.w, T.bbox.h) / 2 + 160, sc = T.sun.shadow.camera; sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.updateProjectionMatrix(); T.sun.target.position.set(X(T.bbox.cx), 0, Z(T.bbox.cy)); T.sun.position.set(X(T.bbox.cx) - 260, 560, Z(T.bbox.cy) + 300); }
    G.orb = 0; G.zoom = 1; T.snap = true;
    if (G.cam === 'free') { const ba = Math.atan2(h.cup[1] - h.start[1], h.cup[0] - h.start[0]); G.fly = { x: X(h.start[0]) - Math.cos(ba) * 220, y: 200, z: Z(h.start[1]) - Math.sin(ba) * 220, yaw: ba, pitch: -0.5 }; }
    if (h.long && !G.camUser && G.cam !== 'ball') { G.cam = 'ball'; document.querySelectorAll('[data-mgcam]').forEach(b => b.classList.toggle('on', b.dataset.mgcam === G.cam)); }
  }
  const curH = () => M.withExtras(curHole(), G.v ? G.v.extras : []);
  function fwdAng(h, x, y) { // Blickrichtung der Ball-Kamera: auf langen Bahnen entlang der Strecke, sonst zum Loch
    const P = h.path; if (!P || Math.hypot(h.cup[0] - x, h.cup[1] - y) < 230) return Math.atan2(h.cup[1] - y, h.cup[0] - x);
    let best = 1e9, bi = 0, bu = 0; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; let u = ((x - a[0]) * dx + (y - a[1]) * dy) / L; u = Math.max(0, Math.min(1, u)); const d = Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u); if (d < best) { best = d; bi = i; bu = u; } }
    let left = 220, i = bi, u = bu, px = 0, py = 0; while (true) { const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), rest = (1 - u) * L; if (rest >= left || i === P.length - 2) { const k = Math.min(1, u + left / L); px = a[0] + (b[0] - a[0]) * k; py = a[1] + (b[1] - a[1]) * k; break; } left -= rest; i++; u = 0; }
    return Math.atan2(py - y, px - x);
  }
  function wallStrip(T3, h, grp, wallM, capM) { // Banden als ein Band, das den Höhen der Bahn folgt
    const Pp = [], Pc = [], tri = (A, a, b, c) => A.push(...a, ...b, ...c), P = h.poly, B0 = -14; let NX = 0, NY = 1, NZ = 0;
    const quad = (A, a, b, c, d) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx; if (cx * NX + cy * NY + cz * NZ < 0) { tri(A, a, c, b); tri(A, a, d, c); } else { tri(A, a, b, c); tri(A, a, c, d); } }, nrm = (x, y, z) => { NX = x; NY = y; NZ = z; };
    P.forEach((p, i) => { const q = P[(i + 1) % P.length], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); if (L < 0.5) return; const ux = dx / L, uy = dy / L, mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      const sg = M.inPoly(P, mx - uy * 6, my + ux * 6) ? 1 : -1, ix = -uy * sg, iy = ux * sg, n = Math.max(1, Math.ceil(L / 14)), top = [];
      for (let k = 0; k <= n; k++) { const x = p[0] + dx * k / n + ix * 10, y = p[1] + dy * k / n + iy * 10, g = gz(h, x, y); top.push(g < -30 ? null : Math.max(0, g)); }
      for (let k = 0; k <= n; k++) if (top[k] == null) { let f = null; for (let d = 1; d <= n && f == null; d++) f = (top[k - d] != null ? top[k - d] : null) ?? (top[k + d] != null ? top[k + d] : null); top[k] = f ?? 0; }
      for (let k = 0; k < n; k++) { const ax = p[0] + dx * k / n, ay = p[1] + dy * k / n, bx = p[0] + dx * (k + 1) / n, by = p[1] + dy * (k + 1) / n, ta = top[k] + 26, tb = top[k + 1] + 26;
        const I = (x, y, z) => [X(x), z, Z(y)], o = 6; // innen = Bahnkante, außen 6 weiter
        const ai = [ax, ay], bi = [bx, by], ao = [ax - ix * o, ay - iy * o], bo = [bx - ix * o, by - iy * o];
        nrm(ix, 0, iy); quad(Pp, I(...ai, B0), I(...bi, B0), I(...bi, tb), I(...ai, ta)); nrm(-ix, 0, -iy); quad(Pp, I(...bo, B0), I(...ao, B0), I(...ao, ta), I(...bo, tb)); nrm(0, 1, 0); quad(Pp, I(...ai, ta), I(...bi, tb), I(...bo, tb), I(...ao, ta));
        const c1 = [ax + ix * 1, ay + iy * 1], c2 = [bx + ix * 1, by + iy * 1], c3 = [bx - ix * 7, by - iy * 7], c4 = [ax - ix * 7, ay - iy * 7];
        nrm(0, 1, 0); quad(Pc, I(...c1, ta + 3), I(...c2, tb + 3), I(...c3, tb + 3), I(...c4, ta + 3)); nrm(ix, 0, iy); quad(Pc, I(...c1, ta), I(...c2, tb), I(...c2, tb + 3), I(...c1, ta + 3)); nrm(-ix, 0, -iy); quad(Pc, I(...c3, tb), I(...c4, ta), I(...c4, ta + 3), I(...c3, tb + 3)); } });
    for (const [A, m] of [[Pp, wallM], [Pc, capM]]) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(A, 3)); g.computeVertexNormals(); const me = new T3.Mesh(g, m); me.castShadow = me.receiveShadow = true; grp.add(me); }
  }
  function doorMeshes(T3, h, grp, S, wallM, capM) { // Wand mit Öffnungen: jede Öffnung hat eine Farbe, der Ausgang dieselbe
    const stoneM = new T3.MeshStandardMaterial({ color: S.wall2, roughness: 0.75, emissive: S.glow ? S.wall2 : '#000', emissiveIntensity: S.glow ? 0.3 : 0 }), HT = 50;
    for (const b of h.pillars || []) { const bb = M.bbox(b), g0 = Math.max(0, gz(h, (bb.x0 + bb.x1) / 2, (bb.y0 + bb.y1) / 2)), m = new T3.Mesh(new T3.BoxGeometry(bb.x1 - bb.x0, HT + 14, bb.y1 - bb.y0), stoneM); m.position.set(X((bb.x0 + bb.x1) / 2), g0 + HT / 2 - 7, Z((bb.y0 + bb.y1) / 2)); m.castShadow = m.receiveShadow = true; grp.add(m); }
    if (h.pillars && h.pillars.length) { const all = M.bbox(h.pillars.flat()), g0 = Math.max(0, gz(h, (all.x0 + all.x1) / 2, (all.y0 + all.y1) / 2)), m = new T3.Mesh(new T3.BoxGeometry(all.x1 - all.x0 + 4, 9, all.y1 - all.y0 + 4), capM); m.position.set(X((all.x0 + all.x1) / 2), g0 + HT - 2, Z((all.y0 + all.y1) / 2)); m.castShadow = true; grp.add(m); }
    const portalTex = col => canvasTex(64, 64, (c, w, hh) => { const g = c.createRadialGradient(w / 2, hh * 0.62, 2, w / 2, hh * 0.62, w * 0.62); g.addColorStop(0, '#000'); g.addColorStop(0.55, '#06060c'); g.addColorStop(1, col); c.fillStyle = g; c.fillRect(0, 0, w, hh); });
    const arch = (x, y, ang, col, wdt, big, pz) => { const g = new T3.Group(), g0 = Math.max(0, gz(h, x, y)); g.position.set(X(x), g0, Z(y)); g.rotation.y = Math.PI / 2 - ang; const r = wdt / 2;
      const ring = new T3.Mesh(new T3.TorusGeometry(r + 2, 3, 8, 24, Math.PI), new T3.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.55, roughness: 0.4 })); ring.position.y = big ? 22 : r; g.add(ring);
      for (const sx of [-1, 1]) { const leg = new T3.Mesh(new T3.BoxGeometry(5, big ? 22 : r, 5), ring.material); leg.position.set(sx * (r + 2), (big ? 22 : r) / 2, 0); g.add(leg); }
      const sh = new T3.Shape(); sh.moveTo(-r, 0); sh.lineTo(-r, big ? 22 : r); sh.absarc(0, big ? 22 : r, r, Math.PI, 0, true); sh.lineTo(r, 0); sh.lineTo(-r, 0);
      const pm = new T3.Mesh(new T3.ShapeGeometry(sh), new T3.MeshBasicMaterial({ map: portalTex(col), side: T3.DoubleSide })); pm.material.map.repeat.set(1 / (2 * r), 1 / (r * 2 + 22)); pm.material.map.offset.set(0.5, 0); pm.position.z = pz; ring.position.z = pz + 0.8; g.add(pm); return g; };
    for (const d of h.doors) { const gx = d.g[0] + d.g[2] / 2, gy = d.g[1] + d.g[3] / 2;
      grp.add(arch(d.at[0], d.at[1], d.at[2], d.c, 42, 1, 3)); grp.add(arch(d.back[0], d.back[1], d.at[2] + Math.PI, d.c, 42, 1, 3));
      if (d.wall) { grp.add(arch(d.wall[0], d.wall[1], d.wall[2], d.c, 30, 0, 0.7));
        const pad = new T3.Mesh(new T3.RingGeometry(9, 13, 28), new T3.MeshBasicMaterial({ color: d.c, transparent: true, opacity: 0.75, depthWrite: false })); pad.rotation.x = -Math.PI / 2; pad.position.set(X(d.to[0]), Math.max(0, gz(h, d.to[0], d.to[1])) + 0.5, Z(d.to[1])); grp.add(pad); }
      void gx; void gy; }
  }
  function gz(h, x, y) { if (!h.h3d) return 0; const g = M.groundOf(h)(x, y); return Number.isFinite(g) ? g : -60; }
  function rampMesh(T3, rp, top, sideM) { // schräger Block: oben schief, Seiten bis zum Boden
    const [x, y, w, hh] = rp.z, hz = (u, vv) => (rp.ax === 'x' ? rp.h0 + (rp.h1 - rp.h0) * u : rp.h0 + (rp.h1 - rp.h0) * vv);
    const c = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, vv]) => [X(x + w * u), hz(u, vv), Z(y + hh * vv)]), B0 = -14;
    const P = [], UV = [], quad = (a, b, cc, d, uv) => { P.push(...a, ...b, ...cc, ...a, ...cc, ...d); UV.push(...uv); };
    quad(c[3], c[2], c[1], c[0], [0, 0, w / 64, 0, w / 64, hh / 64, 0, 0, w / 64, hh / 64, 0, hh / 64]);
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(UV, 2)); g.computeVertexNormals();
    const grp = new T3.Group(), topM = new T3.Mesh(g, top); topM.receiveShadow = true; grp.add(topM);
    const S2 = []; const sideQ = (a, b) => { const a0 = [a[0], B0, a[2]], b0 = [b[0], B0, b[2]]; S2.push(...a0, ...b0, ...b, ...a0, ...b, ...a); };
    sideQ(c[0], c[1]); sideQ(c[1], c[2]); sideQ(c[2], c[3]); sideQ(c[3], c[0]);
    const sg = new T3.BufferGeometry(); sg.setAttribute('position', new T3.Float32BufferAttribute(S2, 3)); sg.computeVertexNormals(); const sm = new T3.Mesh(sg, sideM); sm.material.side = T3.DoubleSide; grp.add(sm);
    const st = new T3.Mesh(new T3.PlaneGeometry(w, hh), new T3.MeshBasicMaterial({ map: stripeTex(), transparent: true, opacity: 0.35, depthWrite: false })); st.geometry = g.clone(); grp.add(st);
    return grp;
  }
  let _stripe = null; const stripeTex = () => _stripe || (_stripe = canvasTex(64, 64, (c, w, hh) => { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 6; for (let k = -2; k < 4; k++) { c.beginPath(); c.moveTo(k * 24, 0); c.lineTo(k * 24 + 64, 64); c.stroke(); } }, true));
  function extraMesh(T3, e, S) {
    const g = new T3.Group(), h = curHole(); g.position.set(X(e.x), gz(h, e.x, e.y), Z(e.y));
    const add = (geo, m, y) => { const me = new T3.Mesh(geo, m); me.position.y = y || 0; g.add(me); return me; }, flat = (geo, m, y) => { const me = add(geo, m, y); me.rotation.x = -Math.PI / 2; return me; };
    const rings = (cols, n, r0, dr) => { for (let k = 0; k < n; k++) flat(new T3.RingGeometry(r0 + k * dr, r0 + k * dr + 2, 48), new T3.MeshBasicMaterial({ color: cols[k % cols.length], transparent: true, opacity: 0.6 - k * 0.1, depthWrite: false }), 0.45); };
    const arrow = (col, sc) => { const a = flat(new T3.PlaneGeometry(26 * sc, 26 * sc), new T3.MeshBasicMaterial({ map: canvasTex(64, 64, c => { c.fillStyle = col; for (const o of [0, 18]) { c.beginPath(); c.moveTo(14 + o, 18); c.lineTo(34 + o, 32); c.lineTo(14 + o, 46); c.lineTo(22 + o, 32); c.closePath(); c.fill(); } }), transparent: true, depthWrite: false }), 0.6); a.rotation.z = -(e.a || 0); return a; };
    if (e.k === 'loch') { flat(new T3.CircleGeometry(16, 40), new T3.MeshBasicMaterial({ color: '#000000' }), 0.4); rings(['#7a3dff', '#c09aff'], 4, 18, 9); g.userData.spin = 3; }
    else if (e.k === 'tornado') { for (let k = 0; k < 6; k++) add(new T3.CylinderGeometry(6 + k * 4.5, 4 + k * 4.5, 7, 16, 1, true), new T3.MeshStandardMaterial({ color: '#dfe8f0', transparent: true, opacity: 0.45, side: T3.DoubleSide, depthWrite: false }), 4 + k * 7); g.userData.spin = 6; }
    else if (e.k === 'boost') { g.userData.pulse = flat(new T3.CircleGeometry(20, 32), new T3.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffb000', emissiveIntensity: 0.7 }), 0.4); arrow('#ff5a00', 1); }
    else if (e.k === 'wind') { flat(new T3.CircleGeometry(46, 40), new T3.MeshBasicMaterial({ color: '#cfefff', transparent: true, opacity: 0.18, depthWrite: false }), 0.35); arrow('#ffffff', 2.4); }
    else if (e.k === 'magnet') { rings(['#ff4d4d', '#4d7aff'], 5, 14, 14); const m = add(new T3.TorusGeometry(8, 3, 8, 16, Math.PI), new T3.MeshStandardMaterial({ color: '#e5484d', metalness: 0.5, roughness: 0.3 }), 12); m.rotation.z = Math.PI; g.userData.spin = 1; }
    else if (e.k === 'abstoss') { const d = add(new T3.SphereGeometry(48, 24, 12, 0, 6.3, 0, 1.3), new T3.MeshBasicMaterial({ color: '#7ad7ff', transparent: true, opacity: 0.18, depthWrite: false }), -10); g.userData.pulse2 = d; }
    else if (e.k === 'portal') { rings(['#ff7af0', '#7af0ff'], 3, 10, 5); g.userData.spin = 4; if (e.b) { const o = new T3.Group(); o.position.set(X(e.b[0]) - X(e.x), gz(h, e.b[0], e.b[1]) - gz(h, e.x, e.y), Z(e.b[1]) - Z(e.y)); const r = new T3.Mesh(new T3.RingGeometry(10, 14, 32), new T3.MeshBasicMaterial({ color: '#7af0ff', transparent: true, opacity: 0.7, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.y = 0.5; o.add(r); g.add(o); } }
    else if (e.k === 'treibsand') { rings(['#b08a4a', '#8a6a3a'], 3, 8, 8); g.userData.spin = -1.5; }
    else if (e.k === 'turbo') { const t = add(new T3.TorusGeometry(20, 3, 10, 32), new T3.MeshStandardMaterial({ color: '#ff6a1a', emissive: '#ff4a00', emissiveIntensity: 0.9 }), 1.5); t.rotation.x = Math.PI / 2; g.userData.pulse = t; }
    else if (e.k === 'bombe') { add(new T3.SphereGeometry(9, 16, 12), new T3.MeshStandardMaterial({ color: '#222', roughness: 0.4, metalness: 0.3 }), 9); add(new T3.CylinderGeometry(1, 1, 7, 6), new T3.MeshStandardMaterial({ color: '#c9a26a' }), 20); g.userData.pulse = add(new T3.SphereGeometry(2.2, 8, 6), new T3.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ff8a00', emissiveIntensity: 1 }), 24); rings(['#ff5a1f'], 1, 33, 0); }
    else if (e.k === 'gummi') { const w = add(new T3.BoxGeometry(62, 13, 9), new T3.MeshStandardMaterial({ color: '#ff5fa2', roughness: 0.3, emissive: '#ff2a7a', emissiveIntensity: 0.25 }), 6); w.rotation.y = -(e.a || 0); }
    else if (e.k === 'riesenpilz' || e.k === 'pilz') { /* zeichnet die Bahn als Bumper */ }
    const tag = tagSprite(T3, (M.ITEMS[e.k] ? M.ITEMS[e.k].e + ' ' : '') + (e.by || ''), false); tag.scale.set(34, 8.5, 1); tag.position.y = 30; tag.material.opacity = 0.8; g.add(tag);
    return g;
  }
  function near(P, x, y, d) { for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; let u = ((x - a[0]) * dx + (y - a[1]) * dy) / L; u = Math.max(0, Math.min(1, u)); if (Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u) < d) return true; } return false; }
  function bumper(T3, S, b) {
    const g = new T3.Group(); g.position.set(X(b[0]), Math.max(0, gz(curHole(), b[0], b[1])), Z(b[1])); const r = b[2];
    if (STY.eis === S) { const s1 = new T3.Mesh(new T3.SphereGeometry(r, 20, 14), new T3.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 })); s1.position.y = r * 0.8; const s2 = new T3.Mesh(new T3.SphereGeometry(r * 0.65, 18, 12), s1.material); s2.position.y = r * 1.9; const nose = new T3.Mesh(new T3.ConeGeometry(1.4, 6, 8), new T3.MeshStandardMaterial({ color: '#ff8a1f' })); nose.rotation.z = -Math.PI / 2; nose.position.set(r * 0.65, r * 1.9, 0); s1.castShadow = s2.castShadow = true; g.add(s1, s2, nose); return g; }
    const stem = new T3.Mesh(new T3.CylinderGeometry(r * 0.55, r * 0.7, 8, 16), new T3.MeshStandardMaterial({ color: S.glow ? '#2a1a6a' : '#f4ede1', roughness: 0.7 })); stem.position.y = 4; stem.castShadow = true;
    const cap = new T3.Mesh(new T3.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T3.MeshStandardMaterial({ color: S.bumpC, roughness: 0.4, emissive: S.glow || S.lava ? S.bumpC : '#000', emissiveIntensity: 0.45 })); cap.position.y = 7; cap.castShadow = true; g.add(stem, cap);
    if (S === STY.garten) for (let k = 0; k < 5; k++) { const d = new T3.Mesh(new T3.SphereGeometry(1.6, 8, 6), new T3.MeshBasicMaterial({ color: '#ffffff' })); const a = k * 1.26, e = 0.5 + (k % 2) * 0.35; d.position.set(Math.cos(a) * r * e, 7 + Math.sqrt(Math.max(0, 1 - e * e)) * r, Math.sin(a) * r * e); g.add(d); }
    return g;
  }
  function prop(T3, kind, R, S) {
    const g = new T3.Group(), M2 = (c, o = {}) => new T3.MeshStandardMaterial({ color: c, roughness: 0.8, ...o }), add = (geo, m, x, y, z) => { const me = new T3.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = true; g.add(me); return me; };
    if (kind === 'tree') { add(new T3.CylinderGeometry(3, 4, 30, 8), M2('#6a4424'), 0, 15, 0); add(new T3.IcosahedronGeometry(20, 0), M2(R() < 0.3 ? '#3f9a3a' : '#2f7a34', { flatShading: true }), 0, 42, 0); }
    else if (kind === 'bush') add(new T3.IcosahedronGeometry(12, 0), M2('#2f8a3a', { flatShading: true }), 0, 8, 0);
    else if (kind === 'flower') { for (let k = 0; k < 6; k++) { const x = (R() - 0.5) * 30, z = (R() - 0.5) * 30; add(new T3.CylinderGeometry(0.5, 0.5, 8, 4), M2('#3a8a3a'), x, 4, z); add(new T3.SphereGeometry(3, 8, 6), M2(['#ff6a9a', '#ffd23f', '#ffffff', '#b07cff'][k % 4]), x, 9, z); } }
    else if (kind === 'mushroom') { add(new T3.CylinderGeometry(2, 3, 8, 8), M2('#f4ede1'), 0, 4, 0); add(new T3.SphereGeometry(8, 14, 8, 0, 6.3, 0, 1.6), M2('#e5484d'), 0, 8, 0); }
    else if (kind === 'palm') { let y = 0, x = 0; const lean = (R() - 0.5) * 0.5; for (let k = 0; k < 6; k++) { add(new T3.CylinderGeometry(2.6 - k * 0.2, 3 - k * 0.2, 9, 7), M2('#8a6a3a'), x, y + 4.5, 0).rotation.z = lean; y += 8.6; x -= lean * 8; } for (let k = 0; k < 7; k++) { const lf = add(new T3.ConeGeometry(4, 26, 4), M2('#2f8a3a', { flatShading: true }), x, y, 0); lf.rotation.z = Math.PI / 2.4; lf.rotation.y = k * 0.9; lf.position.x += Math.cos(k * 0.9) * 10; lf.position.z -= Math.sin(k * 0.9) * 10; } }
    else if (kind === 'barrel') add(new T3.CylinderGeometry(7, 7, 16, 12), M2('#7a4a22'), 0, 8, 0);
    else if (kind === 'crate') add(new T3.BoxGeometry(16, 16, 16), M2('#a8743f'), 0, 8, 0);
    else if (kind === 'chest') { add(new T3.BoxGeometry(18, 10, 12), M2('#7a4a22'), 0, 5, 0); add(new T3.BoxGeometry(18, 3, 12), M2('#ffd23f', { metalness: 0.6, roughness: 0.3 }), 0, 11, 0); }
    else if (kind === 'rock' || kind === 'rock2' || kind === 'lavarock') add(new T3.DodecahedronGeometry(10 + R() * 10, 0), M2(kind === 'rock2' ? '#4a3a7a' : kind === 'lavarock' ? '#2a1a16' : '#8a8076', { flatShading: true, emissive: kind === 'lavarock' ? '#ff3a00' : '#000', emissiveIntensity: kind === 'lavarock' ? 0.25 : 0 }), 0, 6, 0);
    else if (kind === 'cactus') { add(new T3.CylinderGeometry(4, 4, 34, 8), M2('#3f8a4a'), 0, 17, 0); add(new T3.CylinderGeometry(2.5, 2.5, 14, 8), M2('#3f8a4a'), 7, 20, 0).rotation.z = 0.2; add(new T3.CylinderGeometry(2.5, 2.5, 12, 8), M2('#3f8a4a'), -7, 16, 0).rotation.z = -0.2; }
    else if (kind === 'pyramid') { const p = add(new T3.ConeGeometry(40, 50, 4), M2('#d8a95e', { flatShading: true }), 0, 25, 0); p.rotation.y = Math.PI / 4; }
    else if (kind === 'column') { add(new T3.CylinderGeometry(5, 5, 36, 10), M2('#e0d0a8'), 0, 18, 0); add(new T3.BoxGeometry(14, 4, 14), M2('#e0d0a8'), 0, 37, 0); }
    else if (kind === 'pine') { add(new T3.CylinderGeometry(2, 3, 10, 6), M2('#5a3a22'), 0, 5, 0); for (let k = 0; k < 3; k++) add(new T3.ConeGeometry(16 - k * 4, 18, 8), M2(k === 2 ? '#ffffff' : '#2a6a4a', { flatShading: true }), 0, 16 + k * 11, 0); }
    else if (kind === 'snowman') { add(new T3.SphereGeometry(10, 14, 10), M2('#ffffff'), 0, 9, 0); add(new T3.SphereGeometry(7, 14, 10), M2('#ffffff'), 0, 23, 0); add(new T3.CylinderGeometry(4, 4, 6, 10), M2('#222222'), 0, 32, 0); }
    else if (kind === 'iceberg' || kind === 'crystalIce') add(new T3.OctahedronGeometry(14 + R() * 8, 0), M2('#cfefff', { flatShading: true, roughness: 0.1, transparent: true, opacity: 0.9 }), 0, 12, 0);
    else if (kind === 'crystal') { const c = ['#a07cff', '#3ff0ff', '#ff3fa4'][Math.floor(R() * 3)]; for (let k = 0; k < 3; k++) { const m = add(new T3.OctahedronGeometry(6 + R() * 6, 0), M2(c, { emissive: c, emissiveIntensity: 0.6, flatShading: true }), (R() - 0.5) * 14, 10, (R() - 0.5) * 14); m.scale.y = 2; } }
    else if (kind === 'planet') { const pl = add(new T3.SphereGeometry(18, 20, 14), M2(['#ff8a5a', '#5ac8ff', '#ffd23f'][Math.floor(R() * 3)], { emissive: '#331144', emissiveIntensity: 0.3 }), 0, 70 + R() * 80, 0); const ring = new T3.Mesh(new T3.TorusGeometry(28, 2, 6, 40), M2('#e8d8ff')); ring.rotation.x = 1.2; pl.add(ring); }
    else if (kind === 'antenna') { add(new T3.CylinderGeometry(1.5, 2, 40, 6), M2('#9a9ab0', { metalness: 0.6 }), 0, 20, 0); add(new T3.SphereGeometry(3, 8, 6), M2('#ff3fa4', { emissive: '#ff3fa4', emissiveIntensity: 1 }), 0, 41, 0); }
    else if (kind === 'fire') { add(new T3.ConeGeometry(6, 18, 8), M2('#ff8a1f', { emissive: '#ff5a00', emissiveIntensity: 1 }), 0, 9, 0); add(new T3.ConeGeometry(3.5, 11, 8), M2('#ffe27a', { emissive: '#ffd23f', emissiveIntensity: 1 }), 0, 7, 0); }
    else if (kind === 'deadtree') { add(new T3.CylinderGeometry(2, 3, 28, 6), M2('#1a1010'), 0, 14, 0); add(new T3.CylinderGeometry(1, 1.5, 14, 5), M2('#1a1010'), 5, 24, 0).rotation.z = -0.8; }
    else return null;
    return g;
  }
  function ballMesh(T3, b, i) {
    const sk = b.sk || '', S = sty();
    const col = { gold: '#ffd23f', eis: '#bdf0ff', feuer: '#ff7a1f', galax: '#5a2aa8', smiley: '#ffd400', disco: '#c8d0dc' }[sk] || b.c;
    const m = new T3.MeshStandardMaterial({ color: col, roughness: sk === 'gold' || sk === 'disco' ? 0.2 : 0.35, metalness: sk === 'gold' || sk === 'disco' ? 0.8 : 0.05, emissive: sk === 'feuer' ? '#ff4a00' : sk === 'galax' ? '#3a1a8a' : S.glow ? col : '#000', emissiveIntensity: sk ? 0.5 : S.glow ? 0.25 : 0 });
    if (sk === 'fussball' || sk === 'regen' || sk === 'smiley') m.map = canvasTex(128, 64, (c, w, h) => { if (sk === 'regen') { ['#ff4d4d', '#ffb347', '#ffe14d', '#4dff88', '#4dc3ff', '#b04dff'].forEach((cc, k) => { c.fillStyle = cc; c.fillRect(k * w / 6, 0, w / 6 + 1, h); }); } else if (sk === 'fussball') { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; for (let k = 0; k < 7; k++) { c.beginPath(); c.arc((k * 37) % w, 14 + (k % 3) * 18, 7, 0, 7); c.fill(); } } else { c.fillStyle = '#ffd400'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2a00'; c.beginPath(); c.arc(w * 0.44, h * 0.38, 3, 0, 7); c.arc(w * 0.56, h * 0.38, 3, 0, 7); c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#3a2a00'; c.beginPath(); c.arc(w / 2, h * 0.5, 8, 0.3, 2.8); c.stroke(); } });
    if (m.map) m.color.set('#ffffff');
    const me = new T3.Mesh(new T3.SphereGeometry(BR, 24, 16), m); me.castShadow = true;
    if (i !== G.v.me) { m.transparent = true; m.opacity = 0.6; }
    return me;
  }
  function tagSprite(T3, txt, mine) { const t = canvasTex(256, 64, (c, w, h) => { c.font = '800 30px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 7; c.strokeStyle = 'rgba(0,0,0,.65)'; c.strokeText(txt, w / 2, h / 2); c.fillStyle = mine ? '#ffe27a' : '#ffffff'; c.fillText(txt, w / 2, h / 2); }); const s = new T3.Sprite(new T3.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(40, 10, 1); s.renderOrder = 10; return s; }
  function syncBalls() {
    const T = G.three, T3 = T.T3, v = G.v; const key = v.balls.map(b => b.n + b.sk + b.c).join('|') + v.me;
    if (T.ballKey === key) return; T.ballKey = key;
    for (const o of [...T.balls, ...T.tags]) T.scene.remove(o); T.balls = v.balls.map((b, i) => { const m = ballMesh(T3, b, i); T.scene.add(m); return m; });
    T.tags = v.balls.map((b, i) => { const s = tagSprite(T3, b.n.length > 12 ? b.n.slice(0, 11) + '…' : b.n, i === v.me); T.scene.add(s); return s; });
  }

  /* ---------- Eingabe: Zielen am Ball, sonst Kamera drehen/zoomen ---------- */
  function groundAt(cx, cy) { const T = G.three, el = T.r.domElement, r = el.getBoundingClientRect(); const ndc = new T.T3.Vector2((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); T.ray.setFromCamera(ndc, T.cam); const p = new T.T3.Vector3(); return T.ray.ray.intersectPlane(T.plane, p) ? [p.x + W / 2, p.z + H / 2] : null; }
  function screenOf(x, y) { const T = G.three, el = T.r.domElement, r = el.getBoundingClientRect(), p = new T.T3.Vector3(X(x), BR + (G.v ? Math.max(0, gz(curHole(), x, y)) : 0), Z(y)).project(T.cam); return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; }
  const zc = z => G.cam === 'ball' ? Math.max(0.45, Math.min(2.2, z)) : Math.max(0.3, Math.min(3.5, z));
  // wie weit vor dem Ball die Kamera hinschaut, damit der Ball um 'off' (Bogenmaß) unter der Bildmitte bleibt
  // Abstand hinter dem Ball: hinter einer nahen Bande entweder knapp davor bleiben oder so hoch gehen, dass man drüber schaut
  function camBack(h, b, ang, full) { let k = 6; while (k < full + 10 && M.inPoly(h.poly, b[0] - Math.cos(ang) * k, b[1] - Math.sin(ang) * k)) k += 6;
    if (k >= full) return { d: full, minH: 0 }; if (k >= 50) return { d: Math.max(40, k - 10), minH: 0 }; return { d: full, minH: 34 * full / Math.max(12, k) }; }
  function aheadFor(ht, d, off) { const a = Math.atan2(ht, d) - off; return a < 0.035 ? 520 : Math.max(0, Math.min(520, ht / Math.tan(a) - d)); }
  function initFree() { const T = G.three; if (!T) { G.fly = null; return; } const f = G.foc;
    if (f) { const h = curHole(), ang = G.camAng != null ? G.camAng : (h.path ? fwdAng(h, f[0], f[1]) : Math.atan2(h.cup[1] - f[1], h.cup[0] - f[0])); G.fly = { x: X(f[0]) - Math.cos(ang) * 210, y: f[2] + 150, z: Z(f[1]) - Math.sin(ang) * 210, yaw: ang, pitch: -Math.atan2(150, 210) }; return; }
    const L = T.camLook, P2 = T.camPos, dx = L.x - P2.x, dy = L.y - P2.y, dz = L.z - P2.z, d = Math.max(1, Math.hypot(dx, dy, dz));
    G.fly = { x: P2.x, y: P2.y, z: P2.z, yaw: Math.atan2(dz, dx), pitch: Math.max(-1.5, Math.min(0.6, Math.asin(dy / d))) }; }
  const flyKeys = {};
  window.addEventListener('keydown', e => { if (G.cam !== 'free' || /INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) return; flyKeys[e.key.toLowerCase()] = 1; if (/^(arrow|w$|a$|s$|d$|q$|e$| $)/.test(e.key.toLowerCase())) e.preventDefault(); });
  window.addEventListener('keyup', e => { delete flyKeys[e.key.toLowerCase()]; });
  function flyStep(dt) { // Flugkamera bewegen: Steuerknüppel, Höher/Tiefer, Tastatur
    const F = G.fly; if (!F) return; let fx = 0, sx = 0, up = G.flyUD || 0; const K = flyKeys;
    if (G.joy) { fx -= G.joy.y; sx += G.joy.x; }
    if (K.w || K.arrowup) fx += 1; if (K.s || K.arrowdown) fx -= 1; if (K.d || K.arrowright) sx += 1; if (K.a || K.arrowleft) sx -= 1; if (K.e || K[' ']) up += 1; if (K.q || K.shift) up -= 1;
    if (!fx && !sx && !up) return; const sp = Math.max(160, Math.min(1400, F.y * 1.6)) * dt, c = Math.cos(F.yaw), sn = Math.sin(F.yaw);
    F.x += (c * fx - sn * sx) * sp; F.z += (sn * fx + c * sx) * sp; F.y += up * sp * 0.8; clampFly(); }
  function clampFly() { const F = G.fly, T = G.three; if (!F || !T) return; const B0 = T.bbox, m = 1500; F.y = Math.max(10, Math.min(2600, F.y));
    const hw = B0.w / 2 + m, hh = B0.h / 2 + m; F.x = Math.max(X(B0.cx) - hw, Math.min(X(B0.cx) + hw, F.x)); F.z = Math.max(Z(B0.cy) - hh, Math.min(Z(B0.cy) + hh, F.z)); }
  function bindFly(stage) {
    const joy = stage.querySelector('[data-mgjoy]'), knob = joy && joy.querySelector('i'); if (!joy) return; let jid = null;
    const setJ = e => { const r = joy.getBoundingClientRect(), R = r.width / 2, dx = e.clientX - r.left - R, dy = e.clientY - r.top - R, L = Math.hypot(dx, dy), k = L > R * 0.8 ? R * 0.8 / L : 1; G.joy = { x: dx * k / (R * 0.8), y: dy * k / (R * 0.8) }; knob.style.transform = `translate(${dx * k}px,${dy * k}px)`; };
    joy.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); jid = e.pointerId; joy.setPointerCapture(e.pointerId); setJ(e); });
    joy.addEventListener('pointermove', e => { if (e.pointerId === jid) setJ(e); });
    const end = e => { if (e.pointerId !== jid) return; jid = null; G.joy = null; knob.style.transform = ''; }; joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
    stage.querySelectorAll('[data-mgud]').forEach(b => { const v = Number(b.dataset.mgud); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); G.flyUD = v; }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => { if (G.flyUD === v) G.flyUD = 0; }); });
  }
  // Vollbild: immer über die ganze Seite (bleibt beim Wischen/Zielen bestehen). Das echte Browser-Vollbild nur ohne Touch,
  // weil iPad/iPhone es bei einem Wisch nach unten (= Zurückziehen zum Schlagen) sofort beenden.
  const touchDev = () => (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
  function setFull(on) { const m = document.querySelector('.mg'); if (!m) return; G.full = on ? 1 : 0; m.classList.toggle('mg-full', !!on); document.documentElement.classList.toggle('mg-noscroll', !!on);
    const fe = document.fullscreenElement || document.webkitFullscreenElement;
    try { if (on && !fe && !touchDev()) { const rq = m.requestFullscreen || m.webkitRequestFullscreen; if (rq) { const p = rq.call(m); if (p && p.catch) p.catch(() => {}); } } else if (!on && fe) { const ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex) { const p = ex.call(document); if (p && p.catch) p.catch(() => {}); } } } catch {}
    const b = m.querySelector('[data-mgfull]'); if (b) b.classList.toggle('on', !!on); setTimeout(size, 60); setTimeout(size, 400); }
  for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => { setTimeout(size, 60); setTimeout(size, 400); });
  setInterval(() => { if (!G.full || document.querySelector('.mg.mg-full')) return; const m = document.querySelector('.mg'); if (m) { m.classList.add('mg-full'); size(); } else { G.full = 0; document.documentElement.classList.remove('mg-noscroll'); } }, 800);
  function bindInput(el) {
    const P = new Map(); let pinch = null, orbit = null;
    el.addEventListener('pointerdown', e => {
      el.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]);
      if (P.size === 2) { G.aim = null; const [a, b] = [...P.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: G.zoom, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; orbit = null; return; }
      if (G.v && G.v.phase === 'play' && G.place) { const g = groundAt(e.clientX, e.clientY); if (g) { const h = curHole(); G.place.x = Math.round(g[0]); G.place.y = Math.round(g[1]); if (G.place.a == null) G.place.a = Math.atan2(h.cup[1] - g[1], h.cup[0] - g[0]); placePreview(); buildPanel(document.getElementById('stage') || document.body, G.v); } return; }
      const me = myBall(), pos = me ? ballPosNow(G.v.me) : null; if (G.three) G.three.plane.constant = -(pos ? Math.max(0, gz(curHole(), pos[0], pos[1])) : 0) - 0.5;
      if (pos && canShoot()) { const [sx, sy] = screenOf(pos[0], pos[1]), g = groundAt(e.clientX, e.clientY); if (Math.hypot(sx - e.clientX, sy - e.clientY) < 80 || (g && Math.hypot(g[0] - pos[0], g[1] - pos[1]) < 40)) { const r = el.getBoundingClientRect(); G.aim = { id: e.pointerId, bx: pos[0], by: pos[1], ang: null, px0: e.clientX, py0: e.clientY, px: e.clientX, py: e.clientY, full: Math.max(110, Math.min(r.width, r.height) * 0.42), camAng: G.camAng }; return; } }
      orbit = { x: e.clientX, y: e.clientY, o: G.orb, z: G.zoom };
    });
    el.addEventListener('pointermove', e => {
      if (!P.has(e.pointerId)) return; P.set(e.pointerId, [e.clientX, e.clientY]);
      if (pinch && P.size >= 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        if (G.cam === 'free' && G.fly) { // zwei Finger: auseinander = nach vorn fliegen, gemeinsam schieben = seitlich und hoch/runter
          const F = G.fly, k = Math.max(0.6, F.y / 160), c = Math.cos(F.yaw), sn = Math.sin(F.yaw), cp = Math.cos(F.pitch), fw = (d - pinch.d) * 2.2 * k, dx = mx - pinch.mx, dy = my - pinch.my;
          F.x += c * cp * fw + sn * dx * k; F.z += sn * cp * fw - c * dx * k; F.y += Math.sin(F.pitch) * fw + dy * k; clampFly(); pinch.d = d; pinch.mx = mx; pinch.my = my; return; }
        G.zoom = zc(pinch.z * pinch.d / Math.max(20, d)); return; }
      if (G.aim && e.pointerId === G.aim.id) { const a = G.aim; a.px = e.clientX; a.py = e.clientY; // Richtung über den Boden, Stärke über die Wischlänge auf dem Bildschirm
        const g = groundAt(e.clientX, e.clientY), d = g ? Math.hypot(a.bx - g[0], a.by - g[1]) : 0;
        if (g && d > 3) a.ang = Math.atan2(a.by - g[1], a.bx - g[0]);
        else if (!g) { const sb = screenOf(a.bx, a.by), sa = screenOf(a.bx + 50, a.by), sc = screenOf(a.bx, a.by + 50), vx = sb[0] - e.clientX, vy = sb[1] - e.clientY; const m = [[sa[0] - sb[0], sc[0] - sb[0]], [sa[1] - sb[1], sc[1] - sb[1]]], det = m[0][0] * m[1][1] - m[0][1] * m[1][0]; if (Math.abs(det) > 1e-6) { const wx = (vx * m[1][1] - vy * m[0][1]) / det, wy = (m[0][0] * vy - m[1][0] * vx) / det; a.ang = Math.atan2(wy, wx); } }
        return; }
      if (orbit && G.cam === 'free' && G.fly) { G.fly.yaw += (e.clientX - orbit.x) * 0.005; G.fly.pitch = Math.max(-1.5, Math.min(0.6, G.fly.pitch - (e.clientY - orbit.y) * 0.005)); orbit.x = e.clientX; orbit.y = e.clientY; }
      else if (orbit) { G.orb = orbit.o - (e.clientX - orbit.x) * 0.008; G.zoom = zc(orbit.z * Math.exp((e.clientY - orbit.y) * 0.004)); }
    });
    const up = e => {
      P.delete(e.pointerId); if (P.size < 2) pinch = null; if (!P.size) orbit = null;
      const a = G.aim; if (!a || e.pointerId !== a.id) return; G.aim = null;
      const s = shotOf(a); if (!s || e.type === 'pointercancel' || !canShoot()) return;
      G.pend = Date.now(); act({ type: 'shot', ang: s.ang, pow: s.pow });
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); if (G.cam === 'free' && G.fly) { const F = G.fly, k = -e.deltaY * Math.max(0.6, F.y / 160) * 0.8; F.x += Math.cos(F.yaw) * Math.cos(F.pitch) * k; F.z += Math.sin(F.yaw) * Math.cos(F.pitch) * k; F.y += Math.sin(F.pitch) * k; clampFly(); return; } G.zoom = zc(G.zoom * Math.exp(e.deltaY * 0.001)); }, { passive: false });
    el.addEventListener('dblclick', () => { G.orb = 0; G.zoom = 1; if (G.cam === 'free') { const T = G.three; if (T) { T.camPos.set(T.camPos.x, T.camPos.y, T.camPos.z); } initFree(); } });
  }
  // Zurückziehen wie bei einer Schleuder: der Ball rollt entgegen der Zugrichtung
  function shotOf(a) { if (a.ang == null) return null; const L = Math.hypot(a.px - a.px0, a.py - a.py0), pow = Math.min(1, L / a.full); return pow < 0.05 ? null : { ang: a.ang, pow }; }

  /* ---------- Bälle animieren (Pfad vom Server) ---------- */
  function ballPos(i, now) {
    const v = G.v, a = G.anim[i], b = v.balls[i];
    if (a) {
      const f = (now - a.t0) / 1000 * FPS, n = a.p.length / 2 - 1;
      if (f >= n) { endAnim(i, a); return a.o === 'in' ? null : a.o === 'stop' ? [a.p[n * 2], a.p[n * 2 + 1]] : [b.x, b.y]; }
      const k = Math.floor(f), u = f - k, k2 = Math.min(n, k + 1);
      if (a.j.includes(k2) && !a.tp?.[k2]) { (a.tp = a.tp || {})[k2] = 1; sfx.tele(); burst(a.p[k2 * 2], a.p[k2 * 2 + 1], ['#22c4ff', '#b07cff', '#ffffff'], 24); }
      if (a.j.includes(k2)) return a.z ? [a.p[k * 2], a.p[k * 2 + 1], a.z[k]] : [a.p[k * 2], a.p[k * 2 + 1]];
      const q = [a.p[k * 2] + (a.p[k2 * 2] - a.p[k * 2]) * u, a.p[k * 2 + 1] + (a.p[k2 * 2 + 1] - a.p[k * 2 + 1]) * u]; if (a.z) q.push(a.z[k] + (a.z[k2] - a.z[k]) * u); return q;
    }
    return b.in ? null : [b.x, b.y];
  }
  const ballPosNow = i => ballPos(i, performance.now());
  function endAnim(i, a) {
    delete G.anim[i]; const v = G.v, n = a.p.length / 2 - 1, x = a.p[n * 2], y = a.p[n * 2 + 1], mine = i === v.me, h = curHole(), S = sty();
    if (a.o === 'in') { burst(x, y, ['#ffe27a', '#ff5a5f', '#3dd6ff', '#5dff8a', '#ffffff', '#ff7ad9'], mine ? 80 : 30, 1.6); if (mine) { sfx.cup(); pop(M.label(a.s, h.par) + (a.s === 1 ? ' 🎉' : ' ⛳')); if (navigator.vibrate) navigator.vibrate([40, 60, 40]); } }
    else if (a.o === 'water') { burst(x, y, S.lava ? ['#ffb03a', '#ff5a1f', '#fff2a0'] : S.glow ? ['#a07cff', '#ffffff'] : ['#9fdcff', '#ffffff', '#3d9be0'], mine ? 50 : 20, 1.2); if (mine) { sfx.splash(); pop(S.lava ? 'Zisch! Lava · +1 Strafschlag' : S.glow ? 'Ins Schwarze Loch! +1 Strafschlag' : 'Platsch! +1 Strafschlag', true); } }
    else if (a.o === 'out' && mine) pop('Aus! Zurück zum letzten Punkt', true);
    else if (mine && v.balls[i] && v.balls[i].done && !v.balls[i].in) pop('8 Schläge – Maximum', true);
  }
  function burst(x, y, cols, n, sp = 1) {
    const T = G.three; if (!T) return; const T3 = T.T3;
    for (let k = 0; k < n; k++) { const m = new T3.Mesh(new T3.SphereGeometry(1.2, 6, 4), new T3.MeshBasicMaterial({ color: cols[k % cols.length], transparent: true })); m.position.set(X(x), 4, Z(y)); const a = Math.random() * 6.28, s = (0.6 + Math.random()) * sp; m.userData = { vx: Math.cos(a) * s * 2, vy: 2 + Math.random() * 3 * sp, vz: Math.sin(a) * s * 2, life: 1 }; T.scene.add(m); T.parts.push(m); }
  }

  /* ---------- Bild für Bild ---------- */
  let raf = null;
  function loop() { if (raf) return; const go = () => { raf = null; if (!room || room.game !== 'minigolf' || !G.three || !G.three.r.domElement.isConnected) { if (G.three && !G.three.r.domElement.isConnected) { G.three.r.dispose(); G.three = null; } return; } frame(); raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); }
  function frame() {
    const T = G.three, T3 = T.T3, v = G.v; if (!v) return;
    buildHole(); syncBalls();
    for (const o of T.dyn.extras || []) { if (o.userData.spin) o.rotation.y += 0.016 * o.userData.spin; if (o.userData.pulse) o.userData.pulse.material.emissiveIntensity = 0.5 + Math.sin(performance.now() / 160) * 0.3; if (o.userData.pulse2) o.userData.pulse2.scale.setScalar(1 + Math.sin(performance.now() / 300) * 0.05); }
    const now = performance.now(), t = v.el / 1000 + (Date.now() - G.vAt) / 1000, h = curHole();
    for (const d of T.dyn.mills) d.rot.rotation.y = -M.millAng(d.m, t);
    for (const d of T.dyn.movers) { const [ox, oy] = M.moverAt(d.m, t), mx = d.m.r[0] + ox + d.m.r[2] / 2, my = d.m.r[1] + oy + d.m.r[3] / 2; d.mesh.position.set(X(mx), 5.5 + Math.max(0, gz(h, mx, my)), Z(my)); }
    for (const g of T.dyn.tele) g.rotation.y = t * 2;
    for (const s of T.dyn.slopes) { s.t.offset.x = -(t * 0.6) % 1; }
    for (const m of T.dyn.water) m.material.emissiveIntensity = (sty().lava ? 0.8 : 0.35) + Math.sin(t * 2) * 0.15;
    if (T.dyn.flag) { const p = T.dyn.flag.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k); p.setZ(k, Math.sin(x * 0.35 + t * 5) * x * 0.12); } p.needsUpdate = true; }
    // Bälle
    let mine = null, mineZ = 0; const BP = [];
    v.balls.forEach((b, i) => { const m = T.balls[i], tag = T.tags[i]; if (!m) return; const p = (b.off && !G.anim[i]) ? null : ballPos(i, now); m.visible = tag.visible = !!p; if (!p) return; const px = X(p[0]), pz = Z(p[1]);
      if (m.userData.lx != null) { const dx = px - m.userData.lx, dz = pz - m.userData.lz, d = Math.hypot(dx, dz); if (d > 0.01 && d < 30) m.rotateOnWorldAxis(new T3.Vector3(dz / d, 0, -dx / d), d / BR); }
      const bz = p.length > 2 ? p[2] : gz(h, p[0], p[1]); m.userData.lx = px; m.userData.lz = pz; m.position.set(px, BR + bz, pz); tag.position.set(px, BR + 16 + bz, pz); BP[i] = [p[0], p[1], bz]; if (i === v.me) { mine = p; mineZ = bz; }
      if (G.anim[i] && T.trail) { T.trail.push({ x: px, y: BR + bz, z: pz, c: b.c, t: now }); } });
    // Kamera-Ziel: der eigene Ball, solange er im Spiel ist – danach (oder als Zuschauer) ein anderer Spieler
    const alive = i => { const b = v.balls[i]; return b && BP[i] && (!b.off || G.anim[i]) && (!(b.in || b.done) || G.anim[i]); };
    let fi = v.me >= 0 && alive(v.me) ? v.me : -1, watching = false;
    if (fi < 0) { if (G.watch != null && alive(G.watch) && G.watch !== v.me) fi = G.watch; else { fi = v.balls.findIndex((b, i) => i !== v.me && alive(i)); G.watch = fi >= 0 ? fi : null; } watching = fi >= 0; }
    let foc = fi >= 0 ? BP[fi] : (mine ? [mine[0], mine[1], mineZ] : null), focZ = foc ? foc[2] : 0; if (foc) G.foc = foc;
    { const wl = document.querySelector('[data-mgwl]'), tx = watching ? `👀 Du schaust <b>${esc(v.balls[fi].n)}</b> zu${v.balls.filter((b, i) => i !== v.me && alive(i)).length > 1 ? ' · unten anderen Spieler antippen' : ''}` : '';
      if (wl && wl.dataset.t !== tx) { wl.dataset.t = tx; wl.innerHTML = tx; wl.hidden = !tx; }
      if (G.watchShown !== (watching ? fi : -1)) { G.watchShown = watching ? fi : -1; document.querySelectorAll('[data-mgchips] [data-mgw]').forEach(c => c.classList.toggle('watch', Number(c.dataset.mgw) === G.watchShown)); } }
    // Zielhilfe
    const ring = T.dyn.ring, arrow = T.dyn.arrow, pw = document.querySelector('[data-mgpw]');
    ring.visible = !!(mine && canShoot() && !G.aim); if (ring.visible) { ring.position.set(X(mine[0]), mineZ + 0.5, Z(mine[1])); ring.scale.setScalar(1 + Math.sin(now / 250) * 0.15); }
    const sh = mine && G.aim ? shotOf(G.aim) : null; arrow.visible = !!sh;
    if (sh) { const L = 30 + sh.pow * 160, ux = Math.cos(sh.ang), uy = Math.sin(sh.ang); arrow.scale.set(L, 1, 1); arrow.position.set(X(mine[0] + ux * (L / 2 + 8)), mineZ + 0.6, Z(mine[1] + uy * (L / 2 + 8))); arrow.rotation.z = -sh.ang; arrow.material.color.setHSL((120 - sh.pow * 120) / 360, 0.9, 0.6); }
    if (pw) { pw.style.display = sh ? 'block' : 'none'; if (sh) { pw.querySelector('i').style.width = Math.round(sh.pow * 100) + '%'; pw.querySelector('b').textContent = Math.round(sh.pow * 100) + ' %'; } }
    // Spur hinter rollenden Bällen
    if (!T.trail) { T.trail = []; T.trailM = []; }
    T.trail = T.trail.filter(q => now - q.t < 380); while (T.trailM.length < T.trail.length) { const m = new T3.Mesh(new T3.SphereGeometry(BR * 0.7, 8, 6), new T3.MeshBasicMaterial({ transparent: true, depthWrite: false })); T.scene.add(m); T.trailM.push(m); }
    T.trailM.forEach((m, k) => { const q = T.trail[k]; m.visible = !!q; if (!q) return; const f = 1 - (now - q.t) / 380; m.position.set(q.x, q.y, q.z); m.scale.setScalar(0.4 + f * 0.6); m.material.color.set(q.c); m.material.opacity = f * 0.35; });
    // Teilchen
    T.parts = T.parts.filter(m => { const u = m.userData; u.life -= 0.02; m.position.x += u.vx; m.position.y += u.vy; m.position.z += u.vz; u.vy -= 0.18; u.vx *= 0.97; u.vz *= 0.97; m.material.opacity = Math.max(0, u.life); if (u.life <= 0 || m.position.y < -10) { T.scene.remove(m); m.geometry.dispose(); m.material.dispose(); return false; } return true; });
    // Kamera
    const B0 = T.bbox, aspect = T.cam.aspect;
    let look, pos;
    if (G.cam === 'ball' && foc) { // nah dran: tief hinter dem Ball und weit nach vorn schauen, weiter weg: höher
      const ang = G.aim && G.aim.camAng != null ? G.aim.camAng : fwdAng(h, foc[0], foc[1]) + G.orb; G.camAng = ang; /* beim Zielen bleibt die Kamera stehen */
      const u = Math.max(0, Math.min(1, (G.zoom - 0.45) / 1.75)), cb = camBack(h, foc, ang, (h.long ? 170 : 140) * G.zoom), d = cb.d;
      const ht = Math.max(d * (0.14 + u * 0.56) + 10, cb.minH), ahead = aheadFor(ht, d, 0.23);
      look = new T3.Vector3(X(foc[0]) + Math.cos(ang) * ahead, focZ, Z(foc[1]) + Math.sin(ang) * ahead); pos = new T3.Vector3(X(foc[0]) - Math.cos(ang) * d, ht + focZ, Z(foc[1]) - Math.sin(ang) * d); }
    else if (G.cam === 'free' && G.fly) { // Flugkamera: frei über die ganze Map
      flyStep(Math.min(0.05, (now - (T.lastFly || now)) / 1000)); const F = G.fly, cp = Math.cos(F.pitch); pos = new T3.Vector3(F.x, F.y, F.z);
      const gy = Math.max(0, gz(h, F.x + W / 2, F.z + H / 2)); if (pos.y < gy + 10) { F.y = pos.y = gy + 10; }
      const L = Math.max(120, F.y * 1.4); look = new T3.Vector3(F.x + Math.cos(F.yaw) * cp * L, F.y + Math.sin(F.pitch) * L, F.z + Math.sin(F.yaw) * cp * L); T.snap = true; }
    else { // Draufsicht: Ball in der Mitte; weit weg steil von oben, nah dran flach hinter dem Ball mit Blick nach vorn
      const base = h.long && foc ? fwdAng(h, foc[0], foc[1]) : Math.atan2(h.cup[1] - h.start[1], h.cup[0] - h.start[0]), ang = base + G.orb, d = (h.long ? 520 : h.big ? 440 : 360) * G.zoom;
      const u = Math.max(0, Math.min(1, (G.zoom - 0.3) / 1.3)), hf = 0.62 + (1 - u) * 0.38, vf = 0.2 + u * 0.62, ahead0 = 0;
      const c = foc || [B0.cx, B0.cy], cz = foc ? focZ : 0, cb = foc && u < 0.4 ? camBack(h, foc, ang, d * hf) : { d: d * hf, minH: 0 }, dh = cb.d;
      const ht = Math.max(dh * vf / hf + 12, cb.minH), ahead = ahead0 + aheadFor(ht, dh, 0.23 * (1 - u)); look = new T3.Vector3(X(c[0]) + Math.cos(ang) * ahead, cz, Z(c[1]) + Math.sin(ang) * ahead); pos = new T3.Vector3(X(c[0]) - Math.cos(ang) * dh, cz + ht, Z(c[1]) - Math.sin(ang) * dh); }
    T.lastFly = now;
    if (T.snap) { T.camPos.copy(pos); T.camLook.copy(look); T.snap = false; } else { T.camPos.lerp(pos, 0.08); T.camLook.lerp(look, 0.1); }
    T.cam.position.copy(T.camPos); T.cam.lookAt(T.camLook);
    if (h.long) { const sc = T.sun.shadow.camera, e2 = Math.round(G.cam === 'ball' ? 520 : Math.min(Math.max(T.bbox.w, T.bbox.h) / 2 + 160, Math.max(520, T.camPos.distanceTo(T.camLook) * 1.1)) / 40) * 40; if (sc.right !== e2) { sc.left = sc.bottom = -e2; sc.right = sc.top = e2; sc.updateProjectionMatrix(); } const tx = T.camLook.x, tz = T.camLook.z; T.sun.target.position.set(tx, 0, tz); T.sun.position.set(tx - 260, 560, tz + 300); }
    T.r.render(T.scene, T.cam);
    clock();
  }
  function clock() {
    const v = G.v, wall = Date.now();
    const cb = document.querySelector('[data-mgcdb]'); if (cb && deadline) cb.textContent = '⏱ ' + Math.max(0, Math.ceil((deadline - wall) / 1000)) + ' s';
    const cd = document.querySelector('[data-mgcd]'); if (cd) { const l = deadline && (v.phase === 'play' || v.phase === 'build') ? Math.max(0, Math.ceil((deadline - wall) / 1000)) : null; const tx = l == null ? '' : `⏱ ${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}`; if (cd.textContent !== tx) { cd.textContent = tx; cd.classList.toggle('low', l != null && l <= 15); } }
    const nx = document.querySelector('[data-mgnx]'); if (nx && deadline) { const tx = String(Math.max(0, Math.ceil((deadline - wall) / 1000))); if (nx.textContent !== tx) nx.textContent = tx; }
  }

  /* ---------- Rahmen: Anzeige, Tafeln ---------- */
  function minigolf(stage, v) {
    const fresh = stage.dataset.mode !== 'minigolf' || G.id !== room.id || !stage.querySelector('[data-mgcv]');
    G.v = v; G.vAt = Date.now();
    if (fresh) { G.id = room.id; G.anim = {}; G.hole = -1; G.ovKey = ''; build(stage); }
    if (v.hole !== G.hole || (G.lastPhase === 'build' && v.phase === 'play')) { if (v.hole !== G.hole) { G.anim = {}; G.pend = 0; G.aim = null; G.place = null; } G.hole = v.hole; if (v.phase === 'play' || v.phase === 'build') banner(); if (G.three) placePreview(); }
    G.lastPhase = v.phase;
    const h = curHole(), me = myBall(), A = AREAS[baseC(v.course)] || AREAS.garten, HL = holes();
    stage.querySelector('[data-mghud]').innerHTML = `<span>${A.e} Bahn ${v.hole + 1}/${HL.length} · <b>${esc(h.name)}</b> · Par ${h.par}${v.mode === 'chaos' ? ' · 🌀 Chaos' : ''}</span><span>${me ? `Schlag ${me.s}` : '👀 Zuschauer'}</span><span class="cd" data-mgcd></span>`;
    G.watchShown = null; stage.querySelector('[data-mgchips]').innerHTML = v.balls.map((b, i) => `<span data-mgw="${i}" class="${i === v.me ? 'me' : ''} ${b.off ? 'off' : ''} ${b.in ? 'in' : ''}" style="--c:${b.c}"><i></i>${esc(b.n)}${i === v.me ? ' (du)' : ''} · ${b.in ? '✓' : b.done ? '✗' : '⛳'} ${b.s} · Σ ${b.tot}</span>`).join('');
    stage.querySelector('[data-mgtip]').textContent = v.me < 0 ? `Du schaust zu – ${A.n}` : v.mode === 'chaos' && v.phase === 'play' && !me.done ? 'Chaos: Oben deine Fähigkeiten – jede kannst du pro Bahn einmal jederzeit setzen. Alle 3 Bahnen kommt eine neue dazu.' : v.phase !== 'play' ? '' : me.in ? 'Eingelocht! Warte, bis die anderen fertig sind.' : me.done ? 'Maximum erreicht (8 Schläge) – warte auf die anderen.'
      : 'Tippe auf deinen Ball und zieh nach hinten (wie eine Schleuder). ' + (G.cam === 'free' ? 'Flugkamera: links der Steuerknüppel zum Fliegen, rechts ⬆️⬇️ für die Höhe, wischen schaut dich um, zwei Finger auseinander fliegen nach vorn.' : 'Daneben wischen dreht die Kamera, zwei Finger zoomen.') + ' Oben rechts: 🕹️ frei, 🎥 Ball, 🗺️ Draufsicht, ⛶ Vollbild.';
    stage.querySelectorAll('[data-mgcam]').forEach(b => b.classList.toggle('on', b.dataset.mgcam === G.cam));
    { const fl = stage.querySelector('[data-mgfly]'); if (fl) fl.hidden = G.cam !== 'free'; }
    overlay(stage, v); buildPanel(stage, v);
    const ag = stage.querySelector('[data-mgagain]');
    ag.innerHTML = v.phase === 'end' ? `<div style="text-align:center">${isHost() ? `<div style="margin-bottom:8px">${modeBtns()}</div><div style="margin-bottom:8px">${sizeBtns()}</div><div style="margin-bottom:8px">${holeBtns()}</div><div class="mg-areas" style="margin-bottom:8px">${areaBtns()}</div><button class="btn" data-mgstart="1">Neue Runde</button>` : `<p class="note">${esc(nameOf(room.host))} kann eine neue Runde starten.</p>`}</div>` : '';
    size(); if (G.three) loop();
  }
  function buildPanel(stage, v) { // Chaos: Fähigkeiten-Leiste während der Bahn – jede Fähigkeit einmal pro Bahn
    const box = stage.querySelector('[data-mgcv]'); let el = box.querySelector('.mg-build');
    if (v.mode !== 'chaos' || v.phase !== 'play' || v.me < 0 || !(v.inv || []).length) { if (el) el.remove(); if (G.place) { G.place = null; placePreview(); } return; }
    if (!el) { el = document.createElement('div'); el.className = 'mg-build'; box.appendChild(el); }
    const used = v.used || [], key = JSON.stringify([v.inv, used, G.place && G.place.k, G.place && G.place.x != null]); if (el.dataset.k === key) return; el.dataset.k = key;
    const it = G.place && M.ITEMS[G.place.k];
    el.innerHTML = `<div class="its">${v.inv.map(k => `<button class="${G.place && G.place.k === k ? 'on' : ''}" data-mgit="${k}" ${used.includes(k) ? 'disabled style="opacity:.35"' : ''} title="${esc(M.ITEMS[k].n)}">${M.ITEMS[k].e}<span class="nm"> ${M.ITEMS[k].n}</span></button>`).join('')}</div>
      ${it ? `<small>${G.place.x == null ? `Tippe auf die Bahn: ${esc(it.n)} – ${esc(it.d)}` : esc(it.d)}</small><div class="ctl">${G.place.x != null && it.rot ? '<button data-mgrot="-1">↺</button><button data-mgrot="1">↻</button>' : ''}${G.place.x != null ? '<button class="ok" data-mgput="1">✅ Setzen</button>' : ''}<button data-mgcancel="1">✕</button></div>` : ''}`;
  }
  function placePreview() {
    const T = G.three; if (!T) return; if (T.prev) { T.scene.remove(T.prev); T.prev = null; }
    if (!G.place || G.place.x == null) return; const o = extraMesh(T.T3, { k: G.place.k, x: G.place.x, y: G.place.y, a: G.place.a, by: 'Vorschau' }, sty()); o.traverse(m => { if (m.material) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = Math.min(m.material.opacity, 0.7); } }); T.prev = o; T.scene.add(o);
  }
  function banner() { const fx = document.querySelector('[data-mgfx]'); if (!fx || !G.v) return; const h = curHole(), A = AREAS[baseC(G.v.course)] || AREAS.garten; fx.innerHTML = `<div class="mg-ban"><b>${G.v.phase === 'build' ? '🛠 Bauphase' : 'Bahn ' + (G.v.hole + 1)}</b><small>${A.e} ${esc(A.n)} · ${esc(h.name)} · Par ${h.par}</small></div>`; }
  function pop(txt, bad) { const fx = document.querySelector('[data-mgfx]'); if (!fx) return; const d = document.createElement('div'); d.className = 'mg-pop' + (bad ? ' bad' : ''); d.textContent = txt; fx.appendChild(d); setTimeout(() => d.remove(), 1900); }
  const rel = n => (n > 0 ? '+' + n : n === 0 ? '±0' : String(n));
  function overlay(stage, v) {
    const ov = stage.querySelector('[data-mgov]'), HL = holes();
    const key = v.course + v.phase + v.hole + JSON.stringify(v.balls.map(b => [b.tot, b.card.length, b.off])) + (v.phase === 'score' && isHost() ? 'h' : '');
    if (key === G.ovKey) return; G.ovKey = key;
    if (v.phase === 'play' || v.phase === 'build') { ov.innerHTML = ''; return; }
    const parTo = n => HL.slice(0, n).reduce((a, h) => a + h.par, 0), order = v.balls.map((b, i) => ({ ...b, i })).sort((a, b) => a.tot - b.tot);
    if (v.phase === 'score') {
      const h = HL[v.hole], pt = parTo(v.hole + 1), nx = HL[v.hole + 1];
      ov.innerHTML = `<div class="mg-card"><h3>Bahn ${v.hole + 1} geschafft</h3><table><tr><th>#</th><th>Name</th><th>Bahn</th><th>Gesamt</th><th>Par</th></tr>
        ${order.map((b, r) => { const s = b.card[v.hole], lb = M.label(s, h.par); return `<tr class="${b.i === v.me ? 'me' : ''}"><td>${r + 1}.</td><td class="n">${esc(b.n)}</td><td>${s}<span class="lb ${s > h.par ? 'o' : ''}">${s >= M.MAXS && !b.in ? 'Max' : lb}</span></td><td>${b.tot}</td><td class="${b.tot - pt < 0 ? 'u' : b.tot - pt > 0 ? 'o' : ''}">${rel(b.tot - pt)}</td></tr>`; }).join('')}</table>
        <p class="note" style="margin:10px 0 4px">Nächste Bahn: <b>${esc(nx.name)}</b> (Par ${nx.par}) in <span data-mgnx></span> s</p>${isHost() ? '<button class="btn small" data-mgnext="1">Weiter ›</button>' : ''}</div>`;
    } else {
      const best = order.length ? order[0].tot : 0, win = order.filter(b => b.tot === best && !b.off), pt = parTo(HL.length);
      const half = (from, to) => `<table class="sc"><tr><th>Name</th>${HL.slice(from, to).map((_, i) => `<th>${from + i + 1}</th>`).join('')}</tr><tr><th>Par</th>${HL.slice(from, to).map(h => `<th>${h.par}</th>`).join('')}</tr>
        ${order.map(b => `<tr class="${b.i === v.me ? 'me' : ''}"><td class="n">${esc(b.n)}</td>${HL.slice(from, to).map((h, k) => { const s = b.card[from + k]; return `<td class="${s < h.par ? 'u' : s > h.par ? 'o' : ''}">${s == null ? '–' : s}</td>`; }).join('')}</tr>`).join('')}</table>`;
      ov.innerHTML = `<div class="mg-card"><h3>🏆 ${win.length ? win.map(b => esc(b.n)).join(' & ') : '–'} ${win.length > 1 ? 'gewinnen' : 'gewinnt'}!</h3><p class="note" style="margin:0 0 8px">${best} Schläge (${rel(best - pt)} zum Par ${pt})</p>${half(0, Math.min(9, HL.length))}${HL.length > 9 ? '<div style="height:6px"></div>' + half(9, HL.length) : ''}
        <p class="note" style="margin:8px 0 0">${order.map(b => `${esc(b.n)}: <b>${b.tot}</b>`).join(' · ')}</p></div>`;
    }
  }

  /* ---------- Schläge vom Server ---------- */
  function cast(d) {
    if (!G.v || !room || room.game !== 'minigolf' || d.h !== G.v.hole) return;
    const old = G.anim[d.i]; if (old) endAnim(d.i, old);
    G.anim[d.i] = { p: d.p, z: d.z || null, j: d.j || [], o: d.o, s: d.s, t0: performance.now() };
    if (d.i === G.v.me) { G.pend = 0; sfx.hit(d.p.length > 3 ? Math.min(1, Math.hypot(d.p[2] - d.p[0], d.p[3] - d.p[1]) / 20) : 0.2); }
  }

  /* ---------- Lobby: Gebiet wählen ---------- */
  let pickMode = 'klassisch'; try { pickMode = localStorage.getItem('fsg.mgMode') || 'klassisch'; } catch {}
  const modeBtns = () => `<div class="mg-modes"><button class="${pickMode === 'klassisch' ? 'on' : ''}" data-mgmode="klassisch">⛳ Klassisch<small>Ganz normal Minigolf</small></button><button class="${pickMode === 'chaos' ? 'on' : ''}" data-mgmode="chaos">🌀 Chaos <em style="font-style:normal;font-size:10px;background:#ff5fa2;padding:1px 6px;border-radius:99px">TEST</em><small>Alle 3 Bahnen neue Fähigkeiten zum Platzieren</small></button></div>`;
  // Spieler-Idee v108: Anzahl der Bahnen wählbar
  let pickHoles = 18; try { pickHoles = Number(localStorage.getItem('fsg.mgHoles')) || 18; } catch {}
  if (![6, 9, 12, 18].includes(pickHoles)) pickHoles = 18;
  const holeBtns = () => `<div class="mg-modes">${[6, 9, 12, 18].map(n => `<button class="${pickHoles === n ? 'on' : ''}" data-mgholes="${n}">${n === 18 ? '⛳' : n === 6 ? '⚡' : '🕒'} ${n} Bahnen<small>${n === 6 ? 'Kurze Runde' : n === 9 ? 'Halbe Runde' : n === 12 ? 'Mittellang' : 'Die volle Runde'}</small></button>`).join('')}</div>`;
  let pickSize = 'gross'; try { pickSize = localStorage.getItem('fsg.mgSize') || 'gross'; } catch {}
  const sizeBtns = () => `<div class="mg-modes"><button class="${pickSize === 'gross' ? 'on' : ''}" data-mgsize="gross">🏞️ Groß<small>Lange Strecken mit Kurven, Höhen, Sprüngen, Gabelungen und Tor-Wänden</small></button><button class="${pickSize === 'klein' ? 'on' : ''}" data-mgsize="klein">🧩 Klein<small>Die bisherigen, kompakten Bahnen</small></button></div>`;
  const courseKey = () => pickArea + (pickSize === 'gross' && AREAS[pickArea] && !AREAS[pickArea].test ? ':g' : '');
  let pickArea = 'garten'; try { pickArea = localStorage.getItem('fsg.mgArea') || 'garten'; } catch {}
  if (!AREAS[pickArea]) pickArea = 'garten';
  const AREA_BG = { hoch: 'linear-gradient(135deg,#5aa8ff,#4a5a6a)', garten: 'linear-gradient(135deg,#3f9a4a,#1f5a2c)', pirat: 'linear-gradient(135deg,#2a8fbf,#7a4a22)', wueste: 'linear-gradient(135deg,#e0a050,#9a5a24)', eis: 'linear-gradient(135deg,#7fc4ff,#3a6a9a)', all: 'linear-gradient(135deg,#3a1a8a,#0b0820)', vulkan: 'linear-gradient(135deg,#ff6a2a,#3a0a06)' };
  const areaBtns = () => Object.entries(AREAS).map(([k, a]) => `<button class="${k === pickArea ? 'on' : ''}" data-mgarea="${k}" style="background:${AREA_BG[k]}"><em>${a.test ? '🧪 TEST · 9 Bahnen' : Math.min(18, pickHoles) + ' Bahnen'}</em><span>${a.e}</span>${esc(a.n)}<small>${esc(a.d)}</small></button>`).join('');
  const lobby = () => `<div class="rt-lobby" style="margin-top:14px;padding:14px;border-radius:14px;background:var(--surface);border:1px solid var(--line);display:flex;flex-direction:column;gap:10px;align-items:center">
    <b>⛳ Modus</b>${isHost() ? modeBtns() : ''}${isHost() ? `<b>📏 Bahngröße</b>${sizeBtns()}<b>🔢 Anzahl Bahnen</b>${holeBtns()}` : ''}<b>🗺️ Gebiet</b><div class="mg-areas">${isHost() ? areaBtns() : Object.values(AREAS).map(a => `<button disabled style="opacity:.85;background:#2a2a3a"><span>${a.e}</span>${esc(a.n)}</button>`).join('')}</div>
    <small class="note" style="text-align:center">Alle spielen gleichzeitig mit eigenem Ball. 90 Sekunden pro Bahn, höchstens 8 Schläge. Gespielt werden die ersten ${pickHoles} Bahnen des Gebiets. ${isHost() ? '' : 'Der Gastgeber wählt das Gebiet.'}</small>
    ${isHost() && room.players.length < 2 ? '<button class="btn" data-mgstart="1">⛳ Allein spielen</button>' : ''}</div>`;
  window.LobbyOpt = Object.assign(window.LobbyOpt || {}, { minigolf: () => ({ course: courseKey(), mode: pickMode, holes: pickHoles }) });
  document.addEventListener('click', e => {
    if (!room || room.game !== 'minigolf') return;
    const ar = e.target.closest('[data-mgarea]'); if (ar) { pickArea = ar.dataset.mgarea; try { localStorage.setItem('fsg.mgArea', pickArea); } catch {} document.querySelectorAll('[data-mgarea]').forEach(b => b.classList.toggle('on', b.dataset.mgarea === pickArea)); return; }
    const md = e.target.closest('[data-mgmode]'); if (md) { pickMode = md.dataset.mgmode; try { localStorage.setItem('fsg.mgMode', pickMode); } catch {} document.querySelectorAll('[data-mgmode]').forEach(b => b.classList.toggle('on', b.dataset.mgmode === pickMode)); return; }
    const it = e.target.closest('[data-mgit]'); if (it) { G.place = G.place && G.place.k === it.dataset.mgit ? null : { k: it.dataset.mgit, x: null, y: null, a: null }; G.aim = null; placePreview(); buildPanel(document.getElementById('stage'), G.v); return; }
    if (e.target.closest('[data-mgcancel]')) { G.place = null; placePreview(); buildPanel(document.getElementById('stage'), G.v); return; }
    const ro = e.target.closest('[data-mgrot]'); if (ro && G.place) { G.place.a = (G.place.a || 0) + Number(ro.dataset.mgrot) * Math.PI / 4; placePreview(); return; }
    if (e.target.closest('[data-mgput]') && G.place && G.place.x != null) { act({ type: 'place', k: G.place.k, x: G.place.x, y: G.place.y, a: G.place.a || 0 }); G.place = null; placePreview(); return; }
    const hn = e.target.closest('[data-mgholes]'); if (hn) { pickHoles = Number(hn.dataset.mgholes) || 18; try { localStorage.setItem('fsg.mgHoles', pickHoles); } catch {} document.querySelectorAll('[data-mgholes]').forEach(b => b.classList.toggle('on', Number(b.dataset.mgholes) === pickHoles)); document.querySelectorAll('[data-mgarea] em').forEach(em => { if (!/TEST/.test(em.textContent)) em.textContent = pickHoles + ' Bahnen'; }); return; }
    const sz = e.target.closest('[data-mgsize]'); if (sz) { pickSize = sz.dataset.mgsize; try { localStorage.setItem('fsg.mgSize', pickSize); } catch {} document.querySelectorAll('[data-mgsize]').forEach(b => b.classList.toggle('on', b.dataset.mgsize === pickSize)); return; }
    const st = e.target.closest('[data-mgstart]'); if (st && isHost()) { send({ t: 'start', solo: 1, course: courseKey(), mode: pickMode, holes: pickHoles }); return; }
    const nx = e.target.closest('[data-mgnext]'); if (nx && isHost()) { act({ type: 'next' }); return; }
    if (e.target.closest('[data-mgfull]')) { setFull(!G.full); return; }
    const wc = e.target.closest('[data-mgchips] [data-mgw]'); if (wc && G.v) { const i = Number(wc.dataset.mgw), me = myBall(); if (i !== G.v.me && (!me || me.in || me.done)) { G.watch = i; G.watchShown = null; G.orb = 0; } return; }
    const cm = e.target.closest('[data-mgcam]'); if (cm) { G.cam = cm.dataset.mgcam; G.camUser = 1; G.orb = 0; G.zoom = 1; G.camAng = null; if (G.cam === 'free') initFree(); { const fl = document.querySelector('[data-mgfly]'); if (fl) fl.hidden = G.cam !== 'free'; } document.querySelectorAll('[data-mgcam]').forEach(b => b.classList.toggle('on', b.dataset.mgcam === G.cam)); }
  });
  window.addEventListener('resize', () => size());
  window.__mgScreen = (x, y) => (G.three ? screenOf(x, y) : null);
  window.__mgTest = { G };
  window.LobbyExtra = Object.assign(window.LobbyExtra || {}, { minigolf: lobby });
  const S2 = window.Spiele2 || (window.Spiele2 = { cast() {} });
  const oldCast = S2.cast.bind(S2);
  Object.assign(S2, { minigolf, cast(d) { if (d && d.g === 'golf') cast(d); else oldCast(d); } });
})();
