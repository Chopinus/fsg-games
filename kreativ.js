// Kreativ-Ecke: Malen nach Zahlen, Pixel Art und Puzzle (Solo, Fortschritt im Browser gespeichert)
(function () {
  'use strict';
  const B = window.KRB; if (!B) return;
  const q = (s, r = document) => r.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  const PROG = /^(pb|px|pz)\./;
  const LS = {
    get(k, d) { try { const v = localStorage.getItem('kr.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    raw(k, v) { try { if (v == null) localStorage.removeItem('kr.' + k); else localStorage.setItem('kr.' + k, JSON.stringify(v)); } catch {} },
    set(k, v) { if (PROG.test(k)) { if (v) v.t = Date.now(); queueSync(k, v); } LS.raw(k, v); },
  };
  // ---------- Fortschritt mit dem Konto abgleichen (auf jedem Gerät weitermalen) ----------
  const acct = () => (typeof konto !== 'undefined' && konto && konto.token ? konto : null);
  const api = (a, b) => (typeof kontoApi === 'function' ? kontoApi(a, b) : Promise.resolve({ error: 'offline' }));
  let dirtyP = {}, syncT = 0;
  function queueSync(k, v) { if (!acct()) return; dirtyP[k] = v; clearTimeout(syncT); syncT = setTimeout(pushSync, 2500); }
  function pushSync() { const a = acct(); if (!a || !Object.keys(dirtyP).length) return; const p = dirtyP; dirtyP = {}; api('kr_sync', { name: a.name, token: a.token, p }); }
  async function pullSync() {
    const a = acct(); if (!a) return false;
    const local = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('kr.') && PROG.test(k.slice(3))) { const v = LS.get(k.slice(3), null); if (v) local[k.slice(3)] = v; } } } catch {}
    const newest = Object.fromEntries(Object.entries(local).sort((x, y) => (y[1].t || 0) - (x[1].t || 0)).slice(0, 40));
    const r = await api('kr_sync', { name: a.name, token: a.token, done: LS.get('done', {}), p: newest }); if (!r || r.error) return false;
    let ch = false; const D = LS.get('done', {}); for (const [k, t] of Object.entries(r.done || {})) if (!D[k]) { D[k] = t; ch = true; } LS.raw('done', D);
    for (const [k, v] of Object.entries(r.p || {})) { const l = local[k]; if (!l || (l.t || 0) < (v.t || 0)) { LS.raw(k, v); ch = true; } }
    return ch;
  }
  const toastK = t => (window.toast ? window.toast(t) : 0);
  const confetti = n => { if (window.g3confetti) window.g3confetti(n || 140); };

  const css = `
  #kr{position:fixed;inset:0;z-index:9000;background:radial-gradient(ellipse at top,#2a1f4a,#0f0b1c 70%);color:#f4efff;display:flex;flex-direction:column;font-family:var(--body,system-ui)}
  #kr[hidden]{display:none}
  #kr .kh{display:flex;align-items:center;gap:8px;padding:max(10px,env(safe-area-inset-top)) 12px 8px;flex:none}
  #kr .kh h2{margin:0;flex:1;min-width:0;font:400 22px var(--display,system-ui);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #kr .ib{flex:none;min-width:42px;height:42px;border-radius:14px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#fff;font:700 18px system-ui;cursor:pointer;padding:0 10px;display:inline-flex;align-items:center;justify-content:center;gap:6px}
  #kr .ib.on{background:linear-gradient(135deg,#7a4dff,#3a8cff);border-color:transparent}
  #kr .ib:active{transform:scale(.93)}
  #kr .tabs{display:flex;gap:6px;padding:0 12px 8px;flex:none}
  #kr .tabs button{flex:1;border:0;border-radius:14px;padding:10px 6px;background:rgba(255,255,255,.07);color:#cfc4ea;font:800 14px system-ui;cursor:pointer}
  #kr .tabs button.on{background:linear-gradient(135deg,#ff5fa2,#7a4dff);color:#fff;box-shadow:0 6px 18px rgba(122,77,255,.4)}
  #kr .gal{flex:1;overflow-y:auto;padding:4px 0 30px;-webkit-overflow-scrolling:touch}
  #kr .row{margin:4px 0 14px} #kr .row h3{margin:0 14px 6px;font:800 15px system-ui;display:flex;gap:8px;align-items:baseline} #kr .row h3 small{color:#a99cc8;font-weight:600}
  #kr .strip{display:flex;gap:10px;overflow-x:auto;padding:4px 14px 8px;scroll-snap-type:x proximity;scrollbar-width:none} #kr .strip::-webkit-scrollbar{display:none}
  #kr .th{flex:none;scroll-snap-align:start;position:relative;width:150px;height:112px;border-radius:14px;overflow:hidden;background:#241b3a;border:0;padding:0;cursor:pointer;box-shadow:0 6px 16px rgba(0,0,0,.4);transition:transform .15s}
  #kr .th:active{transform:scale(.95)} #kr .th canvas,#kr .th img{width:100%;height:100%;display:block}
  #kr .th.emo{width:96px;height:96px;font-size:54px;display:grid;place-items:center;background:linear-gradient(160deg,#3a2d5c,#221a38)}
  #kr .th .bd{position:absolute;right:6px;bottom:6px;font:800 11px system-ui;padding:2px 7px;border-radius:99px;background:rgba(0,0,0,.6);color:#fff}
  #kr .th .bd.ok{background:#27c46a} #kr .th.gray canvas{filter:grayscale(.85) brightness(1.1) contrast(.8)} #kr .th.emo canvas{width:76px;height:76px;image-rendering:pixelated}
  #kr .big{display:flex;gap:10px;padding:2px 14px 12px;flex-wrap:wrap}
  #kr .big button{flex:1;min-width:150px;border:0;border-radius:16px;padding:14px;font:800 15px system-ui;color:#fff;cursor:pointer;background:linear-gradient(135deg,#ff8a3d,#ff3d7a);box-shadow:0 8px 20px rgba(255,61,122,.35)}
  #kr .big button.alt{background:linear-gradient(135deg,#3ac2ff,#7a4dff);box-shadow:0 8px 20px rgba(58,140,255,.35)}
  #kr .stage{flex:1;position:relative;overflow:hidden;touch-action:none}
  #kr .kr-view{position:absolute;inset:0;overflow:hidden;touch-action:none;background:repeating-conic-gradient(#efeaf7 0 25%,#f8f5fc 0 50%) 0 0/24px 24px}
  #kr .kr-in{position:absolute;left:0;top:0;transform-origin:0 0;box-shadow:0 10px 40px rgba(0,0,0,.35)}
  #kr .kr-in canvas{position:absolute;left:0;top:0;width:100%;height:100%;image-rendering:pixelated}
  #kr .kr-in canvas.sm{image-rendering:auto}
  #kr .zoom{position:absolute;right:10px;top:10px;display:flex;flex-direction:column;gap:6px;z-index:3}
  #kr .zoom .ib{background:rgba(20,14,36,.75);backdrop-filter:blur(6px)}
  #kr .pal{flex:none;display:flex;gap:8px;overflow-x:auto;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:rgba(15,10,28,.95);border-top:1px solid rgba(255,255,255,.1);scrollbar-width:none}
  #kr .pal::-webkit-scrollbar{display:none}
  #kr .sw{flex:none;position:relative;width:52px;height:52px;border-radius:50%;border:3px solid rgba(255,255,255,.25);cursor:pointer;display:grid;place-items:center;font:900 16px system-ui;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.7);transition:transform .15s}
  #kr .sw.on{transform:scale(1.15) translateY(-3px);border-color:#fff;box-shadow:0 0 0 3px #7a4dff,0 6px 16px rgba(0,0,0,.4)}
  #kr .sw.dn{opacity:.35} #kr .sw.dn::after{content:"✓";position:absolute;font-size:24px}
  #kr .sw small{position:absolute;bottom:-2px;right:-4px;font:800 10px system-ui;background:#1d1530;color:#fff;border-radius:99px;padding:1px 5px;text-shadow:none}
  #kr .prog{height:6px;background:rgba(255,255,255,.1);flex:none} #kr .prog i{display:block;height:100%;background:linear-gradient(90deg,#ff5fa2,#ffd23f);transition:width .3s}
  #kr .win{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center;padding:20px;pointer-events:none;z-index:5}
  #kr .win .bx{pointer-events:auto;background:rgba(20,14,36,.92);border:2px solid #ffd23f;border-radius:22px;padding:16px 18px;text-align:center;animation:krpop .5s cubic-bezier(.2,1.6,.4,1);box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #kr .win h3{margin:0 0 6px;font:400 26px var(--display,system-ui);color:#ffd23f}
  #kr .win .ib{display:inline-flex;margin:4px}
  @keyframes krpop{from{transform:scale(.5);opacity:0}}
  #kr .sheet{position:absolute;inset:0;z-index:9;background:rgba(5,3,12,.6);display:flex;align-items:flex-end;justify-content:center}
  #kr .sheet .pn{width:100%;max-width:560px;background:linear-gradient(180deg,#2a1f48,#151022);border-radius:24px 24px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));animation:krup .3s ease-out}
  @keyframes krup{from{transform:translateY(100%)}}
  #kr .sheet .pv{display:block;width:100%;max-height:38vh;object-fit:contain;border-radius:14px;margin-bottom:10px}
  #kr .opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px}
  #kr .opts button{border:0;border-radius:16px;padding:12px 8px;background:rgba(255,255,255,.08);color:#fff;font:800 15px system-ui;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px}
  #kr .opts button span{font-size:26px} #kr .opts button small{font-weight:600;color:#bfb3dd;font-size:12px}
  #kr .opts button:active{transform:scale(.95)}
  /* Puzzle */
  #kr .pz{position:absolute;inset:0;touch-action:none;overflow:hidden;cursor:move}
  #kr .pz .tb{position:absolute;left:0;top:0;transform-origin:0 0;border-radius:18px;background:radial-gradient(ellipse at center,rgba(122,77,255,.16),rgba(255,255,255,.03) 70%);box-shadow:inset 0 0 0 2px rgba(255,255,255,.08)}
  #kr .pz .bd{position:absolute;border-radius:6px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 2px rgba(255,255,255,.18)}
  #kr .pz .gh{position:absolute;opacity:0;transition:opacity .3s;border-radius:6px;pointer-events:none} #kr .pz.ghost .gh{opacity:.28}
  #kr .pc{position:absolute;touch-action:none;cursor:grab;filter:drop-shadow(0 3px 4px rgba(0,0,0,.45));will-change:transform}
  #kr .pc.drag{filter:drop-shadow(0 12px 14px rgba(0,0,0,.55));cursor:grabbing}
  #kr .pc.ok{filter:none;cursor:default} #kr .pc.snap{animation:krsnap .35s ease-out}
  #kr .pz.edges .pc.mid:not(.ok):not(.grp){opacity:0;pointer-events:none}
  @keyframes krsnap{50%{filter:drop-shadow(0 0 10px #ffd23f) brightness(1.3)}}
  #kr .pc canvas{display:block;width:100%;height:100%}
  `;

  let page = null, mode = 'malen', cleanup = null;
  const MODES = { malen: ['🎨', 'Malen nach Zahlen'], pixel: ['🟪', 'Pixel Art'], puzzle: ['🧩', 'Puzzle'] };
  function ensure() {
    if (page) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    page = document.createElement('div'); page.id = 'kr'; page.hidden = true; document.body.appendChild(page);
  }
  let PXD = null; // fertig vorberechnete Pixel-Motive (sehen auf jedem Gerät gleich aus)
  const pxData = () => PXD ? Promise.resolve(PXD) : fetch('kreativ_pixel.json?v=1').then(r => r.json()).then(j => (PXD = j)).catch(() => (PXD = {}));
  function open(m) { ensure(); mode = MODES[m] ? m : 'malen'; page.hidden = false; document.documentElement.style.overflow = 'hidden'; showGallery();
    Promise.all([pxData(), pullSync()]).then(([, ch]) => { if ((ch || mode === 'pixel') && !page.hidden && q('.gal', page)) showGallery(); }); }
  function close() { if (cleanup) { cleanup(); cleanup = null; } page.hidden = true; document.documentElement.style.overflow = ''; }
  const done = () => LS.get('done', {});
  const markDone = id => { const d = done(), first = !d[id]; d[id] = Date.now(); LS.raw('done', d); const a = acct();
    if (a) api('kr_done', { name: a.name, token: a.token, id }).then(r => { if (r && r.xp) toastK(`✨ +${r.xp} Hub-EP`); });
    else if (first) toastK('Tipp: Mit Konto bekommst du Hub-EP und dein Fortschritt ist auf jedem Gerät da.'); };

  // ---------- Galerie ----------
  const thumbCache = new Map(); let thumbQ = [], thumbBusy = false;
  function queueThumb(cv, key, fn) { if (thumbCache.has(key)) { cv.getContext('2d').drawImage(thumbCache.get(key), 0, 0, cv.width, cv.height); return; } thumbQ.push([cv, key, fn]); if (!thumbBusy) pumpThumbs(); }
  function pumpThumbs() { thumbBusy = true; const t0 = performance.now(); while (thumbQ.length && performance.now() - t0 < 24) { const [cv, key, fn] = thumbQ.shift(); if (!cv.isConnected) continue; const img = fn(); thumbCache.set(key, img); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); } if (thumbQ.length) requestAnimationFrame(pumpThumbs); else thumbBusy = false; }
  function head(title, back) {
    return `<div class="kh">${back ? '<button class="ib" data-k="back" aria-label="Zurück">←</button>' : '<button class="ib" data-k="close" aria-label="Schließen">✕</button>'}<h2>${title}</h2>${back || ''}</div>`;
  }
  function showGallery() {
    if (cleanup) { cleanup(); cleanup = null; }
    thumbQ = []; const D = done(), M = MODES[mode];
    let rows = '';
    if (mode === 'pixel') {
      const prog = id => LS.get('px.' + id, null);
      rows += `<div class="big"><button data-k="rndp">🎲 Zufallsmotiv</button></div>`;
      for (const [cat, all] of Object.entries(B.EMO)) { const list = PXD && Object.keys(PXD).length ? all.filter(e => PXD[e]) : all; rows += `<div class="row"><h3>${cat} <small>${list.length} Motive</small></h3><div class="strip">${list.map(e => { const id = 'e:' + e, p = prog(id); return `<button class="th emo" data-px="${id}">${PXD && PXD[e] ? `<canvas width="96" height="96" data-emo="${e}"></canvas>` : e}${D['pixel:' + id] ? '<span class="bd ok">✓</span>' : p ? `<span class="bd">${Math.round(p.f * 100)} %</span>` : ''}</button>`; }).join('')}</div></div>`; }
      rows += `<div class="row"><h3>Landschaften <small>Pixel-Szenen</small></h3><div class="strip">${B.THEMES.flatMap(t => [1, 2, 3].map(s => { const id = `p:${t}:${s}`, p = prog(id); return `<button class="th" data-px="${id}"><canvas width="150" height="112" data-tt="${t}" data-ts="${s}" data-pxl="1"></canvas>${D['pixel:' + id] ? '<span class="bd ok">✓</span>' : p ? `<span class="bd">${Math.round(p.f * 100)} %</span>` : ''}</button>`; })).join('')}</div></div>`;
    } else {
      rows += `<div class="big"><button data-k="rnd">🎲 Zufallsbild</button>${mode === 'malen' ? '' : ''}</div>`;
      const pre = mode === 'malen' ? 'pb.' : 'pz.';
      for (const g of B.gallery(8)) rows += `<div class="row"><h3>${esc(g.n)} <small>${g.seeds.length} Bilder</small></h3><div class="strip">${g.seeds.map(s => { const id = `s:${g.t}:${s}`, k = mode + ':' + id; const p = LS.get(pre + id, null); return `<button class="th" data-sc="${id}"><canvas width="150" height="112" data-tt="${g.t}" data-ts="${s}"></canvas>${D[k] ? '<span class="bd ok">✓</span>' : p ? `<span class="bd">${Math.round((p.f || 0) * 100)} %</span>` : ''}</button>`; }).join('')}</div></div>`;
    }
    page.innerHTML = head(`${M[0]} ${M[1]}`) + `<div class="tabs">${Object.entries(MODES).map(([k, v]) => `<button class="${k === mode ? 'on' : ''}" data-tab="${k}">${v[0]} ${v[1].replace(' nach Zahlen', '')}</button>`).join('')}</div><div class="gal">${rows}</div>`;
    page.querySelectorAll('canvas[data-emo]').forEach(cv => { const e = cv.dataset.emo; queueThumb(cv, 'em' + e, () => { const d = pixelFromEmoji(e, 32), o = document.createElement('canvas'); o.width = o.height = 96; const c = o.getContext('2d'), k = 96 / d.w; d.cells.forEach((v, i) => { if (v >= 0) { c.fillStyle = rgbS(d.pal[v]); c.fillRect((i % d.w) * k, Math.floor(i / d.w) * k, k + 0.5, k + 0.5); } }); return o; }); });
    page.querySelectorAll('canvas[data-tt]').forEach(cv => { const t = cv.dataset.tt, s = Number(cv.dataset.ts), pxl = cv.dataset.pxl; queueThumb(cv, (pxl ? 'px' : 'sc') + t + s, () => pxl ? pixelThumb(t, s) : B.draw(t, s, 300, 224)); });
    page.onclick = e => {
      const k = e.target.closest('[data-k]'), tab = e.target.closest('[data-tab]');
      if (k && k.dataset.k === 'close') return close();
      if (tab) { mode = tab.dataset.tab; showGallery(); return; }
      if (k && k.dataset.k === 'rnd') { const t = B.THEMES[Math.floor(Math.random() * B.THEMES.length)]; return pickScene(`s:${t}:${100 + Math.floor(Math.random() * 99900)}`); }
      if (k && k.dataset.k === 'rndp') { const all = Object.values(B.EMO).flat(); return startPixel('e:' + all[Math.floor(Math.random() * all.length)]); }
      const sc = e.target.closest('[data-sc]'); if (sc) return pickScene(sc.dataset.sc);
      const px = e.target.closest('[data-px]'); if (px) return startPixel(px.dataset.px);
    };
  }
  function pixelThumb(t, s) { const d = pixelFromScene(t, s), cv = document.createElement('canvas'); cv.width = d.w; cv.height = d.h; const c = cv.getContext('2d'), im = c.createImageData(d.w, d.h); d.cells.forEach((v, i) => { const col = d.pal[v]; im.data.set([col[0], col[1], col[2], 255], i * 4); }); c.putImageData(im, 0, 0); const o = document.createElement('canvas'); o.width = 300; o.height = 224; const oc = o.getContext('2d'); oc.imageSmoothingEnabled = false; oc.drawImage(cv, 0, 0, 300, 224); return o; }
  const parseScene = id => { const [, t, s] = id.split(':'); return { t, s: Number(s) }; };
  const sceneName = id => { const { t, s } = parseScene(id); return `${B.T[t] ? B.T[t].n : 'Bild'} ${s > 99 ? '· Zufall' : '#' + s}`; };
  function sheet(html, onPick) {
    const o = document.createElement('div'); o.className = 'sheet'; o.innerHTML = `<div class="pn">${html}</div>`; page.appendChild(o);
    o.addEventListener('click', e => { if (e.target === o) { o.remove(); return; } const b = e.target.closest('[data-o]'); if (b) { o.remove(); onPick(b.dataset.o); } });
    return o;
  }
  function pickScene(id) {
    const { t, s } = parseScene(id), prev = B.draw(t, s, 640, 480).toDataURL('image/jpeg', 0.85);
    if (mode === 'malen') sheet(`<img class="pv" src="${prev}" alt=""><h3 style="margin:0 0 8px">${esc(sceneName(id))}</h3><div class="opts">${Object.entries(PB_LV).map(([k, v]) => `<button data-o="${k}"><span>${v.e}</span>${v.n}<small>${v.k} Farben</small></button>`).join('')}</div>`, lv => startPaint(id, lv));
    else sheet(`<img class="pv" src="${prev}" alt=""><h3 style="margin:0 0 8px">${esc(sceneName(id))}</h3><div class="opts">${PZ_LV.map(([c, r, n, e]) => { const sv = LS.get(`pz.${id}`, null); return `<button data-o="${c}x${r}"><span>${e}</span>${c * r} Teile<small>${n}${sv && sv.g === `${c}x${r}` ? ' · weiter' : ''}</small></button>`; }).join('')}</div>`, g => startPuzzle(id, g));
  }

  // ---------- Werkzeug: Farbquantisierung ----------
  function kmeans(px, n, k, R) { // px: Uint8 [r,g,b,...] n Pixel
    const cent = [], idx = new Uint8Array(n), d2 = new Float32Array(n).fill(1e9);
    let f = Math.floor(R() * n); cent.push([px[f * 3], px[f * 3 + 1], px[f * 3 + 2]]);
    while (cent.length < k) { let sum = 0; const c = cent[cent.length - 1]; for (let i = 0; i < n; i++) { const dr = px[i * 3] - c[0], dg = px[i * 3 + 1] - c[1], db = px[i * 3 + 2] - c[2], d = dr * dr + dg * dg + db * db; if (d < d2[i]) d2[i] = d; sum += d2[i]; } if (sum === 0) break; let r = R() * sum; for (f = 0; f < n; f++) { r -= d2[f]; if (r <= 0) break; } f = Math.min(n - 1, f); cent.push([px[f * 3], px[f * 3 + 1], px[f * 3 + 2]]); }
    for (let it = 0; it < 10; it++) { const acc = cent.map(() => [0, 0, 0, 0]); for (let i = 0; i < n; i++) { let bi = 0, bd = 1e9; for (let j = 0; j < cent.length; j++) { const c = cent[j], dr = px[i * 3] - c[0], dg = px[i * 3 + 1] - c[1], db = px[i * 3 + 2] - c[2], d = dr * dr * 0.9 + dg * dg * 1.2 + db * db * 0.8; if (d < bd) { bd = d; bi = j; } } idx[i] = bi; const a = acc[bi]; a[0] += px[i * 3]; a[1] += px[i * 3 + 1]; a[2] += px[i * 3 + 2]; a[3]++; } acc.forEach((a, j) => { if (a[3]) cent[j] = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]; }); }
    return { cent: cent.map(c => c.map(Math.round)), idx };
  }
  const lum = c => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  const rgbS = c => `rgb(${c[0]},${c[1]},${c[2]})`;

  // ---------- Malen nach Zahlen ----------
  const PB_LV = { L: { n: 'Leicht', e: '🌱', w: 150, h: 112, k: 10, min: 45 }, M: { n: 'Mittel', e: '🌿', w: 200, h: 150, k: 16, min: 32 }, S: { n: 'Schwer', e: '🌳', w: 260, h: 195, k: 24, min: 22 } };
  function buildPbn(id, lv) {
    const { t, s } = parseScene(id), L = PB_LV[lv], W = L.w, H = L.h, n = W * H;
    const big = B.draw(t, s, W * 3, H * 3), sm = document.createElement('canvas'); sm.width = W; sm.height = H; const sc = sm.getContext('2d'); sc.imageSmoothingQuality = 'high'; sc.drawImage(big, 0, 0, W, H);
    const d = sc.getImageData(0, 0, W, H).data, px = new Uint8Array(n * 3); for (let i = 0; i < n; i++) { px[i * 3] = d[i * 4]; px[i * 3 + 1] = d[i * 4 + 1]; px[i * 3 + 2] = d[i * 4 + 2]; }
    const { cent, idx } = kmeans(px, n, L.k, B.rng(s * 31 + 7));
    let lab = idx;
    for (let pass = 0; pass < 2; pass++) { const o = new Uint8Array(n); const cnt = new Uint16Array(64); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { cnt.fill(0); let best = lab[y * W + x], bc = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const v = lab[yy * W + xx]; if (++cnt[v] > bc) { bc = cnt[v]; best = v; } } o[y * W + x] = bc >= 4 ? best : lab[y * W + x]; } lab = o; }
    let reg, regs;
    const comps = () => { reg = new Int32Array(n).fill(-1); regs = []; const st = []; for (let i = 0; i < n; i++) { if (reg[i] >= 0) continue; const r = regs.length, c = lab[i]; regs.push({ c, n: 0 }); reg[i] = r; st.push(i); while (st.length) { const j = st.pop(); regs[r].n++; const x = j % W, y = (j / W) | 0; const nb = [x > 0 ? j - 1 : -1, x < W - 1 ? j + 1 : -1, y > 0 ? j - W : -1, y < H - 1 ? j + W : -1]; for (const k of nb) if (k >= 0 && reg[k] < 0 && lab[k] === c) { reg[k] = r; st.push(k); } } } };
    for (let round = 0; round < 6; round++) { comps(); const small = regs.map((r, i) => r.n < L.min ? i : -1).filter(i => i >= 0); if (!small.length) break;
      const nbc = new Map(); for (let i = 0; i < n; i++) { const r = reg[i]; if (regs[r].n >= L.min) continue; const x = i % W; for (const k of [x < W - 1 ? i + 1 : -1, i + W < n ? i + W : -1, x > 0 ? i - 1 : -1, i - W >= 0 ? i - W : -1]) { if (k < 0 || reg[k] === r) continue; const m = nbc.get(r) || new Map(); m.set(reg[k], (m.get(reg[k]) || 0) + 1); nbc.set(r, m); } }
      const to = new Map(); for (const [r, m] of nbc) { let br = -1, bv = -1; for (const [o, v] of m) { const sc2 = v + (regs[o].n >= L.min ? 1000 : 0); if (sc2 > bv) { bv = sc2; br = o; } } if (br >= 0) to.set(r, regs[br].c); }
      for (let i = 0; i < n; i++) { const c = to.get(reg[i]); if (c != null) lab[i] = c; } }
    comps();
    // Farben neu nummerieren (nur genutzte, hell → dunkel)
    const used = [...new Set(regs.map(r => r.c))].sort((a, b) => lum(cent[b]) - lum(cent[a])), remap = new Map(used.map((c, i) => [c, i]));
    const pal = used.map(c => cent[c]); regs.forEach(r => (r.c = remap.get(r.c)));
    // Abstand zum Rand für Zahlenposition
    const dist = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i % W, y = (i / W) | 0, r = reg[i]; dist[i] = (x === 0 || y === 0 || x === W - 1 || y === H - 1 || reg[i - 1] !== r || reg[i + 1] !== r || reg[i - W] !== r || reg[i + W] !== r) ? 1 : 1e9; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (x > 0 && reg[i - 1] === reg[i]) dist[i] = Math.min(dist[i], dist[i - 1] + 1); if (y > 0 && reg[i - W] === reg[i]) dist[i] = Math.min(dist[i], dist[i - W] + 1); if (x > 0 && y > 0 && reg[i - W - 1] === reg[i]) dist[i] = Math.min(dist[i], dist[i - W - 1] + 1.41); if (x < W - 1 && y > 0 && reg[i - W + 1] === reg[i]) dist[i] = Math.min(dist[i], dist[i - W + 1] + 1.41); }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (x < W - 1 && reg[i + 1] === reg[i]) dist[i] = Math.min(dist[i], dist[i + 1] + 1); if (y < H - 1 && reg[i + W] === reg[i]) dist[i] = Math.min(dist[i], dist[i + W] + 1); if (x < W - 1 && y < H - 1 && reg[i + W + 1] === reg[i]) dist[i] = Math.min(dist[i], dist[i + W + 1] + 1.41); if (x > 0 && y < H - 1 && reg[i + W - 1] === reg[i]) dist[i] = Math.min(dist[i], dist[i + W - 1] + 1.41); }
    regs.forEach(r => { r.d = 0; r.lx = 0; r.ly = 0; r.px = []; }); for (let i = 0; i < n; i++) { const r = regs[reg[i]]; r.px.push(i); if (dist[i] > r.d) { r.d = dist[i]; r.lx = i % W; r.ly = (i / W) | 0; } }
    return { W, H, reg, regs, pal, src: big };
  }
  function startPaint(id, lv) {
    const P = buildPbn(id, lv), key = 'pb.' + id, saved = LS.get(key, null);
    const painted = new Uint8Array(P.regs.length); if (saved && saved.lv === lv && saved.n === P.regs.length) for (const r of saved.done || []) painted[r] = 1;
    const S = Math.max(2, Math.round(820 / P.W)), BW = P.W * S, BH = P.H * S;
    const tot = new Array(P.pal.length).fill(0), left = new Array(P.pal.length).fill(0); P.regs.forEach((r, i) => { tot[r.c]++; if (!painted[i]) left[r.c]++; });
    let sel = left.findIndex(x => x > 0); if (sel < 0) sel = 0;
    page.innerHTML = head(`🎨 ${esc(sceneName(id))}`, `<button class="ib${LS.get('brush', false) ? ' on' : ''}" data-k="brush" aria-label="Pinsel" title="Pinsel: mit dem Finger über die Felder malen (zwei Finger verschieben)">🖌</button><button class="ib" data-k="hint" aria-label="Tipp">💡</button>`) + '<div class="prog"><i></i></div><div class="stage"></div><div class="pal"></div>';
    const stage = q('.stage', page);
    const base = document.createElement('canvas'); base.width = P.W; base.height = P.H; const bc = base.getContext('2d'), bim = bc.createImageData(P.W, P.H);
    const lines = document.createElement('canvas'); lines.width = BW * DPR; lines.height = BH * DPR; lines.className = 'sm';
    const nums = document.createElement('canvas'); nums.width = BW * DPR; nums.height = BH * DPR; nums.className = 'sm';
    const fin = document.createElement('canvas'); fin.width = P.src.width; fin.height = P.src.height; fin.className = 'sm'; fin.getContext('2d').drawImage(P.src, 0, 0); fin.style.opacity = 0; fin.style.transition = 'opacity 1.6s';
    // Spieler-Idee v103: Pinsel-Modus wie beim echten Malen nach Zahlen – mit dem Finger über die Felder streichen,
    // jedes berührte Feld mit der gewählten Zahl wird ausgemalt. Verschieben dann mit zwei Fingern.
    let brush = !!LS.get('brush', false), lastB = null, wrongB = 0;
    const VH = { tap: (x, y) => { if (!brush) tapAt(x, y); }, panDrag: !brush, paint: (x, y, first) => { if (brush) brushAt(x, y, first); }, cancel: () => (lastB = null) };
    const V = makeView(stage, BW, BH, [base, lines, nums, fin], VH);
    { const c = lines.getContext('2d'); c.scale(DPR * S, DPR * S); c.strokeStyle = 'rgba(70,64,96,.55)'; c.lineWidth = 1.1 / S; c.beginPath(); const { W, H, reg } = P;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (x < W - 1 && reg[i] !== reg[i + 1]) { c.moveTo(x + 1, y); c.lineTo(x + 1, y + 1); } if (y < H - 1 && reg[i] !== reg[i + W]) { c.moveTo(x, y + 1); c.lineTo(x + 1, y + 1); } } c.stroke(); }
    const fillRegion = (ri, col) => { for (const i of P.regs[ri].px) bim.data.set(col, i * 4); };
    const paintBase = () => { P.regs.forEach((r, i) => fillRegion(i, painted[i] ? [...P.pal[r.c], 255] : r.c === sel ? [214, 222, 255, 255] : [255, 255, 255, 255])); bc.putImageData(bim, 0, 0); };
    const drawNums = () => { const c = nums.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, nums.width, nums.height); c.scale(DPR, DPR); c.textAlign = 'center'; c.textBaseline = 'middle';
      P.regs.forEach((r, i) => { if (painted[i]) return; const fs = Math.max(5, Math.min(22, r.d * S * 0.9)); c.font = `${r.c === sel ? 800 : 600} ${fs}px system-ui,sans-serif`; c.fillStyle = r.c === sel ? '#3a2aa8' : '#6d6a7d'; c.fillText(String(r.c + 1), (r.lx + 0.5) * S, (r.ly + 0.5) * S); }); };
    const pal = q('.pal', page);
    const drawPal = () => { pal.innerHTML = P.pal.map((c, i) => `<button class="sw ${i === sel ? 'on' : ''} ${left[i] ? '' : 'dn'}" data-c="${i}" style="background:${rgbS(c)};color:${lum(c) > 150 ? '#222' : '#fff'};text-shadow:none">${left[i] ? i + 1 : ''}${left[i] ? `<small>${left[i]}</small>` : ''}</button>`).join(''); const on = q('.sw.on', pal); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' }); };
    const prog = () => { const dn = painted.reduce((a, b) => a + b, 0); q('.prog i', page).style.width = (dn / P.regs.length * 100) + '%'; return dn; };
    const save = () => { const dn = []; painted.forEach((v, i) => v && dn.push(i)); LS.set(key, { lv, n: P.regs.length, done: dn, f: dn.length / P.regs.length }); };
    function tapAt(x, y) {
      const px = Math.floor(x / S), py = Math.floor(y / S); if (px < 0 || py < 0 || px >= P.W || py >= P.H) return;
      const ri = P.reg[py * P.W + px], r = P.regs[ri]; if (painted[ri]) return;
      if (r.c !== sel) { toastK(`Das ist Farbe ${r.c + 1}`); return; }
      painted[ri] = 1; left[r.c]--; fillRegion(ri, [...P.pal[r.c], 255]); bc.putImageData(bim, 0, 0); drawNums(); save();
      if (!left[sel]) { const nx = left.findIndex(v => v > 0); if (nx >= 0) { sel = nx; paintBase(); drawNums(); } }
      drawPal(); if (prog() === P.regs.length) win();
    }
    function brushAt(x, y, first) {
      const pts = []; if (first || !lastB) pts.push([x, y]); else { const n = Math.max(1, Math.ceil(Math.hypot(x - lastB[0], y - lastB[1]) / (S * 0.5))); for (let k = 1; k <= n; k++) pts.push([lastB[0] + (x - lastB[0]) * k / n, lastB[1] + (y - lastB[1]) * k / n]); }
      lastB = [x, y]; if (first) wrongB = 0; let hit = 0, wrong = 0;
      for (const [bx, by] of pts) { const px = Math.floor(bx / S), py = Math.floor(by / S); if (px < 0 || py < 0 || px >= P.W || py >= P.H) continue;
        const ri = P.reg[py * P.W + px], r = P.regs[ri]; if (painted[ri]) continue; if (r.c !== sel) { wrong = r.c + 1; continue; }
        painted[ri] = 1; left[r.c]--; fillRegion(ri, [...P.pal[r.c], 255]); hit++; }
      if (hit) { bc.putImageData(bim, 0, 0); drawNums(); save(); if (navigator.vibrate) navigator.vibrate(6);
        if (!left[sel]) { const nx = left.findIndex(v => v > 0); if (nx >= 0) { sel = nx; paintBase(); drawNums(); } }
        drawPal(); if (prog() === P.regs.length) win(); }
      else if (first && wrong && !wrongB) { wrongB = 1; toastK(`Hier gehört Farbe ${wrong} hin`); }
    }
    function win() { markDone('malen:' + id); fin.style.opacity = 1; lines.style.transition = nums.style.transition = 'opacity 1s'; lines.style.opacity = 0; confetti(160);
      setTimeout(() => { const w = document.createElement('div'); w.className = 'win'; w.innerHTML = `<div class="bx"><h3>🎉 Fertig gemalt!</h3><div>${esc(sceneName(id))}</div><button class="ib" data-k="back">🖼 Galerie</button><button class="ib" data-k="dl">💾 Speichern</button></div>`; stage.appendChild(w); }, 1200); }
    pal.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; sel = Number(b.dataset.c); paintBase(); drawNums(); drawPal(); };
    page.onclick = e => { const k = e.target.closest('[data-k]'); if (!k) return; const a = k.dataset.k;
      if (a === 'back') showGallery();
      else if (a === 'brush') { brush = !brush; VH.panDrag = !brush; lastB = null; LS.raw('brush', brush); k.classList.toggle('on', brush); toastK(brush ? '🖌 Pinsel an: über die Felder streichen · zwei Finger zum Verschieben' : '👆 Pinsel aus: Felder einzeln antippen'); }
      else if (a === 'hint') { const cand = P.regs.map((r, i) => [r, i]).filter(([r, i]) => r.c === sel && !painted[i]).sort((a2, b2) => a2[0].n - b2[0].n); if (!cand.length) return; const [r] = cand[0]; V.focus((r.lx + 0.5) * S, (r.ly + 0.5) * S, Math.max(3, 40 / (r.d * S + 1))); }
      else if (a === 'dl') download(fin, sceneName(id)); };
    paintBase(); drawNums(); drawPal(); prog(); V.fit();
    if (painted.every(Boolean)) { fin.style.opacity = 1; lines.style.opacity = 0; }
    cleanup = V.destroy;
  }
  function download(cv, name) { try { const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = name.replace(/[^\wäöüÄÖÜß #-]/g, '') + '.png'; document.body.appendChild(a); a.click(); a.remove(); } catch { toastK('Speichern ging nicht.'); } }

  // ---------- Zoom- und Wisch-Ansicht ----------
  function makeView(host, cw, ch, layers, h) {
    const view = document.createElement('div'); view.className = 'kr-view'; const inner = document.createElement('div'); inner.className = 'kr-in'; inner.style.width = cw + 'px'; inner.style.height = ch + 'px';
    layers.forEach(l => inner.appendChild(l)); view.appendChild(inner); host.appendChild(view);
    const zb = document.createElement('div'); zb.className = 'zoom'; zb.innerHTML = '<button class="ib" data-z="in" aria-label="Vergrößern">＋</button><button class="ib" data-z="out" aria-label="Verkleinern">−</button><button class="ib" data-z="fit" aria-label="Ganzes Bild">⤢</button>'; host.appendChild(zb);
    let s = 1, tx = 0, ty = 0, fitS = 1, anim = 0;
    const apply = () => { inner.style.transform = `translate(${tx}px,${ty}px) scale(${s})`; };
    const clampS = v => Math.max(fitS * 0.7, Math.min(fitS * 14, v));
    const fit = () => { const r = view.getBoundingClientRect(); fitS = Math.min(r.width / cw, r.height / ch) * 0.94; s = fitS; tx = (r.width - cw * s) / 2; ty = (r.height - ch * s) / 2; apply(); };
    const zoomAt = (ns, px, py) => { ns = clampS(ns); const cx = (px - tx) / s, cy = (py - ty) / s; s = ns; tx = px - cx * s; ty = py - cy * s; apply(); };
    const smooth = (ts, ttx, tty) => { cancelAnimationFrame(anim); const s0 = s, x0 = tx, y0 = ty, t0 = performance.now(); const st = () => { const k = Math.min(1, (performance.now() - t0) / 350), e = 1 - Math.pow(1 - k, 3); s = s0 + (ts - s0) * e; tx = x0 + (ttx - x0) * e; ty = y0 + (tty - y0) * e; apply(); if (k < 1) anim = requestAnimationFrame(st); }; st(); };
    const focus = (x, y, mult) => { const r = view.getBoundingClientRect(), ns = clampS(fitS * mult); smooth(ns, r.width / 2 - x * ns, r.height / 2 - y * ns); };
    const P = new Map(); let start = null, pinch = null, moved = false;
    const local = e => { const r = view.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const toC = (x, y) => [(x - tx) / s, (y - ty) / s];
    view.addEventListener('pointerdown', e => { view.setPointerCapture(e.pointerId); P.set(e.pointerId, local(e)); cancelAnimationFrame(anim);
      if (P.size === 1) { start = { p: local(e), tx, ty }; moved = false; if (h.paint) h.paint(...toC(...local(e)), true); }
      else if (P.size === 2) { const [a, b] = [...P.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s, tx, ty }; moved = true; if (h.cancel) h.cancel(); } });
    view.addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, local(e));
      if (P.size >= 2 && pinch) { const [a, b] = [...P.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; const ns = clampS(pinch.s * d / pinch.d), cx = (pinch.m[0] - pinch.tx) / pinch.s, cy = (pinch.m[1] - pinch.ty) / pinch.s; s = ns; tx = m[0] - cx * s; ty = m[1] - cy * s; apply(); return; }
      if (P.size === 1 && start) { const p = local(e), dx = p[0] - start.p[0], dy = p[1] - start.p[1]; if (!moved && Math.hypot(dx, dy) > 7) moved = true; if (!moved) return;
        if (h.panDrag) { tx = start.tx + dx; ty = start.ty + dy; apply(); } else if (h.paint) h.paint(...toC(...p), false); } });
    const up = e => { if (!P.has(e.pointerId)) return; const wasOne = P.size === 1; P.delete(e.pointerId); if (P.size < 2) pinch = null;
      if (wasOne && start && !moved && h.tap) h.tap(...toC(...local(e))); if (!P.size) start = null; };
    view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
    view.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = local(e); zoomAt(s * Math.exp(-e.deltaY * 0.0015), x, y); }, { passive: false });
    zb.addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return; const r = view.getBoundingClientRect(); if (b.dataset.z === 'fit') { const ns = fitS; smooth(ns, (r.width - cw * ns) / 2, (r.height - ch * ns) / 2); } else { const ns = clampS(s * (b.dataset.z === 'in' ? 1.6 : 1 / 1.6)), cx = (r.width / 2 - tx) / s, cy = (r.height / 2 - ty) / s; smooth(ns, r.width / 2 - cx * ns, r.height / 2 - cy * ns); } });
    const onR = () => fit(); window.addEventListener('resize', onR);
    return { fit, focus, destroy: () => window.removeEventListener('resize', onR) };
  }

  // ---------- Pixel Art ----------
  function quantPixels(rgb, n, K, seed) { // rgb Uint8 Array (n*3)
    const { cent, idx } = kmeans(rgb, n, Math.min(K, n), B.rng(seed));
    // fast gleiche Farben zusammenlegen
    const map = cent.map((_, i) => i); for (let i = 0; i < cent.length; i++) for (let j = 0; j < i; j++) { const a = cent[i], b = cent[map[j]]; if (map[j] === j && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 22) { map[i] = map[j]; break; } }
    const used = [...new Set(Array.from(idx, v => map[v]))].sort((a, b) => lum(cent[b]) - lum(cent[a])), re = new Map(used.map((c, i) => [c, i]));
    return { pal: used.map(c => cent[c]), idx: Array.from(idx, v => re.get(map[v])) };
  }
  function pixelFromEmoji(e, N) {
    const P = PXD && PXD[e]; if (P) { const pal = P.p.split(',').map(h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]); return { w: P.n, h: P.n, pal, cells: Array.from(P.c, ch => (ch === '.' ? -1 : ch.charCodeAt(0) - 97)) }; }
    return renderEmoji(e, N);
  }
  function renderEmoji(e, N) {
    const S = 160, c0 = document.createElement('canvas'); c0.width = c0.height = S; const c = c0.getContext('2d', { willReadFrequently: true }); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${S * 0.8}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; c.fillText(e, S / 2, S / 2 + S * 0.04);
    const d = c.getImageData(0, 0, S, S).data; let x0 = S, y0 = S, x1 = 0, y1 = 0; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (d[(y * S + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 <= x0) return null; const bw = x1 - x0 + 1, bh = y1 - y0 + 1, sz = Math.max(bw, bh);
    const out = document.createElement('canvas'); out.width = out.height = N; const oc = out.getContext('2d', { willReadFrequently: true }); oc.imageSmoothingQuality = 'high'; const k = (N - 2) / sz; oc.drawImage(c0, x0, y0, bw, bh, (N - bw * k) / 2, (N - bh * k) / 2, bw * k, bh * k);
    const od = oc.getImageData(0, 0, N, N).data, ops = [], rgb = [];
    for (let i = 0; i < N * N; i++) if (od[i * 4 + 3] > 120) { ops.push(i); const a = od[i * 4 + 3] / 255; rgb.push(Math.round(od[i * 4] / a), Math.round(od[i * 4 + 1] / a), Math.round(od[i * 4 + 2] / a)); }
    const Q = quantPixels(Uint8Array.from(rgb.map(v => Math.min(255, v))), ops.length, 12, e.codePointAt(0)); const cells = new Array(N * N).fill(-1); ops.forEach((p, j) => (cells[p] = Q.idx[j]));
    return { w: N, h: N, cells, pal: Q.pal };
  }
  function pixelFromScene(t, s) { const w = 48, h = 36, big = B.draw(t, s, w * 6, h * 6), sm = document.createElement('canvas'); sm.width = w; sm.height = h; const c = sm.getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high'; c.drawImage(big, 0, 0, w, h); const d = c.getImageData(0, 0, w, h).data, rgb = new Uint8Array(w * h * 3); for (let i = 0; i < w * h; i++) { rgb[i * 3] = d[i * 4]; rgb[i * 3 + 1] = d[i * 4 + 1]; rgb[i * 3 + 2] = d[i * 4 + 2]; } const Q = quantPixels(rgb, w * h, 14, s * 97 + t.length); return { w, h, cells: Q.idx, pal: Q.pal }; }
  function startPixel(id) {
    const D = id.startsWith('e:') ? pixelFromEmoji(id.slice(2), 32) : (() => { const [, t, s] = id.split(':'); return pixelFromScene(t, Number(s)); })();
    if (!D) { toastK('Dieses Motiv kann dein Gerät nicht anzeigen.'); return; }
    const key = 'px.' + id, sv = LS.get(key, null), tot = D.cells.filter(v => v >= 0).length;
    const painted = new Uint8Array(D.cells.length); if (sv && sv.p && sv.p.length === D.cells.length) for (let i = 0; i < sv.p.length; i++) painted[i] = sv.p[i] === '1' ? 1 : 0;
    const left = new Array(D.pal.length).fill(0); D.cells.forEach((v, i) => { if (v >= 0 && !painted[i]) left[v]++; });
    let sel = Math.max(0, left.findIndex(x => x > 0));
    const CS = Math.max(14, Math.floor(860 / Math.max(D.w, D.h))), BW = D.w * CS, BH = D.h * CS;
    const title = id.startsWith('e:') ? id.slice(2) + ' Pixel Art' : sceneName('s:' + id.slice(2));
    page.innerHTML = head(`🟪 ${esc(title)}`, '<button class="ib" data-k="hint" aria-label="Tipp">💡</button>') + '<div class="prog"><i></i></div><div class="stage"></div><div class="pal"></div>';
    const stage = q('.stage', page), cv = document.createElement('canvas'); cv.width = BW * DPR; cv.height = BH * DPR; cv.className = 'sm'; const c = cv.getContext('2d'); c.scale(DPR, DPR);
    const V = makeView(stage, BW, BH, [cv], { paint: (x, y) => paintAt(x, y), tap: (x, y) => paintAt(x, y) });
    const gray = col => { const l = lum(col), v = Math.round(178 + l / 255 * 74); return `rgb(${v},${v},${Math.min(255, v + 8)})`; };
    const cell = (i, final) => { const x = (i % D.w) * CS, y = Math.floor(i / D.w) * CS, v = D.cells[i]; c.clearRect(x, y, CS, CS); if (v < 0) return;
      if (painted[i] || final) { c.fillStyle = rgbS(D.pal[v]); c.fillRect(x, y, CS, CS); if (!final) { c.strokeStyle = 'rgba(0,0,0,.08)'; c.strokeRect(x + 0.5, y + 0.5, CS - 1, CS - 1); } return; }
      c.fillStyle = v === sel ? '#b9c6ff' : gray(D.pal[v]); c.fillRect(x, y, CS, CS); c.strokeStyle = 'rgba(80,70,110,.22)'; c.strokeRect(x + 0.5, y + 0.5, CS - 1, CS - 1);
      c.fillStyle = v === sel ? '#2a1d8a' : '#4a4560'; c.font = `${v === sel ? 800 : 600} ${CS * 0.46}px system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(v + 1), x + CS / 2, y + CS / 2 + 1); };
    const redraw = final => { for (let i = 0; i < D.cells.length; i++) cell(i, final); };
    const pal = q('.pal', page);
    const drawPal = () => { pal.innerHTML = D.pal.map((col, i) => `<button class="sw ${i === sel ? 'on' : ''} ${left[i] ? '' : 'dn'}" data-c="${i}" style="background:${rgbS(col)};color:${lum(col) > 150 ? '#222' : '#fff'};text-shadow:none">${left[i] ? i + 1 : ''}${left[i] ? `<small>${left[i]}</small>` : ''}</button>`).join(''); const on = q('.sw.on', pal); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' }); };
    const prog = () => { const dn = tot - left.reduce((a, b) => a + b, 0); q('.prog i', page).style.width = (dn / tot * 100) + '%'; return dn; };
    let saveT = 0; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => LS.set(key, { p: Array.from(painted).join(''), f: prog() / tot }), 300); };
    let finished = false;
    function paintAt(x, y) { if (finished) return; const cx = Math.floor(x / CS), cy = Math.floor(y / CS); if (cx < 0 || cy < 0 || cx >= D.w || cy >= D.h) return; const i = cy * D.w + cx; if (painted[i] || D.cells[i] !== sel) return;
      painted[i] = 1; left[sel]--; cell(i); save();
      if (!left[sel]) { const nx = left.findIndex(v => v > 0); drawPal(); if (nx >= 0) { setTimeout(() => { sel = nx; redraw(); drawPal(); }, 250); } }
      else if (left[sel] % 5 === 0) drawPal();
      if (prog() === tot) { finished = true; drawPal(); setTimeout(win, 300); } }
    function win() { markDone('pixel:' + id); LS.set(key, { p: Array.from(painted).join(''), f: 1 }); redraw(true); confetti(150); V.fit();
      const w = document.createElement('div'); w.className = 'win'; w.innerHTML = `<div class="bx"><h3>🎉 Pixelbild fertig!</h3><button class="ib" data-k="back">🖼 Galerie</button><button class="ib" data-k="dl">💾 Speichern</button></div>`; stage.appendChild(w); }
    pal.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; sel = Number(b.dataset.c); redraw(); drawPal(); };
    page.onclick = e => { const k = e.target.closest('[data-k]'); if (!k) return; const a = k.dataset.k;
      if (a === 'back') showGallery();
      else if (a === 'hint') { const i = D.cells.findIndex((v, j) => v === sel && !painted[j]); if (i >= 0) V.focus((i % D.w + 0.5) * CS, (Math.floor(i / D.w) + 0.5) * CS, 3); }
      else if (a === 'dl') { const o = document.createElement('canvas'); o.width = D.w * 16; o.height = D.h * 16; const oc = o.getContext('2d'); D.cells.forEach((v, i) => { if (v >= 0) { oc.fillStyle = rgbS(D.pal[v]); oc.fillRect((i % D.w) * 16, Math.floor(i / D.w) * 16, 16, 16); } }); download(o, title); } };
    finished = prog() === tot; redraw(finished); drawPal(); V.fit();
    cleanup = V.destroy;
  }

  // ---------- Puzzle ----------
  const PZ_LV = [[4, 3, 'Entspannt', '🙂'], [6, 4, 'Normal', '😊'], [8, 6, 'Knifflig', '🤔'], [12, 9, 'Profi', '🧠']];
  // Spieler-Idee v102: großer Puzzle-Tisch – Teile liegen weit verstreut, der Tisch lässt sich verschieben und zoomen,
  // und passende Teile rasten auch abseits des Bretts aneinander ein und werden dann gemeinsam bewegt.
  function startPuzzle(id, g) {
    const [C, Rr] = g.split('x').map(Number), N = C * Rr, { t, s } = parseScene(id), key = 'pz.' + id;
    const R = B.rng(s * 131 + C * 7 + Rr);
    const hT = [], vT = []; for (let r = 0; r < Rr; r++) { hT.push([]); for (let c = 0; c < C - 1; c++) hT[r].push(R() < 0.5 ? 1 : -1); } for (let r = 0; r < Rr - 1; r++) { vT.push([]); for (let c = 0; c < C; c++) vT[r].push(R() < 0.5 ? 1 : -1); }
    let sv = LS.get(key, null); if (!sv || sv.g !== g) sv = null;
    const TF = N <= 12 ? 1.15 : N <= 24 ? 1.35 : N <= 48 ? 1.6 : 1.9; // Tischgröße im Verhältnis zum Bildschirm
    page.innerHTML = head(`🧩 ${esc(sceneName(id))}`, '<span class="ib" data-cnt style="cursor:default"></span>') + '<div class="prog"><i></i></div><div class="stage"><div class="pz"><div class="tb"><div class="bd"></div><canvas class="gh"></canvas></div></div><div class="zoom"><button class="ib" data-z="in" aria-label="Vergrößern">＋</button><button class="ib" data-z="out" aria-label="Verkleinern">−</button><button class="ib" data-z="fit" aria-label="Ganzer Tisch">⤢</button><button class="ib" data-z="board" aria-label="Zum Brett">🎯</button></div></div><div class="pal" style="justify-content:safe center"><button class="ib" data-k="ghost">👁 Vorschau</button><button class="ib" data-k="edges">🖼 Randteile</button><button class="ib" data-k="mix">🔀 Mischen</button></div>';
    const stage = q('.stage', page), pz = q('.pz', page), tb = q('.tb', pz), bdEl = q('.bd', pz), gh = q('.gh', pz);
    const pieces = []; let L = null, img = null, z = 10;
    const pos = sv ? sv.p : null; // [ux,uy,ok,gruppe] in Teile-Einheiten relativ zum Brett
    for (let r = 0; r < Rr; r++) for (let c = 0; c < C; c++) { const i = r * C + c, el = document.createElement('div'); el.className = 'pc' + (r === 0 || c === 0 || r === Rr - 1 || c === C - 1 ? '' : ' mid'); const cv = document.createElement('canvas'); el.appendChild(cv); tb.appendChild(el);
      const sp = pos && pos[i]; pieces.push({ i, r, c, el, cv, ux: sp ? +sp[0] || 0 : 0, uy: sp ? +sp[1] || 0 : 0, ok: sp ? !!sp[2] : false, g: sp && sp[3] != null ? sp[3] | 0 : i }); }
    const grp = gid => pieces.filter(p => p.g === gid);
    for (const p of pieces) if (p.ok) { p.ux = p.c; p.uy = p.r; }
    // gespeicherte Gruppen exakt ausrichten (kleine Rundungsfehler)
    for (const gid of new Set(pieces.map(p => p.g))) { const m = grp(gid), b = m[0]; if (m.length < 2) continue; if (m.some(p => p.ok)) { m.forEach(p => { p.ok = true; p.ux = p.c; p.uy = p.r; }); continue; } for (const p of m) { p.ux = b.ux + (p.c - b.c); p.uy = b.uy + (p.r - b.r); } }
    const tabs = p => [p.r === 0 ? 0 : -vT[p.r - 1][p.c], p.c === C - 1 ? 0 : hT[p.r][p.c], p.r === Rr - 1 ? 0 : vT[p.r][p.c], p.c === 0 ? 0 : -hT[p.r][p.c - 1]];
    function edge(ctx, x0, y0, x1, y1, tt) { const dx = x1 - x0, dy = y1 - y0, Ln = Math.hypot(dx, dy), ux = dx / Ln, uy = dy / Ln, nx = uy, ny = -ux; const P = (u, v) => [x0 + ux * u * Ln + nx * v * Ln * tt, y0 + uy * u * Ln + ny * v * Ln * tt];
      if (!tt) { ctx.lineTo(x1, y1); return; } ctx.lineTo(...P(0.36, 0)); ctx.bezierCurveTo(...P(0.43, 0.01), ...P(0.3, 0.25), ...P(0.5, 0.25)); ctx.bezierCurveTo(...P(0.7, 0.25), ...P(0.57, 0.01), ...P(0.64, 0)); ctx.lineTo(x1, y1); }
    function shape(ctx, p, m, pw, ph) { const [tp, rt, bt, lf] = tabs(p); ctx.beginPath(); ctx.moveTo(m, m); edge(ctx, m, m, m + pw, m, tp); edge(ctx, m + pw, m, m + pw, m + ph, rt); edge(ctx, m + pw, m + ph, m, m + ph, bt); edge(ctx, m, m + ph, m, m, lf); ctx.closePath(); }
    // Kamera über dem Tisch
    const cam = { s: 1, x: 0, y: 0, fit: 1 }; let camSet = false, anim = 0;
    const applyCam = () => { tb.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.s})`; };
    const clampS = v => Math.max(cam.fit * 0.8, Math.min(Math.max(3, cam.fit * 6), v));
    const zoomAt = (ns, x, y) => { ns = clampS(ns); const wx = (x - cam.x) / cam.s, wy = (y - cam.y) / cam.s; cam.s = ns; cam.x = x - wx * ns; cam.y = y - wy * ns; applyCam(); };
    const smooth = (ts, tx, ty) => { cancelAnimationFrame(anim); const s0 = cam.s, x0 = cam.x, y0 = cam.y, t0 = performance.now(); const st = () => { const k = Math.min(1, (performance.now() - t0) / 350), e = 1 - Math.pow(1 - k, 3); cam.s = s0 + (ts - s0) * e; cam.x = x0 + (tx - x0) * e; cam.y = y0 + (ty - y0) * e; applyCam(); if (k < 1) anim = requestAnimationFrame(st); }; st(); };
    const camFit = () => { const r = stage.getBoundingClientRect(); return [cam.fit, (r.width - L.TW * cam.fit) / 2, (r.height - L.TH * cam.fit) / 2]; };
    const camBoard = () => { const r = stage.getBoundingClientRect(), ns = clampS(Math.min(r.width / (L.bw * 1.25), r.height / (L.bh * 1.35))); return [ns, r.width / 2 - (L.bx + L.bw / 2) * ns, r.height / 2 - (L.by + L.bh / 2) * ns]; };
    function layout() {
      const r = stage.getBoundingClientRect(), W = r.width, H = r.height;
      const bw = Math.min(W * 0.7, H * 0.62 * 4 / 3), bh = bw * 3 / 4, TW = W * TF, TH = H * TF;
      const bx = (TW - bw) / 2, by = (TH - bh) / 2;
      L = { bx, by, bw, bh, pw: bw / C, ph: bh / Rr, TW, TH };
      Object.assign(tb.style, { width: TW + 'px', height: TH + 'px' });
      Object.assign(bdEl.style, { left: bx + 'px', top: by + 'px', width: bw + 'px', height: bh + 'px' }); Object.assign(gh.style, { left: bx + 'px', top: by + 'px', width: bw + 'px', height: bh + 'px' });
      const Q = Math.min(2.5, DPR * Math.max(1.4, TF)); // schärfer, weil man hineinzoomt
      img = B.draw(t, s, Math.round(bw * Q), Math.round(bh * Q)); gh.width = img.width; gh.height = img.height; gh.getContext('2d').drawImage(img, 0, 0);
      const m = Math.min(L.pw, L.ph) * 0.3;
      for (const p of pieces) { const w = L.pw + 2 * m, h = L.ph + 2 * m; p.cv.width = Math.ceil(w * Q); p.cv.height = Math.ceil(h * Q); Object.assign(p.el.style, { width: w + 'px', height: h + 'px' }); const c = p.cv.getContext('2d'); c.scale(Q, Q); shape(c, p, m, L.pw, L.ph); c.save(); c.clip(); c.drawImage(img, (p.c * L.pw - m) * Q, (p.r * L.ph - m) * Q, w * Q, h * Q, 0, 0, w, h);
        c.restore(); c.lineWidth = 1.2; c.strokeStyle = 'rgba(255,255,255,.55)'; c.stroke(); c.lineWidth = 0.6; c.strokeStyle = 'rgba(0,0,0,.35)'; c.stroke(); p.m = m; }
      cam.fit = Math.min(W / TW, H / TH);
      if (!camSet) { camSet = true; [cam.s, cam.x, cam.y] = camFit(); } else cam.s = clampS(cam.s);
      applyCam();
      if (!pos && !pieces.some(p => p.ux || p.uy)) scatter(); place();
    }
    const wpos = p => [L.bx + p.ux * L.pw - p.m, L.by + p.uy * L.ph - p.m];
    function place() { for (const p of pieces) { const [x, y] = wpos(p); p.el.style.transform = `translate(${x}px,${y}px)`; p.el.classList.toggle('ok', p.ok); p.el.classList.toggle('grp', !p.ok && pieces.some(o => o !== p && o.g === p.g)); if (p.ok) p.el.style.zIndex = 1; } count(); }
    // Teile auf dem ganzen Tisch verteilen, aber nicht aufs Brett; Gruppen bleiben zusammen
    function scatter() {
      const pad = 0.15, free = (x, y, w, h) => x + w < L.bx - 10 || x > L.bx + L.bw + 10 || y + h < L.by - 10 || y > L.by + L.bh + 10;
      for (const gid of new Set(pieces.filter(p => !p.ok).map(p => p.g))) { const m = grp(gid); const c0 = Math.min(...m.map(p => p.c)), r0 = Math.min(...m.map(p => p.r)), gw = (Math.max(...m.map(p => p.c)) - c0 + 1) * L.pw, gh2 = (Math.max(...m.map(p => p.r)) - r0 + 1) * L.ph;
        let x = 0, y = 0; for (let k = 0; k < 60; k++) { x = L.TW * pad / 2 + Math.random() * Math.max(1, L.TW * (1 - pad) - gw); y = L.TH * pad / 2 + Math.random() * Math.max(1, L.TH * (1 - pad) - gh2); if (free(x, y, gw, gh2)) break; }
        const z0 = ++z; for (const p of m) { p.ux = (x - L.bx) / L.pw + (p.c - c0); p.uy = (y - L.by) / L.ph + (p.r - r0); p.el.style.zIndex = z0; } }
    }
    const count = () => { const n = pieces.filter(p => p.ok).length; q('[data-cnt]', page).textContent = `${n}/${N}`; q('.prog i', page).style.width = (n / N * 100) + '%'; return n; };
    const save = () => LS.set(key, { g, p: pieces.map(p => { const a = [+p.ux.toFixed(3), +p.uy.toFixed(3), p.ok ? 1 : 0]; if (p.g !== p.i) a.push(p.g); return a; }), f: pieces.filter(p => p.ok).length / N });
    // Einrasten: aufs Brett und an passende Nachbarteile
    function settle(gid) {
      let m = grp(gid), merged = 0;
      for (let loop = 0; loop < N; loop++) {
        const b = m[0];
        if (Math.abs(b.ux - b.c) < 0.28 && Math.abs(b.uy - b.r) < 0.28) { for (const p of m) { p.ok = true; p.ux = p.c; p.uy = p.r; p.el.style.zIndex = 1; } return 'board'; }
        let hit = null;
        for (const p of m) { for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c2 = p.c + dc, r2 = p.r + dr; if (c2 < 0 || r2 < 0 || c2 >= C || r2 >= Rr) continue; const o = pieces[r2 * C + c2]; if (o.g === gid || o.ok) continue;
            if (Math.abs(o.ux - p.ux - dc) < 0.24 && Math.abs(o.uy - p.uy - dr) < 0.24) { hit = [p, o, dc, dr]; break; } } if (hit) break; }
        if (!hit) break;
        const [p, o, dc, dr] = hit, sx = o.ux - dc - p.ux, sy = o.uy - dr - p.uy, ng = o.g, zz = ++z;
        for (const x of m) { x.ux += sx; x.uy += sy; x.g = ng; } m = grp(ng); m.forEach(x => (x.el.style.zIndex = zz)); gid = ng; merged++;
      }
      return merged ? 'join' : '';
    }
    let drag = null, pan = null; const P = new Map();
    const local = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const toW = (x, y) => [(x - cam.x) / cam.s, (y - cam.y) / cam.s];
    pz.addEventListener('pointerdown', e => { if (e.target.closest('.zoom')) return; pz.setPointerCapture(e.pointerId); P.set(e.pointerId, local(e)); cancelAnimationFrame(anim);
      if (P.size >= 2) { if (drag) endDrag(); const [a, b] = [...P.values()]; pan = { pinch: true, d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s: cam.s, x: cam.x, y: cam.y }; return; }
      const el = e.target.closest('.pc');
      if (el && !el.classList.contains('ok')) { const p = pieces.find(x => x.el === el), [wx, wy] = toW(...local(e)), m = grp(p.g), zz = ++z;
        drag = { p, m, id: e.pointerId, ox: wx, oy: wy, s: m.map(x => [x.ux, x.uy]) }; m.forEach(x => { x.el.style.zIndex = zz; x.el.classList.add('drag'); }); return; }
      const l = local(e); pan = { p: l, x: cam.x, y: cam.y }; });
    pz.addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, local(e));
      if (pan && pan.pinch && P.size >= 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mm = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ns = clampS(pan.s * d / pan.d), wx = (pan.m[0] - pan.x) / pan.s, wy = (pan.m[1] - pan.y) / pan.s; cam.s = ns; cam.x = mm[0] - wx * ns; cam.y = mm[1] - wy * ns; applyCam(); return; }
      if (drag && e.pointerId === drag.id) { let [wx, wy] = toW(...local(e)); wx = Math.max(-L.pw, Math.min(L.TW + L.pw, wx)); wy = Math.max(-L.ph, Math.min(L.TH + L.ph, wy)); const du = (wx - drag.ox) / L.pw, dv = (wy - drag.oy) / L.ph;
        drag.m.forEach((x, k) => { x.ux = drag.s[k][0] + du; x.uy = drag.s[k][1] + dv; const [px2, py2] = wpos(x); x.el.style.transform = `translate(${px2}px,${py2}px)`; }); return; }
      if (pan && !pan.pinch) { const l = local(e); cam.x = pan.x + l[0] - pan.p[0]; cam.y = pan.y + l[1] - pan.p[1]; applyCam(); } });
    function endDrag() { const d = drag; drag = null; d.m.forEach(x => x.el.classList.remove('drag'));
      const res = settle(d.p.g); if (res) { const m = grp(d.p.g); m.forEach(x => { x.el.classList.add('snap'); setTimeout(() => x.el.classList.remove('snap'), 400); }); if (navigator.vibrate) navigator.vibrate(res === 'board' ? 15 : 10); }
      place(); save(); if (count() === N) win(); }
    const end = e => { if (!P.has(e.pointerId)) return; P.delete(e.pointerId); if (drag && e.pointerId === drag.id) endDrag(); if (P.size < 2 && pan && pan.pinch) pan = null; if (!P.size) pan = null; };
    pz.addEventListener('pointerup', end); pz.addEventListener('pointercancel', end);
    pz.addEventListener('wheel', e => { e.preventDefault(); zoomAt(cam.s * Math.exp(-e.deltaY * 0.0015), ...local(e)); }, { passive: false });
    q('.zoom', page).addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b || !L) return; const r = stage.getBoundingClientRect(), zz = b.dataset.z;
      if (zz === 'fit') smooth(...camFit()); else if (zz === 'board') smooth(...camBoard());
      else { const ns = clampS(cam.s * (zz === 'in' ? 1.6 : 1 / 1.6)), wx = (r.width / 2 - cam.x) / cam.s, wy = (r.height / 2 - cam.y) / cam.s; smooth(ns, r.width / 2 - wx * ns, r.height / 2 - wy * ns); } });
    function win() { markDone('puzzle:' + id); pz.classList.add('ghost'); confetti(180); smooth(...camBoard()); const w = document.createElement('div'); w.className = 'win'; w.innerHTML = `<div class="bx"><h3>🎉 Puzzle gelöst!</h3><div>${N} Teile · ${esc(sceneName(id))}</div><button class="ib" data-k="back">🖼 Galerie</button><button class="ib" data-k="again">🔀 Nochmal</button></div>`; stage.appendChild(w); }
    page.onclick = e => { const k = e.target.closest('[data-k]'); if (!k) return; const a = k.dataset.k;
      if (a === 'back') showGallery();
      else if (a === 'ghost') { pz.classList.toggle('ghost'); k.classList.toggle('on'); }
      else if (a === 'edges') { pz.classList.toggle('edges'); k.classList.toggle('on'); }
      else if (a === 'mix') { scatter(); place(); save(); }
      else if (a === 'again') { LS.set(key, null); startPuzzle(id, g); } };
    const onR = () => { layout(); }; window.addEventListener('resize', onR);
    requestAnimationFrame(() => { layout(); if (count() === N) { pz.classList.add('ghost'); [cam.s, cam.x, cam.y] = camBoard(); applyCam(); } });
    cleanup = () => { window.removeEventListener('resize', onR); cancelAnimationFrame(anim); };
  }

  window.Kreativ = { open, close, _render: renderEmoji };
})();
