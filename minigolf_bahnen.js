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
  for (const h of HOLES) for (const k of ['blocks', 'sand', 'water', 'slopes', 'bump', 'mills', 'movers', 'tele']) h[k] = h[k] || [];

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
      const dec = sand ? 760 + 2.6 * sp : 120 + 0.55 * sp;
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
      if (sp < 4 && slopeA < 110) { if (dc2 < CUP * 1.2) { o = 'in'; S.x = cx; S.y = cy; } break; }
      if (k % REC === 0) p.push(r1(S.x), r1(S.y));
    }
    p.push(r1(S.x), r1(S.y));
    return { p, j, o, x: S.x, y: S.y, d: (p.length / 2 - 1) / FPS };
  }
  function label(s, par) {
    if (s === 1) return 'Ass!';
    return { '-3': 'Albatros', '-2': 'Eagle', '-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Doppel-Bogey', 3: 'Triple-Bogey' }[s - par] || (s - par > 0 ? '+' + (s - par) : String(s - par));
  }
  const API = { W, H, BR, CUP, FPS, VMAX, MAXS, HOLES, inZone, inPoly, millAng, moverAt, simulate, label };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.MinigolfBahnen = API;
})(typeof window !== 'undefined' ? window : this);
