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
  // ---------- Test: Höhenflug – echte Höhen, Rampen, Sprünge und Abgründe ----------
  // ramps: { z:[x,y,w,h], ax:'x'|'y', h0, h1 } – Höhe steigt entlang der Achse von h0 (kleine Koordinate) nach h1
  // plats: { p:[[x,y]...], z } – flache, erhöhte Flächen;  gaps: [x,y,w,h] – hier fehlt der Boden (außer Rampe/Plattform darüber)
  const rectP = (x, y, w, h2) => [[x, y], [x + w, y], [x + w, y + h2], [x, y + h2]];
  const HOCH = [
    { name: 'Erste Rampe', par: 2, poly: rectP(120, 50, 160, 510), start: [200, 520], cup: [200, 100], ramps: [{ z: [120, 300, 160, 60], ax: 'y', h0: 18, h1: 0 }, { z: [120, 160, 160, 60], ax: 'y', h0: 0, h1: 18 }], plats: [{ p: rectP(120, 220, 160, 80), z: 18 }] },
    { name: 'Sprungschanze', par: 2, poly: rectP(110, 40, 180, 530), start: [200, 525], cup: [200, 105], ramps: [{ z: [110, 330, 180, 60], ax: 'y', h0: 22, h1: 0 }], gaps: [[110, 250, 180, 80]] },
    { name: 'Gipfelplateau', par: 3, poly: rectP(70, 60, 260, 500), start: [200, 520], cup: [250, 120], ramps: [{ z: [160, 230, 80, 70], ax: 'y', h0: 20, h1: 0 }], plats: [{ p: rectP(70, 60, 260, 170), z: 20 }], bump: [[120, 380, 13], [280, 380, 13]] },
    { name: 'Wellenbahn', par: 2, poly: rectP(115, 45, 170, 520), start: [200, 525], cup: [200, 90], ramps: [{ z: [115, 390, 170, 40], ax: 'y', h0: 14, h1: 0 }, { z: [115, 350, 170, 40], ax: 'y', h0: 0, h1: 14 }, { z: [115, 260, 170, 40], ax: 'y', h0: 14, h1: 0 }, { z: [115, 220, 170, 40], ax: 'y', h0: 0, h1: 14 }] },
    { name: 'Schmale Brücke', par: 3, poly: rectP(100, 45, 200, 520), start: [200, 525], cup: [200, 100], gaps: [[100, 250, 200, 110]], plats: [{ p: rectP(176, 250, 48, 110), z: 0 }], sand: [[200, 170, 20]] },
    { name: 'Doppelsprung', par: 3, poly: rectP(110, 40, 180, 530), start: [200, 528], cup: [200, 90], ramps: [{ z: [110, 440, 180, 50], ax: 'y', h0: 16, h1: 0 }, { z: [110, 290, 180, 45], ax: 'y', h0: 16, h1: 0 }], gaps: [[110, 380, 180, 60], [110, 225, 180, 65]] },
    { name: 'Seitenhang', par: 3, poly: rectP(100, 45, 200, 520), start: [150, 525], cup: [240, 95], ramps: [{ z: [100, 160, 200, 300], ax: 'x', h0: 0, h1: 26 }], bump: [[150, 300, 12]] },
    { name: 'Rampenkurve', par: 3, poly: [[90, 560], [90, 60], [330, 60], [330, 180], [210, 180], [210, 560]], start: [150, 525], cup: [290, 120], ramps: [{ z: [90, 260, 120, 80], ax: 'y', h0: 18, h1: 0 }], plats: [{ p: [[90, 60], [330, 60], [330, 180], [210, 180], [210, 260], [90, 260]], z: 18 }] },
    { name: 'Großer Sprung', par: 3, poly: rectP(100, 40, 200, 530), start: [200, 528], cup: [200, 95], ramps: [{ z: [100, 360, 200, 70], ax: 'y', h0: 26, h1: 0 }], gaps: [[100, 230, 200, 130]], plats: [{ p: rectP(100, 40, 200, 190), z: 8 }] },
  ];
  AREAS.hoch = { n: 'Höhenflug', e: '🏔️', test: 1, h3d: 1, w: 160, fr: 1, d: 'TEST: Echte Höhen mit Rampen, Sprüngen über Abgründe und Plateaus. 9 Bahnen.', f: {}, names: HOCH.map(x => x.name) };
  function groundOf(h) { // Höhe des Bodens an (x, y); -Infinity = Abgrund
    if (h._gnd) return h._gnd;
    const ramps = h.ramps || [], plats = h.plats || [], gaps = h.gaps || [];
    return (h._gnd = (x, y) => {
      let z = gaps.some(g => inZone(g, x, y)) ? -Infinity : 0;
      for (const p of plats) if (inPoly(p.p, x, y)) z = z === -Infinity ? p.z : Math.max(z, p.z);
      for (const r of ramps) if (inZone(r.z, x, y)) { const u = r.ax === 'x' ? (x - r.z[0]) / r.z[2] : (y - r.z[1]) / r.z[3], rz = r.h0 + (r.h1 - r.h0) * u; z = z === -Infinity ? rz : Math.max(z, rz); }
      return z;
    });
  }
  // ---------- Chaos-Modus: von Spielern platzierte Dinge ----------
  const ITEMS = {
    loch: { n: 'Schwarzes Loch', e: '🕳️', d: 'Zieht Bälle an – wer in die Mitte rollt, bekommt einen Strafschlag.' },
    tornado: { n: 'Tornado', e: '🌪️', d: 'Wirbelt vorbeirollende Bälle zur Seite.' },
    boost: { n: 'Boost-Pad', e: '⚡', d: 'Schießt Bälle in die Pfeilrichtung.', rot: 1 },
    mauer: { n: 'Mauer', e: '🧱', d: 'Eine kurze Wand, frei drehbar.', rot: 1, solid: 1 },
    schleim: { n: 'Schleim', e: '🟢', d: 'Bremst Bälle stark ab.' },
    pilz: { n: 'Flipper-Pilz', e: '🍄', d: 'Ein Bumper, der Bälle kräftig abprallen lässt.', solid: 1 },
    eis: { n: 'Eisfläche', e: '🧊', d: 'Spiegelglatt – Bälle rutschen viel weiter.' },
    wind: { n: 'Windstoß', e: '💨', d: 'Drückt Bälle in eine Richtung.', rot: 1 },
    magnet: { n: 'Magnet', e: '🧲', d: 'Zieht Bälle sanft an – ohne Strafe.' },
    abstoss: { n: 'Abstoßfeld', e: '🛡️', d: 'Drückt Bälle von sich weg.' },
    portal: { n: 'Portal', e: '🌀', d: 'Wer hineinrollt, taucht irgendwo anders auf der Bahn auf.' },
    treibsand: { n: 'Treibsand', e: '🏜️', d: 'Bremst und zieht Bälle in die Mitte.' },
    wasser: { n: 'Pfütze', e: '💧', d: 'Ein kleiner Teich – reinrollen kostet einen Strafschlag.' },
    riesenpilz: { n: 'Riesenpilz', e: '🍄‍🟫', d: 'Ein großer Bumper mitten im Weg.', solid: 1 },
    muehle: { n: 'Mini-Mühle', e: '🎡', d: 'Drehende Flügel, die Bälle wegschlagen.', solid: 1 },
    schieber: { n: 'Schieber', e: '🚧', d: 'Ein Block, der hin und her fährt.', rot: 1, solid: 1 },
    turbo: { n: 'Turbo-Ring', e: '🔥', d: 'Beschleunigt Bälle in ihrer Laufrichtung.' },
    gummi: { n: 'Gummiwand', e: '🪀', d: 'Eine Wand, von der Bälle schneller zurückfedern.', rot: 1, solid: 1 },
    bombe: { n: 'Bombe', e: '💣', d: 'Schleudert Bälle in der Nähe kräftig weg.' },
  };
  function withExtras(h, ex) {
    if (!ex || !ex.length) return h;
    const o = { ...h }; for (const k of ['blocks', 'sand', 'slopes', 'bump', 'water', 'ice', 'mills', 'movers', 'tele', 'grav', 'swirl', 'push', 'speed', 'springs']) o[k] = [...(h[k] || [])]; delete o._segs; delete o._gnd;
    const wall = (e, L, t) => { const ca = Math.cos(e.a || 0), sa = Math.sin(e.a || 0); return [[e.x + ca * L - sa * t, e.y + sa * L + ca * t], [e.x + ca * L + sa * t, e.y + sa * L - ca * t], [e.x - ca * L + sa * t, e.y - sa * L - ca * t], [e.x - ca * L - sa * t, e.y - sa * L + ca * t]]; };
    for (const e of ex) {
      const ca = Math.cos(e.a || 0), sa = Math.sin(e.a || 0);
      if (e.k === 'loch') o.grav.push({ x: e.x, y: e.y, r: 52, s: 1500, pen: 1 });
      else if (e.k === 'tornado') o.swirl.push({ x: e.x, y: e.y, r: 46, s: 1900 });
      else if (e.k === 'boost') o.slopes.push({ z: [e.x, e.y, 20], ax: Math.round(ca * 2600), ay: Math.round(sa * 2600), boost: 1 });
      else if (e.k === 'mauer') o.blocks.push(wall(e, 30, 5));
      else if (e.k === 'schleim') o.sand.push([e.x, e.y, 26]);
      else if (e.k === 'pilz') o.bump.push([e.x, e.y, 13]);
      else if (e.k === 'eis') o.ice.push([e.x, e.y, 40]);
      else if (e.k === 'wind') o.slopes.push({ z: [e.x, e.y, 46], ax: Math.round(ca * 650), ay: Math.round(sa * 650), wind: 1 });
      else if (e.k === 'magnet') o.grav.push({ x: e.x, y: e.y, r: 80, s: 520 });
      else if (e.k === 'abstoss') o.push.push({ x: e.x, y: e.y, r: 50, s: 1600 });
      else if (e.k === 'portal') o.tele.push({ a: [e.x, e.y], b: e.b || [e.x, e.y], portal: 1 });
      else if (e.k === 'treibsand') { o.sand.push([e.x, e.y, 30]); o.grav.push({ x: e.x, y: e.y, r: 30, s: 500 }); }
      else if (e.k === 'wasser') o.water.push([e.x, e.y, 20]);
      else if (e.k === 'riesenpilz') o.bump.push([e.x, e.y, 22]);
      else if (e.k === 'muehle') o.mills.push({ x: e.x, y: e.y, len: 30, n: 3, w: 2.2 });
      else if (e.k === 'schieber') o.movers.push({ r: [Math.round(e.x - 12), Math.round(e.y - 7), 24, 14], dx: Math.round(ca * 40), dy: Math.round(sa * 40), per: 2.2 });
      else if (e.k === 'turbo') o.speed.push({ x: e.x, y: e.y, r: 22, f: 1500 });
      else if (e.k === 'gummi') { const P = wall(e, 30, 4); o.springs.push(...edges(P)); o.blocks.push(P); }
      else if (e.k === 'bombe') o.push.push({ x: e.x, y: e.y, r: 34, s: 5200 });
    }
    return o;
  }
  // Portal-Ausgang: zufälliger, aber für alle gleicher Punkt auf der Bahn (nicht direkt am Loch)
  function portalExit(h, seed) { const R = rnd(seed); const bb = bbox(h.poly); for (let k = 0; k < 400; k++) { const x = bb.x0 + R() * (bb.x1 - bb.x0), y = bb.y0 + R() * (bb.y1 - bb.y0); if (inPoly(h.poly, x, y) && !h.blocks.some(b => inPoly(b, x, y)) && Math.hypot(x - h.cup[0], y - h.cup[1]) > 80 && (!h.h3d || Number.isFinite(groundOf(h)(x, y)))) return [Math.round(x), Math.round(y)]; } return h.start.slice(); }
  const bbox = P => ({ x0: Math.min(...P.map(p => p[0])), x1: Math.max(...P.map(p => p[0])), y0: Math.min(...P.map(p => p[1])), y1: Math.max(...P.map(p => p[1])) });

  // ---------- Große Bahnen: breit, lang, mehrere Wege, Höhen, Sprünge und Röhren ----------
  // Jede Bahn entsteht aus einer von 8 Grundformen (gespiegelt/verschoben) plus gebietstypischen Hindernissen.
  const BW = 560, BH = 900;
  const ARCH = [
    // 0 Zwei Wege: links sicher mit Hindernissen, rechts Sprung über einen Abgrund; oben Plateau mit dem Loch
    R => { const ix = 200 + Math.round(R() * 30); return { poly: [[0, 40], [40, 0], [BW - 40, 0], [BW, 40], [BW, BH - 40], [BW - 40, BH], [40, BH], [0, BH - 40]], blocks: [rect(ix, 300, 150, 400)], start: [100 + R() * 40, 850], cup: [BW / 2 + (R() - 0.5) * 160, 90],
      gaps: [[ix + 150, 430, BW - ix - 150, 90]], ramps: [{ z: [ix + 150, 520, BW - ix - 150, 70], ax: 'y', h0: 20, h1: 0 }, { z: [ix - 20, 190, 190, 80], ax: 'y', h0: 12, h1: 0 }], plats: [{ p: rect(0, 0, BW, 190), z: 12 }], free: [[20, 320, ix - 40, 360], [20, 720, BW - 40, 110]] }; },
    // 1 Drei Bahnen: Mitte Röhre mit drei Ausgängen, links Wasser, rechts Hang
    R => ({ poly: rect(0, 0, BW, BH), blocks: [rect(150, 260, 60, 420), rect(350, 260, 60, 420)], start: [BW / 2, 860], cup: [BW / 2 + (R() - 0.5) * 300, 80],
      tubes: [{ a: [280, 560], outs: [[110, 200, -1.9], [280, 150, -1.57], [450, 200, -1.2]], step: 230 }], slopes: [{ z: [410, 300, 150, 300], ax: -120, ay: 0 }], free: [[10, 300, 130, 360], [420, 320, 130, 300], [30, 720, BW - 60, 120], [30, 40, BW - 60, 180]] }),
    // 2 Terrassen: Start oben, drei Stufen hinunter – von jeder Kante darf man runterspringen
    R => ({ poly: rect(0, 0, BW, BH), start: [BW / 2, 860], cup: [80 + R() * 400, 90], plats: [{ p: rect(0, 600, BW, 300), z: 26 }, { p: rect(0, 300, BW, 300), z: 13 }],
      blocks: [rect(120 + R() * 60, 640, 90, 20), rect(320 + R() * 60, 700, 90, 20), rect(60 + R() * 80, 380, 120, 20), rect(300 + R() * 80, 450, 120, 20)], free: [[30, 620, BW - 60, 160], [30, 320, BW - 60, 240], [30, 40, BW - 60, 220]] }),
    // 3 Insel: Loch auf einer Insel im Abgrund – zwei Rampenbrücken oder der direkte Sprung
    R => ({ poly: rect(0, 0, BW, BH), start: [BW / 2, 860], cup: [BW / 2, 200], gaps: [[60, 70, 440, 330]], plats: [{ p: rect(190, 120, 180, 170), z: 10 }],
      ramps: [{ z: [60, 170, 130, 60], ax: 'x', h0: 0, h1: 10 }, { z: [370, 170, 130, 60], ax: 'x', h0: 10, h1: 0 }, { z: [190, 470, 180, 80], ax: 'y', h0: 22, h1: 0 }], free: [[30, 560, BW - 60, 240], [10, 410, 60, 150], [490, 410, 60, 150]] }),
    // 4 Kreisel: großer Platz, Mittelinsel, zwei Röhren von unten, Loch hinten
    R => ({ poly: [[60, 0], [BW - 60, 0], [BW, 60], [BW, BH - 60], [BW - 60, BH], [60, BH], [0, BH - 60], [0, 60]], blocks: [rect(190, 330, 180, 240)], start: [BW / 2, 860], cup: [BW / 2 + (R() - 0.5) * 240, 80],
      tubes: [{ a: [70, 760], outs: [[90, 260, -1.2], [200, 150, -0.9]], step: 300 }, { a: [490, 760], outs: [[470, 260, -1.9], [360, 150, -2.2]], step: 300 }], free: [[30, 600, BW - 60, 120], [20, 300, 150, 300], [390, 300, 150, 300], [40, 40, BW - 80, 220]] }),
    // 5 Schlange mit Röhren-Abkürzung
    R => ({ poly: rect(0, 0, BW, BH), blocks: [rect(0, 600, 400, 50), rect(160, 330, 400, 50)], start: [80, 860], cup: [470, 90], tubes: [{ a: [490, 780], outs: [[90, 470, -0.3], [250, 470, -0.2], [90, 260, -0.6]], step: 260 }], free: [[30, 680, BW - 60, 150], [30, 420, BW - 60, 150], [30, 40, BW - 60, 260]] }),
    // 6 Großer Sprung: zwei Kicker, Abgrund quer, sichere Brücke ganz außen
    R => { const side = R() < 0.5; return { poly: rect(0, 0, BW, BH), start: [BW / 2, 860], cup: [BW / 2 + (R() - 0.5) * 200, 90], gaps: [[0, 350, BW, 140]], plats: [{ p: rect(side ? 10 : BW - 60, 350, 50, 140), z: 0 }],
      ramps: [{ z: [120, 490, 120, 70], ax: 'y', h0: 24, h1: 0 }, { z: [320, 490, 120, 70], ax: 'y', h0: 18, h1: 0 }], free: [[30, 600, BW - 60, 200], [30, 40, BW - 60, 280]] }; },
    // 7 Doppel-Plateau: zwei erhöhte Wege mit Rampen, unten Mittelweg mit Hindernissen
    R => ({ poly: rect(0, 0, BW, BH), start: [BW / 2, 860], cup: [BW / 2, 90], plats: [{ p: rect(0, 200, 160, 480), z: 16 }, { p: rect(400, 200, 160, 480), z: 16 }],
      ramps: [{ z: [0, 680, 160, 80], ax: 'y', h0: 16, h1: 0 }, { z: [400, 680, 160, 80], ax: 'y', h0: 16, h1: 0 }, { z: [0, 120, 160, 80], ax: 'y', h0: 0, h1: 16 }, { z: [400, 120, 160, 80], ax: 'y', h0: 0, h1: 16 }], free: [[170, 220, 220, 440], [30, 760, BW - 60, 80], [30, 30, BW - 60, 80]] }),
  ];
  function makeBig(area, idx, seed) {
    const A = AREAS[area], R = rnd(seed * 7331 + idx * 17 + area.length * 3), ai = (seed + idx * 5 + Object.keys(AREAS).indexOf(area)) % ARCH.length;
    const b = ARCH[ai](R), mir = R() < 0.5, M = mir ? (x => BW - x) : (x => x);
    const mp = P => P.map(q => [Math.round(M(q[0])), Math.round(q[1])]), mz = z => { const x0 = M(z[0]), x1 = M(z[0] + z[2]); return [Math.round(Math.min(x0, x1)), z[1], z[2], z[3]]; };
    const h = { name: A.names[idx], area, big: 1, h3d: 1, fr: A.fr, vmax: 900, poly: mp(b.poly), start: [Math.round(M(b.start[0])), Math.round(b.start[1])], cup: [Math.round(M(b.cup[0])), Math.round(b.cup[1])],
      blocks: (b.blocks || []).map(mp), sand: [], water: [], ice: [], bump: [], mills: [], movers: [], tele: [], slopes: (b.slopes || []).map(sl => ({ z: mz(sl.z), ax: mir ? -sl.ax : sl.ax, ay: sl.ay })),
      gaps: (b.gaps || []).map(mz), plats: (b.plats || []).map(pl => ({ p: mp(pl.p), z: pl.z })), ramps: (b.ramps || []).map(rp => { const z = mz(rp.z); return rp.ax === 'x' && mir ? { z, ax: 'x', h0: rp.h1, h1: rp.h0 } : { z, ax: rp.ax, h0: rp.h0, h1: rp.h1 }; }),
      tubes: (b.tubes || []).map(tb => ({ a: [Math.round(M(tb.a[0])), tb.a[1]], outs: tb.outs.map(o => [Math.round(M(o[0])), o[1], mir ? Math.PI - o[2] : o[2]]), step: tb.step })) };
    // gebietstypische Hindernisse in die freien Bereiche
    const G = groundOf(h), free = (b.free || []).map(mz), weights = Object.entries(A.f), tot = weights.reduce((a, x) => a + x[1], 0);
    const okAt = (x, y, r) => inPoly(h.poly, x, y) && !h.blocks.some(B => inPoly(B, x, y) || edges(B).some(e => segDist(x, y, e) < r + 8)) && Number.isFinite(G(x, y)) && Math.hypot(x - h.start[0], y - h.start[1]) > r + 40 && Math.hypot(x - h.cup[0], y - h.cup[1]) > r + 45 && !h.tubes.some(t => Math.hypot(x - t.a[0], y - t.a[1]) < r + 30 || t.outs.some(o => Math.hypot(x - o[0], y - o[1]) < r + 30)) && !(h.ramps || []).some(rp => inZone([rp.z[0] - r, rp.z[1] - r, rp.z[2] + 2 * r, rp.z[3] + 2 * r], x, y)) && !h.gaps.some(g => inZone([g[0] - r - 6, g[1] - r - 6, g[2] + 2 * r + 12, g[3] + 2 * r + 12], x, y));
    const nF = 5 + Math.round(idx / 17 * 5 + R() * 2); let millDone = 0;
    for (let k = 0, tries = 0; k < nF && tries < 200; tries++) {
      if (!free.length) break; const Z = free[Math.floor(R() * free.length)], x = Z[0] + R() * Z[2], y = Z[1] + R() * Z[3];
      let r = R() * tot, type = weights[0][0]; for (const [t, wt] of weights) { r -= wt; if (r <= 0) { type = t; break; } }
      const rad = { sand: 30, water: 28, bump: 18, block: 26, mill: 46, mover: 40, slope: 50, ice: 50, tele: 20 }[type] || 24; if (!okAt(x, y, rad)) continue;
      const X = Math.round(x), Y = Math.round(y);
      if (type === 'sand') h.sand.push([X, Y, 20 + Math.round(R() * 14)]);
      else if (type === 'water') h.water.push([X, Y, 18 + Math.round(R() * 10)]);
      else if (type === 'bump') { h.bump.push([X, Y, 12 + Math.round(R() * 5)]); if (R() < 0.5 && okAt(X + 34, Y + 10, 18)) h.bump.push([X + 34, Y + 10, 12]); }
      else if (type === 'block') { const s2 = 14 + R() * 10; h.blocks.push([[X, Y - s2], [X + s2, Y], [X, Y + s2], [X - s2, Y]].map(q => q.map(Math.round))); }
      else if (type === 'mill' && millDone < 2) { millDone++; h.mills.push({ x: X, y: Y, len: 34 + Math.round(R() * 10), n: 3 + Math.floor(R() * 2), w: (R() < 0.5 ? -1 : 1) * (1.3 + R()) }); }
      else if (type === 'mover') { const hor = R() < 0.5; h.movers.push({ r: hor ? [X - 20, Y - 7, 40, 14] : [X - 7, Y - 20, 14, 40], dx: hor ? 45 : 0, dy: hor ? 0 : 45, per: 2.2 + R() * 1.6 }); }
      else if (type === 'slope') { const a = R() * 6.28, f = 60 + R() * 60; h.slopes.push({ z: [X - 45, Y - 45, 90, 90], ax: Math.round(Math.cos(a) * f), ay: Math.round(Math.sin(a) * f) }); }
      else if (type === 'ice') h.ice.push([X - 50, Y - 40, 100, 80]);
      else if (type === 'tele') { if (h.tele.length) continue; const ex = portalExit(h, seed * 13 + idx); h.tele.push({ a: [X, Y], b: ex }); }
      else continue;
      k++;
    }
    return h;
  }
  function segDist(x, y, e) { const dx = e[2] - e[0], dy = e[3] - e[1], L = dx * dx + dy * dy; let u = L ? ((x - e[0]) * dx + (y - e[1]) * dy) / L : 0; u = Math.max(0, Math.min(1, u)); return Math.hypot(x - e[0] - dx * u, y - e[1] - dy * u); }
  // pro Gebiet 18 × [Samen, Par] für die großen Bahnen – offline geprüft (lösbar), Par = beste Lösung + 2
  const SEEDS_BIG = {"garten":[[11,6],[12,4],[24,4],[14,5],[15,5],[16,4],[28,4],[18,4],[19,5],[20,4],[21,4],[22,4],[23,5],[35,4],[36,4],[26,5],[27,5],[28,4]],"pirat":[[11,4],[12,4],[13,4],[14,4],[15,4],[16,4],[17,4],[18,4],[19,4],[20,4],[21,5],[22,4],[23,4],[24,4],[25,4],[26,4],[38,4],[28,4]],"wueste":[[11,4],[12,5],[13,4],[36,4],[15,4],[16,5],[28,4],[29,4],[19,4],[20,5],[21,4],[33,4],[23,5],[24,6],[36,4],[37,4],[27,5],[28,5]],"eis":[[11,4],[45,4],[13,4],[25,5],[15,4],[38,4],[17,4],[18,4],[19,4],[42,4],[32,4],[22,5],[23,4],[24,4],[36,4],[26,4],[27,4],[28,4]],"all":[[22,4],[12,4],[13,5],[25,4],[26,4],[16,4],[17,5],[29,4],[30,4],[20,4],[21,5],[33,4],[34,4],[24,5],[25,5],[26,4],[38,4],[28,4]],"vulkan":[[11,4],[12,4],[13,4],[14,4],[15,5],[16,4],[17,4],[18,4],[19,5],[20,4],[21,4],[22,4],[34,5],[24,4],[25,4],[26,4],[27,4],[28,4]]};
  function course(area) {
    if (typeof area === 'string' && area.endsWith(':g')) { const k = area.slice(0, -2), A = AREAS[k] && !AREAS[k].test ? AREAS[k] : AREAS.garten, key = AREAS[k] && !AREAS[k].test ? k : 'garten';
      if (!A._big) A._big = A.names.map((_, i) => { const sd = SEEDS_BIG[key] && SEEDS_BIG[key][i] ? SEEDS_BIG[key][i] : [i + 1, 4]; const h = makeBig(key, i, sd[0]); h.par = sd[1]; return h; }); return A._big; }
    if (area === 'hoch') { const A = AREAS.hoch; if (!A._holes) A._holes = HOCH.map(x => { const h = { area: 'hoch', fr: 1, h3d: 1, blocks: [], sand: [], water: [], slopes: [], bump: [], mills: [], movers: [], tele: [], ice: [], ramps: [], plats: [], gaps: [], ...x }; return h; }); return A._holes; }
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
    const VM = h.vmax || VMAX, S = { x: x0, y: y0, vx: Math.cos(ang) * pow * VM, vy: Math.sin(ang) * pow * VM, hits: 0 };
    const r1 = v => Math.round(v * 10) / 10, p = [r1(x0), r1(y0)], j = [];
    const D3 = !!h.h3d, G = D3 ? groundOf(h) : null, GR = 900; let z = D3 ? Math.max(0, G(x0, y0)) : 0, vz = 0, air = false; const pz = D3 ? [r1(z)] : null;
    const grav = h.grav || [], swirl = h.swirl || [], push = h.push || [], speed = h.speed || [], springs = h.springs || [], tubes = h.tubes || [];
    const [cx, cy] = h.cup, segs = staticSegs(h);
    let t = t0, o = 'stop', tpOff = null;
    const N = Math.round(MAXT / DT);
    for (let k = 1; k <= N; k++) {
      t += DT;
      let ax = 0, ay = 0;
      if (!air) for (const s of h.slopes) if (inZone(s.z, S.x, S.y)) { ax += s.ax; ay += s.ay; }
      for (const g of grav) { const dx = g.x - S.x, dy = g.y - S.y, d = Math.hypot(dx, dy); if (d < g.r && d > 0.5) { const f = g.s * (1 - d / g.r) + 200; ax += dx / d * f; ay += dy / d * f; } }
      for (const g of push) { const dx = S.x - g.x, dy = S.y - g.y, d = Math.hypot(dx, dy); if (d < g.r && d > 0.5) { const f = g.s * (1 - d / g.r); ax += dx / d * f; ay += dy / d * f; } }
      for (const g of speed) { const d = Math.hypot(S.x - g.x, S.y - g.y), v = Math.hypot(S.vx, S.vy); if (d < g.r && v > 5) { ax += S.vx / v * g.f; ay += S.vy / v * g.f; } }
      for (const g of swirl) { const dx = S.x - g.x, dy = S.y - g.y, d = Math.hypot(dx, dy); if (d < g.r && d > 0.5) { const f = g.s * (1 - d / g.r); ax += (-dy / d) * f + dx / d * f * 0.25; ay += (dx / d) * f + dy / d * f * 0.25; } }
      if (D3 && !air) { const e = 2, gx = (G(S.x + e, S.y) - G(S.x - e, S.y)) / (2 * e), gy = (G(S.x, S.y + e) - G(S.x, S.y - e)) / (2 * e); if (Number.isFinite(gx)) ax -= GR * gx * 0.85; if (Number.isFinite(gy)) ay -= GR * gy * 0.85; }
      const slopeA = Math.hypot(ax, ay);
      let sp = Math.hypot(S.vx, S.vy);
      const dc = Math.hypot(S.x - cx, S.y - cy);
      if (dc < CUP * 1.6 && dc > 0.01 && sp < 260) { ax += (cx - S.x) / dc * 650; ay += (cy - S.y) / dc * 650; } // Loch zieht leicht
      S.vx += ax * DT; S.vy += ay * DT;
      sp = Math.hypot(S.vx, S.vy);
      const sand = h.sand.some(z => inZone(z, S.x, S.y));
      const ice = h.ice.length && h.ice.some(z => inZone(z, S.x, S.y));
      const dec = sand ? 760 + 2.6 * sp : (120 + 0.55 * sp) * (h.fr || 1) * (ice ? 0.3 : 1);
      if (sp > 0 && !air) { const ns = Math.max(0, sp - dec * DT); S.vx *= ns / sp; S.vy *= ns / sp; sp = ns; }
      const ox = S.x, oy = S.y;
      S.x += S.vx * DT; S.y += S.vy * DT;
      if (D3) { // Höhen: Stufe hoch = Wand, Kante runter = Sprung, in der Luft fällt der Ball
        const ng = G(S.x, S.y);
        if (ng > z + 4) { // gegen eine höhere Kante gerollt/geflogen
          if (G(S.x, oy) > z + 4) S.vx = -S.vx * 0.55; if (G(ox, S.y) > z + 4) S.vy = -S.vy * 0.55; S.x = ox; S.y = oy;
        } else if (!air) {
          if (ng < z - 1.6 || ng === -Infinity) { air = true; } else { vz = (ng - z) / DT; z = ng; }
        }
        if (air) { vz -= GR * DT; z += vz * DT; const gg = G(S.x, S.y);
          if (z <= gg) { z = gg; if (vz < -170) { vz = -vz * 0.32; S.vx *= 0.88; S.vy *= 0.88; } else { vz = 0; air = false; S.vx *= 0.92; S.vy *= 0.92; } }
          if (z < -40) { o = 'water'; break; } }
      }
      // Wände
      for (const s of segs) hit(S, s[0], s[1], s[2], s[3], BR, 0, 0, 0.78);
      for (const s of springs) if (hit(S, s[0], s[1], s[2], s[3], BR + 0.5, 0, 0, 1.25)) { const v = Math.hypot(S.vx, S.vy); if (v > 900) { S.vx *= 900 / v; S.vy *= 900 / v; } }
      const low = !D3 || z < 14; // Hindernisse am Boden erwischen nur Bälle, die nicht drüberfliegen
      if (low) for (const m of h.mills) {
        const a = millAng(m, t);
        for (let b = 0; b < m.n; b++) {
          const ba = a + b * 2 * Math.PI / m.n, tx = m.x + Math.cos(ba) * m.len, ty = m.y + Math.sin(ba) * m.len;
          // Geschwindigkeit des Flügels am Ball: w × r
          const rx = S.x - m.x, ry = S.y - m.y;
          hit(S, m.x, m.y, tx, ty, BR + 3, -m.w * ry, m.w * rx, 0.6);
        }
        hit(S, m.x, m.y, m.x, m.y, BR + 7, 0, 0, 0.6);
      }
      if (low) for (const m of h.movers) {
        const [ox, oy, vx, vy] = moverAt(m, t);
        for (const e of edges(rect(m.r[0] + ox, m.r[1] + oy, m.r[2], m.r[3]))) hit(S, e[0], e[1], e[2], e[3], BR, vx, vy, 0.7);
      }
      for (const b of h.bump) { if (D3 && Math.abs(z - Math.max(0, G(b[0], b[1]))) > 12) continue;
        const dx = S.x - b[0], dy = S.y - b[1], d = Math.hypot(dx, dy), rr = BR + b[2];
        if (d < rr && d > 0) { const nx = dx / d, ny = dy / d; S.x = b[0] + nx * rr; S.y = b[1] + ny * rr; const vn = S.vx * nx + S.vy * ny; if (vn < 0) { S.vx -= 2.15 * vn * nx; S.vy -= 2.15 * vn * ny; const v = Math.hypot(S.vx, S.vy); if (v > 820) { S.vx *= 820 / v; S.vy *= 820 / v; } } }
      }
      // Teleporter
      if (tpOff && Math.hypot(S.x - tpOff[0], S.y - tpOff[1]) > 22) tpOff = null;
      if (!tpOff && !air) for (const tb of tubes) if (Math.hypot(S.x - tb.a[0], S.y - tb.a[1]) < 14) { // Röhre: je nach Tempo kommt der Ball an einem anderen Ausgang raus
        const v = Math.hypot(S.vx, S.vy), n = tb.outs.length, ix = Math.min(n - 1, Math.floor(v / (tb.step || 220))), out = tb.outs[ix], sp2 = Math.max(160, v * 0.85);
        S.x = out[0]; S.y = out[1]; S.vx = Math.cos(out[2]) * sp2; S.vy = Math.sin(out[2]) * sp2; if (D3) z = Math.max(0, G(S.x, S.y)); tpOff = out; p.push(r1(S.x), r1(S.y)); if (pz) pz.push(r1(z)); j.push(p.length / 2 - 1); break; }
      if (!tpOff) for (const tp of h.tele) if (Math.hypot(S.x - tp.a[0], S.y - tp.a[1]) < 12) { S.x = tp.b[0]; S.y = tp.b[1]; tpOff = tp.b; p.push(r1(S.x), r1(S.y)); if (pz) pz.push(r1(z)); j.push(p.length / 2 - 1); break; }
      sp = Math.hypot(S.vx, S.vy);
      if (!air && h.water.some(zz => inZone(zz, S.x, S.y)) && !(h.bridge && inZone(h.bridge, S.x, S.y))) { o = 'water'; break; }
      if (!air && grav.some(g => g.pen && Math.hypot(S.x - g.x, S.y - g.y) < 9)) { o = 'water'; break; }
      if (D3 && !air && G(S.x, S.y) === -Infinity) { air = true; }
      const dc2 = Math.hypot(S.x - cx, S.y - cy);
      if (dc2 < CUP * 0.7 && sp < 330 && !air) { o = 'in'; S.x = cx; S.y = cy; break; }
      if (!inPoly(h.poly, S.x, S.y)) { o = 'out'; break; }
      if (!air && sp < 4 && (slopeA < 110 || k > N - 2)) { if (dc2 < CUP * 1.2) { o = 'in'; S.x = cx; S.y = cy; } break; }
      if (k % REC === 0) { p.push(r1(S.x), r1(S.y)); if (pz) pz.push(r1(z)); }
    }
    p.push(r1(S.x), r1(S.y)); if (pz) pz.push(r1(z));
    return { p, j, o, x: S.x, y: S.y, d: (p.length / 2 - 1) / FPS, ...(pz ? { z: pz } : {}) };
  }
  function label(s, par) {
    if (s === 1) return 'Ass!';
    return { '-3': 'Albatros', '-2': 'Eagle', '-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Doppel-Bogey', 3: 'Triple-Bogey' }[s - par] || (s - par > 0 ? '+' + (s - par) : String(s - par));
  }
  const API = { W, H, BR, CUP, FPS, VMAX, MAXS, HOLES, AREAS, SEEDS, SEEDS_BIG, TPL, ITEMS, makeBig, withExtras, portalExit, bbox, groundOf, course, makeHole, inZone, inPoly, millAng, moverAt, simulate, label };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.MinigolfBahnen = API;
})(typeof window !== 'undefined' ? window : this);
