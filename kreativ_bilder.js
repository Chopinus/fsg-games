// Kreativ-Ecke: Bildgenerator für Malen nach Zahlen, Pixel Art und Puzzle.
// Alle Landschaften entstehen per Zufallssamen auf dem Gerät – dadurch gibt es beliebig viele, immer gleich aussehende Bilder.
(function () {
  'use strict';
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => { const A = typeof a === 'string' ? hx(a) : a, B = typeof b === 'string' ? hx(b) : b; return `rgb(${Math.round(A[0] + (B[0] - A[0]) * t)},${Math.round(A[1] + (B[1] - A[1]) * t)},${Math.round(A[2] + (B[2] - A[2]) * t)})`; };
  const rgba = (h, a) => { const c = hx(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };

  // 1D-Höhenlinie per Mittelpunktverschiebung (für Berge, Dünen, Hügel)
  function ridge(R, n, rough, smooth) {
    let size = 1; while (size < n) size *= 2;
    const a = new Array(size + 1).fill(0); a[0] = R(); a[size] = R();
    for (let step = size, amp = 1; step > 1; step /= 2, amp *= rough) for (let i = step / 2; i < size; i += step) a[i] = (a[i - step / 2] + a[i + step / 2]) / 2 + (R() - 0.5) * amp;
    let out = a.slice(0, n + 1);
    for (let k = 0; k < (smooth || 0); k++) out = out.map((v, i) => (out[Math.max(0, i - 1)] + v * 2 + out[Math.min(n, i + 1)]) / 4);
    const mn = Math.min(...out), mx = Math.max(...out); return out.map(v => (v - mn) / (mx - mn || 1));
  }
  function sky(c, W, H, stops) { const g = c.createLinearGradient(0, 0, 0, H); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  function layer(c, W, H, R, base, amp, col, rough, smooth) {
    const n = 64, r = ridge(R, n, rough ?? 0.55, smooth || 0); c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
    for (let i = 0; i <= n; i++) c.lineTo((i / n) * W, base - r[i] * amp); c.lineTo(W, H); c.closePath(); c.fill(); return r;
  }
  function glowDisc(c, x, y, r, col, glow) {
    const g = c.createRadialGradient(x, y, r * 0.2, x, y, r * glow); g.addColorStop(0, rgba(col, 0.55)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * glow, 0, 7); c.fill();
    c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  function stars(c, W, H, R, n, maxY) { for (let i = 0; i < n; i++) { const x = R() * W, y = R() * maxY, s = R() < 0.92 ? R() * 1.2 + 0.4 : R() * 1.6 + 1.4; c.fillStyle = `rgba(255,255,255,${0.4 + R() * 0.6})`; c.beginPath(); c.arc(x, y, s * W / 800, 0, 7); c.fill(); } }
  function pine(c, x, y, h, col) { const w = h * 0.42; c.fillStyle = col; c.beginPath(); for (let k = 0; k < 3; k++) { const t = y - h * (k * 0.28), ww = w * (1 - k * 0.22); c.moveTo(x - ww / 2, t); c.lineTo(x, t - h * 0.5); c.lineTo(x + ww / 2, t); } c.fill(); c.fillRect(x - h * 0.04, y - h * 0.05, h * 0.08, h * 0.12); }
  function pines(c, W, R, base, amp, hgt, col, dens) { const r = ridge(R, 64, 0.5, 1); c.fillStyle = col; c.beginPath(); c.moveTo(0, base + hgt); for (let i = 0; i <= 64; i++) c.lineTo(i / 64 * W, base - r[i] * amp); c.lineTo(W, base + hgt * 3); c.lineTo(0, base + hgt * 3); c.fill();
    for (let x = -10; x < W + 10; x += hgt * (0.25 + R() * 0.25) / (dens || 1)) { const i = Math.max(0, Math.min(64, Math.round(x / W * 64))); pine(c, x, base - r[i] * amp + hgt * 0.15, hgt * (0.6 + R() * 0.6), col); } }
  function reflect(c, W, H, hy, tint, alpha) { // Spiegelung im Wasser unterhalb des Horizonts
    const h = H - hy, sy = Math.max(0, hy - h), sh = hy - sy, t = document.createElement('canvas'); t.width = W; t.height = Math.max(1, Math.ceil(sh));
    t.getContext('2d').drawImage(c.canvas, 0, sy, W, sh, 0, 0, W, sh);
    c.save(); c.translate(0, hy + sh); c.scale(1, -1); c.drawImage(t, 0, 0, W, sh, 0, 0, W, sh); c.restore();
    const g = c.createLinearGradient(0, hy, 0, H); g.addColorStop(0, rgba(tint, alpha * 0.6)); g.addColorStop(1, rgba(tint, Math.min(1, alpha * 1.4))); c.fillStyle = g; c.fillRect(0, hy, W, H - hy);
  }
  function ripples(c, W, H, hy, R, col, n) { c.strokeStyle = col; c.lineCap = 'round'; for (let i = 0; i < n; i++) { const y = hy + Math.pow(R(), 1.6) * (H - hy), len = (20 + R() * 120) * W / 800 * (0.5 + (y - hy) / (H - hy)), x = R() * W; c.lineWidth = Math.max(1, W / 600 * (0.6 + (y - hy) / (H - hy))); c.globalAlpha = 0.25 + R() * 0.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y); c.stroke(); } c.globalAlpha = 1; }
  function birds(c, W, R, n, y0, col) { c.strokeStyle = col; c.lineWidth = Math.max(1.2, W / 500); for (let i = 0; i < n; i++) { const x = W * (0.2 + R() * 0.6), y = y0 * (0.5 + R()), s = W / 90 * (0.5 + R()); c.beginPath(); c.moveTo(x - s, y - s * 0.3); c.quadraticCurveTo(x - s * 0.4, y - s * 0.6, x, y); c.quadraticCurveTo(x + s * 0.4, y - s * 0.6, x + s, y - s * 0.3); c.stroke(); } }
  function palm(c, x, y, h, col, R) { c.strokeStyle = col; c.lineWidth = h * 0.06; c.lineCap = 'round'; const bend = (R() - 0.5) * h * 0.6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + bend * 0.3, y - h * 0.5, x + bend, y - h); c.stroke();
    c.fillStyle = col; const tx = x + bend, ty = y - h; for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.5 + (R() - 0.5) * 0.2, L = h * (0.45 + R() * 0.15); c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + Math.cos(a) * L * 0.6, ty + Math.sin(a) * L * 0.6 - h * 0.12, tx + Math.cos(a) * L, ty + Math.sin(a) * L + h * 0.18); c.quadraticCurveTo(tx + Math.cos(a) * L * 0.5, ty + Math.sin(a) * L * 0.5, tx, ty); c.fill(); } }

  // ---------- Themen ----------
  const T = {};
  T.berge = { n: 'Berge im Abendrot', pals: [['#2b1b4a', '#8c3b7a', '#f07a5a', '#ffd38a', '#ffe9b0'], ['#13294b', '#3e5c94', '#e98e7a', '#ffc69a', '#fff0c8'], ['#1a2238', '#4b3f72', '#c9618a', '#f7a072', '#fde2a7'], ['#0f3443', '#34788c', '#9fd3c7', '#f9e2ae', '#fff6e0']],
    draw(c, W, H, R, p) { sky(c, W, H * 0.75, [p[0], p[1], p[2], p[3]]); c.fillStyle = p[3]; c.fillRect(0, H * 0.75, W, H);
      glowDisc(c, W * (0.25 + R() * 0.5), H * (0.42 + R() * 0.12), W * 0.07, p[4], 3.2); birds(c, W, R, 3 + (R() * 4 | 0), H * 0.2, rgba(p[0], 0.7));
      const lay = 4 + (R() * 2 | 0), lake = R() < 0.6, hy = H * 0.74;
      for (let i = 0; i < lay; i++) { const t = (i + 1) / lay; layer(c, W, H, R, H * (0.5 + t * 0.24), H * (0.32 - t * 0.14), mix(p[2], p[0], 0.35 + t * 0.6), 0.58); }
      if (lake) { c.fillStyle = p[0]; reflect(c, W, H, hy, p[1], 0.45); ripples(c, W, H, hy, R, rgba(p[4], 0.6), 60); }
      else { layer(c, W, H, R, H * 0.9, H * 0.1, mix(p[0], '#000000', 0.3), 0.4, 2); pines(c, W, R, H * 0.93, H * 0.05, H * 0.12, mix(p[0], '#000000', 0.45)); } } };
  T.nacht = { n: 'Sternennacht am See', pals: [['#050a1f', '#122a5c', '#2e5d9e', '#e8f1ff'], ['#0b0420', '#2a1355', '#6b3fa0', '#fff4d6'], ['#02151c', '#0a3a4a', '#1f7a8c', '#e6fff8']],
    draw(c, W, H, R, p) { const hy = H * (0.66 + R() * 0.08); sky(c, W, hy, [p[0], p[1], p[2]]); stars(c, W, H, R, 260, hy * 0.95);
      const mx = W * (0.15 + R() * 0.7), my = H * (0.12 + R() * 0.2), mr = W * 0.045; glowDisc(c, mx, my, mr, p[3], 4); c.fillStyle = 'rgba(120,130,160,.18)'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(mx + (R() - 0.5) * mr, my + (R() - 0.5) * mr, mr * (0.12 + R() * 0.15), 0, 7); c.fill(); }
      for (let i = 0; i < 3; i++) layer(c, W, H, R, hy - H * 0.01 * i, H * (0.22 - i * 0.06), mix(p[1], p[0], 0.4 + i * 0.25), 0.55);
      pines(c, W, R, hy, H * 0.02, H * 0.09, mix(p[0], '#000000', 0.3), 1.2);
      reflect(c, W, H, hy, p[0], 0.5); c.fillStyle = rgba(p[3], 0.18); for (let i = 0; i < 26; i++) { const y = hy + (i / 26) * (H - hy), w = mr * (1.2 + i * 0.12); c.fillRect(mx - w / 2 + (R() - 0.5) * mr, y, w, Math.max(1, H / 300)); }
      ripples(c, W, H, hy, R, rgba(p[3], 0.35), 50); } };
  T.polar = { n: 'Polarlicht', pals: [['#020b18', '#062a3a', '#22e3a0', '#a35cff', '#d8f6ff'], ['#06071a', '#14214a', '#4dffb8', '#ff5fa2', '#eef'], ['#030914', '#0b2238', '#7cff6b', '#3ec5ff', '#f0fbff']],
    draw(c, W, H, R, p) { sky(c, W, H, [p[0], p[1], p[0]]); stars(c, W, H, R, 220, H * 0.7);
      c.globalCompositeOperation = 'lighter';
      for (let b = 0; b < 3; b++) { const y0 = H * (0.18 + b * 0.1 + R() * 0.08), col = b % 2 ? p[3] : p[2], amp = H * (0.06 + R() * 0.08), ph = R() * 6, f = 1.5 + R() * 2;
        for (let x = 0; x < W; x += 2) { const y = y0 + Math.sin(x / W * f * 3 + ph) * amp + Math.sin(x / W * 11 + ph * 2) * amp * 0.25, h = H * (0.12 + 0.1 * Math.sin(x / W * 7 + ph)); const g = c.createLinearGradient(0, y - h, 0, y + h * 0.15); g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.75, rgba(col, 0.16)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(x, y - h, 2.2, h * 1.2); } }
      c.globalCompositeOperation = 'source-over';
      layer(c, W, H, R, H * 0.78, H * 0.16, mix(p[4], p[1], 0.55), 0.5, 1); layer(c, W, H, R, H * 0.88, H * 0.1, mix(p[4], p[1], 0.3), 0.45, 2);
      pines(c, W, R, H * 0.92, H * 0.03, H * 0.13, mix(p[0], '#000000', 0.2)); c.fillStyle = mix(p[4], p[1], 0.15); c.fillRect(0, H * 0.96, W, H); } };
  T.wueste = { n: 'Wüstendünen', pals: [['#ff7e5f', '#feb47b', '#ffd9a0', '#e07a3f', '#a8452a'], ['#3a1c71', '#d76d77', '#ffaf7b', '#c8664a', '#7a3324'], ['#f8b500', '#fceabb', '#fff3d6', '#e3a35a', '#b06a2c']],
    draw(c, W, H, R, p) { sky(c, W, H * 0.7, [p[0], p[1], p[2]]); glowDisc(c, W * (0.2 + R() * 0.6), H * (0.3 + R() * 0.15), W * 0.09, '#fff6d8', 2.4);
      if (R() < 0.5) { c.fillStyle = mix(p[3], p[4], 0.3); const px = W * (0.55 + R() * 0.3), ph = H * 0.18; c.beginPath(); c.moveTo(px - ph, H * 0.62); c.lineTo(px, H * 0.62 - ph); c.lineTo(px + ph, H * 0.62); c.fill(); c.fillStyle = mix(p[3], p[4], 0.6); c.beginPath(); c.moveTo(px, H * 0.62 - ph); c.lineTo(px + ph, H * 0.62); c.lineTo(px + ph * 0.3, H * 0.62); c.fill(); }
      for (let i = 0; i < 5; i++) { const t = i / 4, n = 64, r = ridge(R, n, 0.35, 4), base = H * (0.6 + t * 0.32), amp = H * (0.12 - t * 0.02); c.fillStyle = mix(p[3], p[4], t * 0.8); c.beginPath(); c.moveTo(0, H); for (let k = 0; k <= n; k++) c.lineTo(k / n * W, base - r[k] * amp); c.lineTo(W, H); c.fill();
        c.fillStyle = mix(p[2], p[3], 0.3 + t * 0.4); c.beginPath(); c.moveTo(0, H); for (let k = 0; k <= n; k++) c.lineTo(k / n * W, base - r[k] * amp + (k % 64 < 32 ? 0 : 0)); for (let k = n; k >= 0; k--) c.lineTo(k / n * W, base - r[k] * amp * 0.55 + H * 0.02); c.fill(); }
      for (let i = 0; i < 2 + (R() * 3 | 0); i++) { const x = W * R(), y = H * (0.85 + R() * 0.1), h = H * (0.1 + R() * 0.08), w = h * 0.16; c.fillStyle = mix(p[4], '#1a3a1a', 0.6); c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, y - h, w, h, w / 2) : c.rect(x - w / 2, y - h, w, h); c.fill(); c.beginPath(); c.roundRect ? c.roundRect(x - w * 1.8, y - h * 0.75, w * 0.8, h * 0.4, w / 2) : 0; c.fill(); c.beginPath(); c.roundRect ? c.roundRect(x + w, y - h * 0.85, w * 0.8, h * 0.45, w / 2) : 0; c.fill(); c.fillRect(x - w * 1.8, y - h * 0.4, w * 1.4, w * 0.6); c.fillRect(x + w * 0.4, y - h * 0.45, w, w * 0.6); } } };
  T.meer = { n: 'Leuchtturm am Meer', pals: [['#7f7fd5', '#86a8e7', '#91eae4', '#1e5f8a', '#0b3350'], ['#ff9a8b', '#ff6a88', '#ffc3a0', '#3b4f8a', '#1c2547'], ['#355c7d', '#6c5b7b', '#f67280', '#2c4a6a', '#14243a']],
    draw(c, W, H, R, p) { const hy = H * 0.6; sky(c, W, hy, [p[0], p[1], p[2]]); glowDisc(c, W * (0.15 + R() * 0.3), hy - H * 0.06, W * 0.06, '#fff2d6', 3);
      for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(255,255,255,.35)'; const x = W * R(), y = H * (0.1 + R() * 0.25), s = W * (0.05 + R() * 0.06); c.beginPath(); for (let k = 0; k < 5; k++) { const r = s * (0.35 + R() * 0.2), cx = x + k * s * 0.5, cy = y + Math.sin(k) * s * 0.15; c.moveTo(cx + r, cy); c.arc(cx, cy, r, 0, 7); } c.rect(x - s * 0.1, y, s * 2.2, s * 0.35); c.fill('nonzero'); }
      const sea = c.createLinearGradient(0, hy, 0, H); sea.addColorStop(0, p[3]); sea.addColorStop(1, p[4]); c.fillStyle = sea; c.fillRect(0, hy, W, H - hy);
      for (let i = 0; i < 9; i++) { const y = hy + (i + 1) * (H - hy) / 10; c.strokeStyle = rgba('#ffffff', 0.12 + i * 0.02); c.lineWidth = W / 400 * (1 + i * 0.3); c.beginPath(); for (let x = 0; x <= W; x += 8) c.lineTo(x, y + Math.sin(x / W * 20 + i * 2) * H * 0.006 * (1 + i * 0.4)); c.stroke(); }
      const side = R() < 0.5, cx = side ? W * 0.8 : W * 0.2; c.fillStyle = mix(p[4], '#000000', 0.35); c.beginPath(); c.moveTo(side ? W * 0.55 : 0, H); for (let k = 0; k <= 10; k++) { const t = k / 10; c.lineTo(side ? W * (0.55 + t * 0.45) : W * t * 0.45, hy + H * 0.12 - Math.sin(t * Math.PI) * H * 0.1 - (side ? t : 1 - t) * H * 0.05); } c.lineTo(side ? W : W * 0.45, H); c.fill();
      const lb = hy - H * 0.02, lh = H * 0.32, lw = W * 0.035; c.save(); c.globalCompositeOperation = 'lighter'; const beam = c.createLinearGradient(cx, 0, side ? 0 : W, 0); beam.addColorStop(0, 'rgba(255,240,180,.5)'); beam.addColorStop(1, 'rgba(255,240,180,0)'); c.fillStyle = beam; c.beginPath(); c.moveTo(cx, lb - lh); c.lineTo(side ? -W * 0.1 : W * 1.1, lb - lh - H * 0.15); c.lineTo(side ? -W * 0.1 : W * 1.1, lb - lh + H * 0.08); c.fill(); c.restore();
      for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? '#f3f3f3' : '#d6323a'; const y1 = lb - lh * (k / 6), y2 = lb - lh * ((k + 1) / 6), w1 = lw * (1 - k / 6 * 0.35), w2 = lw * (1 - (k + 1) / 6 * 0.35); c.beginPath(); c.moveTo(cx - w1, y1); c.lineTo(cx + w1, y1); c.lineTo(cx + w2, y2); c.lineTo(cx - w2, y2); c.fill(); }
      c.fillStyle = '#ffe9a0'; c.fillRect(cx - lw * 0.6, lb - lh - lw * 1.3, lw * 1.2, lw * 1.3); c.fillStyle = '#2a2a3a'; c.beginPath(); c.moveTo(cx - lw * 0.9, lb - lh - lw * 1.3); c.lineTo(cx, lb - lh - lw * 2.2); c.lineTo(cx + lw * 0.9, lb - lh - lw * 1.3); c.fill();
      birds(c, W, R, 4, H * 0.22, 'rgba(30,30,50,.6)'); } };
  T.wald = { n: 'Nebelwald', pals: [['#d7e1ec', '#a8c0b0', '#5f8a6e', '#2f5446', '#13281f'], ['#f4e2d8', '#e3b6a0', '#a8705a', '#5a3a2e', '#2a1a14'], ['#e0eafc', '#9fb8d8', '#5e7fa8', '#2f4a6e', '#131f33'], ['#fdf0d5', '#e8c07a', '#c06c2c', '#6a2f1a', '#2a120a']],
    draw(c, W, H, R, p) { sky(c, W, H, [p[0], p[1]]); glowDisc(c, W * (0.2 + R() * 0.6), H * 0.25, W * 0.05, '#fffaf0', 3.5);
      for (let i = 0; i < 5; i++) { const t = i / 4; pines(c, W, R, H * (0.45 + t * 0.42), H * 0.08, H * (0.1 + t * 0.12), mix(p[1], p[4], 0.15 + t * 0.85), 1 + t);
        const fog = c.createLinearGradient(0, H * (0.4 + t * 0.4), 0, H * (0.55 + t * 0.42)); fog.addColorStop(0, rgba(p[0], 0)); fog.addColorStop(1, rgba(p[0], i < 4 ? 0.45 : 0)); c.fillStyle = fog; c.fillRect(0, H * (0.4 + t * 0.4), W, H * 0.2); } } };
  T.stadt = { n: 'Stadt bei Nacht', pals: [['#0f0c29', '#302b63', '#ff6e7f', '#ffd36e', '#0a0a18'], ['#141e30', '#243b55', '#f8a978', '#ffe08a', '#070b14'], ['#1f1c2c', '#928dab', '#f6d365', '#fff1a8', '#0e0d16']],
    draw(c, W, H, R, p) { const hy = H * 0.72; sky(c, W, hy, [p[0], p[1], p[2]]); stars(c, W, H, R, 80, hy * 0.5); glowDisc(c, W * (0.1 + R() * 0.8), H * 0.18, W * 0.035, '#fff8e0', 3);
      for (let L = 0; L < 3; L++) { let x = -10; const col = mix(p[1], p[4], 0.45 + L * 0.27); while (x < W) { const bw = W * (0.04 + R() * 0.06), bh = H * (0.12 + R() * (0.34 - L * 0.07)); c.fillStyle = col; c.fillRect(x, hy - bh, bw, bh); if (R() < 0.3) { c.fillRect(x + bw * 0.4, hy - bh - H * 0.05, bw * 0.12, H * 0.05); }
        if (L === 2) for (let wy = hy - bh + H * 0.015; wy < hy - H * 0.01; wy += H * 0.025) for (let wx = x + bw * 0.12; wx < x + bw * 0.88; wx += bw * 0.2) if (R() < 0.45) { c.fillStyle = rgba(p[3], 0.6 + R() * 0.4); c.fillRect(wx, wy, bw * 0.1, H * 0.012); c.fillStyle = col; }
        x += bw + W * 0.004; } }
      reflect(c, W, H, hy, p[4], 0.55); ripples(c, W, H, hy, R, rgba(p[3], 0.5), 90); } };
  T.insel = { n: 'Tropeninsel', pals: [['#ff5e62', '#ff9966', '#ffd6a5', '#1fa2a5', '#0b5f73'], ['#2193b0', '#6dd5ed', '#e0f7ff', '#1cb5a3', '#0b6e72'], ['#614385', '#e66465', '#f7c59f', '#2a7f8f', '#123f52']],
    draw(c, W, H, R, p) { const hy = H * 0.58; sky(c, W, hy, [p[0], p[1], p[2]]); glowDisc(c, W * (0.3 + R() * 0.4), hy - H * 0.02, W * 0.08, '#fff3c4', 2.6);
      const sea = c.createLinearGradient(0, hy, 0, H); sea.addColorStop(0, p[3]); sea.addColorStop(1, p[4]); c.fillStyle = sea; c.fillRect(0, hy, W, H);
      ripples(c, W, H, hy, R, 'rgba(255,255,255,.6)', 70);
      const ix = W * (0.25 + R() * 0.5), iw = W * (0.28 + R() * 0.12), iy = H * 0.74; c.fillStyle = '#f2d7a0'; c.beginPath(); c.ellipse(ix, iy, iw / 2, H * 0.05, 0, Math.PI, 0); c.fill(); c.fillStyle = '#5aa86a'; c.beginPath(); c.ellipse(ix - iw * 0.08, iy - H * 0.02, iw * 0.32, H * 0.05, 0, Math.PI, 0); c.fill();
      for (let i = 0; i < 2 + (R() * 2 | 0); i++) palm(c, ix + (R() - 0.5) * iw * 0.6, iy - H * 0.02, H * (0.2 + R() * 0.12), '#1e3a2a', R);
      birds(c, W, R, 3, H * 0.2, 'rgba(40,20,40,.6)'); } };
  T.bluete = { n: 'Kirschblütenhügel', pals: [['#ffecd2', '#fcb69f', '#ffb6c9', '#ff7aa2', '#7a9a6a'], ['#e0c3fc', '#8ec5fc', '#ffd1e8', '#ff8fb8', '#6a8a7a'], ['#fff1eb', '#ace0f9', '#ffc4d6', '#ff6f91', '#8aa86a']],
    draw(c, W, H, R, p) { sky(c, W, H, [p[0], p[1]]); glowDisc(c, W * (0.2 + R() * 0.6), H * 0.22, W * 0.06, '#fffdf5', 3);
      layer(c, W, H, R, H * 0.7, H * 0.18, mix(p[4], p[1], 0.5), 0.45, 2); layer(c, W, H, R, H * 0.82, H * 0.12, mix(p[4], '#ffffff', 0.15), 0.4, 3); layer(c, W, H, R, H * 0.93, H * 0.08, p[4], 0.4, 3);
      const tree = (x, y, s) => { c.strokeStyle = '#4a3030'; c.lineCap = 'round'; const br = (x0, y0, a, l, d) => { if (d === 0 || l < 2) return; const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; c.lineWidth = Math.max(1, d * s * 0.012); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); br(x1, y1, a - 0.4 - R() * 0.3, l * 0.72, d - 1); br(x1, y1, a + 0.35 + R() * 0.3, l * 0.7, d - 1); if (d <= 2) for (let k = 0; k < 3; k++) { c.fillStyle = R() < 0.5 ? p[2] : p[3]; c.globalAlpha = 0.85; c.beginPath(); c.arc(x1 + (R() - 0.5) * s * 0.12, y1 + (R() - 0.5) * s * 0.12, s * (0.03 + R() * 0.04), 0, 7); c.fill(); c.globalAlpha = 1; } }; br(x, y, -Math.PI / 2, s * 0.32, 7); };
      tree(W * (0.25 + R() * 0.5), H * 0.86, H * (0.6 + R() * 0.2)); if (R() < 0.6) tree(W * R(), H * 0.9, H * 0.35);
      for (let i = 0; i < 60; i++) { c.fillStyle = rgba(p[3], 0.7); c.beginPath(); c.ellipse(W * R(), H * R(), W / 300, W / 500, R() * 3, 0, 7); c.fill(); } } };
  T.vulkan = { n: 'Vulkan', pals: [['#1a0b0b', '#5a1a14', '#ff6a2a', '#ffd23f', '#2a1a1a'], ['#0b0b1a', '#3a1a3a', '#ff3d6a', '#ffb03f', '#1a1420']],
    draw(c, W, H, R, p) { sky(c, W, H, [p[0], p[1], mix(p[2], p[1], 0.5)]); stars(c, W, H, R, 60, H * 0.3);
      const vx = W * (0.35 + R() * 0.3), top = H * 0.36, bw = W * 0.55;
      for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(60,40,40,${0.25 + R() * 0.2})`; c.beginPath(); c.arc(vx + (R() - 0.3) * W * 0.12 * i * 0.4, top - i * H * 0.04, W * (0.04 + i * 0.012), 0, 7); c.fill(); }
      const gl = c.createRadialGradient(vx, top, 0, vx, top, W * 0.3); gl.addColorStop(0, rgba(p[3], 0.7)); gl.addColorStop(1, rgba(p[2], 0)); c.fillStyle = gl; c.fillRect(0, 0, W, H);
      c.fillStyle = p[4]; c.beginPath(); c.moveTo(vx - bw, H * 0.85); c.quadraticCurveTo(vx - bw * 0.2, top + H * 0.08, vx - W * 0.05, top); c.lineTo(vx + W * 0.05, top); c.quadraticCurveTo(vx + bw * 0.2, top + H * 0.08, vx + bw, H * 0.85); c.fill();
      c.strokeStyle = p[2]; c.lineCap = 'round'; for (let k = 0; k < 4; k++) { c.lineWidth = W / 200 * (1 + R()); c.beginPath(); let x = vx + (R() - 0.5) * W * 0.06, y = top; c.moveTo(x, y); while (y < H * 0.82) { x += (R() - 0.5) * W * 0.04 + (x - vx) * 0.05; y += H * 0.04; c.lineTo(x, y); } c.stroke(); }
      for (let i = 0; i < 25; i++) { c.fillStyle = R() < 0.5 ? p[3] : p[2]; c.beginPath(); c.arc(vx + (R() - 0.5) * W * 0.2, top - R() * H * 0.2, W / 300 * (1 + R() * 2), 0, 7); c.fill(); }
      layer(c, W, H, R, H * 0.95, H * 0.1, mix(p[4], '#000000', 0.4), 0.5, 1); } };
  T.all = { n: 'Weltraum', pals: [['#05010f', '#2a0a4a', '#ff4fa0', '#3ec5ff', '#ffd27a'], ['#000814', '#0a2a4a', '#22e3a0', '#7a5cff', '#ffb3c1'], ['#0a0005', '#3a0a1a', '#ff8a3d', '#ff3d6a', '#a0e7ff']],
    draw(c, W, H, R, p) { c.fillStyle = p[0]; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const x = W * R(), y = H * R(), r = W * (0.15 + R() * 0.3), col = [p[1], p[2], p[3]][i % 3]; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, 0.35)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(0, 0, W, H); } c.globalCompositeOperation = 'source-over';
      stars(c, W, H, R, 320, H);
      const pl = (x, y, r, a, b, ring) => { const g = c.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, a); g.addColorStop(1, b); if (ring) { c.strokeStyle = rgba('#ffffff', 0.5); c.lineWidth = r * 0.12; c.beginPath(); c.ellipse(x, y, r * 1.8, r * 0.45, -0.3, Math.PI, 0); c.stroke(); } c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); if (ring) { c.beginPath(); c.ellipse(x, y, r * 1.8, r * 0.45, -0.3, 0, Math.PI); c.stroke(); } };
      pl(W * (0.25 + R() * 0.5), H * (0.35 + R() * 0.3), W * (0.12 + R() * 0.08), p[4], mix(p[1], '#000000', 0.3), R() < 0.6);
      pl(W * R(), H * R(), W * (0.03 + R() * 0.04), p[3], p[0], false); pl(W * R(), H * R(), W * 0.02, '#ffffff', p[2], false); } };
  T.tief = { n: 'Unterwasserwelt', pals: [['#56ccf2', '#2f80ed', '#0b2a6a', '#ff7a8a', '#ffd23f'], ['#43e97b', '#38f9d7', '#0b4a5a', '#ff9a3d', '#ff5fa2'], ['#89f7fe', '#66a6ff', '#1a2a6a', '#ffb347', '#c86dd7']],
    draw(c, W, H, R, p) { sky(c, W, H, [p[0], p[1], p[2]]);
      c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const x = W * R(); c.fillStyle = 'rgba(255,255,255,.07)'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + W * 0.08, 0); c.lineTo(x + W * 0.25, H); c.lineTo(x + W * 0.12, H); c.fill(); } c.globalCompositeOperation = 'source-over';
      layer(c, W, H, R, H * 0.92, H * 0.08, '#e8d2a0', 0.4, 3);
      for (let i = 0; i < 6; i++) { const x = W * R(), y = H * (0.9 + R() * 0.06), h = H * (0.15 + R() * 0.2), col = [p[3], p[4], '#3cb371'][i % 3]; c.strokeStyle = col; c.lineCap = 'round'; const br = (x0, y0, a, l, d) => { if (!d) return; const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; c.lineWidth = W / 160 * d * 0.5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); br(x1, y1, a - 0.5, l * 0.7, d - 1); br(x1, y1, a + 0.5, l * 0.7, d - 1); }; br(x, y, -Math.PI / 2, h * 0.4, 4); }
      for (let i = 0; i < 5 + (R() * 5 | 0); i++) { const x = W * R(), y = H * (0.2 + R() * 0.55), s = W * (0.02 + R() * 0.03), col = [p[3], p[4], '#ffffff'][i % 3], d = R() < 0.5 ? 1 : -1; c.fillStyle = col; c.beginPath(); c.ellipse(x, y, s, s * 0.55, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - d * s * 0.8, y); c.lineTo(x - d * s * 1.6, y - s * 0.6); c.lineTo(x - d * s * 1.6, y + s * 0.6); c.fill(); c.fillStyle = '#102030'; c.beginPath(); c.arc(x + d * s * 0.5, y - s * 0.1, s * 0.12, 0, 7); c.fill(); }
      for (let i = 0; i < 30; i++) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.beginPath(); c.arc(W * R(), H * R(), W / 250 * (1 + R() * 2), 0, 7); c.stroke(); } } };
  T.herbst = { n: 'Herbstallee', pals: [['#ffe9c7', '#ffc48a', '#e8742a', '#b8361e', '#4a2a1a'], ['#f6e7d7', '#e8b7a0', '#d9822b', '#9c2f1f', '#3a2418'], ['#fff4e0', '#f9d29d', '#f08a24', '#c0392b', '#5a3a22']],
    draw(c, W, H, R, p) { sky(c, W, H * 0.65, [p[0], p[1]]); glowDisc(c, W * 0.5, H * 0.45, W * 0.05, '#fffbe8', 4);
      c.fillStyle = mix(p[4], p[1], 0.4); c.fillRect(0, H * 0.6, W, H); c.fillStyle = mix(p[1], p[4], 0.3); c.beginPath(); c.moveTo(W * 0.47, H * 0.6); c.lineTo(W * 0.53, H * 0.6); c.lineTo(W * 0.8, H); c.lineTo(W * 0.2, H); c.fill();
      for (let side = -1; side <= 1; side += 2) for (let k = 6; k >= 0; k--) { const t = k / 6, x = W * 0.5 + side * W * (0.06 + (1 - t) * 0.42), y = H * (0.6 + (1 - t) * 0.38), s = H * (0.08 + (1 - t) * 0.34); c.strokeStyle = p[4]; c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - s * 0.7); c.stroke();
        for (let b = 0; b < 9; b++) { c.fillStyle = [p[2], p[3], mix(p[2], '#ffd23f', 0.5)][b % 3]; c.globalAlpha = 0.9; c.beginPath(); c.arc(x + (R() - 0.5) * s * 0.7, y - s * (0.7 + R() * 0.4), s * (0.16 + R() * 0.1), 0, 7); c.fill(); } c.globalAlpha = 1; }
      for (let i = 0; i < 80; i++) { c.fillStyle = [p[2], p[3]][i % 2]; c.beginPath(); c.ellipse(W * R(), H * (0.62 + R() * 0.38), W / 220, W / 400, R() * 3, 0, 7); c.fill(); } } };

  const THEMES = Object.keys(T);
  function draw(theme, seed, W, H, cv) {
    cv = cv || document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); const th = T[theme] || T.berge, R = rng(seed * 7919 + theme.length * 131);
    th.draw(c, W, H, R, th.pals[Math.floor(R() * th.pals.length)]); return cv;
  }
  // Galerie: pro Thema feste Samen, damit jeder dieselben Bilder sieht
  const gallery = (perTheme = 6) => THEMES.map(t => ({ t, n: T[t].n, seeds: Array.from({ length: perTheme }, (_, i) => i + 1) }));

  // Pixel-Motive aus Emojis
  const EMO = {
    'Tiere': '🦊 🐼 🐸 🦁 🐯 🐨 🐙 🦄 🐢 🦉 🐧 🦋 🐝 🐞 🐳 🐬 🦈 🦀 🐠 🐰 🐱 🐶 🐷 🐮 🐵 🦜 🦩 🦚 🐲 🦕 🦖 🐌 🦔 🦦 🦥 🐿️ 🦝 🐻 🐻‍❄️ 🐤'.split(' '),
    'Essen': '🍓 🍉 🍒 🍑 🍍 🥑 🍔 🍕 🌮 🍩 🍪 🧁 🍰 🍦 🍭 🍫 🥨 🍣 🍙 🍜 🥐 🧀 🍎 🍋 🍇 🥕 🌽 🍄 🫐 🥥 🍿 🥞 🍤 🍡 🧃'.split(' '),
    'Natur': '🌻 🌸 🌹 🌷 🌵 🌴 🍀 🍁 🌈 ⭐ 🌙 ☀️ ⛄ 🔥 💧 🌊 ⚡ ❄️ 🌍 🪐 🌋 🏝️ 🌺 🪷 🍂 🌲'.split(' '),
    'Dinge': '🚀 🚗 🚲 ⛵ 🎈 🎁 🎸 🎮 🏆 💎 👑 🔑 💡 🧸 🎨 ⚽ 🏀 🎲 🧩 🪁 🛸 🚂 🏰 🗽 🎡 🧭 ⏰ 📷 🎧 🪅'.split(' '),
    'Figuren': '😀 😎 🥳 😍 🤖 👻 👽 🎃 💀 🤡 🧙 🧚 🧜 🦸 🥷 👸 🤠 😺 💩 ❤️ 💜 💚 🧡 💙'.split(' '),
  };
  window.KRB = { THEMES, T, draw, gallery, rng, EMO };
})();
