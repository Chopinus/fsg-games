// Nordfeste – Gebäude in fünf Epochen (je zwei Stufen), Mauern, Gerüste, Trümmer.
// Bewegliche Teile sind eigene Netze mit userData.a (Art der Bewegung).
(function (root) {
  const M = root.NFM; const CACHE = {};
  const E = [
    { wall: '#a8743f', wall2: '#8f6034', beam: '#633f22', roof: '#dcb554', roof2: '#c49a3e', base: '#93825f', trim: '#a9825a', cloth: '#c0392b' },
    { wall: '#b98049', wall2: '#9e6a39', beam: '#553620', roof: '#c2492f', roof2: '#a23a26', base: '#9da2aa', trim: '#c8ccd4', cloth: '#2f6fb0' },
    { wall: '#b9bfc8', wall2: '#a2a9b4', beam: '#4a3a30', roof: '#4a7cb0', roof2: '#3a6494', base: '#7d848f', trim: '#59626e', cloth: '#c0392b' },
    { wall: '#6b6e80', wall2: '#595c6e', beam: '#2e2a3a', roof: '#463c70', roof2: '#372f5a', base: '#4a4c5a', trim: '#8f86c0', cloth: '#7d4fb0', rune: '#62e6ff' },
    { wall: '#eee7d4', wall2: '#d8d0bc', beam: '#8a6a2a', roof: '#ffc233', roof2: '#e8a41c', base: '#c8dcec', trim: '#ffd966', cloth: '#2f6fb0', rune: '#8ff4ff', crystal: '#9fefff' },
  ];
  const epoch = l => Math.max(0, Math.min(4, Math.floor((l - 1) / 2)));
  const GOLD = '#ffc93c', DARK = '#3a2616', WOOD = '#8a5a33', LIGHT = '#c99a62', STONE = '#9aa1ab', STONE2 = '#767e89', IRON = '#4d555f', BONE = '#f2ead2', FIRE = '#ff8a20', WINDOW = '#ffcf6a', WATER = '#3fc4e8';

  function ctx(kind, l, s) {
    const g = new THREE.Group(), k = M.kit(), e = epoch(l), P = E[e];
    g.userData = { smoke: [], workers: [], glow: [], top: 1.5 };
    const part = (a, x, y, z, fn, extra) => { const pk = M.kit(); fn(pk); const me = pk.mesh(); me.position.set(x, y, z); const { to, ...rest } = extra || {}; me.userData = { a, y, ...rest }; (extra && extra.to ? extra.to : g).add(me); return me; };
    return { g, k, e, P, l, s, part };
  }
  // gepflasterter Grund mit Ecksteinen
  function ground(c, col) {
    const { k, P, s, e } = c, h = s / 2 - 0.06;
    k.box(col || (e < 2 ? '#a68c64' : e < 4 ? '#8c8f96' : '#cfe0ee'), [0, 0.035, 0], [s - 0.1, 0.07, s - 0.1], null, { b: 0.03 });
    for (let i = 0; i < s * 3; i++) for (const side of [0, 1, 2, 3]) { const t = -h + 0.12 + (i * (2 * h - 0.2)) / (s * 3 - 1); const [x, z] = side === 0 ? [t, h] : side === 1 ? [t, -h] : side === 2 ? [h, t] : [-h, t]; if ((i + side) % 2) k.rock(P.base, [x, 0.07, z], 0.075, 0.045, 0.075, [0, i, 0], { v: i }); }
  }
  // Wände: Bretter (frühe Epochen) oder Steinquader
  function walls(c, x, y, z, w, h, d) {
    const { k, P, e } = c;
    k.box(P.wall2, [x, y + h / 2, z], [w - 0.06, h, d - 0.06], null, { b: 0.03 });
    if (e < 2) {
      const n = Math.max(3, Math.round(w / 0.22));
      for (let i = 0; i < n; i++) for (const sd of [-1, 1]) k.box(i % 3 ? P.wall : P.wall2, [x - w / 2 + (i + 0.5) * w / n, y + h / 2, z + sd * (d / 2 - 0.02)], [w / n - 0.018, h - 0.02 - (i % 4) * 0.008, 0.05], null, { b: 0 });
      const m = Math.max(3, Math.round(d / 0.24));
      for (let i = 0; i < m; i++) for (const sd of [-1, 1]) k.box(i % 2 ? P.wall : P.wall2, [x + sd * (w / 2 - 0.02), y + h / 2, z - d / 2 + (i + 0.5) * d / m], [0.05, h - 0.02, d / m - 0.018], null, { b: 0 });
    } else {
      const rows = Math.max(2, Math.round(h / 0.24)), rh = h / rows;
      for (let r = 0; r < rows; r++) { const n = Math.max(2, Math.round(w / 0.38)); for (let i = 0; i <= n; i++) { const bw = w / n, a = Math.max(-w / 2, -w / 2 + (i - (r % 2) * 0.5) * bw), b = Math.min(w / 2, a + bw - (i === 0 && r % 2 ? bw / 2 : 0)); if (b - a < 0.08) continue; for (const sd of [-1, 1]) k.box((i + r) % 3 ? P.wall : P.wall2, [x + (a + b) / 2, y + (r + 0.5) * rh, z + sd * (d / 2 - 0.02)], [b - a - 0.02, rh - 0.02, 0.07], null, { b: 0 }); }
        const m = Math.max(2, Math.round(d / 0.38)); for (let i = 0; i < m; i++) for (const sd of [-1, 1]) k.box((i + r) % 3 ? P.wall : P.wall2, [x + sd * (w / 2 - 0.02), y + (r + 0.5) * rh, z - d / 2 + (i + 0.5) * d / m], [0.07, rh - 0.02, d / m - 0.02], null, { b: 0 }); }
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { k.box(P.beam, [x + sx * w / 2, y + h / 2, z + sz * d / 2], [0.13, h + 0.05, 0.13]); if (e >= 2) for (const yy of [0.2, 0.8]) k.box(e === 4 ? GOLD : IRON, [x + sx * w / 2, y + h * yy, z + sz * d / 2], [0.16, 0.05, 0.16]); }
    k.box(P.beam, [x, y + h, z + d / 2], [w + 0.08, 0.09, 0.1]).box(P.beam, [x, y + h, z - d / 2], [w + 0.08, 0.09, 0.1]).box(P.beam, [x + w / 2, y + h, z], [0.1, 0.09, d]).box(P.beam, [x - w / 2, y + h, z], [0.1, 0.09, d]);
  }
  // Satteldach aus einzelnen Schindeln, mit Giebeln und optionalen Drachenköpfen
  function roof(c, x, y, z, w, d, h, o) {
    const { k, P, e } = c, a = Math.atan2(h, d / 2), len = Math.hypot(h, d / 2) + 0.14, opt = o || {};
    const rows = 5, cols = Math.max(3, Math.round((w + 0.2) / 0.24));
    for (const s of [-1, 1]) {
      k.box(P.roof2, [x, y + h / 2, z + s * d / 4], [w + 0.16, 0.05, len], [s * a, 0, 0], { b: 0.012 });
      for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
        const f = (r + 0.5) / rows, off = (r % 2) * 0.5, cw = (w + 0.2) / cols, xx = -(w + 0.2) / 2 + (i + 0.5 + off * 0.4 - 0.1) * cw;
        k.box((i * 7 + r * 3) % 4 === 0 ? P.roof2 : P.roof, [x + xx, y + f * h + 0.05 - 0.02 + (e === 0 ? (i % 3) * 0.006 : 0), z + s * ((1 - f) * (d / 2 + 0.07) + 0.01)], [cw - 0.016, 0.045, len / rows + 0.045], [s * (a + 0.07), 0, 0], { b: 0 });
      }
    }
    for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) k.box(P.wall2, [x + sx * (w / 2 - 0.04), y + (i + 0.5) * h / 5, z], [0.07, h / 5 + 0.012, d * (1 - (i + 0.5) / 5)], null, { b: 0 });
    k.box(P.beam, [x, y + h + 0.04, z], [w + 0.26, 0.11, 0.12]);
    for (const sx of [-1, 1]) for (const s of [-1, 1]) k.box(P.beam, [x + sx * (w / 2 + 0.09), y + h / 2, z + s * d / 4], [0.09, 0.09, len + 0.06], [s * a, 0, 0]);
    if (opt.cross !== false) for (const sx of [-1, 1]) for (const s of [-1, 1]) k.box(P.beam, [x + sx * (w / 2 + 0.1), y + h + 0.16, z - s * 0.09], [0.07, 0.07, 0.42], [s * a, 0, 0]);
    if (opt.dragons) for (const sx of [-1, 1]) {
      const X = x + sx * (w / 2 + 0.1), col = e >= 3 ? GOLD : e >= 1 ? P.beam : LIGHT, Y = y + h;
      k.tube(col, [[X, Y + 0.05, z], [X + sx * 0.16, Y + 0.2, z], [X + sx * 0.2, Y + 0.44, z], [X + sx * 0.1, Y + 0.6, z]], [0.09, 0.075, 0.06, 0.055], 7);
      k.box(col, [X + sx * 0.18, Y + 0.64, z], [0.26, 0.13, 0.14]).box(col, [X + sx * 0.23, Y + 0.55, z], [0.18, 0.05, 0.11], [0, 0, -sx * 0.25]).box('#c0392b', [X + sx * 0.28, Y + 0.585, z], [0.12, 0.02, 0.06]);
      for (const sz of [-1, 1]) k.ball(e >= 3 ? '#ff4a2a' : EYEW, [X + sx * 0.14, Y + 0.68, z + sz * 0.072], 0.028, 0.028, 0.02, null, { glow: e >= 3 ? 1 : 0.3 });
      k.cone(BONE, [X + sx * 0.06, Y + 0.76, z], 0.032, 0.16, [0, 0, sx * 0.7], 5);
    }
    c.g.userData.top = Math.max(c.g.userData.top, y + h + 0.5);
  }
  const EYEW = '#fff2c0';
  function door(c, x, y, z, w, h) {
    const { k, P, e } = c;
    k.box('#2a1a10', [x, y + h / 2, z], [w, h, 0.05]); for (let i = 0; i < 3; i++) k.box(e < 3 ? WOOD : '#4a3a5a', [x - w / 3 + i * w / 3, y + h / 2 - 0.02, z + 0.03], [w / 3 - 0.02, h - 0.08, 0.03]);
    for (const yy of [0.25, 0.7]) k.box(e === 4 ? GOLD : IRON, [x, y + h * yy, z + 0.055], [w - 0.04, 0.045, 0.015]);
    for (const s of [-1, 1]) k.box(P.beam, [x + s * (w / 2 + 0.05), y + h / 2, z + 0.02], [0.1, h + 0.05, 0.1]);
    k.box(e >= 3 ? GOLD : P.beam, [x, y + h + 0.05, z + 0.03], [w + 0.28, 0.11, 0.12]).ball(GOLD, [x + w * 0.22, y + h * 0.48, z + 0.07], 0.028);
    k.box(P.base, [x, y - 0.04, z + 0.14], [w + 0.3, 0.09, 0.26]);
  }
  const window_ = (c, x, y, z, ry) => { const { k, P } = c, s = Math.sin(ry || 0), co = Math.cos(ry || 0); k.box(WINDOW, [x, y, z], [0.18, 0.2, 0.04], [0, ry || 0, 0], { glow: 0.75 }); k.box(P.beam, [x + s * 0.025, y, z + co * 0.025], [0.025, 0.22, 0.025], [0, ry || 0, 0]).box(P.beam, [x + s * 0.025, y, z + co * 0.025], [0.2, 0.025, 0.025], [0, ry || 0, 0]).box(P.beam, [x, y - 0.12, z], [0.25, 0.045, 0.09], [0, ry || 0, 0]).box(P.beam, [x, y + 0.12, z], [0.23, 0.04, 0.07], [0, ry || 0, 0]); };
  const shield = (c, x, y, z, col, r, ry) => { const { k } = c, R = r || 0.16, s = Math.sin(ry || 0), co = Math.cos(ry || 0); k.cyl(col, [x, y, z], R, 0.05, [Math.PI / 2, 0, -(ry || 0)], 1, 12).cyl(IRON, [x - s * 0.012, y, z - co * 0.012], R * 1.1, 0.032, [Math.PI / 2, 0, -(ry || 0)], 1, 12).ball(GOLD, [x + s * 0.035, y, z + co * 0.035], R * 0.3); k.box(BONE, [x + s * 0.03, y, z + co * 0.03], [R * 1.5, R * 0.14, 0.012], [0, ry || 0, 0.78]).box(BONE, [x + s * 0.03, y, z + co * 0.03], [R * 1.5, R * 0.14, 0.012], [0, ry || 0, -0.78]); };
  function banner(c, x, z, h, col) {
    const { k, e, part } = c;
    k.cyl(DARK, [x, h / 2, z], 0.032, h, null, 0.8, 6).ball(GOLD, [x, h + 0.04, z], 0.055);
    part('flag', x, h - 0.06, z, f => { for (let i = 0; i < 4; i++) { f.box(col, [0.07 + i * 0.12, -0.16 - i * 0.008, 0], [0.125, 0.34 - i * 0.04, 0.022]); } f.box(e === 4 ? GOLD : BONE, [0.18, -0.16, 0.014], [0.11, 0.11, 0.01], [0, 0, 0.78]); }, { banner: 1 });
    c.g.userData.top = Math.max(c.g.userData.top, h + 0.1);
  }
  function torch(c, x, y, z) {
    c.k.cyl(IRON, [x, y - 0.12, z], 0.025, 0.24, null, 1, 5).cyl(IRON, [x, y + 0.02, z], 0.06, 0.06, null, 1.3, 7);
    c.part('fire', x, y + 0.07, z, f => { f.cone(FIRE, [0, 0.07, 0], 0.055, 0.17, null, 6, { glow: 1 }); f.cone('#ffe46a', [0.01, 0.04, 0.01], 0.03, 0.1, null, 5, { glow: 1 }); });
    c.g.userData.glow.push([x, y + 0.14, z, 0.55, '#ffa030']);
  }
  const barrel = (k, x, z, s) => { const S = s || 1; k.cyl(LIGHT, [x, 0.08 + 0.09 * S, z], 0.13 * S, 0.18 * S, null, 1.18, 9).cyl(LIGHT, [x, 0.08 + 0.26 * S, z], 0.153 * S, 0.16 * S, null, 0.85, 9); for (const y of [0.05, 0.17, 0.31]) k.cyl(IRON, [x, 0.08 + y * S, z], (y === 0.17 ? 0.16 : 0.14) * S, 0.03 * S, null, 1, 9); k.cyl(DARK, [x, 0.08 + 0.34 * S, z], 0.11 * S, 0.012, null, 1, 9); };
  const crate = (k, x, y, z, s, ry) => { k.box(LIGHT, [x, y + s / 2, z], [s, s, s], [0, ry || 0, 0]); for (const yy of [0.1, 0.9]) k.box(WOOD, [x, y + s * yy, z], [s * 1.05, s * 0.14, s * 1.05], [0, ry || 0, 0]); };
  const coins = (k, x, y, z, n, r) => { for (let i = 0; i < n; i++) { const a = i * 2.4, rr = r * Math.sqrt(i / n); k.cyl(i % 3 ? GOLD : '#ffe07a', [x + Math.cos(a) * rr, y + (1 - i / n) * r * 0.55 + (i % 3) * 0.012, z + Math.sin(a) * rr], 0.065, 0.025, [Math.sin(i) * 0.4, 0, Math.cos(i * 2) * 0.4], 1, 7, { glow: 0.18 }); } };
  // Epochenschmuck, den fast jedes Gebäude bekommt
  function adorn(c, hw, hd, wallY) {
    const { e, P, l, s, part } = c;
    if (e >= 2) for (const x of [-1, 1]) torch(c, x * (s / 2 - 0.2), 0.62, s / 2 - 0.2);
    if (e >= 1) banner(c, -(s / 2 - 0.18), -(s / 2 - 0.18), 1.5 + e * 0.15, P.cloth);
    if (e >= 3 && hw) for (const x of [-1, 1]) c.k.box(P.rune, [x * hw * 0.62, wallY, hd + 0.045], [0.045, 0.22, 0.015], null, { glow: 1 }).box(P.rune, [x * hw * 0.62 + 0.05, wallY + 0.04, hd + 0.045], [0.12, 0.035, 0.015], [0, 0, 0.7], { glow: 1 }).box(P.rune, [x * hw * 0.62 - 0.045, wallY - 0.05, hd + 0.045], [0.11, 0.035, 0.015], [0, 0, -0.6], { glow: 1 });
    if (e === 4) for (let i = 0; i < Math.min(4, s); i++) { const a = i / Math.min(4, s) * Math.PI * 2 + 0.7, r = s * 0.42; part('float', Math.cos(a) * r, 1.5 + s * 0.22 + (i % 2) * 0.25, Math.sin(a) * r, f => { f.cone(P.crystal, [0, 0.1, 0], 0.085, 0.2, null, 4, { glow: 0.85 }); f.cone(P.crystal, [0, -0.1, 0], 0.085, 0.2, [Math.PI, 0, 0], 4, { glow: 0.85 }); }, { i }); c.g.userData.glow.push([Math.cos(a) * r, 1.5 + s * 0.22, Math.sin(a) * r, 0.7, P.crystal]); }
    for (let i = 0; i < (l % 2 === 0 ? 1 : 0); i++) c.k.box(GOLD, [s / 2 - 0.16, 0.14, s / 2 - 0.08], [0.14, 0.1, 0.1], [0, 0, 0]);
  }
  // runder Turmsockel für Verteidigung
  function turretBase(c, r, h) {
    const { k, P, e } = c, rows = Math.max(1, Math.round(h / 0.2)), n = 11;
    k.cyl(P.wall2, [0, h / 2 + 0.06, 0], r * 0.9, h, null, 0.88, 10);
    for (let q = 0; q < rows; q++) for (let i = 0; i < n; i++) { const a = (i + (q % 2) * 0.5) / n * Math.PI * 2, rr = r * (1 - q / rows * 0.1); k.box((i + q) % 3 ? (e < 2 ? STONE : P.wall) : (e < 2 ? STONE2 : P.wall2), [Math.sin(a) * rr * 0.9, 0.07 + (q + 0.5) * h / rows, Math.cos(a) * rr * 0.9], [rr * 0.56, h / rows - 0.02, 0.12], [0, a, 0]); }
    k.cyl(e === 4 ? GOLD : P.beam, [0, h + 0.1, 0], r * 0.98, 0.09, null, 1, 12);
  }

  const MAKE = {
    halle(c) { // Langhaus mit gekreuzten Drachengiebeln, wird höher und bekommt Anbauten
      const { k, e, P, l } = c; ground(c);
      const w = 2.55 + e * 0.1, d = 1.8 + e * 0.07, h = 0.8 + e * 0.13;
      k.box(P.base, [0, 0.19, 0], [w + 0.3, 0.26, d + 0.3]); for (let i = 0; i < 16; i++) k.rock(P.base, [-w / 2 + (i % 8) * w / 7, 0.14, (i < 8 ? 1 : -1) * (d / 2 + 0.13)], 0.14, 0.1, 0.09, [0, i, 0], { v: i });
      walls(c, 0, 0.32, 0, w, h, d); roof(c, 0, 0.32 + h, 0, w, d + 0.34, 0.92 + e * 0.1, { dragons: true });
      door(c, 0, 0.32, d / 2 + 0.01, 0.58, 0.66);
      for (const x of [-0.92, -0.58, 0.58, 0.92]) window_(c, x, 0.32 + h * 0.6, d / 2 + 0.04);
      for (const x of [-0.75, 0.75]) shield(c, x, 0.5, d / 2 + 0.08, P.cloth);
      if (e >= 1) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) shield(c, s * (w / 2 + 0.07), 0.32 + h * 0.52, -0.5 + i * 0.5, ['#c0392b', '#2f6fb0', '#e0b030'][i], 0.15, s * Math.PI / 2);
      if (e >= 2) for (const s of [-1, 1]) { walls(c, s * 0.7, 0.32, -d / 2 - 0.2, 0.8, 0.55, 0.45); roof(c, s * 0.7, 0.87, -d / 2 - 0.2, 0.8, 0.6, 0.34, { cross: false }); }
      if (e >= 3) { walls(c, 0, 0.32 + h + 0.55, 0, 0.9, 0.42, 0.75); roof(c, 0, 0.32 + h + 0.97, 0, 0.9, 1.0, 0.55, { dragons: true }); for (const x of [-0.2, 0.2]) window_(c, x, 0.32 + h + 0.76, 0.4); }
      k.cyl(STONE2, [-0.8, 0.32 + h + 0.62, -0.45], 0.14, 0.7, null, 0.85, 8).cyl(IRON, [-0.8, 0.32 + h + 0.99, -0.45], 0.15, 0.07, null, 1, 8); c.g.userData.smoke.push([-0.8, 0.32 + h + 1.1, -0.45]);
      banner(c, 1.72, 1.55, 2.0 + e * 0.22, P.cloth); banner(c, -1.72, 1.55, 1.5 + e * 0.2, '#2f6fb0');
      for (let i = 0; i < Math.min(l, 10); i++) k.box(GOLD, [-0.45 + i * 0.1, 0.32 + h + 0.0, d / 2 + 0.1], [0.055, 0.055, 0.03], [0, 0, 0.78], { glow: 0.35 });
      barrel(k, 1.6, 0.2); barrel(k, 1.62, -0.18, 0.85);
      c.g.userData.workers.push({ x: -1.45, z: 1.45, ry: 0.5, act: 'wache' }, { x: 0.9, z: 1.55, ry: -0.2, act: 'wache' });
      adorn(c, w / 2, d / 2, 0.32 + h * 0.4);
    },
    mine(c) { // Felsstollen mit fahrender Lore
      const { k, e, P, part } = c; ground(c, '#8d7a5c');
      const rc = e < 3 ? STONE : P.wall, rc2 = e < 3 ? STONE2 : P.wall2;
      k.rock(rc, [-0.15, 0.42, -0.35], 0.68, 0.58, 0.46, null, { v: 1 }).rock(rc2, [0.45, 0.3, -0.5], 0.42, 0.45, 0.38, [0, 1, 0], { v: 2 }).rock(rc2, [-0.62, 0.24, -0.05], 0.3, 0.32, 0.34, [0, 2, 0], { v: 3 }).rock(rc, [0.05, 0.86, -0.5], 0.34, 0.28, 0.3, [1, 0, 0]);
      for (let i = 0; i < 5; i++) k.rock(e >= 2 ? '#5f9a48' : '#6aa643', [-0.4 + i * 0.2, 0.92 - Math.abs(i - 2) * 0.07, -0.34], 0.14, 0.05, 0.14, [0, i, 0]);
      k.box('#150d08', [-0.1, 0.36, 0.14], [0.5, 0.56, 0.1]); for (const x of [-0.4, 0.2]) { k.box(P.beam, [x, 0.4, 0.2], [0.11, 0.66, 0.13]); k.box(P.beam, [x + (x < 0 ? 0.07 : -0.07), 0.63, 0.22], [0.06, 0.2, 0.08], [0, 0, x < 0 ? -0.7 : 0.7]); } k.box(P.beam, [-0.1, 0.77, 0.22], [0.8, 0.12, 0.16]); k.box(e >= 2 ? GOLD : LIGHT, [-0.1, 0.9, 0.25], [0.28, 0.13, 0.05]);
      for (let i = 0; i < 3 + e * 2; i++) k.rock(GOLD, [-0.55 + (i % 4) * 0.3 + (i % 3) * 0.04, 0.5 + (i % 3) * 0.19, -0.05 - (i % 2) * 0.12], 0.075, 0.1, 0.075, [i, i * 2, 0], { glow: 0.35, v: i });
      for (const x of [-0.22, 0.02]) k.box(IRON, [x, 0.1, 0.52], [0.035, 0.035, 0.82]); for (let i = 0; i < 6; i++) k.box(WOOD, [-0.1, 0.08, 0.17 + i * 0.14], [0.42, 0.035, 0.07]);
      part('cart', -0.1, 0.12, 0.55, f => { f.box(WOOD, [0, 0.14, 0], [0.34, 0.18, 0.28]); f.box(IRON, [0, 0.24, 0], [0.37, 0.04, 0.31]); for (const x of [-0.15, 0.15]) for (const z of [-0.09, 0.09]) f.cyl(IRON, [x, 0.04, z], 0.06, 0.04, [0, 0, Math.PI / 2], 1, 8); for (let i = 0; i < 6; i++) f.rock(GOLD, [-0.09 + (i % 3) * 0.09, 0.29 + (i % 2) * 0.03, -0.05 + (i > 2 ? 0.09 : 0)], 0.065, 0.065, 0.065, [i, 0, i], { glow: 0.3 }); });
      coins(k, 0.55, 0.1, 0.45, 8 + e * 5, 0.22);
      if (e >= 1) { k.box(P.beam, [0.68, 0.55, -0.02], [0.09, 0.95, 0.09]).box(P.beam, [0.5, 1.0, -0.02], [0.45, 0.07, 0.07]); k.cyl(IRON, [0.33, 0.95, -0.02], 0.07, 0.05, [Math.PI / 2, 0, 0], 1, 8); }
      c.g.userData.workers.push({ x: 0.55, z: 0.05, ry: -1.9, act: 'hacken' });
      c.g.userData.glow.push([-0.1, 0.35, 0.2, 0.8, '#ffb030']);
      adorn(c);
    },
    brauerei(c) { // dampfende Kessel und Fässer
      const { k, e, P, part } = c; ground(c);
      walls(c, -0.28, 0.07, -0.32, 0.95, 0.6 + e * 0.07, 0.85); roof(c, -0.28, 0.67 + e * 0.07, -0.32, 0.95, 1.1, 0.46 + e * 0.04, { dragons: e >= 3 });
      door(c, -0.38, 0.07, 0.12, 0.26, 0.45); window_(c, -0.02, 0.45, 0.13);
      for (let i = 0; i < Math.min(5, e + 2); i++) barrel(k, 0.6 - (i > 2 ? (i - 2) * 0.1 : 0), -0.6 + i * 0.27, i > 2 ? 0.8 : 1);
      k.cyl(e === 4 ? GOLD : IRON, [-0.05, 0.3, 0.52], 0.2, 0.3, null, 1.25, 12).cyl(e === 4 ? '#ffe07a' : '#6a727e', [-0.05, 0.47, 0.52], 0.27, 0.05, null, 1, 12).cyl('#ffbb3a', [-0.05, 0.48, 0.52], 0.22, 0.02, null, 1, 12, { glow: 0.45 });
      for (let i = 0; i < 3; i++) k.cyl(DARK, [-0.05, 0.11, 0.52], 0.045, 0.5, [Math.PI / 2, i * 1.05, 0], 1, 5);
      part('fire', -0.05, 0.1, 0.52, f => { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; f.cone(i % 2 ? FIRE : '#ffe46a', [Math.cos(a) * 0.17, 0.07, Math.sin(a) * 0.17], 0.045, 0.14, null, 5, { glow: 1 }); } });
      part('stir', -0.05, 0.55, 0.52, f => { f.box(WOOD, [0.12, 0.1, 0], [0.04, 0.36, 0.04], [0, 0, -0.45]); });
      c.g.userData.smoke.push([-0.05, 0.62, 0.52]);
      c.g.userData.workers.push({ x: 0.33, z: 0.62, ry: -1.45, act: 'ruehren' });
      c.g.userData.glow.push([-0.05, 0.2, 0.52, 0.7, '#ff9020']);
      adorn(c);
    },
    speicher(c) {
      const { k, e, P } = c; ground(c);
      k.box(P.base, [0, 0.19, -0.05], [1.5, 0.24, 1.4]); walls(c, 0, 0.3, -0.08, 1.2, 0.58 + e * 0.07, 1.1);
      const top = 0.88 + e * 0.07;
      k.cyl(P.roof2, [0, top + 0.1, -0.08], 1.0, 0.14, [0, Math.PI / 4, 0], 0.82, 4).cyl(P.roof, [0, top + 0.34, -0.08], 0.8, 0.36, [0, Math.PI / 4, 0], 0.28, 4).cyl(P.beam, [0, top + 0.55, -0.08], 0.27, 0.08, [0, Math.PI / 4, 0], 1, 4).ball(GOLD, [0, top + 0.7, -0.08], 0.13, 0.13, 0.13, null, { glow: 0.2 });
      door(c, 0, 0.3, 0.49, 0.4, 0.45); k.cyl(GOLD, [0, 0.52, 0.58], 0.11, 0.035, [Math.PI / 2, 0, 0], 1, 12, { glow: 0.2 });
      coins(k, -0.55, 0.1, 0.62, 12 + e * 6, 0.26); coins(k, 0.58, 0.1, 0.62, 6 + e * 4, 0.2);
      k.box(WOOD, [0.52, 0.2, 0.68], [0.3, 0.2, 0.22]).cyl(IRON, [0.52, 0.3, 0.68], 0.11, 0.3, [0, 0, Math.PI / 2], 1, 8).box(GOLD, [0.52, 0.24, 0.8], [0.06, 0.08, 0.02]);
      c.g.userData.top = top + 0.9; adorn(c, 0.6, 0.47, 0.6);
    },
    kriegerhalle(c) { // Halle mit Schmiede
      const { k, e, P, part } = c; ground(c);
      walls(c, -0.3, 0.07, -0.42, 1.9, 0.8 + e * 0.09, 1.35); roof(c, -0.3, 0.87 + e * 0.09, -0.42, 1.9, 1.65, 0.68 + e * 0.07, { dragons: true });
      door(c, -0.45, 0.07, 0.27, 0.46, 0.62); shield(c, -1.0, 0.58, 0.32, '#2f6fb0', 0.17); shield(c, 0.12, 0.58, 0.32, '#c0392b', 0.17); window_(c, 0.46, 0.55, 0.28);
      // Esse und Amboss
      k.box(STONE2, [0.92, 0.28, 0.5], [0.58, 0.44, 0.52]).box(STONE, [0.92, 0.52, 0.5], [0.66, 0.07, 0.6]).box('#ff7a20', [0.92, 0.57, 0.5], [0.34, 0.03, 0.28], null, { glow: 1 }).box(STONE2, [1.12, 0.85, 0.3], [0.2, 0.7, 0.2]);
      c.g.userData.smoke.push([1.12, 1.3, 0.3]); c.g.userData.glow.push([0.92, 0.65, 0.5, 0.9, '#ff7a20']);
      part('fire', 0.92, 0.58, 0.5, f => { for (let i = 0; i < 4; i++) f.cone(i % 2 ? FIRE : '#ffe46a', [-0.1 + i * 0.065, 0.07, (i % 2) * 0.06], 0.045, 0.16, null, 5, { glow: 1 }); });
      k.cyl(DARK, [0.35, 0.18, 1.0], 0.12, 0.24, null, 1, 8).box(IRON, [0.35, 0.36, 1.0], [0.36, 0.11, 0.17]).box(IRON, [0.35, 0.43, 1.0], [0.28, 0.05, 0.2]).cone(IRON, [0.6, 0.37, 1.0], 0.06, 0.16, [0, 0, -Math.PI / 2], 6);
      for (let i = 0; i < 3 + e; i++) { const x = -1.3 + i * 0.13; k.cyl(WOOD, [x, 0.5, 1.05], 0.022, 0.86, null, 1, 5).cone(e >= 2 ? '#c8d2de' : STONE, [x, 1.0, 1.05], 0.05, 0.18, null, 4); } k.box(P.beam, [-1.3 + (e + 2) * 0.065, 0.55, 1.07], [0.2 + (e + 2) * 0.13, 0.06, 0.06]);
      c.g.userData.workers.push({ x: 0.32, z: 1.32, ry: 3.14, act: 'schmieden' });
      adorn(c, 0.95, 0.3, 0.7);
    },
    heerlager(c) {
      const { k, e, P, part } = c; ground(c, '#b49a6c');
      const tent = (x, z, col, S) => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; k.cone(i % 2 ? '#efe4c8' : col, [x, 0.07 + 0.4 * S, z], 0.5 * S, 0.8 * S, [0, a, 0], 4); if (i > 3) break; } k.cone(col, [x, 0.07 + 0.68 * S, z], 0.17 * S, 0.27 * S, null, 8); k.box('#2a1a10', [x, 0.07 + 0.2 * S, z + 0.34 * S], [0.18 * S, 0.38 * S, 0.04], [-0.3, 0, 0]); k.cyl(DARK, [x, 0.07 + 0.9 * S, z], 0.018, 0.22, null, 1, 4).box(col, [x + 0.09, 0.07 + 0.96 * S, z], [0.17, 0.09, 0.015]); };
      tent(-0.82, -0.82, P.cloth, 1 + e * 0.05); tent(0.82, -0.82, '#2f6fb0', 1 + e * 0.05); if (e >= 2) tent(0, -1.0, '#e0a020', 0.85);
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.rock(STONE2, [Math.cos(a) * 0.27, 0.11, Math.sin(a) * 0.27 + 0.15], 0.085, 0.065, 0.085, [0, i, 0], { v: i }); }
      for (let i = 0; i < 3; i++) k.cyl(DARK, [0, 0.13, 0.15], 0.045, 0.42, [Math.PI / 2, i * 1.05, 0], 1, 5);
      part('fire', 0, 0.12, 0.15, f => { f.cone(FIRE, [0, 0.19, 0], 0.15, 0.38, null, 7, { glow: 1 }); f.cone('#ffe46a', [0.03, 0.13, 0.03], 0.085, 0.26, null, 6, { glow: 1 }); });
      c.g.userData.smoke.push([0, 0.6, 0.15]); c.g.userData.glow.push([0, 0.3, 0.15, 1.2, '#ff8a20']);
      for (const x of [-1.15, 1.15]) { barrel(k, x, 0.55, 0.8); crate(k, x * 0.95, 0.07, 1.05, 0.22, x); }
      adorn(c);
    },
    schmiede(c) { // Runenschmiede
      const { k, e, P, part } = c; ground(c);
      turretBase(c, 0.9, 0.72 + e * 0.08); const top = 0.85 + e * 0.08;
      k.cone(P.roof, [0, top + 0.5, 0], 1.0, 0.9, null, 9).cone(P.roof2, [0, top + 0.82, 0], 0.56, 0.52, null, 9).ball(GOLD, [0, top + 1.14, 0], 0.09);
      door(c, 0, 0.07, 0.86, 0.36, 0.52);
      for (const a of [-0.85, 0.85, 2.3, -2.3]) window_(c, Math.sin(a) * 0.86, 0.5, Math.cos(a) * 0.86, a);
      for (let i = 0; i < 3 + Math.min(2, e); i++) { const a = i / (3 + Math.min(2, e)) * 6.28; part('orbit', 0, top + 0.5, 0, f => { f.box(P.rune || '#7fe8ff', [1.18, 0, 0], [0.09, 0.2, 0.035], null, { glow: 1 }); f.box(P.rune || '#7fe8ff', [1.18, 0.02, 0], [0.16, 0.035, 0.036], [0, 0, 0.6], { glow: 1 }); }, { i: a }); }
      c.g.userData.top = top + 1.3; c.g.userData.glow.push([0, top + 0.5, 0, 1.3, '#50d0ff']);
      adorn(c);
    },
    brutstaette(c) { // warme Nester mit gefleckten Eiern, Dampfquellen
      const { k, e, P } = c; ground(c, '#9a8664');
      const egg = (x, z, col, s) => { k.ball(col, [x, 0.17 + s * 0.17, z], s * 0.14, s * 0.19, s * 0.14, null, { d: 1, glow: e >= 3 ? 0.25 : 0.05 }); for (let i = 0; i < 4; i++) k.ball('#ffffff', [x + Math.sin(i * 2) * s * 0.11, 0.15 + s * 0.12 + i * s * 0.045, z + Math.cos(i * 2) * s * 0.11], s * 0.032); };
      const nest = (x, z, r, cols) => { for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; k.cyl(i % 2 ? '#c9a24a' : '#8a6a34', [x + Math.cos(a) * r, 0.14 + (i % 3) * 0.025, z + Math.sin(a) * r], 0.035, r * 0.7, [Math.PI / 2, -a + 0.35, 0], 1, 4); } cols.forEach((col, i) => egg(x + Math.sin(i * 2.4) * r * 0.45, z + Math.cos(i * 2.4) * r * 0.45, col, 1 - i * 0.12)); };
      nest(-0.55, 0.35, 0.45, ['#5fc8b0', '#e8774a', '#b88ae0']); nest(0.62, -0.1, 0.36, ['#f0d060', '#6a9a50']); if (e >= 1) nest(-0.3, -0.75, 0.32, ['#d0405a']);
      for (const [x, z] of [[0.55, 0.75], [0.2, -0.85], [-0.95, -0.2]]) { k.cyl(STONE2, [x, 0.12, z], 0.2, 0.12, null, 0.8, 9).cyl('#7fe0e8', [x, 0.19, z], 0.14, 0.02, null, 1, 9, { glow: 0.35 }); c.g.userData.smoke.push([x, 0.25, z]); }
      for (const s of [-1, 1]) k.tube(BONE, [[s * 1.15, 0.07, -0.95], [s * 1.0, 0.75, -1.05], [s * 0.55, 1.15 + e * 0.07, -1.1], [s * 0.12, 1.25 + e * 0.07, -1.1]], [0.1, 0.075, 0.05, 0.02], 7);
      adorn(c);
    },
    heldenhalle(c) { // vier Sockel mit Statuen
      const { k, e, P } = c; ground(c);
      walls(c, 0, 0.07, -0.55, 1.8, 0.8 + e * 0.1, 0.9); roof(c, 0, 0.87 + e * 0.1, -0.55, 1.8, 1.15, 0.66, { dragons: true }); door(c, 0, 0.07, -0.08, 0.46, 0.62);
      const st = e >= 3 ? GOLD : '#b9c2cc';
      [[-1.0, 0.35], [-0.48, 0.85], [0.48, 0.85], [1.0, 0.35]].forEach(([x, z], i) => { k.box(P.base, [x, 0.22, z], [0.34, 0.3, 0.34]).box(P.trim, [x, 0.39, z], [0.4, 0.05, 0.4]).cyl(st, [x, 0.55, z], 0.11, 0.3, null, 0.7, 8).ball(st, [x, 0.8, z], 0.1); if (i === 0) { k.box(st, [x + 0.14, 0.68, z], [0.04, 0.5, 0.04]).box(st, [x + 0.14, 0.88, z], [0.16, 0.12, 0.04]); for (const s of [-1, 1]) k.cone(st, [x + s * 0.1, 0.9, z], 0.028, 0.12, [0, 0, -s * 0.8], 5); } else if (i === 1) k.tube(st, [[x - 0.14, 0.85, z], [x - 0.2, 0.62, z + 0.02], [x - 0.14, 0.42, z]], [0.016, 0.026, 0.016], 5); else if (i === 2) { k.box(st, [x + 0.14, 0.68, z], [0.035, 0.55, 0.035]).ball('#c79aff', [x + 0.14, 0.99, z], 0.055, 0.075, 0.055, null, { glow: 0.8 }); } else k.box(st, [x + 0.14, 0.62, z], [0.18, 0.1, 0.1]).box(st, [x + 0.14, 0.52, z], [0.035, 0.22, 0.035]); });
      adorn(c, 0.9, -0.08, 0.6);
    },
    hain(c) { // Seherinnenhain
      const { k, e, P, part } = c; ground(c, '#6f9a52');
      k.tube('#7a5638', [[-0.1, 0.07, -0.2], [0.05, 0.6, -0.22], [-0.08, 1.1, -0.15], [0, 1.5, -0.18]], [0.24, 0.16, 0.12, 0.07], 8);
      for (let i = 0; i < 5; i++) { const a = i * 1.26; k.tube('#7a5638', [[-0.04, 0.9 + i * 0.12, -0.18], [Math.cos(a) * 0.45, 1.2 + i * 0.13, -0.18 + Math.sin(a) * 0.45]], [0.07, 0.025], 6); }
      const leaf = e >= 4 ? '#9fefff' : e >= 3 ? '#b48ae0' : e >= 1 ? '#ff9ac0' : '#5fae52';
      for (let i = 0; i < 24; i++) { const a = i * 2.4, r = 0.25 + (i % 4) * 0.17; k.rock(i % 3 ? leaf : '#79c060', [Math.cos(a) * r, 1.55 + (i % 5) * 0.09 - r * 0.2, -0.18 + Math.sin(a) * r], 0.24, 0.18, 0.24, [i, i, 0], { v: i, glow: e >= 3 && i % 3 ? 0.2 : 0 }); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; k.box(STONE, [Math.cos(a) * 1.05, 0.28, Math.sin(a) * 1.05], [0.2, 0.46 + (i % 2) * 0.14, 0.14], [0, -a + 1.57, 0.06 * (i % 3 - 1)]); k.box('#7fe8ff', [Math.cos(a) * 0.97, 0.34, Math.sin(a) * 0.97], [0.05, 0.18, 0.02], [0, -a - 1.57, 0], { glow: 1 }); }
      for (let i = 0; i < 4; i++) part('orbit', 0, 0.6, 0, f => f.ball('#bff6ff', [0.7, 0, 0], 0.045, 0.045, 0.045, null, { glow: 1 }), { i: i * 1.57 });
      c.g.userData.top = 2.1; c.g.userData.glow.push([0, 0.7, 0, 1.6, '#a060ff']);
      adorn(c);
    },
    werft(c) { // Helling mit halbfertigem Drachenboot, Kran, Sägespäne
      const { k, e, P } = c; ground(c, '#b8976a');
      for (const z of [-0.45, 0.05, 0.55, 1.05]) k.box(DARK, [-0.2, 0.14, z - 0.3], [1.1, 0.12, 0.14]);
      k.box(P.beam, [-0.2, 0.28, 0], [0.12, 0.12, 2.0]);
      for (const s of [-1, 1]) { for (let r = 0; r < 3; r++) k.tube(r % 2 ? LIGHT : WOOD, [[-0.2, 0.34 + r * 0.11, -1.0], [-0.2 + s * (0.28 + r * 0.07), 0.3 + r * 0.11, -0.55], [-0.2 + s * (0.38 + r * 0.08), 0.3 + r * 0.11, 0.15], [-0.2 + s * (0.2 + r * 0.04), 0.32 + r * 0.11, 0.7]], [0.045, 0.055, 0.055, 0.045], 5); }
      for (let i = 0; i < 5; i++) { const z = -0.6 + i * 0.35; k.tube(P.beam, [[-0.62, 0.66, z], [-0.5, 0.34, z], [-0.2, 0.28, z], [0.1, 0.34, z], [0.22, 0.66, z]], [0.035, 0.04, 0.04, 0.04, 0.035], 5); }
      k.tube(e >= 2 ? GOLD : P.beam, [[-0.2, 0.4, -0.98], [-0.2, 0.8, -1.18], [-0.2, 1.1, -1.12]], [0.08, 0.06, 0.05], 7).box(e >= 2 ? GOLD : P.beam, [-0.2, 1.16, -1.04], [0.13, 0.13, 0.24]).ball('#ff4a2a', [-0.135, 1.19, -0.98], 0.025, 0.025, 0.025, null, { glow: 0.8 });
      k.box(P.beam, [0.92, 0.75, -0.2], [0.13, 1.4, 0.13]).box(P.beam, [0.58, 1.42, -0.2], [0.85, 0.09, 0.09]).box(P.beam, [0.76, 1.22, -0.2], [0.45, 0.07, 0.07], [0, 0, -0.7]);
      c.part('swing', 0.22, 1.4, -0.2, f => { f.cyl('#d8c090', [0, -0.28, 0], 0.012, 0.56, null, 1, 4); f.box(LIGHT, [0, -0.6, 0], [0.12, 0.1, 0.62]); });
      for (let i = 0; i < 5; i++) k.box(i % 2 ? LIGHT : WOOD, [0.85, 0.12 + i * 0.05, 0.75], [0.2, 0.045, 0.9], [0, i * 0.03, 0]);
      for (let i = 0; i < 20; i++) k.box('#f0d090', [0.35 + Math.sin(i * 7) * 0.25, 0.08, 0.5 + Math.cos(i * 3) * 0.4], [0.05, 0.012, 0.025], [0, i, 0]);
      c.g.userData.workers.push({ x: 0.42, z: 0.15, ry: -1.6, act: 'hacken' }); c.g.userData.top = 1.6;
      adorn(c);
    },
    thing(c) { // Steinkreis mit Feuerschale
      const { k, e, P, part } = c; ground(c, '#7f9a5a');
      k.cyl(P.base, [0, 0.11, 0], 1.28, 0.1, null, 1, 16);
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.39, h = 0.7 + (i % 3) * 0.14 + e * 0.05; k.box(e < 3 ? STONE : P.wall, [Math.cos(a) * 1.12, 0.1 + h / 2, Math.sin(a) * 1.12], [0.3, h, 0.2], [0, -a + 1.57, 0.05 * (i % 3 - 1)]); if (e >= 1) k.box(P.rune || '#ffd23f', [Math.cos(a) * 1.0, 0.1 + h * 0.6, Math.sin(a) * 1.0], [0.06, 0.24, 0.02], [0, -a - 1.57, 0], { glow: 0.8 }); }
      k.cyl(STONE2, [0, 0.3, 0], 0.17, 0.3, null, 0.7, 9).cyl(e === 4 ? GOLD : IRON, [0, 0.52, 0], 0.24, 0.16, null, 1.5, 12);
      part('fire', 0, 0.58, 0, f => { f.cone(FIRE, [0, 0.24, 0], 0.22, 0.48, null, 8, { glow: 1 }); f.cone('#ffe46a', [0.03, 0.17, 0.03], 0.13, 0.34, null, 7, { glow: 1 }); });
      c.g.userData.smoke.push([0, 1.1, 0]); c.g.userData.glow.push([0, 0.8, 0, 1.8, '#ff8a20']);
      adorn(c);
    },
    hoehle(c) { // Felsenmaul mit Steinzähnen und blauem Fackellicht
      const { k, e, P, part } = c; ground(c, '#6a6a72');
      const r1 = e >= 3 ? P.wall : '#7a8290', r2 = e >= 3 ? P.wall2 : '#5f6672';
      for (const [x, y, z, r, v] of [[-0.9, 0.5, -0.3, 0.6, 1], [0.9, 0.5, -0.3, 0.6, 2], [-0.55, 1.2, -0.45, 0.58, 3], [0.55, 1.2, -0.45, 0.58, 0], [0, 1.5, -0.55, 0.62, 1], [0, 0.6, -0.95, 0.85, 2]]) k.rock(v % 2 ? r1 : r2, [x, y, z], r, r * 0.9, r * 0.85, [v, v * 2, 0], { v });
      k.box('#060610', [0, 0.55, -0.15], [1.05, 1.0, 0.2], null, { b: 0.18 });
      for (let i = -3; i <= 3; i++) k.cone(BONE, [i * 0.15, 1.0 - Math.abs(i) * 0.035, 0.0], 0.065, 0.24 + (i % 2) * 0.07, [Math.PI, 0, 0], 5); for (let i = -2; i <= 2; i++) k.cone(BONE, [i * 0.2, 0.18, 0.04], 0.065, 0.2, null, 5);
      for (const s of [-1, 1]) { k.ball('#4fd8ff', [s * 0.4, 1.35, 0.03], 0.09, 0.065, 0.05, null, { glow: 1 }); k.box(IRON, [s * 0.88, 0.5, 0.45], [0.07, 0.8, 0.07]); part('fire', s * 0.88, 0.92, 0.45, f => { f.cone('#2aa8ff', [0, 0.1, 0], 0.085, 0.24, null, 6, { glow: 1 }); f.cone('#bff4ff', [0, 0.06, 0], 0.045, 0.14, null, 5, { glow: 1 }); }); c.g.userData.glow.push([s * 0.88, 1.05, 0.45, 0.9, '#2aa8ff']); }
      c.g.userData.glow.push([0, 0.45, 0, 1.3, '#2070ff']); c.g.userData.top = 2.1;
      adorn(c);
    },
    horn(c) { // riesiges Horn auf einem Holzgerüst
      const { k, e, P } = c; ground(c);
      for (const x of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) k.box(P.beam, [x * 0.85, 0.46, z * 0.85], [0.12, 0.85, 0.12], [-z * 0.28, 0, x * 0.28]);
      k.box(P.beam, [0, 0.86, 0.3], [0.9, 0.1, 0.1]).box(P.beam, [0, 0.86, -0.3], [0.9, 0.1, 0.1]);
      c.part('breathe', 0, 0, 0, f => { f.tube('#f2e2bc', [[0, 0.95, -0.85], [0, 0.88, -0.35], [0, 1.0, 0.15], [0, 1.32, 0.5], [0, 1.75, 0.66]], [0.045, 0.1, 0.17, 0.25, 0.37], 11); for (const [y, z, r, a] of [[0.9, -0.3, 0.12, 1.55], [1.1, 0.27, 0.2, 0.9], [1.7, 0.645, 0.37, 0.35]]) f.cyl(e === 4 ? GOLD : e >= 2 ? '#c8a050' : IRON, [0, y, z], r, 0.07, [a, 0, 0], 1, 12); f.cyl('#3a2a1a', [0, 1.77, 0.668], 0.3, 0.02, [0.35, 0, 0], 1, 12); if (e >= 3) f.box(P.rune, [0.2, 1.2, 0.35], [0.02, 0.24, 0.06], [0.8, 0, 0], { glow: 1 }); });
      c.g.children[c.g.children.length - 1].rotation.y = 1.0; c.g.userData.top = 2.2; adorn(c);
    },
    hafen(c) { // Steg, Netze, Kisten, schaukelnde Boote
      const { k, e, P, part } = c; ground(c, '#d8c084');
      k.box('#2f93b8', [0.5, 0.08, 0.5], [1.5, 0.03, 1.5], null, { b: 0.01 });
      for (let i = 0; i < 9; i++) k.box(i % 2 ? LIGHT : WOOD, [-0.2, 0.2, -0.1 + i * 0.15], [0.6, 0.06, 0.135]); for (const x of [-0.48, 0.08]) for (const z of [0, 0.55, 1.15]) k.cyl(DARK, [x, 0.18, z], 0.055, 0.36, null, 1, 7);
      part('bob', 0.72, 0.16, 0.55, f => { f.box(WOOD, [0, 0.06, 0], [0.36, 0.16, 0.85]); for (const s of [-1, 1]) { f.box(DARK, [s * 0.19, 0.17, 0], [0.05, 0.07, 0.9]); f.tube(GOLD, [[0, 0.12, s * 0.42], [0, 0.34, s * 0.55], [0, 0.48, s * 0.5]], [0.05, 0.035, 0.025], 6); } f.cyl(DARK, [0, 0.45, 0], 0.025, 0.75, null, 1, 5); for (let i = 0; i < 4; i++) f.box(i % 2 ? '#efe4c8' : P.cloth, [-0.23 + i * 0.155, 0.55, 0.02], [0.16, 0.42, 0.025]); });
      walls(c, -0.65, 0.07, -0.65, 0.8, 0.5 + e * 0.06, 0.65); roof(c, -0.65, 0.57 + e * 0.06, -0.65, 0.8, 0.85, 0.36, { cross: false }); door(c, -0.65, 0.07, -0.31, 0.22, 0.36);
      crate(k, 0.2, 0.07, -0.7, 0.3, 0.3); crate(k, 0.55, 0.07, -0.62, 0.24, -0.2); crate(k, 0.3, 0.37, -0.68, 0.2, 0.8); barrel(k, 0.9, -0.45);
      for (let i = 0; i < 6; i++) { k.box('#c8b890', [-1.1, 0.4, -0.05 + i * 0.1], [0.012, 0.52, 0.012]); k.box('#c8b890', [-1.1, 0.18 + i * 0.09, 0.2], [0.012, 0.012, 0.52]); } k.cyl(DARK, [-1.1, 0.4, -0.08], 0.03, 0.65, null, 1, 5).cyl(DARK, [-1.1, 0.4, 0.5], 0.03, 0.65, null, 1, 5);
      adorn(c);
    },
    leuchtturm(c) {
      const { k, e, P, part } = c; ground(c, '#8a8f98');
      for (let i = 0; i < 6; i++) k.cyl(i % 2 ? '#e8e2d0' : '#c0392b', [0, 0.2 + i * 0.3, 0], 0.55 - i * 0.045, 0.3, null, 0.91, 12);
      k.cyl(P.beam, [0, 1.92, 0], 0.46, 0.08, null, 1, 12); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; k.box(IRON, [Math.cos(a) * 0.3, 2.15, Math.sin(a) * 0.3], [0.035, 0.4, 0.035]); }
      k.ball('#ffe88a', [0, 2.15, 0], 0.18, 0.2, 0.18, null, { glow: 1 }).cone(P.roof, [0, 2.55, 0], 0.46, 0.44, null, 10).ball(GOLD, [0, 2.8, 0], 0.06);
      part('beam', 0, 2.15, 0, f => { f.cone('#fff0a0', [1.0, 0, 0], 0.22, 1.7, [0, 0, Math.PI / 2], 8, { glow: 1 }); }, { light: 1 });
      door(c, 0, 0.07, 0.52, 0.24, 0.36); c.g.userData.top = 2.9; c.g.userData.glow.push([0, 2.15, 0, 1.4, '#ffd860']);
    },
    trophaeen(c) {
      const { k, e, P } = c; ground(c);
      for (const x of [-0.9, -0.3, 0.3, 0.9]) for (const z of [-0.7, 0.55]) k.cyl(P.wall, [x, 0.6, z], 0.1, 1.05, null, 0.85, 9).cyl(GOLD, [x, 1.14, z], 0.14, 0.07, null, 1, 9).cyl(P.base, [x, 0.12, z], 0.15, 0.1, null, 1, 9);
      roof(c, 0, 1.18, -0.08, 2.1, 1.65, 0.6, { dragons: true });
      k.box(P.base, [0, 0.2, -0.1], [0.5, 0.25, 0.4]).cyl(GOLD, [0, 0.4, -0.1], 0.05, 0.16, null, 1, 8).cyl(GOLD, [0, 0.58, -0.1], 0.09, 0.22, null, 1.7, 12, { glow: 0.3 }); for (const s of [-1, 1]) k.tube(GOLD, [[s * 0.12, 0.66, -0.1], [s * 0.24, 0.6, -0.1], [s * 0.11, 0.5, -0.1]], [0.022, 0.022, 0.022], 5);
      c.g.userData.glow.push([0, 0.6, -0.1, 0.9, '#ffd040']); adorn(c);
    },
    bogenturm(c) {
      const { k, e, P, part } = c; ground(c);
      const H = 1.35 + e * 0.12;
      if (e < 2) { for (const x of [-0.45, 0.45]) for (const z of [-0.45, 0.45]) k.box(P.beam, [x * 0.9, H / 2, z * 0.9], [0.14, H + 0.06, 0.14], [z * 0.14, 0, -x * 0.14]); for (const s of [-1, 1]) { k.box(P.wall, [0, H * 0.48, s * 0.43], [1.1, 0.07, 0.06], [0, 0, 0.72 * s]).box(P.wall, [0, H * 0.48, s * 0.44], [1.1, 0.07, 0.06], [0, 0, -0.72 * s]).box(P.wall, [s * 0.43, H * 0.48, 0], [0.06, 0.07, 1.1], [0.72 * s, 0, 0]); } for (let i = 0; i < 6; i++) k.box(LIGHT, [0, 0.2 + i * H / 7, 0.55 - i * 0.035], [0.26, 0.04, 0.05]); }
      else turretBase(c, 0.62, H - 0.12);
      k.box(P.beam, [0, H, 0], [1.2, 0.12, 1.2]); for (let i = 0; i < 6; i++) k.box(LIGHT, [-0.46 + i * 0.185, H + 0.07, 0], [0.17, 0.03, 1.1]);
      for (const x of [-0.54, 0.54]) for (const z of [-0.54, 0.54]) k.box(P.beam, [x, H + 0.24, z], [0.11, 0.36, 0.11]).ball(e >= 3 ? GOLD : P.trim, [x, H + 0.45, z], 0.07);
      for (const s of [-1, 1]) { k.box(P.wall, [0, H + 0.3, s * 0.55], [1.05, 0.08, 0.07]).box(P.wall, [s * 0.55, H + 0.3, 0], [0.07, 0.08, 1.05]); }
      shield(c, 0, H + 0.16, 0.62, P.cloth, 0.14);
      const t = part('turret', 0, H + 0.08, 0, () => {});
      void t;
      c.g.userData.top = H + 1.1; adorn(c);
    },
    katapult(c) {
      const { k, e, P, part } = c; ground(c);
      k.cyl(P.base, [0, 0.17, 0], 0.86, 0.2, null, 0.92, 12); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; k.rock(STONE2, [Math.cos(a) * 0.82, 0.16, Math.sin(a) * 0.82], 0.11, 0.09, 0.11, [0, i, 0]); }
      const t = part('turret', 0, 0.28, 0, f => { for (const x of [-0.34, 0.34]) { f.box(P.beam, [x, 0.14, 0], [0.15, 0.18, 1.2]); for (const z of [-0.44, 0.44]) { f.cyl(DARK, [x * 1.32, 0.12, z], 0.19, 0.09, [0, 0, Math.PI / 2], 1, 11); f.cyl(IRON, [x * 1.34, 0.12, z], 0.06, 0.13, [0, 0, Math.PI / 2], 1, 8); } f.box(P.wall, [x, 0.45, 0.14], [0.1, 0.55, 0.12]).box(P.wall, [x, 0.36, 0.32], [0.08, 0.42, 0.08], [-0.7, 0, 0]); } f.box(e === 4 ? GOLD : P.trim, [0, 0.72, 0.14], [0.86, 0.1, 0.12]).box(P.beam, [0, 0.14, -0.4], [0.7, 0.1, 0.12]); });
      part('lever', 0, 0.45, 0.1, f => { f.box(LIGHT, [0, 0.07, -0.4], [0.11, 0.09, 1.05], [0.17, 0, 0]); f.cyl(IRON, [0, 0.16, -0.92], 0.2, 0.11, null, 0.8, 10); f.rock(e >= 3 ? '#9a7aff' : STONE2, [0, 0.31, -0.92], 0.16, 0.15, 0.16, null, { glow: e >= 3 ? 0.5 : 0 }); f.box(IRON, [0, -0.01, 0.12], [0.2, 0.16, 0.22]); }, { to: t });
      for (let i = 0; i < 4; i++) k.rock(STONE2, [0.7 - (i % 2) * 0.17, 0.17 + (i > 2 ? 0.14 : 0), 0.65 - Math.floor(i / 2) * 0.1], 0.12, 0.11, 0.12, [i, 0, 0]);
      c.g.userData.top = 1.4; adorn(c);
    },
    harpune(c) {
      const { k, e, P, part } = c; ground(c); turretBase(c, 0.66, 0.55 + e * 0.08);
      const t = part('turret', 0, 0.7 + e * 0.08, 0, f => { f.cyl(P.beam, [0, 0.06, 0], 0.24, 0.12, null, 0.8, 10).box(P.wall, [0, 0.22, -0.05], [0.18, 0.2, 0.4]).box(P.beam, [0, 0.38, 0.1], [0.14, 0.11, 1.15], [-0.35, 0, 0]);
        for (const x of [-1, 1]) f.tube(e === 4 ? GOLD : P.trim, [[x * 0.06, 0.47, 0.42], [x * 0.38, 0.5, 0.35], [x * 0.64, 0.47, 0.14]], [0.055, 0.045, 0.02], 6).tube('#e8dcc0', [[x * 0.64, 0.47, 0.14], [0, 0.4, -0.15]], [0.008, 0.008], 3); f.cyl(IRON, [0.14, 0.25, -0.3], 0.11, 0.05, [0, 0, Math.PI / 2], 1, 8); });
      part('bolt', 0, 0.47, 0.14, f => { f.box(IRON, [0, 0, 0.1], [0.045, 0.045, 1.05], [-0.35, 0, 0]); f.cone(e >= 3 ? P.rune : '#d0d8e2', [0, 0.23, 0.72], 0.085, 0.28, [1.22, 0, 0], 4, e >= 3 ? { glow: 1 } : null); for (const s of [-1, 1]) f.box(BONE, [s * 0.05, -0.13, -0.33], [0.015, 0.09, 0.13], [-0.35, 0, 0]); }, { to: t });
      c.g.userData.top = 1.8; adorn(c);
    },
    runenstein(c) {
      const { k, e, P, part } = c; ground(c);
      const stone = e < 3 ? STONE : P.wall, glow = P.rune || '#6ff0ff', H = 1.35 + e * 0.12;
      k.cyl(P.base, [0, 0.14, 0], 0.82, 0.14, null, 0.9, 12); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; k.box(stone, [Math.cos(a) * 0.65, 0.34, Math.sin(a) * 0.65], [0.18, 0.4, 0.13], [0, -a + 1.57, 0]); k.ball(glow, [Math.cos(a) * 0.65, 0.58, Math.sin(a) * 0.65], 0.045, 0.045, 0.045, null, { glow: 1 }); }
      k.box(stone, [0, 0.2 + H / 2, 0], [0.52, H, 0.3], null, { b: 0.09 }).cyl(stone, [0, H + 0.3, 0], 0.3, 0.22, [0, Math.PI / 4, 0], 0.25, 4);
      for (const z of [-0.165, 0.165]) k.box(glow, [0, 0.2 + H * 0.65, z], [0.06, 0.42, 0.015], null, { glow: 1 }).box(glow, [0.08, 0.2 + H * 0.73, z], [0.18, 0.05, 0.015], [0, 0, 0.6], { glow: 1 }).box(glow, [-0.07, 0.2 + H * 0.36, z], [0.18, 0.05, 0.015], [0, 0, -0.6], { glow: 1 }).box(glow, [0, 0.2 + H * 0.27, z], [0.06, 0.28, 0.015], null, { glow: 1 });
      part('float', 0, H + 0.75, 0, f => { f.cone(glow, [0, 0.11, 0], 0.14, 0.22, null, 5, { glow: 1 }); f.cone(glow, [0, -0.11, 0], 0.14, 0.22, [Math.PI, 0, 0], 5, { glow: 1 }); }, { i: 0 });
      c.g.userData.top = H + 1; c.g.userData.glow.push([0, H + 0.75, 0, 1.2, glow]); adorn(c);
    },
    speer(c) { // rotierende Speertrommel
      const { k, e, P, part } = c; ground(c); turretBase(c, 0.68, 0.5 + e * 0.07);
      const y = 0.68 + e * 0.07;
      const t = part('turret', 0, y, 0, f => { for (const x of [-0.36, 0.36]) f.box(P.beam, [x, 0.28, 0], [0.1, 0.56, 0.18]); f.box(P.beam, [0, 0.04, 0], [0.82, 0.08, 0.24]); });
      part('drum', 0, 0.38, 0, f => { f.cyl(P.wall, [0, 0, 0], 0.22, 0.58, [Math.PI / 2, 0, 0], 1, 10); for (const z of [-0.22, 0.22]) f.cyl(e === 4 ? GOLD : IRON, [0, 0, z], 0.24, 0.06, [Math.PI / 2, 0, 0], 1, 10); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = Math.cos(a) * 0.19, yy = Math.sin(a) * 0.19; f.cyl(WOOD, [x, yy, 0.22], 0.024, 0.72, [Math.PI / 2, 0, 0], 1, 5).cone(e >= 3 ? P.rune : '#d0d8e2', [x, yy, 0.66], 0.052, 0.18, [Math.PI / 2, 0, 0], 4, e >= 3 ? { glow: 1 } : null); } }, { to: t });
      c.g.userData.top = y + 0.9; adorn(c);
    },
    frost(c) { // Eiskristall mit Frostnebel
      const { k, e, P, part } = c; ground(c, '#cfe4f0'); turretBase(c, 0.62, 0.62 + e * 0.08);
      const y = 0.75 + e * 0.08;
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; k.cone('#bfefff', [Math.cos(a) * 0.42, y + 0.2, Math.sin(a) * 0.42], 0.1, 0.5 + (i % 2) * 0.18, [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35], 5, { glow: 0.45 }); }
      part('float', 0, y + 0.8 + e * 0.05, 0, f => { f.cone('#9fe8ff', [0, 0.24, 0], 0.22, 0.48, null, 6, { glow: 0.7 }); f.cone('#7fd0ff', [0, -0.17, 0], 0.22, 0.34, [Math.PI, 0, 0], 6, { glow: 0.7 }); }, { i: 1 });
      c.g.userData.smoke.push([0, y + 0.2, 0, '#d8f4ff']); c.g.userData.top = y + 1.4; c.g.userData.glow.push([0, y + 0.8, 0, 1.5, '#60d0ff']); adorn(c);
    },
    feuer(c) { // feuerspeiender Drachenkopf
      const { k, e, P, part } = c; ground(c, '#6a5a52'); turretBase(c, 1.12, 0.72 + e * 0.09);
      const y = 0.86 + e * 0.09, col = e === 4 ? GOLD : e >= 3 ? '#4a3a6a' : e >= 2 ? '#7a2a22' : '#a8402e';
      const t = part('turret', 0, y, 0, f => { f.tube(col, [[0, 0, -0.35], [0, 0.4, -0.2], [0, 0.66, 0.1], [0, 0.72, 0.4]], [0.46, 0.32, 0.25, 0.23], 9); f.ball(col, [0, 0.75, 0.46], 0.34, 0.28, 0.34, null, { d: 2 }); f.box(col, [0, 0.76, 0.84], [0.42, 0.22, 0.46]);
        for (const s of [-1, 1]) { f.ball('#ffdc3a', [s * 0.24, 0.89, 0.66], 0.08, 0.075, 0.065, null, { glow: 1 }).box('#201008', [s * 0.3, 0.89, 0.7], [0.02, 0.1, 0.03]).tube(BONE, [[s * 0.2, 0.95, 0.36], [s * 0.4, 1.17, 0.14], [s * 0.45, 1.24, -0.14]], [0.085, 0.055, 0.008], 7).cone(BONE, [s * 0.15, 0.62, 1.0], 0.04, 0.15, [Math.PI, 0, 0], 5).ball('#2a1008', [s * 0.11, 0.84, 1.07], 0.045); for (let i = 0; i < 3; i++) f.cone(col, [s * 0.33, 0.68 - i * 0.07, 0.35 - i * 0.13], 0.07, 0.3, [0, 0, -s * 1.9], 4); }
        for (let i = 0; i < 4; i++) f.cone('#ffb030', [0, 0.45 + i * 0.16, -0.5 + i * 0.17], 0.08, 0.24, [-0.7, 0, 0], 4); });
      part('lever', 0, 0.62, 0.55, f => { f.box(col, [0, -0.04, 0.26], [0.34, 0.09, 0.46]); f.box('#ff7a20', [0, 0.015, 0.2], [0.24, 0.03, 0.3], null, { glow: 1 }); for (const s of [-1, 1]) f.cone(BONE, [s * 0.12, 0.07, 0.44], 0.032, 0.11, null, 5); }, { to: t, jaw: 1 });
      c.g.userData.top = y + 1.4; c.g.userData.glow.push([0, y + 0.6, 0.6, 1.4, '#ff6a20']); adorn(c);
    },
    strudel(c) { // Steinbecken mit kreisendem Wasser
      const { k, e, P, part } = c; ground(c);
      for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; k.box(i % 2 ? STONE : (e >= 3 ? P.wall : STONE2), [Math.cos(a) * 0.78, 0.27, Math.sin(a) * 0.78], [0.36, 0.36 + (i % 2) * 0.05, 0.2], [0, -a + 1.57, 0]); }
      k.cyl('#0f4a66', [0, 0.18, 0], 0.72, 0.1, null, 1, 16);
      part('whirl', 0, 0.32, 0, f => { for (let i = 0; i < 28; i++) { const t = i / 28, a = t * 12.5, r = 0.66 * (1 - t * 0.85); f.box(i % 4 === 0 ? '#e8fcff' : WATER, [Math.cos(a) * r, -t * 0.09, Math.sin(a) * r], [0.07, 0.035, 0.2 * (1 - t * 0.5)], [0, -a, 0], { glow: 0.35 }); } });
      for (const a of [0.4, 2.5, 4.6]) k.tube(e >= 2 ? GOLD : BONE, [[Math.cos(a) * 0.85, 0.35, Math.sin(a) * 0.85], [Math.cos(a) * 0.82, 0.85, Math.sin(a) * 0.82], [Math.cos(a) * 0.55, 1.05 + e * 0.06, Math.sin(a) * 0.55]], [0.085, 0.055, 0.012], 7);
      c.g.userData.top = 1.3; c.g.userData.glow.push([0, 0.4, 0, 1.2, '#30d0ff']); adorn(c);
    },
    falle(c) {
      const { k, e } = c;
      k.cyl('#4a3a28', [0, 0.04, 0], 0.4, 0.06, null, 1, 10); for (let i = 0; i < 7; i++) { const a = i / 6 * 6.28; k.cone(e >= 2 ? '#d0d8e2' : IRON, [i === 6 ? 0 : Math.cos(a) * 0.24, 0.13, i === 6 ? 0 : Math.sin(a) * 0.24], 0.05, 0.16, null, 4); }
      k.ball('#ff5a2a', [0, 0.09, 0], 0.075, 0.05, 0.075, null, { glow: 0.5 }); c.g.userData.top = 0.5;
    },
  };

  function building(kind, level) {
    const l = Math.max(1, level), id = kind + '|' + l;
    if (!CACHE[id]) { const c = ctx(kind, l, root.NFD.B[kind].s); MAKE[kind](c); c.g.add(c.k.mesh()); CACHE[id] = c.g; }
    const src = CACHE[id], copy = src.clone(true);
    copy.userData = src.userData;
    // Skelettfiguren lassen sich nicht klonen, deshalb erst nach dem Klonen einsetzen
    if (kind === 'bogenturm') { const t = copy.children.find(o => o.userData.a === 'turret'); const w = M.unit('bogen', { lv: Math.min(8, l) }); w.scale.setScalar(0.82); t.add(w); copy.userData = { ...src.userData, archer: w }; }
    return copy;
  }

  // alle Mauerstücke in einem Netz, Pfosten verbinden sich mit Nachbarn
  function wallMesh(list, offset, material) {
    const k = M.kit(), has = new Map(list.map(o => [o.x + ',' + o.y, o]));
    for (const o of list) {
      const l = Math.max(1, o.l), e = epoch(l), P = E[e], x = o.x + 0.5 - offset, z = o.y + 0.5 - offset;
      const right = has.has((o.x + 1) + ',' + o.y), down = has.has(o.x + ',' + (o.y + 1));
      if (e < 2) {
        const col = e === 0 ? '#9a6a3c' : '#7a5030', post = (px, pz, h) => { k.cyl(col, [px, h / 2, pz], 0.14, h, null, 0.92, 6); k.cone(LIGHT, [px, h + 0.08, pz], 0.13, 0.17, null, 6); };
        post(x, z, 0.62 + (o.x * 7 + o.y) % 3 * 0.03); if (right) { post(x + 0.333, z, 0.55); post(x + 0.666, z, 0.58); k.box(e ? IRON : '#c9a24a', [x + 0.5, 0.4, z], [1, 0.06, 0.31], null, { b: 0 }); } if (down) { post(x, z + 0.333, 0.55); post(x, z + 0.666, 0.58); k.box(e ? IRON : '#c9a24a', [x, 0.4, z + 0.5], [0.31, 0.06, 1], null, { b: 0 }); }
      } else {
        const col = e === 4 ? '#f0e6c8' : P.wall, cap = e === 4 ? GOLD : e === 3 ? P.trim : '#5f6a78';
        k.box(col, [x, 0.36, z], [0.5, 0.72, 0.5]).box(cap, [x, 0.76, z], [0.6, 0.1, 0.6]);
        if (e === 4) k.cone('#9fefff', [x, 0.93, z], 0.1, 0.24, null, 4, { glow: 0.8 }); else if (e === 3) k.box(P.rune, [x, 0.48, z + 0.26], [0.06, 0.2, 0.015], null, { glow: 1 }); else k.box(cap, [x, 0.86, z], [0.2, 0.12, 0.2]);
        if (right) { k.box(col, [x + 0.5, 0.28, z], [0.52, 0.56, 0.3]).box(cap, [x + 0.5, 0.59, z], [0.52, 0.07, 0.36], null, { b: 0 }); } if (down) { k.box(col, [x, 0.28, z + 0.5], [0.3, 0.56, 0.52]).box(cap, [x, 0.59, z + 0.5], [0.36, 0.07, 0.52], null, { b: 0 }); }
      }
    }
    return k.mesh(material);
  }
  function rubble(s, seed) {
    const k = M.kit(); k.cyl('#3a3028', [0, 0.02, 0], s * 0.48, 0.03, null, 1, 12);
    for (let i = 0; i < s * 9; i++) { const a = i * 2.4 + seed, r = ((i * 7) % 10) / 10 * s * 0.4; k.rock(i % 3 ? STONE2 : '#4a3a2e', [Math.cos(a) * r, 0.07 + (i % 3) * 0.03, Math.sin(a) * r], 0.12 + (i % 4) * 0.025, 0.09, 0.13, [i, i * 2, 0], { v: i }); if (i % 5 === 0 && s > 1) k.box(DARK, [Math.cos(a) * r * 0.8, 0.2, Math.sin(a) * r * 0.8], [0.09, 0.09, 0.7], [0.5, a, 0.2]); }
    return k.mesh();
  }
  function scaffold(s) {
    const k = M.kit(), h = s / 2 - 0.18, H = 0.5 + s * 0.28;
    for (const x of [-h, h]) for (const z of [-h, h]) k.cyl(WOOD, [x, H / 2, z], 0.05, H, null, 0.9, 6);
    for (const y of [H * 0.5, H * 0.95]) for (const s2 of [-1, 1]) { k.box(LIGHT, [0, y, s2 * h], [h * 2 + 0.1, 0.07, 0.07]).box(LIGHT, [s2 * h, y, 0], [0.07, 0.07, h * 2 + 0.1]); }
    for (let i = 0; i < 3; i++) k.box(LIGHT, [-h * 0.5 + i * 0.18, H * 0.54, -h], [0.16, 0.035, 0.34]);
    k.box(WOOD, [0, H * 0.5, h + 0.02], [h * 2.2, 0.045, 0.045], [0, 0, 0.5]);
    for (let i = 0; i < 4; i++) k.box(i % 2 ? LIGHT : WOOD, [h * 0.4, 0.06 + i * 0.05, h * 0.9], [h * 0.9, 0.045, 0.13], [0, i * 0.12, 0]);
    return k.mesh();
  }
  root.NFM.building = building; root.NFM.wallMesh = wallMesh; root.NFM.rubble = rubble; root.NFM.scaffold = scaffold; root.NFM.epoch = epoch; root.NFM.EPOCH = E; root.NFM.coins = coins; root.NFM.barrel = barrel;
})(this);
