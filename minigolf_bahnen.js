'use strict';
// Minigolf – gemeinsamer Code für Server (require) und Browser (<script>): Bahnen und Physik.
// Der Server rechnet jeden Schlag mit festem Zeitschritt durch und schickt den Pfad an alle. Der Browser
// nutzt dieselben Bahn-Daten zum Zeichnen (Windmühle und Schieber laufen nach derselben Uhr).
(function (root) {
  const W = 400, H = 600;            // Spielfeld in Bahn-Einheiten
  const BR = 6, CUP = 10;            // Ballradius, Lochradius
  const DT = 1 / 240, REC = 6;       // Zeitschritt, jeder 6. Schritt wird aufgezeichnet (= 40 Bilder/s)
  const FPS = 1 / (DT * REC);
  const VMAX = 760, MAXT = 14;       // Höchsttempo, längste Rolldauer (s)
  const MAXS = 8;                    // höchstens 8 Schläge pro Bahn
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

  // Zonen: [x, y, w, h] = Rechteck, [x, y, r] = Kreis
  // poly = Rand der Bahn, blocks = Mauern, sand = bremst, water = +1 Strafschlag, slopes = Schräge (Beschleunigung),
  // bump = Pilze (federn), mills = Windmühlen, movers = Schieber, tele = Teleporter (a → b)
  const HOLES = [
    { name: 'Aufwärmrunde', par: 2, poly: rect(120, 60, 160, 480), start: [200, 490], cup: [200, 120],
      blocks: [[[200, 282], [224, 306], [200, 330], [176, 306]]], sand: [[248, 200, 20]] },
    { name: 'Der Knick', par: 3, poly: [[60, 550], [170, 550], [170, 190], [340, 190], [340, 60], [60, 60]], start: [115, 500], cup: [292, 125],
      sand: [[92, 92, 26]], slopes: [{ z: [60, 300, 110, 140], ax: 0, ay: 70 }] },
    { name: 'Windmühle', par: 3, poly: rect(100, 50, 200, 500), start: [200, 480], cup: [200, 120],
      blocks: [rect(100, 290, 55, 22), rect(245, 290, 55, 22)], mills: [{ x: 200, y: 301, len: 52, n: 4, w: 1.7 }] },
    { name: 'Wassergraben', par: 3, poly: rect(60, 50, 280, 500), start: [120, 490], cup: [282, 112],
      water: [[60, 270, 105, 60], [235, 270, 105, 60]], sand: [[262, 172, 26]], bridge: [165, 270, 70, 60] },
    { name: 'Teleporter', par: 2, poly: rect(80, 50, 240, 500), start: [200, 500], cup: [160, 110],
      blocks: [rect(80, 250, 240, 90)], tele: [{ a: [120, 410], b: [282, 215] }], bump: [[248, 120, 13]] },
    { name: 'Schräghang', par: 3, poly: rect(80, 50, 240, 500), start: [200, 490], cup: [130, 110],
      blocks: [rect(200, 150, 120, 16)], slopes: [{ z: [80, 190, 240, 210], ax: 95, ay: 0 }], sand: [[290, 470, 18]] },
    { name: 'Flipper', par: 3, poly: rect(60, 50, 280, 500), start: [200, 510], cup: [200, 95],
      bump: [[140, 285, 16], [260, 285, 16], [200, 355, 16], [200, 220, 13]], movers: [{ r: [160, 140, 80, 14], dx: 90, dy: 0, per: 3.2 }] },
    { name: 'Die Schlange', par: 4, poly: rect(40, 50, 320, 500), start: [80, 500], cup: [90, 98],
      blocks: [rect(40, 410, 240, 18), rect(120, 280, 240, 18), rect(40, 150, 240, 18)], sand: [[200, 346, 22], [320, 222, 20]],
      slopes: [{ z: [40, 168, 320, 112], ax: 40, ay: 0 }] },
    { name: 'Großes Finale', par: 4, poly: [[100, 50], [300, 50], [340, 90], [340, 510], [300, 550], [100, 550], [60, 510], [60, 90]], start: [200, 512], cup: [140, 100],
      water: [[200, 345, 48]], blocks: [rect(60, 190, 105, 18), rect(235, 190, 105, 18)], mills: [{ x: 200, y: 199, len: 40, n: 3, w: -2.2 }],
      bump: [[112, 440, 13], [288, 440, 13]], sand: [[272, 110, 22]], slopes: [{ z: [60, 240, 70, 190], ax: 60, ay: 0 }, { z: [270, 240, 70, 190], ax: -60, ay: 0 }] },
  ];
  for (const h of HOLES) for (const k of ['blocks', 'sand', 'water', 'slopes', 'bump', 'mills', 'movers', 'tele', 'ice']) h[k] = h[k] || [];

  // ---------- Spieler-Idee: 6 Gebiete mit je 18 Bahnen ----------
  // Die Bahnen werden aus Vorlagen (Mittellinie + Breite) und gebietstypischen Hindernissen erzeugt – auf Server und
  // Browser identisch (fester Zufallssamen). SEEDS enthält pro Bahn den geprüften Samen und das Par (offline gelöst).
  const rnd = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const TPL = [
    [[200, 535], [200, 75]],
    [[115, 535], [115, 125], [295, 125]],
    [[105, 540], [105, 395], [295, 395], [295, 235], [105, 235], [105, 75]],
    [[100, 540], [100, 110], [300, 110], [300, 500]],
    [[115, 540], [285, 405], [115, 270], [285, 80]],
    [[200, 540], [200, 330], [305, 225], [305, 75]],
    [[295, 540], [295, 300], [105, 300], [105, 75]],
    [[75, 545], [325, 545], [325, 75], [125, 75], [125, 350]],
    [[85, 540], [85, 160], [200, 345], [315, 160], [315, 540]],
    [[115, 540], [115, 420], [285, 300], [285, 180], [190, 75]],
    [[300, 540], [300, 420], [100, 420], [100, 260], [300, 260], [300, 75]],
  ];
  const AREAS = {
    garten: { n: 'Blütengarten', e: '🌷', w: 124, fr: 1, d: 'Gepflegter Rasen, Pilze, Sandbunker und Windmühlen – der Klassiker.', f: { block: 2, sand: 2, bump: 2, mill: 1.6, mover: 0.6, slope: 1 },
      names: ['Erster Schlag', 'Tulpenweg', 'Pilzgarten', 'Rosenbogen', 'Hecken-Knick', 'Mühlenblick', 'Gartenzwerg', 'Teichrand', 'Großer Rasen', 'Bienenstock', 'Löwenzahn', 'Schneckenpfad', 'Kräuterbeet', 'Gewächshaus', 'Brunnenplatz', 'Labyrinth', 'Sonnenuhr', 'Blütenfinale'] },
    pirat: { n: 'Piratenbucht', e: '🏴‍☠️', w: 120, fr: 1, d: 'Holzplanken, Wasser, Fässer und Strudel – nicht ins Meer fallen!', f: { water: 3, sand: 1.5, mover: 1.6, bump: 1, tele: 0.8, block: 1.2 },
      names: ['Landungssteg', 'Planke', 'Schatzinsel', 'Kanonendeck', 'Haifischbucht', 'Ankerkette', 'Rumfass', 'Krähennest', 'Kapitänskajüte', 'Flaschenpost', 'Strudel', 'Totenkopffels', 'Enterhaken', 'Papageienriff', 'Schmugglerhöhle', 'Sturmflut', 'Goldtruhe', 'Geisterschiff'] },
    wueste: { n: 'Wüstentempel', e: '🏜️', w: 122, fr: 1, d: 'Dünen, Treibsand, rollende Steinblöcke und alte Tempel.', f: { sand: 3, slope: 2, mover: 1.4, block: 2, water: 0.5 },
      names: ['Oase', 'Kamelpfad', 'Dünenkamm', 'Sphinx', 'Treibsand', 'Skarabäus', 'Sonnentor', 'Grabkammer', 'Pyramide', 'Fata Morgana', 'Sandsturm', 'Obelisk', 'Karawane', 'Säulenhalle', 'Pharaonengrab', 'Schlangengrube', 'Wüstenwind', 'Tempelschatz'] },
    eis: { n: 'Eiswelt', e: '❄️', w: 132, fr: 0.55, d: 'Spiegelglattes Eis, Schneemänner und Gletscher – der Ball rutscht weit.', f: { block: 2, bump: 2, slope: 1.4, mover: 1, water: 1, ice: 1.5 },
      names: ['Erster Frost', 'Eiszapfen', 'Schneeballschlacht', 'Iglu', 'Gletscherspalte', 'Pinguinpfad', 'Polarlicht', 'Eisbärhöhle', 'Schneesturm', 'Rodelbahn', 'Kristallsee', 'Frostbeule', 'Eisschollen', 'Schlittenfahrt', 'Lawine', 'Eispalast', 'Nordpol', 'Wintermärchen'] },
    all: { n: 'Weltraum', e: '🪐', w: 122, fr: 0.8, d: 'Teleporter, Schwerkraftfelder und Schwarze Löcher zwischen den Sternen.', f: { tele: 2.2, bump: 2, mover: 1.8, slope: 1.6, block: 1, water: 1 },
      names: ['Startrampe', 'Umlaufbahn', 'Mondkrater', 'Asteroidengürtel', 'Wurmloch', 'Raumstation', 'Sternschnuppe', 'Marsstaub', 'Schwarzes Loch', 'Satellit', 'Nebel', 'Ringplanet', 'Kometenschweif', 'Andockstelle', 'Supernova', 'Galaxie', 'Zeitsprung', 'Urknall'] },
    vulkan: { n: 'Vulkan', e: '🌋', w: 122, fr: 1, d: 'Lava, glühende Felsen und Feuermühlen – heiß und knifflig.', f: { water: 2.6, mill: 1.6, bump: 1, block: 1.6, slope: 1, sand: 1 },
      names: ['Aschefeld', 'Glutweg', 'Magmakammer', 'Feuerspucker', 'Basaltbrücke', 'Rauchsäule', 'Lavastrom', 'Obsidian', 'Kraterrand', 'Schwefelquelle', 'Feuermühle', 'Glutnest', 'Eruption', 'Drachenhort', 'Höllenschlund', 'Lavafall', 'Vulkanherz', 'Inferno'] },
  };
  // pro Gebiet 18 × [Samen, Par] – offline per Suche geprüft: jede Bahn ist lösbar, Par = beste gefundene Lösung + 1
  const SEEDS = {"garten":[[7,4],[8,3],[9,3],[10,3],[18,4],[12,3],[13,3],[14,3],[15,3],[16,3],[17,3],[18,4],[26,4],[20,3],[21,3],[22,3],[23,3],[24,3]],"pirat":[[7,3],[8,3],[9,3],[10,3],[11,3],[12,4],[13,4],[14,3],[15,3],[16,3],[17,4],[18,3],[19,3],[20,3],[21,3],[22,3],[23,3],[24,3]],"wueste":[[7,3],[8,3],[9,3],[10,4],[18,4],[12,3],[13,4],[14,3],[162,3],[16,3],[17,4],[25,4],[19,3],[20,3],[21,4],[22,3],[23,3],[80,3]],"eis":[[7,3],[8,3],[9,3],[38,3],[25,3],[26,3],[13,3],[21,3],[85,3],[37,3],[17,3],[25,4],[19,3],[20,3],[21,3],[29,3],[37,3],[122,3]],"all":[[7,3],[8,3],[9,3],[17,3],[11,3],[12,3],[13,4],[14,3],[15,3],[16,3],[17,3],[32,3],[40,4],[20,3],[21,3],[22,3],[23,3],[45,3]],"vulkan":[[7,3],[8,4],[9,5],[17,4],[11,3],[12,4],[13,3],[21,3],[15,3],[16,4],[17,3],[18,3],[19,4],[20,5],[21,3],[22,3],[23,3],[24,4]]};
  function corridor(pts, w) {
    const L = [], R = [], n = pts.length;
    for (let i = 0; i < n; i++) {
      const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let d1x = p[0] - a[0], d1y = p[1] - a[1], d2x = b[0] - p[0], d2y = b[1] - p[1];
      const l1 = Math.hypot(d1x, d1y) || 1, l2 = Math.hypot(d2x, d2y) || 1; d1x /= l1; d1y /= l1; d2x /= l2; d2y /= l2;
      if (i === 0) { d1x = d2x; d1y = d2y; } if (i === n - 1) { d2x = d1x; d2y = d1y; }
      let nx = -(d1y + d2y), ny = d1x + d2x; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      const cos = Math.max(0.35, nx * -d1y + ny * d1x), m = w / 2 / cos;
      L.push([p[0] + nx * m, p[1] + ny * m]); R.push([p[0] - nx * m, p[1] - ny * m]);
    }
    return [...L, ...R.reverse()].map(q => [Math.round(q[0]), Math.round(q[1])]);
  }
  const oRect = (cx, cy, ux, uy, a, b) => [[cx + ux * a - uy * b, cy + uy * a + ux * b], [cx + ux * a + uy * b, cy + uy * a - ux * b], [cx - ux * a + uy * b, cy - uy * a - ux * b], [cx - ux * a - uy * b, cy - uy * a + ux * b]].map(q => [Math.round(q[0]), Math.round(q[1])]);
  function along(pts, s) { // Punkt und Richtung bei Anteil s der Mittellinie
    const seg = []; let tot = 0; for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); seg.push(l); tot += l; }
    let d = s * tot; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const u = Math.min(1, d / seg[i]), a = pts[i], b = pts[i + 1], ux = (b[0] - a[0]) / seg[i], uy = (b[1] - a[1]) / seg[i]; return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, ux, uy, i, room: Math.min(d, seg[i] - d) }; } d -= seg[i]; }
  }
  function makeHole(area, idx, seed) {
    const A = AREAS[area], R = rnd(seed * 977 + idx * 31 + area.length), pick = arr => arr[Math.floor(R() * arr.length)];
    const diff = idx / 17, arena = idx === 8 || idx === 17;
    let pts = TPL[(seed + idx * 3 + Object.keys(AREAS).indexOf(area) * 5) % TPL.length].map(p => [p[0], p[1]]); if (R() < 0.5) pts = pts.map(p => [400 - p[0], p[1]]);
    const w = A.w - (pts.length > 4 ? 14 : 0);
    const h = { name: A.names[idx], area, fr: A.fr, blocks: [], sand: [], water: [], slopes: [], bump: [], mills: [], movers: [], tele: [], ice: [] };
    if (arena) { h.poly = [[100, 50], [300, 50], [345, 95], [345, 505], [300, 550], [100, 550], [55, 505], [55, 95]]; pts = [[200, 520], [200, 300], [200, 80]]; }
    else h.poly = corridor(pts, w);
    const st = along(pts, 0), en = along(pts, 1);
    h.start = [Math.round(st.x + st.ux * 38), Math.round(st.y + st.uy * 38)]; h.cup = [Math.round(en.x - en.ux * 42), Math.round(en.y - en.uy * 42)];
    if (arena) { h.start = [200, 515]; h.cup = [140 + Math.round(R() * 120), 95]; }
    const W2 = (arena ? 270 : w) / 2;
    const weights = Object.entries(A.f), total = weights.reduce((a, x) => a + x[1], 0);
    const nF = arena ? 5 + Math.round(diff * 2) : 1 + Math.round(diff * 3.6 + R() * 0.8);
    const used = new Set(); let bridge = false;
    for (let k = 0; k < nF; k++) {
      const s = 0.22 + (k + 0.5) / nF * 0.56 + (R() - 0.5) * 0.08, P = along(pts, Math.max(0.15, Math.min(0.85, s))), nx = -P.uy, ny = P.ux;
      let r = R() * total, type = weights[0][0]; for (const [t, wt] of weights) { r -= wt; if (r <= 0) { type = t; break; } }
      if ((type === 'mill' || type === 'tele') && used.has(type)) type = 'bump';
      if (type === 'water' && bridge && R() < 0.6) type = 'sand';
      used.add(type);
      const side = R() < 0.5 ? -1 : 1, axis = Math.abs(P.ux) < 0.05 || Math.abs(P.uy) < 0.05;
      if (type === 'block') { const off = side * W2 * (0.35 + R() * 0.2), sz = 14 + R() * 10; h.blocks.push(R() < 0.5 ? oRect(P.x + nx * off, P.y + ny * off, P.ux, P.uy, sz, sz * 0.7) : [[P.x + nx * off, P.y + ny * off - sz], [P.x + nx * off + sz, P.y + ny * off], [P.x + nx * off, P.y + ny * off + sz], [P.x + nx * off - sz, P.y + ny * off]].map(q => q.map(Math.round))); }
      else if (type === 'sand') { const off = (R() - 0.5) * W2 * 0.9; h.sand.push([Math.round(P.x + nx * off), Math.round(P.y + ny * off), Math.round(16 + R() * 12)]); }
      else if (type === 'bump') { const c = 1 + Math.floor(R() * (arena ? 3 : 2.4)); for (let b = 0; b < c; b++) { const off = (c === 1 ? side * 0.25 : (b / (c - 1) - 0.5) * 1.1) * W2 * 0.8; h.bump.push([Math.round(P.x + nx * off + P.ux * (b % 2) * 18), Math.round(P.y + ny * off + P.uy * (b % 2) * 18), 11 + Math.round(R() * 4)]); } }
      else if (type === 'ice') { if (axis) { const L = 70 + R() * 50; h.ice.push(P.ux === 0 || Math.abs(P.ux) < 0.05 ? [Math.round(P.x - W2), Math.round(P.y - L / 2), Math.round(W2 * 2), Math.round(L)] : [Math.round(P.x - L / 2), Math.round(P.y - W2), Math.round(L), Math.round(W2 * 2)]); } }
      else if (type === 'water') {
        if (axis && !bridge && R() < 0.55) { bridge = true; const L = 46 + R() * 18, vert = Math.abs(P.ux) < 0.05; // quer über die Bahn, mit Brücke
          h.water.push(vert ? [Math.round(P.x - W2 - 4), Math.round(P.y - L / 2), Math.round(W2 * 2 + 8), Math.round(L)] : [Math.round(P.x - L / 2), Math.round(P.y - W2 - 4), Math.round(L), Math.round(W2 * 2 + 8)]);
          const bw = W2 * (0.7 + R() * 0.25), bo = (R() - 0.5) * (W2 * 2 - bw) * 0.8; h.bridge = vert ? [Math.round(P.x + bo - bw / 2), Math.round(P.y - L / 2 - 2), Math.round(bw), Math.round(L + 4)] : [Math.round(P.x - L / 2 - 2), Math.round(P.y + bo - bw / 2), Math.round(L + 4), Math.round(bw)]; }
        else { const off = side * W2 * (0.45 + R() * 0.15); h.water.push([Math.round(P.x + nx * off), Math.round(P.y + ny * off), Math.round(18 + R() * 10)]); } }
      else if (type === 'mill' && P.room > 30) { const g = Math.min(80, W2 * 1.1), bwid = W2 - g / 2 + 4;
        h.blocks.push(oRect(P.x + nx * (W2 - bwid / 2 + 4), P.y + ny * (W2 - bwid / 2 + 4), nx, ny, bwid / 2, 10), oRect(P.x - nx * (W2 - bwid / 2 + 4), P.y - ny * (W2 - bwid / 2 + 4), nx, ny, bwid / 2, 10));
        h.mills.push({ x: Math.round(P.x), y: Math.round(P.y), len: Math.round(g / 2 + 8), n: 3 + Math.floor(R() * 2), w: (R() < 0.5 ? -1 : 1) * (1.4 + R() * 0.9) }); }
      else if (type === 'mover' && axis) { const vert = Math.abs(P.ux) < 0.05, len = 36 + R() * 20, amp = W2 - len / 2 - 6;
        h.movers.push({ r: vert ? [Math.round(P.x - len / 2), Math.round(P.y - 7), Math.round(len), 14] : [Math.round(P.x - 7), Math.round(P.y - len / 2), 14, Math.round(len)], dx: vert ? Math.round(amp) : 0, dy: vert ? 0 : Math.round(amp), per: 2.4 + R() * 1.8 }); }
      else if (type === 'slope' && axis) { const vert = Math.abs(P.ux) < 0.05, L = 80 + R() * 60, a = Math.round((R() < 0.5 ? -1 : 1) * (45 + R() * 45));
        h.slopes.push(vert ? { z: [Math.round(P.x - W2), Math.round(P.y - L / 2), Math.round(W2 * 2), Math.round(L)], ax: a, ay: 0 } : { z: [Math.round(P.x - L / 2), Math.round(P.y - W2), Math.round(L), Math.round(W2 * 2)], ax: 0, ay: a }); }
      else if (type === 'tele') { const a = along(pts, Math.max(0.12, s - 0.08)), b = along(pts, Math.min(0.9, s + 0.25)), oa = side * W2 * 0.55, ob = -side * W2 * 0.4;
        h.tele.push({ a: [Math.round(a.x - a.uy * oa), Math.round(a.y + a.ux * oa)], b: [Math.round(b.x - b.uy * ob), Math.round(b.y + b.ux * ob)] }); }
      else { const off = side * W2 * 0.3; h.bump.push([Math.round(P.x + nx * off), Math.round(P.y + ny * off), 12]); }
    }
    // nichts direkt auf Start oder Loch
    const clear = (x, y, r) => Math.hypot(x - h.start[0], y - h.start[1]) > r && Math.hypot(x - h.cup[0], y - h.cup[1]) > r;
    h.sand = h.sand.filter(z => clear(z[0], z[1], z[2] + 22)); h.bump = h.bump.filter(z => clear(z[0], z[1], z[2] + 22)); h.water = h.water.filter(z => z.length !== 3 || clear(z[0], z[1], z[2] + 26));
    if (!h.water.some(z => z.length === 4)) delete h.bridge;
    h.blocks = h.blocks.filter(b => b.every(q => clear(q[0], q[1], 16)));
    return h;
  }
  function course(area) {
    const A = AREAS[area] || AREAS.garten, key = AREAS[area] ? area : 'garten';
    if (!A._holes) A._holes = A.names.map((_, i) => { const sd = SEEDS[key] && SEEDS[key][i] ? SEEDS[key][i] : [i + 1, 3]; const h = makeHole(key, i, sd[0]); h.par = sd[1]; return h; });
    return A._holes;
  }

  const inZone = (z, x, y) => z.length === 3 ? (x - z[0]) ** 2 + (y - z[1]) ** 2 < z[2] * z[2] : x >= z[0] && x <= z[0] + z[2] && y >= z[1] && y <= z[1] + z[3];
  function inPoly(P, x, y) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  const millAng = (m, t) => m.w * t;
  // Schieber: Versatz und Geschwindigkeit zur Zeit t
  const moverAt = (m, t) => { const k = 2 * Math.PI / m.per, s = Math.sin(k * t), c = Math.cos(k * t); return [m.dx * s, m.dy * s, m.dx * k * c, m.dy * k * c]; };
  const edges = P => P.map((p, i) => [p[0], p[1], P[(i + 1) % P.length][0], P[(i + 1) % P.length][1]]);
  function staticSegs(h) { if (!h._segs) h._segs = [...edges(h.poly), ...h.blocks.flatMap(edges)]; return h._segs; }

  // Kreis (Ball) gegen Strecke mit Dicke; sv = Geschwindigkeit der Strecke (Windmühle, Schieber)
  function hit(S, ax, ay, bx, by, rad, svx, svy, e) {
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    let u = L ? ((S.x - ax) * dx + (S.y - ay) * dy) / L : 0; u = u < 0 ? 0 : u > 1 ? 1 : u;
    const qx = ax + dx * u, qy = ay + dy * u; let nx = S.x - qx, ny = S.y - qy; const d = Math.hypot(nx, ny);
    if (d >= rad || d === 0) return false;
    nx /= d; ny /= d; S.x = qx + nx * rad; S.y = qy + ny * rad;
    const rvx = S.vx - svx, rvy = S.vy - svy, vn = rvx * nx + rvy * ny;
    if (vn < 0) { S.vx -= (1 + e) * vn * nx; S.vy -= (1 + e) * vn * ny; S.vx *= 0.97; S.vy *= 0.97; S.hits++; }
    return true;
  }

  // Ein Schlag: Start (x, y), Winkel (Bogenmaß), Stärke 0–1, t0 = Bahnzeit in Sekunden beim Schlag.
  // Ergebnis: p = Pfad [x, y, x, y, …] (40 Punkte/s), j = Stellen mit Sprung (Teleporter), o = 'in' | 'water' | 'out' | 'stop', x/y = Endpunkt
  function simulate(h, x0, y0, ang, pow, t0) {
    const S = { x: x0, y: y0, vx: Math.cos(ang) * pow * VMAX, vy: Math.sin(ang) * pow * VMAX, hits: 0 };
    const r1 = v => Math.round(v * 10) / 10, p = [r1(x0), r1(y0)], j = [];
    const [cx, cy] = h.cup, segs = staticSegs(h);
    let t = t0, o = 'stop', tpOff = null;
    const N = Math.round(MAXT / DT);
    for (let k = 1; k <= N; k++) {
      t += DT;
      let ax = 0, ay = 0;
      for (const s of h.slopes) if (inZone(s.z, S.x, S.y)) { ax += s.ax; ay += s.ay; }
      const slopeA = Math.hypot(ax, ay);
      let sp = Math.hypot(S.vx, S.vy);
      const dc = Math.hypot(S.x - cx, S.y - cy);
      if (dc < CUP * 1.6 && dc > 0.01 && sp < 260) { ax += (cx - S.x) / dc * 650; ay += (cy - S.y) / dc * 650; } // Loch zieht leicht
      S.vx += ax * DT; S.vy += ay * DT;
      sp = Math.hypot(S.vx, S.vy);
      const sand = h.sand.some(z => inZone(z, S.x, S.y));
      const ice = h.ice.length && h.ice.some(z => inZone(z, S.x, S.y));
      const dec = sand ? 760 + 2.6 * sp : (120 + 0.55 * sp) * (h.fr || 1) * (ice ? 0.3 : 1);
      if (sp > 0) { const ns = Math.max(0, sp - dec * DT); S.vx *= ns / sp; S.vy *= ns / sp; sp = ns; }
      S.x += S.vx * DT; S.y += S.vy * DT;
      // Wände
      for (const s of segs) hit(S, s[0], s[1], s[2], s[3], BR, 0, 0, 0.78);
      for (const m of h.mills) {
        const a = millAng(m, t);
        for (let b = 0; b < m.n; b++) {
          const ba = a + b * 2 * Math.PI / m.n, tx = m.x + Math.cos(ba) * m.len, ty = m.y + Math.sin(ba) * m.len;
          // Geschwindigkeit des Flügels am Ball: w × r
          const rx = S.x - m.x, ry = S.y - m.y;
          hit(S, m.x, m.y, tx, ty, BR + 3, -m.w * ry, m.w * rx, 0.6);
        }
        hit(S, m.x, m.y, m.x, m.y, BR + 7, 0, 0, 0.6);
      }
      for (const m of h.movers) {
        const [ox, oy, vx, vy] = moverAt(m, t);
        for (const e of edges(rect(m.r[0] + ox, m.r[1] + oy, m.r[2], m.r[3]))) hit(S, e[0], e[1], e[2], e[3], BR, vx, vy, 0.7);
      }
      for (const b of h.bump) {
        const dx = S.x - b[0], dy = S.y - b[1], d = Math.hypot(dx, dy), rr = BR + b[2];
        if (d < rr && d > 0) { const nx = dx / d, ny = dy / d; S.x = b[0] + nx * rr; S.y = b[1] + ny * rr; const vn = S.vx * nx + S.vy * ny; if (vn < 0) { S.vx -= 2.15 * vn * nx; S.vy -= 2.15 * vn * ny; const v = Math.hypot(S.vx, S.vy); if (v > 820) { S.vx *= 820 / v; S.vy *= 820 / v; } } }
      }
      // Teleporter
      if (tpOff && Math.hypot(S.x - tpOff[0], S.y - tpOff[1]) > 22) tpOff = null;
      if (!tpOff) for (const tp of h.tele) if (Math.hypot(S.x - tp.a[0], S.y - tp.a[1]) < 12) { S.x = tp.b[0]; S.y = tp.b[1]; tpOff = tp.b; p.push(r1(S.x), r1(S.y)); j.push(p.length / 2 - 1); break; }
      sp = Math.hypot(S.vx, S.vy);
      if (h.water.some(z => inZone(z, S.x, S.y)) && !(h.bridge && inZone(h.bridge, S.x, S.y))) { o = 'water'; break; }
      const dc2 = Math.hypot(S.x - cx, S.y - cy);
      if (dc2 < CUP * 0.7 && sp < 330) { o = 'in'; S.x = cx; S.y = cy; break; }
      if (!inPoly(h.poly, S.x, S.y)) { o = 'out'; break; }
      if (sp < 4 && (slopeA < 110 || k > N - 2)) { if (dc2 < CUP * 1.2) { o = 'in'; S.x = cx; S.y = cy; } break; }
      if (k % REC === 0) p.push(r1(S.x), r1(S.y));
    }
    p.push(r1(S.x), r1(S.y));
    return { p, j, o, x: S.x, y: S.y, d: (p.length / 2 - 1) / FPS };
  }
  function label(s, par) {
    if (s === 1) return 'Ass!';
    return { '-3': 'Albatros', '-2': 'Eagle', '-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Doppel-Bogey', 3: 'Triple-Bogey' }[s - par] || (s - par > 0 ? '+' + (s - par) : String(s - par));
  }
  const API = { W, H, BR, CUP, FPS, VMAX, MAXS, HOLES, AREAS, SEEDS, TPL, course, makeHole, inZone, inPoly, millAng, moverAt, simulate, label };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.MinigolfBahnen = API;
})(typeof window !== 'undefined' ? window : this);
