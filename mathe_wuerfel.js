// Mensch ärgere dich nicht: Prüfung zum Mathematiker und Verleihung des Würfels der Mathematiker
(() => {
  const FRAGEN = [
    { q: 'Wer ist auf Schmidts Pass?', ok: 'Seine Frau', no: ['Er selbst', 'Sein Hund', 'Pythagoras', 'Niemand – der Pass ist leer'] },
    { q: 'Was ist eine Frau?', ok: 'Jemand mit langen Haaren', no: ['Ein Mensch', 'Eine Variable', 'Die Hälfte eines Ehepaars', 'Ein weiblicher Erwachsener'] },
    { q: 'Was isst Schmidt zum Mittag?', ok: 'Knochen und Kaffee', no: ['Schnitzel mit Pommes', 'Pi(e)', 'Gar nichts – er korrigiert Arbeiten', 'Brot mit Butter'] },
    { q: 'Wovor darf man sich bei Schmidt nicht erschrecken?', ok: 'Vor leicht bekleideten Damen', no: ['Vor seiner lauten Stimme', 'Vor Bruchrechnung', 'Vor dem Notenschnitt', 'Vor Spinnen im Klassenzimmer'] },
    { q: 'Erst ___, dann ___', ok: 'Erst tun, dann denken', no: ['Erst denken, dann tun', 'Erst rechnen, dann prüfen', 'Erst lesen, dann schreiben', 'Erst essen, dann Kaffee'] },
    { q: 'Forme nach x um:', eq: '2x² − 4x − 30 = 0', ok: 'x = 5 oder x = −3', no: ['x = −5 oder x = 3', 'x = 3 oder x = 5', 'x = 15 oder x = −2', 'x = 2 oder x = −15'] },
  ];
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let busy = false, asked = false, state = null;

  const css = `
  .mw-ov{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;background:rgba(6,4,14,.82);backdrop-filter:blur(6px);font-family:system-ui,sans-serif;color:#fff;padding:16px;box-sizing:border-box;overflow:hidden}
  .mw-card{width:min(560px,100%);background:linear-gradient(160deg,#241a3d,#151022);border:1px solid rgba(255,226,122,.35);border-radius:22px;padding:24px 22px;box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.04) inset;text-align:center;animation:mwIn .45s cubic-bezier(.2,1.4,.4,1)}
  .mw-card h2{margin:6px 0 4px;font-size:26px;letter-spacing:.3px} .mw-card .sub{opacity:.75;font-size:14px;margin-bottom:16px}
  .mw-card .eq{font:800 30px/1.2 Georgia,serif;margin:6px 0 16px;color:#ffe27a;text-shadow:0 0 18px rgba(255,226,122,.5)}
  .mw-opts{display:grid;gap:10px} .mw-opts button,.mw-btns button{font:700 16px system-ui,sans-serif;padding:13px 14px;border-radius:14px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);color:#fff;cursor:pointer;transition:transform .12s,background .2s}
  .mw-opts button:hover{background:rgba(255,226,122,.16);transform:translateY(-1px)} .mw-opts button.ok{background:#1f9d55;border-color:#5dff8a} .mw-opts button.bad{background:#b3263a;border-color:#ff7a8a;animation:mwShake .4s}
  .mw-btns{display:flex;gap:12px;justify-content:center} .mw-btns button{min-width:120px} .mw-btns .ja{background:linear-gradient(135deg,#ffe27a,#e0a320);color:#2a1a00;border:0}
  .mw-prog{display:flex;gap:6px;justify-content:center;margin-bottom:12px} .mw-prog i{width:26px;height:6px;border-radius:9px;background:rgba(255,255,255,.15)} .mw-prog i.on{background:#ffe27a}
  .mw-big{font-size:54px;line-height:1}
  .mw-wrap{display:inline-flex;align-items:center;gap:2px}
  .mw-again{width:40px;height:40px;border:0;border-radius:50%;background:transparent;color:rgba(255,255,255,.12);font:700 17px Georgia,serif;cursor:pointer;padding:0;touch-action:manipulation}
  .mw-again:hover{color:rgba(255,255,255,.25)}
  @keyframes mwIn{from{opacity:0;transform:scale(.85) translateY(20px)}to{opacity:1;transform:none}}
  @keyframes mwShake{0%,100%{transform:none}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
  /* Verleihung */
  .mw-show{position:fixed;inset:0;z-index:100001;background:#000;overflow:hidden;display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif;color:#fff}
  .mw-show canvas{position:absolute;inset:0;width:100%;height:100%}
  .mw-rays{position:absolute;left:50%;top:50%;width:260vmax;height:260vmax;margin:-130vmax 0 0 -130vmax;background:repeating-conic-gradient(from 0deg,rgba(255,214,90,.22) 0 6deg,transparent 6deg 15deg);opacity:0;animation:mwRays 14s linear infinite;mask:radial-gradient(circle,#000 0,#000 18%,transparent 60%);-webkit-mask:radial-gradient(circle,#000 0,#000 18%,transparent 60%)}
  .mw-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
  .mw-wait{position:absolute;font:800 22px system-ui;letter-spacing:2px;text-transform:uppercase;opacity:.9;animation:mwPulse .5s ease-in-out infinite alternate}
  .mw-stage{position:relative;display:flex;flex-direction:column;align-items:center;gap:22px;opacity:0;text-align:center;padding:0 16px}
  .mw-scene{width:150px;height:150px;perspective:700px}
  .mw-cube{width:100%;height:100%;position:relative;transform-style:preserve-3d;animation:mwSpin 3.2s cubic-bezier(.4,0,.2,1) infinite}
  .mw-cube .f{position:absolute;inset:0;border-radius:22px;background:linear-gradient(135deg,#fff3b0,#f2c230 45%,#c98a0c);box-shadow:inset 0 0 0 3px rgba(255,255,255,.55),inset 0 -10px 24px rgba(120,60,0,.45),0 0 40px rgba(255,200,60,.55);display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);padding:20px;gap:4px;box-sizing:border-box;backface-visibility:hidden}
  .mw-cube .f i{border-radius:50%;width:78%;height:78%;margin:auto;background:radial-gradient(circle at 35% 30%,#7a4a00,#2a1500);visibility:hidden} .mw-cube .f i.on{visibility:visible}
  .mw-cube .f:nth-child(1){transform:translateZ(75px)} .mw-cube .f:nth-child(2){transform:rotateY(180deg) translateZ(75px)} .mw-cube .f:nth-child(3){transform:rotateY(90deg) translateZ(75px)}
  .mw-cube .f:nth-child(4){transform:rotateY(-90deg) translateZ(75px)} .mw-cube .f:nth-child(5){transform:rotateX(90deg) translateZ(75px)} .mw-cube .f:nth-child(6){transform:rotateX(-90deg) translateZ(75px)}
  .mw-title{font:900 clamp(26px,6vw,54px)/1.05 system-ui,sans-serif;letter-spacing:1px;background:linear-gradient(90deg,#fff6c4,#ffd23f,#fff,#ffb703,#fff6c4);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:mwShine 2.4s linear infinite;filter:drop-shadow(0 4px 18px rgba(255,190,40,.55))}
  .mw-title span{display:inline-block;opacity:0;transform:translateY(40px) scale(.3) rotate(-20deg)}
  .mw-sub{font:700 17px/1.45 system-ui;max-width:520px;opacity:0;color:#ffeeb0}
  .mw-stamp{position:absolute;right:-30px;top:-34px;font:900 22px system-ui;color:#ff3b5c;border:4px solid #ff3b5c;border-radius:10px;padding:4px 12px;transform:rotate(-14deg) scale(4);opacity:0;letter-spacing:2px;background:rgba(0,0,0,.25)}
  .mw-take{font:800 18px system-ui;padding:14px 26px;border-radius:16px;border:0;background:linear-gradient(135deg,#ffe27a,#e0a320);color:#2a1a00;cursor:pointer;box-shadow:0 10px 30px rgba(255,190,40,.45);opacity:0;transform:translateY(20px);transition:all .5s}
  @keyframes mwRays{to{transform:rotate(360deg)}} @keyframes mwPulse{from{transform:scale(1);opacity:.6}to{transform:scale(1.08);opacity:1}}
  @keyframes mwSpin{0%{transform:rotateX(-20deg) rotateY(0)}100%{transform:rotateX(-20deg) rotateY(360deg)}}
  @keyframes mwShine{to{background-position:-300% 0}}
  `;
  function addCss() { if (document.getElementById('mw-css')) return; const st = document.createElement('style'); st.id = 'mw-css'; st.textContent = css; document.head.appendChild(st); }
  function overlay(html) { addCss(); const o = document.createElement('div'); o.className = 'mw-ov'; o.innerHTML = `<div class="mw-card">${html}</div>`; document.body.appendChild(o); return o; }

  async function api(body) { const k = typeof konto !== 'undefined' ? konto : null; if (!k || !k.token) return null; try { const r = await fetch('/api/mathe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: k.name, token: k.token, ...body }) }); return r.ok ? await r.json() : null; } catch { return null; } }

  // beim ersten Start von Mensch ärgere dich nicht (pro Konto einmal, bis man es geschafft oder abgelehnt hat)
  // nur über den kaum sichtbaren π-Knopf unten rechts im Warteraum von Mensch ärgere dich nicht
  const inLobby = () => typeof room !== 'undefined' && room && room.game === 'maedn' && room.status === 'lobby';
  async function lobby() { if (state == null && !asked) { asked = true; const st = await api({}); state = st ? st.math : null; asked = false; if (state == null) return; } again(); }
  function again() { addCss(); let b = document.querySelector('.mw-again'); const leave = document.querySelector('#rtop [data-room="leave"]'), show = state != null && state !== 1 && !busy && inLobby() && leave;
    if (!show) { if (b) b.remove(); return; } if (b && b.nextElementSibling === leave) return; if (b) b.remove();
    b = document.createElement('button'); b.className = 'mw-again'; b.textContent = 'π'; b.setAttribute('aria-label', 'Neue Chance'); b.onclick = () => { b.remove(); ask(); };
    // direkt links neben „Verlassen“ (beide zusammen in einer Gruppe, damit die Kopfzeile ihr Layout behält)
    let w = leave.parentElement; if (!w.classList.contains('mw-wrap')) { w = document.createElement('span'); w.className = 'mw-wrap'; leave.replaceWith(w); w.appendChild(leave); } w.insertBefore(b, leave); }
  function ask() {
    busy = true; const o = overlay(`<div class="mw-big">📐</div><h2>Bist du ein Mathematiker?</h2><div class="sub">Nur echte Mathematiker bekommen den Würfel der Mathematiker.</div><div class="mw-btns"><button class="ja" data-a="ja">Ja</button><button data-a="nein">Nein</button></div>`);
    o.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'nein') { o.remove(); busy = false; if (state !== 1) state = -1; api({ do: 'nein' }); again(); } else { o.remove(); quiz(); } });
  }
  function quiz() {
    const ans = []; let i = 0; const o = overlay('');
    const show = () => { const F = FRAGEN[i], opts = shuffle([F.ok, ...F.no]);
      o.querySelector('.mw-card').innerHTML = `<div class="mw-prog">${FRAGEN.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div><div class="sub">Mathematiker-Prüfung · Frage ${i + 1} von ${FRAGEN.length}</div><h2>${esc(F.q)}</h2>${F.eq ? `<div class="eq">${esc(F.eq)}</div>` : '<div style="height:12px"></div>'}<div class="mw-opts">${opts.map(t => `<button data-o="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
      o.querySelector('.mw-card').style.animation = 'none'; void o.offsetWidth; o.querySelector('.mw-card').style.animation = ''; };
    show(); let lock = false;
    o.addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (!b || lock) return; lock = true; const F = FRAGEN[i];
      if (b.dataset.o === F.ok) { b.classList.add('ok'); ans.push(F.ok); setTimeout(async () => { lock = false; i++; if (i < FRAGEN.length) return show();
        o.querySelector('.mw-card').innerHTML = '<div class="mw-big">⏳</div><h2>Die Prüfungskommission berät …</h2>'; const r = await api({ do: 'pruefung', a: ans }); o.remove(); busy = false; if (r && r.ok) { state = 1; celebrate(); } else again(); }, 650); }
      else { b.classList.add('bad'); o.querySelectorAll('[data-o]').forEach(x => { if (x.dataset.o === F.ok) x.classList.add('ok'); });
        setTimeout(() => { o.querySelector('.mw-card').innerHTML = `<div class="mw-big">🙅</div><h2>Das weiß doch jeder Mathematiker!</h2><div class="sub">Du bist (noch) kein Mathematiker. Beim nächsten Spiel darfst du es noch mal versuchen.</div><div class="mw-btns"><button data-x>Schade</button></div>`;
          o.querySelector('[data-x]').onclick = () => { o.remove(); busy = false; again(); }; }, 1100); } });
  }

  function fanfare() {
    try { const A = new (window.AudioContext || window.webkitAudioContext)(), t0 = A.currentTime + 0.05, m = A.createGain(); m.gain.value = 0.18; m.connect(A.destination);
      const tone = (f, t, d, type = 'sawtooth', v = 1) => { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t0 + t); g.gain.linearRampToValueAtTime(v, t0 + t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t0 + t + d); o.connect(g); g.connect(m); o.start(t0 + t); o.stop(t0 + t + d + 0.05); };
      for (let k = 0; k < 18; k++) tone(90 + k * 6, k * 0.1, 0.09, 'square', 0.35); // Trommelwirbel
      const T = 1.9; tone(65, T, 1.2, 'sine', 1.4); // Wumms
      [[523, 0], [659, 0.14], [784, 0.28], [1047, 0.42], [784, 0.62], [1047, 0.76]].forEach(([f, t]) => { tone(f, T + t, 0.5); tone(f / 2, T + t, 0.5, 'triangle', 0.6); });
      [523, 659, 784, 1047].forEach(f => tone(f, T + 1.05, 1.8, 'sawtooth', 0.7));
    } catch {}
  }
  function celebrate() {
    addCss(); const S = document.createElement('div'); S.className = 'mw-show';
    const faces = [6, 1, 5, 5, 6, 6].map(n => `<div class="f">${[...Array(9)].map((_, k) => `<i class="${PIPS[n].includes(k) ? 'on' : ''}"></i>`).join('')}</div>`).join('');
    const title = 'MATHEMATIKER'.split('').map(c => `<span>${c}</span>`).join('');
    S.innerHTML = `<div class="mw-rays"></div><canvas></canvas><div class="mw-wait">Die Kommission entscheidet …</div>
      <div class="mw-stage"><div style="font:800 15px system-ui;letter-spacing:6px;color:#ffe9a6;opacity:.85">HIERMIT BIST DU OFFIZIELL</div>
      <div style="position:relative"><div class="mw-title">${title}</div><div class="mw-stamp">ANERKANNT ✔</div></div>
      <div class="mw-scene"><div class="mw-cube">${faces}</div></div>
      <div class="mw-sub">Du erhältst den <b>Würfel der Mathematiker</b>: 1 · 5 · 5 · 6 · 6 · 6<br>Dafür darfst du immer nur mit deiner vordersten Figur ziehen.</div>
      <button class="mw-take">Würfel annehmen 🎲</button></div><div class="mw-flash"></div>`;
    document.body.appendChild(S); fanfare();
    const cv = S.querySelector('canvas'), cx = cv.getContext('2d'), DPR = Math.min(2, window.devicePixelRatio || 1); let W = 0, H = 0;
    const fit = () => { W = cv.width = innerWidth * DPR; H = cv.height = innerHeight * DPR; }; fit(); addEventListener('resize', fit);
    const SYM = ['π', '∑', '√', '∞', '÷', '×', 'x²', '∫', 'Δ', 'θ', '±', '≈', '%', 'φ', 'e', '1', '5', '6'], COL = ['#ffe27a', '#ffd23f', '#fff', '#ffb703', '#ffef9a', '#7ad7ff', '#ff7ad9'];
    const P = []; let t0 = performance.now(), boom = false, run = true;
    const burst = (n, sp) => { for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2, v = (0.3 + Math.random()) * sp * DPR; P.push({ x: W / 2, y: H / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2 * DPR, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3, s: (14 + Math.random() * 30) * DPR, t: SYM[k % SYM.length], c: COL[k % COL.length], life: 1, conf: Math.random() < 0.45 }); } };
    const loop = now => { if (!run) return; const t = (now - t0) / 1000; cx.clearRect(0, 0, W, H);
      if (!boom && t < 1.9) { for (let k = 0; k < 3; k++) { const a = Math.random() * 6.28, R = Math.max(W, H) * 0.6; P.push({ x: W / 2 + Math.cos(a) * R, y: H / 2 + Math.sin(a) * R, vx: -Math.cos(a) * 9 * DPR, vy: -Math.sin(a) * 9 * DPR, r: 0, vr: 0.1, s: 18 * DPR, t: SYM[Math.floor(Math.random() * SYM.length)], c: '#ffe27a', life: 0.7, suck: 1 }); } }
      if (t > 3.2 && Math.random() < 0.35) burst(2, 7);
      for (let k = P.length - 1; k >= 0; k--) { const p = P[k]; p.x += p.vx; p.y += p.vy; if (!p.suck) { p.vy += 0.12 * DPR; p.vx *= 0.99; p.life -= 0.006; } else if (Math.hypot(p.x - W / 2, p.y - H / 2) < 30 * DPR) p.life = 0; p.r += p.vr;
        if (p.life <= 0 || p.y > H + 60) { P.splice(k, 1); continue; } cx.save(); cx.globalAlpha = Math.min(1, p.life); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c;
        if (p.conf) { cx.fillRect(-p.s * 0.25, -p.s * 0.12, p.s * 0.5, p.s * 0.24); } else { cx.font = `900 ${p.s}px Georgia,serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.shadowColor = p.c; cx.shadowBlur = 12 * DPR; cx.fillText(p.t, 0, 0); } cx.restore(); }
      requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    const $ = q => S.querySelector(q), an = (el, kf, o) => el.animate(kf, { fill: 'forwards', easing: 'cubic-bezier(.2,1.3,.4,1)', ...o });
    setTimeout(() => { boom = true; $('.mw-wait').remove(); an($('.mw-flash'), [{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' }); burst(160, 14); $('.mw-rays').style.opacity = 1;
      an(S, [{ transform: 'translate(0,0)' }, { transform: 'translate(-12px,8px)' }, { transform: 'translate(10px,-10px)' }, { transform: 'translate(-6px,4px)' }, { transform: 'none' }], { duration: 450, easing: 'linear' });
      an($('.mw-stage'), [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 700 });
      S.querySelectorAll('.mw-title span').forEach((sp, k) => an(sp, [{ opacity: 0, transform: 'translateY(40px) scale(.3) rotate(-20deg)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 250 + k * 70 }));
      an($('.mw-scene'), [{ transform: 'translateZ(0) scale(0) rotate(-720deg)' }, { transform: 'scale(1.25) rotate(10deg)' }, { transform: 'scale(1)' }], { duration: 1300, delay: 300 });
    }, 1900);
    setTimeout(() => { an($('.mw-stamp'), [{ opacity: 0, transform: 'rotate(-14deg) scale(4)' }, { opacity: 1, transform: 'rotate(-14deg) scale(1)' }], { duration: 380, easing: 'cubic-bezier(.5,0,.75,0)' }); setTimeout(() => { burst(60, 10); an(S, [{ transform: 'translateY(6px)' }, { transform: 'none' }], { duration: 200 }); }, 380); }, 3300);
    setTimeout(() => an($('.mw-sub'), [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 700 }), 4000);
    setTimeout(() => { const b = $('.mw-take'); b.style.opacity = 1; b.style.transform = 'none'; }, 4600);
    $('.mw-take').onclick = () => { run = false; removeEventListener('resize', fit); an(S, [{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'ease' }); setTimeout(() => S.remove(), 420);
      try { if (typeof room !== 'undefined' && room && room.game === 'maedn' && room.status === 'playing' && typeof act === 'function') act({ type: 'mathe' }); } catch {} };
  }
  window.MatheWuerfel = { lobby, celebrate };
})();
