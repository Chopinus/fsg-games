// Nordfeste – Wikingerdorf bauen und Festungen im Nordmeer angreifen (3D mit Three.js, alle Modelle selbst gebaut).
// Läuft im Browser; der Spielstand liegt auf dem Gerät und bei angemeldeten Spielern zusätzlich im Konto (nf_load / nf_save).
(() => {
  const q = s => document.querySelector(s);
  const konto = () => { try { const k = JSON.parse(localStorage.getItem('fsg.konto') || 'null'); return k && k.name && k.token ? k : null; } catch { return null; } };
  const say = m => (typeof toast === 'function' ? toast(m) : console.log(m));
  async function call(a, body) { const k = konto(); try { const r = await fetch('/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...(k ? { name: k.name, token: k.token } : {}), ...(body || {}) }) }); return await r.json(); } catch { return { error: 'Keine Verbindung zum Server.' }; } }

  const N = 24, LO = 3, HI = 21; // Feldgröße, Baubereich [LO, HI)
  const MAXLV = 5, TIMES = [5, 30, 120, 480, 1200], BUILDERS = 2;

  // ---------- Gebäude ----------
  // count = erlaubte Anzahl je Kern-Stufe 1..5
  const B = {
    kern:     { n: 'Jarlshalle', s: 3, col: '#a8402e', h: 46, hp: 1400, cost: [0, 800, 2500, 7000, 16000], res: 'c', count: [1, 1, 1, 1, 1], d: 'Das Herz deiner Feste. Höhere Stufen schalten mehr Gebäude frei.' },
    mine:     { n: 'Goldmine', s: 2, col: '#ffcc33', h: 22, hp: 420, cost: [150, 400, 1200, 3000, 7000], res: 'e', count: [2, 3, 4, 4, 5], d: 'Fördert Gold.' },
    reaktor:  { n: 'Metbrauerei', s: 2, col: '#c9a24a', h: 26, hp: 420, cost: [150, 400, 1200, 3000, 7000], res: 'c', count: [2, 3, 4, 4, 5], d: 'Braut Met, damit heuerst du Krieger an.' },
    speicher: { n: 'Schatzkammer', s: 2, col: '#ffcc33', h: 24, hp: 700, cost: [300, 900, 2200, 5000, 10000], res: 'c', count: [1, 2, 2, 3, 4], d: 'Vergrößert dein Lager für Gold und Met.' },
    fabrik:   { n: 'Kriegerhalle', s: 3, col: '#8a5a33', h: 30, hp: 650, cost: [200, 700, 2000, 5000, 11000], res: 'e', count: [1, 1, 1, 1, 1], d: 'Jede Stufe schaltet eine neue Einheit frei.' },
    hangar:   { n: 'Heerlager', s: 3, col: '#e9ddc4', h: 14, hp: 500, cost: [200, 800, 2200, 5500, 12000], res: 'c', count: [1, 1, 2, 2, 3], d: 'Mehr Platz für dein Heer.' },
    laser:    { n: 'Bogenturm', s: 2, col: '#c09060', h: 34, hp: 520, cost: [250, 700, 1800, 4500, 10000], res: 'c', count: [1, 2, 3, 3, 4], d: 'Schnelle Pfeile gegen Boden und Luft.', def: { r: 6, dmg: 16, rate: 0.6, air: 1, ground: 1 } },
    moerser:  { n: 'Katapult', s: 2, col: '#8a5a33', h: 20, hp: 560, cost: [600, 1500, 3500, 7500, 14000], res: 'c', count: [0, 1, 1, 2, 3], d: 'Wirft Felsen mit Flächenschaden, nur gegen Bodentruppen.', def: { r: 8, min: 2.5, dmg: 34, rate: 3, splash: 1.5, ground: 1 } },
    flak:     { n: 'Drachenharpune', s: 2, col: '#8d949c', h: 28, hp: 500, cost: [700, 1800, 4000, 8000, 15000], res: 'c', count: [0, 0, 1, 2, 2], d: 'Starke Harpunen, nur gegen fliegende Gegner.', def: { r: 7, dmg: 55, rate: 1.1, air: 1 } },
    tesla:    { n: 'Runenstein', s: 2, col: '#9ff6ff', h: 38, hp: 600, cost: [1500, 3000, 6000, 10000, 17000], res: 'c', count: [0, 0, 1, 1, 2], d: 'Kurze Reichweite, sein Blitz springt auf 3 Gegner.', def: { r: 4, dmg: 30, rate: 1.2, chain: 3, air: 1, ground: 1 } },
    wall:     { n: 'Palisade', s: 1, col: '#8a5a33', h: 14, hp: 600, cost: [30, 100, 300, 800, 2000], res: 'c', count: [20, 40, 60, 80, 100], d: 'Hält Bodentruppen auf.' },
  };
  // ---------- Truppen ----------
  const U = {
    sprinter: { n: 'Berserker', col: '#c0392b', space: 1, cost: 25, hp: 90, dmg: 14, rate: 0.7, r: 0.5, sp: 2.4, lv: 1, d: 'Flink und billig. Nahkampf mit der Axt.' },
    schuetze: { n: 'Bogenschützin', col: '#e8d9a0', space: 1, cost: 45, hp: 60, dmg: 13, rate: 0.9, r: 3.5, sp: 1.8, lv: 1, d: 'Schießt über Palisaden.' },
    titan:    { n: 'Steintroll', col: '#8fa896', space: 5, cost: 260, hp: 750, dmg: 34, rate: 1.4, r: 0.6, sp: 1.1, lv: 2, pref: 'def', d: 'Hält viel aus. Geht zuerst auf Türme.' },
    bomber:   { n: 'Fass-Gnom', col: '#ff8a2a', space: 2, cost: 110, hp: 80, dmg: 70, rate: 1, r: 0.5, sp: 2.6, lv: 3, pref: 'wall', boom: 1.6, wallx: 20, d: 'Sprengt Löcher in Palisaden.' },
    drohne:   { n: 'Seedrache', col: '#2fc7b8', space: 3, cost: 180, hp: 150, dmg: 30, rate: 0.9, r: 2.5, sp: 1.9, lv: 4, air: 1, d: 'Fliegt über alles hinweg.' },
    koloss:   { n: 'Landkrake', col: '#b050c0', space: 10, cost: 650, hp: 1700, dmg: 110, rate: 1.6, r: 2.2, sp: 0.9, lv: 5, splash: 1.2, d: 'Riesiges Seeungeheuer, spuckt Tinte auf mehrere Ziele.' },
  };
  const lvMul = l => 1 + 0.3 * (l - 1);

  // ---------- Spielstand ----------
  const fresh = () => ({ v: 1, t: 0, c: 1200, e: 800, army: { sprinter: 12, schuetze: 6 }, stars: {}, nid: 10,
    b: [[1, 'kern', 11, 11], [2, 'mine', 8, 11], [3, 'reaktor', 15, 11], [4, 'fabrik', 11, 15], [5, 'hangar', 11, 6], [6, 'laser', 15, 8]].map(([id, k, x, y]) => ({ id, k, x, y, l: 1, up: 0, buf: 0 })),
    seen: Date.now() });
  const key = () => 'fsg.nf.' + ((konto() || {}).name || 'gast').toLowerCase();
  let S = fresh(), cloudReady = false, saveT = 0;
  function valid(s) { return s && s.v === 1 && Array.isArray(s.b) && s.b.some(o => o.k === 'kern') && s.b.every(o => B[o.k]) && s.army && s.stars; }
  function save(now) {
    S.t = S.seen = Date.now(); try { localStorage.setItem(key(), JSON.stringify(S)); } catch {}
    clearTimeout(saveT); if (!konto() || !cloudReady) return;
    const push = () => call('nf_save', { save: S });
    if (now) push(); else saveT = setTimeout(push, 2500);
  }
  async function load() {
    let local = null; try { local = JSON.parse(localStorage.getItem(key()) || 'null'); } catch {}
    S = valid(local) ? local : fresh(); cloudReady = false;
    if (konto()) {
      const r = await call('nf_load', {});
      if (r && r.locked) return false;
      if (r && !r.error) {
        cloudReady = true;
        // Der Cloud-Stand gewinnt, wenn er neuer ist oder dieses Gerät noch nie abgeglichen war
        if (valid(r.save)) { if (!S.synced || r.save.t > S.t) S = r.save; }
        else if (!valid(local)) { try { const g = JSON.parse(localStorage.getItem('fsg.nf.gast') || 'null'); if (valid(g)) S = g; } catch {} } // Gast-Fortschritt ins neue Konto mitnehmen
        S.synced = 1;
      }
      else say('Cloud-Spielstand nicht erreichbar – gespeichert wird nur auf diesem Gerät.');
    }
    const away = Math.max(0, (Date.now() - (S.seen || Date.now())) / 1000); produce(Math.min(away, 8 * 3600)); finishUps();
  }

  const kernLv = () => S.b.find(o => o.k === 'kern').l;
  const count = k => S.b.filter(o => o.k === k).length;
  const cap = () => 4000 + S.b.reduce((a, o) => a + (o.k === 'speicher' && o.l ? 5000 * o.l : 0), 0) + (kernLv() - 1) * 2500;
  const armyCap = () => S.b.reduce((a, o) => a + (o.k === 'hangar' && o.l ? 20 + 8 * (o.l - 1) : 0), 0);
  const armyUsed = () => Object.entries(S.army).reduce((a, [k, n]) => a + (U[k] ? U[k].space * n : 0), 0);
  const factoryLv = () => (S.b.find(o => o.k === 'fabrik') || { l: 0 }).l;
  const busy = () => S.b.filter(o => o.up).length;
  const rate = o => 2 * o.l, bufMax = o => 900 * o.l;
  function produce(dt) { for (const o of S.b) if ((o.k === 'mine' || o.k === 'reaktor') && o.l && !o.up) o.buf = Math.min(bufMax(o), (o.buf || 0) + rate(o) * dt); }
  function finishUps() { let n = 0; for (const o of S.b) if (o.up && Date.now() >= o.up) { o.up = 0; o.l++; n++; } return n; }
  function collect(o) {
    const r = o.k === 'mine' ? 'c' : 'e', room = Math.max(0, cap() - S[r]), n = Math.floor(Math.min(o.buf || 0, room));
    if (n < 1) return 0; o.buf -= n; S[r] += n; floats.push({ x: o.x + 1, y: o.y + 1, h: 1.8, t: '+' + n, c: r === 'c' ? '#ffd23f' : '#ffb060', l: 1.2 }); return n;
  }

  // ---------- KI-Festungen ----------
  const NAMES = ['Möwenklippe', 'Treibholzbucht', 'Krabbenriff', 'Nebelfjord', 'Wolfshöhe', 'Frosthafen', 'Trollschanze', 'Sturmklippe', 'Runenfels', 'Drachenhort', 'Knochenriff', 'Thron der Tiefe'];
  function enemy(n) { // n = 0..11, immer gleich aufgebaut
    let seed = 7919 * (n + 3); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const L = [], used = new Set(), lv = Math.min(5, 1 + Math.floor((n + 1) / 3));
    const free = (x, y, s) => { if (x < LO || y < LO || x + s > HI || y + s > HI) return false; for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) if (used.has((x + i) + ',' + (y + j))) return false; return true; };
    const put = (k, x, y, l) => { const s = B[k].s; if (!free(x, y, s)) return false; for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) used.add((x + i) + ',' + (y + j)); L.push({ id: L.length + 1, k, x, y, l }); return true; };
    put('kern', 11, 11, lv);
    const wallR = n < 2 ? 0 : n < 6 ? 3 : 5;
    if (wallR) { const a = 12 - wallR, b = 12 + wallR; for (let i = a; i <= b; i++) for (const [x, y] of [[i, a], [i, b], [a, i], [b, i]]) put('wall', x, y, lv); }
    const scatter = (k, num, near, far) => { for (let i = 0, t = 0; i < num && t < 600; t++) { const s = B[k].s, a = rnd() * 6.283, d = near + rnd() * (far - near) + t / 200; if (put(k, Math.round(12 + Math.cos(a) * d - s / 2), Math.round(12 + Math.sin(a) * d - s / 2), lv)) i++; } };
    scatter('laser', 1 + Math.floor(n / 3), 2.5, 5);
    if (n >= 2) scatter('moerser', 1 + (n >= 7), 2.5, 5);
    if (n >= 5) scatter('tesla', 1 + (n >= 10), 2, 4);
    if (n >= 6) scatter('flak', 1 + (n >= 9), 3, 6);
    scatter('speicher', 1 + (n >= 4), 3, 7);
    scatter('mine', 2 + (n >= 6), 5, 9); scatter('reaktor', 2 + (n >= 6), 5, 9);
    return L;
  }
  const loot = n => Math.round(600 * Math.pow(1.34, n) / 10) * 10;

  // ---------- Kampf (ohne Grafik, damit testbar) ----------
  function newBattle(n, army) {
    const bs = enemy(n).map(o => { const hp = Math.round(B[o.k].hp * lvMul(o.l)); return { ...o, hp, max: hp, cd: 0, ang: 0 }; });
    return { n, bs, units: [], shots: [], fx: [], left: { ...army }, time: 180, started: false, over: false, total: bs.filter(o => o.k !== 'wall').length, down: 0, stars: 0, core: false, grid: null, uid: 0, shake: 0 };
  }
  function gridOf(bt) { if (bt.grid) return bt.grid; const g = new Array(N * N).fill(null); for (const o of bt.bs) if (o.hp > 0) { const s = B[o.k].s; for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) g[(o.y + j) * N + o.x + i] = o; } return (bt.grid = g); }
  const distB = (x, y, o) => { const s = B[o.k].s; return Math.hypot(Math.max(o.x - x, 0, x - o.x - s), Math.max(o.y - y, 0, y - o.y - s)); };
  function canDeploy(bt, x, y) { if (x < 0 || y < 0 || x >= N || y >= N) return false; return !bt.bs.some(o => o.hp > 0 && distB(x, y, o) < 1.2); }
  function deploy(bt, k, x, y) {
    if (bt.over || !(bt.left[k] > 0) || !canDeploy(bt, x, y)) return false;
    bt.left[k]--; bt.started = true; const t = U[k];
    bt.units.push({ id: ++bt.uid, k, x, y, hp: t.hp, max: t.hp, cd: 0, tg: null, path: null, rep: 0, face: 1, walk: Math.random() * 6, hit: 0 });
    for (let i = 0; i < 8; i++) spark(bt, x, y, t.col, 10);
    return true;
  }
  function spark(bt, x, y, c, z) { if (bt.fx.length < 260) bt.fx.push({ x, y, z: z || 10, vx: (Math.random() - 0.5) * 2.4, vy: (Math.random() - 0.5) * 2.4, vz: 30 + Math.random() * 60, l: 0.6, c }); }
  function pickTarget(bt, u) {
    const t = U[u.k]; let list = bt.bs.filter(o => o.hp > 0 && o.k !== 'wall');
    if (t.pref === 'def') { const d = list.filter(o => B[o.k].def); if (d.length) list = d; }
    if (t.pref === 'wall') { const w = bt.bs.filter(o => o.hp > 0 && o.k === 'wall'); if (w.length) list = w; }
    let best = null, bd = 1e9; for (const o of list) { const d = distB(u.x, u.y, o); if (d < bd) { bd = d; best = o; } } return best;
  }
  // A* auf dem Raster: Mauern sind teuer (dann wird durchgebrochen), andere Gebäude gesperrt
  function findPath(bt, u, tg) {
    const g = gridOf(bt), start = Math.floor(u.y) * N + Math.floor(u.x), cost = new Map([[start, 0]]), from = new Map(), open = [[0, start]], r = Math.max(0.5, U[u.k].r);
    while (open.length) {
      let m = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i;
      const [, c] = open[m]; open[m] = open[open.length - 1]; open.pop();
      const cx = c % N, cy = (c / N) | 0;
      if (distB(cx + 0.5, cy + 0.5, tg) <= r + 0.25) { const p = []; for (let i = c; i !== start; i = from.get(i)) p.push(i); return p.reverse(); }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= N || y >= N) continue;
        const i = y * N + x, o = g[i]; if (o && o !== tg && o.k !== 'wall') continue;
        if (dx && dy && (g[cy * N + x] || g[y * N + cx])) continue;
        const nc = cost.get(c) + (dx && dy ? 1.41 : 1) + (o && o.k === 'wall' ? 7 : 0);
        if (!cost.has(i) || nc < cost.get(i)) { cost.set(i, nc); from.set(i, c); open.push([nc + distB(x + 0.5, y + 0.5, tg), i]); }
      }
    }
    return null;
  }
  function damageB(bt, o, d) {
    if (o.hp <= 0) return; o.hp -= d; o.hit = 0.12;
    if (o.hp > 0) return;
    bt.grid = null; const s = B[o.k].s; for (let i = 0; i < (o.k === 'wall' ? 6 : 26); i++) spark(bt, o.x + s / 2, o.y + s / 2, i % 3 ? B[o.k].col : '#ffffff', 14);
    if (o.k === 'wall') return;
    bt.down++; bt.shake = Math.min(1, bt.shake + 0.5); if (o.k === 'kern') bt.core = true;
    bt.stars = (bt.down * 2 >= bt.total) + (bt.core ? 1 : 0) + (bt.down === bt.total ? 1 : 0);
  }
  function stepUnit(bt, u, dt) {
    const t = U[u.k]; u.cd -= dt; u.hit -= dt; u.rep -= dt;
    if (!u.tg || u.tg.hp <= 0) { u.tg = pickTarget(bt, u); u.path = null; }
    let tg = u.tg; if (!tg) return;
    if (u.block && u.block.hp > 0) tg = u.block; else u.block = null;
    const s = B[tg.k].s, tx = tg.x + s / 2, ty = tg.y + s / 2;
    if (distB(u.x, u.y, tg) <= t.r + 0.3) {
      u.dir = Math.atan2(tx - u.x, ty - u.y);
      if (u.cd > 0) return; u.cd = t.rate; u.shoot = 0.15;
      if (t.boom) { for (const o of bt.bs) if (o.hp > 0 && distB(u.x, u.y, o) <= t.boom) damageB(bt, o, t.dmg * (o.k === 'wall' ? t.wallx : 1)); for (let i = 0; i < 24; i++) spark(bt, u.x, u.y, '#ff8a2a', 8); u.hp = 0; return; }
      if (t.r > 1) bt.shots.push({ x: u.x, y: u.y, z: t.air ? 52 : 18, tx, ty, tz: 18, tb: tg, d: t.dmg, c: t.col, p: 0, dur: 0.18, splash: t.splash });
      else { damageB(bt, tg, t.dmg); spark(bt, (u.x + tx) / 2, (u.y + ty) / 2, t.col, 14); }
      return;
    }
    let gx = tx, gy = ty;
    if (!t.air) {
      if (!u.path || u.rep <= 0) { u.path = findPath(bt, u, tg) || []; u.rep = 1.2 + Math.random() * 0.4; }
      while (u.path.length && Math.hypot(u.path[0] % N + 0.5 - u.x, ((u.path[0] / N) | 0) + 0.5 - u.y) < 0.15) u.path.shift();
      if (u.path.length) { const c = u.path[0], o = gridOf(bt)[c]; if (o && o.k === 'wall' && o !== tg) { if (distB(u.x, u.y, o) <= Math.max(0.5, t.r) + 0.3) { u.block = o; return; } } gx = c % N + 0.5; gy = ((c / N) | 0) + 0.5; }
    }
    const d = Math.hypot(gx - u.x, gy - u.y) || 1, m = Math.min(d, t.sp * dt); u.x += (gx - u.x) / d * m; u.y += (gy - u.y) / d * m; u.walk += dt * t.sp * 5; u.dir = Math.atan2(gx - u.x, gy - u.y);
  }
  function stepDef(bt, o, dt) {
    const d = B[o.k].def; if (!d || o.hp <= 0) return; o.cd -= dt;
    const s = B[o.k].s, x = o.x + s / 2, y = o.y + s / 2; let best = null, bd = d.r;
    for (const u of bt.units) { const air = U[u.k].air; if (u.hp <= 0 || (air ? !d.air : !d.ground)) continue; const dist = Math.hypot(u.x - x, u.y - y); if (dist <= bd && dist >= (d.min || 0)) { bd = dist; best = u; } }
    if (!best) return;
    o.ang = Math.atan2(best.x - x, best.y - y);
    if (o.cd > 0) return; o.cd = d.rate;
    const dmg = d.dmg * lvMul(o.l), h = B[o.k].h, z = U[best.k].air ? 52 : 14;
    if (d.splash) bt.shots.push({ x, y, z: h, tx: best.x, ty: best.y, tz: 0, d: dmg, c: B[o.k].col, p: 0, dur: 0.9, arc: 80, splash: d.splash, foe: 1 });
    else if (d.chain) {
      let from = { x, y, z: h + 10 }, hit = [], cur = best;
      for (let i = 0; i < d.chain && cur; i++) { cur.hp -= dmg; cur.hit = 0.12; hit.push(cur); const cz = U[cur.k].air ? 52 : 14; bt.shots.push({ x: from.x, y: from.y, z: from.z, tx: cur.x, ty: cur.y, tz: cz, c: B[o.k].col, p: 0, dur: 0.16, bolt: 1 }); from = { x: cur.x, y: cur.y, z: cz }; cur = bt.units.find(u => u.hp > 0 && !hit.includes(u) && Math.hypot(u.x - from.x, u.y - from.y) < 2); }
    }
    else bt.shots.push({ x, y, z: h, tx: best.x, ty: best.y, tz: z, tu: best, d: dmg, c: B[o.k].col, p: 0, dur: 0.35, foe: 1 });
  }
  function stepBattle(bt, dt) {
    for (const f of bt.fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.vz -= 160 * dt; f.l -= dt; if (f.z < 0) { f.z = 0; f.vz = 0; } }
    bt.fx = bt.fx.filter(f => f.l > 0); bt.shake = Math.max(0, bt.shake - dt * 2);
    for (const s of bt.shots) {
      if (s.tu && s.tu.hp > 0) { s.tx = s.tu.x; s.ty = s.tu.y; }
      s.p += dt / s.dur; if (s.p < 1 || s.beam || s.bolt) continue;
      if (s.foe) { if (s.splash) { for (const u of bt.units) if (!U[u.k].air && Math.hypot(u.x - s.tx, u.y - s.ty) <= s.splash) { u.hp -= s.d; u.hit = 0.12; } for (let i = 0; i < 14; i++) spark(bt, s.tx, s.ty, s.c, 4); } else if (s.tu) { s.tu.hp -= s.d; s.tu.hit = 0.12; spark(bt, s.tx, s.ty, s.c, s.tz); } }
      else { damageB(bt, s.tb, s.d); if (s.splash) for (const o of bt.bs) if (o !== s.tb && o.hp > 0 && distB(s.tx, s.ty, o) <= s.splash) damageB(bt, o, s.d * 0.5); spark(bt, s.tx, s.ty, s.c, 18); }
    }
    bt.shots = bt.shots.filter(s => s.p < 1);
    if (bt.over || !bt.started) return;
    bt.time -= dt;
    for (const o of bt.bs) { o.hit -= dt; stepDef(bt, o, dt); }
    for (const u of bt.units) if (u.hp > 0) stepUnit(bt, u, dt);
    for (const u of bt.units) if (u.hp <= 0) for (let i = 0; i < 10; i++) spark(bt, u.x, u.y, U[u.k].col, U[u.k].air ? 50 : 10);
    bt.units = bt.units.filter(u => u.hp > 0);
    if (bt.down === bt.total || bt.time <= 0 || (!bt.units.length && !bt.shots.some(s => !s.foe) && !Object.values(bt.left).some(v => v > 0))) bt.over = true;
  }

  // ---------- 3D-Grafik (Three.js, alle Modelle selbst gebaut) ----------
  let page, cv, over, ctx, W = 0, H = 0, dpr = 1, raf = 0, last = 0, clock = 0, floats = [];
  const cam = { x: N / 2, y: N / 2, dist: 30, yaw: Math.PI / 4, pitch: 0.82 };
  let sel = null, placing = null, moving = null, battle = null, pickU = 'sprinter', sheet = null, ghost = null;

  let T3 = null, R, scene, camera, sun, sea, seaBase, serpent, MAT, GHOSTMAT, ray, plane, rangeRing, selBox, ghostNode, ghostKey = '', zones, zoneSig = '', parts, pool = [], iconR, sceneBattle = null;
  const nodes = new Map(), unitNodes = new Map(), campNodes = new Map(), shotNodes = new Map(), PROTO = {}, ICONS = {};
  const WX = x => x - N / 2, WZ = y => y - N / 2, ZS = 1 / 28; // Rasterfeld -> Welt, Höhenwerte der Kampflogik -> Welt

  // Modelle aus einfachen Körpern, zu einem Netz mit Eckfarben zusammengefasst (schnell auch auf dem Handy)
  const GEO = {};
  const unitGeo = (id, make) => GEO[id] || (GEO[id] = (() => { const g = make(); const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; })());
  function kit() {
    const pos = [], nor = [], col = [], m = new T3.Matrix4(), qt = new T3.Quaternion(), eu = new T3.Euler(), c = new T3.Color(), v = new T3.Vector3(), nm = new T3.Matrix3();
    const add = (g, color, x, y, z, sx, sy, sz, rx, ry, rz) => {
      m.compose(new T3.Vector3(x, y, z), qt.setFromEuler(eu.set(rx || 0, ry || 0, rz || 0)), new T3.Vector3(sx, sy, sz)); nm.getNormalMatrix(m); c.set(color);
      const P = g.attributes.position, Nn = g.attributes.normal;
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(Nn, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
    };
    return {
      box: (col_, x, y, z, w, h, d, rx, ry, rz) => add(unitGeo('box', () => new T3.BoxGeometry(1, 1, 1)), col_, x, y, z, w, h, d, rx, ry, rz),
      cyl: (col_, x, y, z, r, h, seg, top, rx, ry, rz) => { const t = top == null ? 1 : top; add(unitGeo('cy' + seg + '_' + t, () => new T3.CylinderGeometry(t, 1, 1, seg)), col_, x, y, z, r, h, r, rx, ry, rz); },
      cone: (col_, x, y, z, r, h, seg, rx, ry, rz) => add(unitGeo('co' + seg, () => new T3.ConeGeometry(1, 1, seg)), col_, x, y, z, r, h, r, rx, ry, rz),
      ball: (col_, x, y, z, r, sy, sz, rx, ry, rz) => add(unitGeo('ico', () => new T3.IcosahedronGeometry(1, 1)), col_, x, y, z, r, sy == null ? r : sy, sz == null ? r : sz, rx, ry, rz),
      rock: (col_, x, y, z, r, sy, ry) => add(unitGeo('dod', () => new T3.DodecahedronGeometry(1, 0)), col_, x, y, z, r, sy == null ? r : sy, r, 0, ry || 0, 0),
      mesh() { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(col, 3)); const me = new T3.Mesh(g, MAT); me.castShadow = me.receiveShadow = true; return me; },
    };
  }
  const part = (name, x, y, z, fn) => { const k = kit(); fn(k); const me = k.mesh(); me.name = name; me.position.set(x, y, z); return me; };
  const WOOD = '#8a5a33', DARK = '#5a3a22', LIGHT = '#c09060', STONE = '#8d949c', STONE2 = '#6d747e', ROOF = '#a8402e', THATCH = '#c9a24a', GOLD = '#ffcc33', IRON = '#4a5058', SKIN = '#e8b48a', BONE = '#efe6d0', SAIL = '#e9ddc4';

  // Satteldach aus zwei schrägen Platten samt Giebeln und Drachenköpfen
  function roof(k, y, w, d, h, color, dragons) {
    const a = Math.atan2(h, d / 2), len = Math.hypot(h, d / 2) + 0.14;
    for (const s of [-1, 1]) k.box(color, 0, y + h / 2, s * d / 4, w + 0.16, 0.09, len, s * a, 0, 0);
    for (let i = 0; i < 4; i++) for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) k.box(DARK, x, y + (i + 0.5) * h / 4, 0, 0.07, h / 4 + 0.01, d * (1 - (i + 0.5) / 4));
    k.box(DARK, 0, y + h + 0.03, 0, w + 0.22, 0.09, 0.1);
    if (dragons) for (const s of [-1, 1]) { const x = s * (w / 2 + 0.14); k.box(GOLD, x, y + h + 0.17, 0, 0.09, 0.34, 0.1, 0, 0, -s * 0.5); k.box(GOLD, x + s * 0.16, y + h + 0.33, 0, 0.22, 0.13, 0.12); k.cone(BONE, x + s * 0.12, y + h + 0.45, 0, 0.035, 0.13, 4); k.box('#d03020', x + s * 0.28, y + h + 0.3, 0, 0.09, 0.025, 0.06); }
  }
  const shields = (k, y, z, w, n) => { const cols = ['#c0392b', '#2f6fb0', '#e0b030', '#3f8a4a']; for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n; k.cyl(cols[i % 4], x, y, z, 0.17, 0.05, 10, 1, Math.PI / 2); k.ball(IRON, x, y, z + Math.sign(z) * 0.04, 0.055); } };

  function buildingProto(kind, l) {
    const id = kind + l; if (PROTO[id]) return PROTO[id];
    const g = new T3.Group(), k = kit(), s = B[kind].s, h = s / 2 - 0.12, extra = [];
    const trim = ['#8a5a33', '#9aa0a8', '#4f7fb5', '#7d4fb0', '#e8b020'][l - 1]; // Stufe an der Farbe erkennbar
    if (kind !== 'wall') { k.box('#8c7a5c', 0, 0.05, 0, s - 0.08, 0.1, s - 0.08); for (const x of [-1, 1]) for (const z of [-1, 1]) { k.cyl(trim, x * h, 0.2, z * h, 0.09, 0.34, 6); k.ball(trim, x * h, 0.42, z * h, 0.09); } }
    if (kind === 'wall') {
      if (l < 3) { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = (i - 1) * 0.31, z = (j - 1) * 0.31; if (i === 1 && j === 1) continue; k.cyl(l === 1 ? WOOD : DARK, x, 0.32, z, 0.15, 0.64, 6); k.cone(LIGHT, x, 0.74, z, 0.15, 0.2, 6); } if (l === 2) k.box(IRON, 0, 0.45, 0, 0.96, 0.07, 0.96); }
      else { const c = ['#8d949c', '#6f86a8', '#e0b030'][l - 3]; k.box(c, 0, 0.36, 0, 0.9, 0.72, 0.9); for (const x of [-0.29, 0.29]) for (const z of [-0.29, 0.29]) k.box(c, x, 0.84, z, 0.28, 0.24, 0.28); k.box(STONE2, 0, 0.08, 0, 0.98, 0.16, 0.98); }
    } else if (kind === 'kern') { // Jarlshalle
      k.box(STONE, 0, 0.27, 0, 2.2, 0.34, 1.6);
      k.box(WOOD, 0, 0.86, 0, 2.05, 0.86, 1.45);
      for (let i = 0; i < 6; i++) for (const z of [-0.74, 0.74]) k.box(DARK, -0.98 + i * 0.39, 0.86, z, 0.1, 0.9, 0.08);
      roof(k, 1.28, 2.1, 1.85, 0.95 + l * 0.05, l > 3 ? '#3d6f9a' : ROOF, true);
      k.box('#2a1a10', 0, 0.72, 0.76, 0.5, 0.62, 0.04); k.box(GOLD, 0, 1.08, 0.78, 0.66, 0.12, 0.08); k.box(STONE2, 0, 0.14, 1.0, 0.8, 0.16, 0.4);
      shields(k, 0.82, 0.8, 0.55, 1); for (const x of [-0.68, 0.68]) { k.cyl('#c0392b', x, 0.84, 0.8, 0.19, 0.05, 10, 1, Math.PI / 2); k.ball(GOLD, x, 0.84, 0.84, 0.06); }
      for (let i = 0; i < l; i++) k.box(GOLD, -0.5 + i * 0.25, 1.38, 0.93, 0.1, 0.1, 0.06, 0, 0, Math.PI / 4);
      k.cyl(DARK, 1.22, 1.15, 1.1, 0.05, 2.2, 6);
      extra.push(part('flag', 1.22, 2.0, 1.1, f => { f.box('#c0392b', 0.34, 0, 0, 0.62, 0.38, 0.04); f.box(GOLD, 0.34, 0, 0, 0.18, 0.18, 0.06, 0, 0, Math.PI / 4); }));
    } else if (kind === 'mine') { // Goldmine
      k.rock(STONE, -0.2, 0.42, -0.25, 0.68, 0.6, 0.4); k.rock(STONE2, 0.35, 0.28, -0.4, 0.45, 0.42, 1.4); k.rock(STONE, -0.55, 0.22, 0.2, 0.32, 0.3, 2);
      k.box('#17100a', -0.1, 0.38, 0.36, 0.5, 0.52, 0.16); for (const x of [-0.4, 0.2]) k.box(WOOD, x, 0.42, 0.44, 0.1, 0.66, 0.12); k.box(WOOD, -0.1, 0.76, 0.44, 0.76, 0.12, 0.14);
      for (let i = 0; i < 2 + l; i++) k.rock(GOLD, -0.45 + (i % 4) * 0.28, 0.76 - (i % 2) * 0.2 + (i > 3 ? 0.2 : 0), -0.15 + (i % 3) * 0.1, 0.11, 0.11, i);
      k.box(DARK, 0.48, 0.3, 0.42, 0.42, 0.24, 0.32); for (const z of [0.25, 0.6]) for (const x of [0.34, 0.62]) k.cyl(IRON, x, 0.16, z, 0.07, 0.05, 8, 1, Math.PI / 2); for (let i = 0; i < 4; i++) k.rock(GOLD, 0.38 + (i % 2) * 0.18, 0.45, 0.34 + (i > 1 ? 0.14 : 0), 0.09, 0.09, i);
    } else if (kind === 'reaktor') { // Metbrauerei
      k.box(WOOD, -0.25, 0.46, -0.2, 1.0, 0.72, 0.9); roof(k, 0.82, 1.06, 1.1, 0.5, THATCH);
      k.box('#2a1a10', -0.25, 0.36, 0.26, 0.28, 0.5, 0.04);
      for (let i = 0; i < Math.min(5, l + 1); i++) { const x = 0.55 - (i > 2 ? (i - 2) * 0.4 : 0), z = i > 2 ? 0.58 : -0.5 + i * 0.4; k.cyl(LIGHT, x, 0.32, z, 0.18, 0.44, 8); for (const y of [0.18, 0.46]) k.cyl(IRON, x, y, z, 0.19, 0.05, 8); k.cyl('#ffd76a', x, 0.55, z, 0.14, 0.03, 8); }
      k.cyl(STONE2, -0.6, 1.2, -0.4, 0.12, 0.5, 6);
    } else if (kind === 'speicher') { // Schatzkammer
      k.box(STONE, 0, 0.5, 0, 1.35, 0.8, 1.35); k.box(STONE2, 0, 0.95, 0, 1.5, 0.14, 1.5);
      k.cyl(trim, 0, 1.2, 0, 0.9, 0.36, 4, 0.25, 0, Math.PI / 4); k.ball(GOLD, 0, 1.48, 0, 0.13);
      k.box(DARK, 0, 0.42, 0.69, 0.46, 0.62, 0.05); k.cyl(GOLD, 0, 0.45, 0.73, 0.12, 0.05, 10, 1, Math.PI / 2);
      for (let i = 0; i < 6 + l * 2; i++) k.cyl(GOLD, 0.45 + Math.sin(i * 2.4) * 0.2, 0.13 + (i % 3) * 0.05, 0.75 + Math.cos(i * 1.7) * 0.1, 0.1, 0.05, 8);
    } else if (kind === 'fabrik') { // Kriegerhalle mit Schmiede
      k.box(DARK, -0.25, 0.6, -0.3, 1.9, 1.0, 1.35); roof(k, 1.1, 1.95, 1.65, 0.75, trim, true);
      k.box('#2a1a10', -0.25, 0.52, 0.39, 0.55, 0.82, 0.05); shields(k, 0.72, 0.42, 0.6, 1); for (const x of [-0.85, 0.35]) { k.cyl('#2f6fb0', x, 0.74, 0.41, 0.19, 0.05, 10, 1, Math.PI / 2); k.ball(IRON, x, 0.74, 0.45, 0.06); }
      k.box(STONE2, 0.95, 0.35, 0.75, 0.6, 0.5, 0.5); k.box('#ff7a20', 0.95, 0.62, 0.75, 0.38, 0.06, 0.3); k.box(IRON, 0.35, 0.34, 0.92, 0.36, 0.14, 0.18); k.box(IRON, 0.35, 0.2, 0.92, 0.16, 0.2, 0.12);
      for (let i = 0; i < 3; i++) { k.cyl(WOOD, -1.05 + i * 0.17, 0.5, 0.92, 0.025, 0.9, 5); k.cone(STONE, -1.05 + i * 0.17, 1.02, 0.92, 0.06, 0.18, 4); }
    } else if (kind === 'hangar') { // Heerlager
      for (const [x, z, c] of [[-0.82, -0.82, '#c0392b'], [0.82, -0.82, '#2f6fb0']]) { k.cone(SAIL, x, 0.55, z, 0.62, 0.92, 6); k.cone(c, x, 0.94, z, 0.22, 0.32, 6); k.cyl(DARK, x, 1.15, z, 0.025, 0.25, 4); k.box(c, x + 0.12, 1.22, z, 0.22, 0.12, 0.02); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; k.rock(STONE2, Math.cos(a) * 0.3, 0.14, Math.sin(a) * 0.3, 0.09, 0.08, i); }
      for (let i = 0; i < 3; i++) k.cyl(DARK, 0, 0.17, 0, 0.055, 0.46, 5, 1, 0, i * 1.05, 1.35);
      extra.push(part('fire', 0, 0.2, 0, f => { f.cone('#ff8a20', 0, 0.2, 0, 0.18, 0.42, 5); f.cone('#ffe060', 0.03, 0.15, 0.04, 0.1, 0.3, 5); }));
    } else if (kind === 'laser') { // Bogenturm
      for (const x of [-0.46, 0.46]) for (const z of [-0.46, 0.46]) k.box(WOOD, x * 0.86, 0.8, z * 0.86, 0.13, 1.5, 0.13, z * 0.12, 0, -x * 0.12);
      for (const s2 of [-1, 1]) { k.box(DARK, 0, 0.75, s2 * 0.43, 1.1, 0.07, 0.06, 0, 0, 0.72 * s2); k.box(DARK, s2 * 0.43, 0.75, 0, 0.06, 0.07, 1.1, 0.72 * s2); }
      k.box(LIGHT, 0, 1.55, 0, 1.15, 0.12, 1.15); for (const x of [-0.52, 0.52]) for (const z of [-0.52, 0.52]) k.box(trim, x, 1.77, z, 0.12, 0.34, 0.12);
      extra.push(part('turret', 0, 1.62, 0, a => { a.box('#3f8a4a', 0, 0.26, 0, 0.3, 0.36, 0.22); a.ball(SKIN, 0, 0.57, 0, 0.13); a.cone('#2f6a38', 0, 0.7, -0.02, 0.17, 0.2, 6); a.box(WOOD, 0, 0.34, 0.3, 0.05, 0.62, 0.05); a.box(WOOD, 0, 0.62, 0.23, 0.05, 0.05, 0.16, 0.5); a.box(WOOD, 0, 0.06, 0.23, 0.05, 0.05, 0.16, -0.5); a.box(BONE, 0, 0.34, 0.24, 0.025, 0.025, 0.5); }));
    } else if (kind === 'moerser') { // Katapult
      k.cyl(STONE, 0, 0.22, 0, 0.85, 0.24, 8);
      extra.push(part('turret', 0, 0.36, 0, a => { for (const x of [-0.34, 0.34]) { a.box(WOOD, x, 0.12, 0, 0.16, 0.2, 1.25); for (const z of [-0.45, 0.45]) a.cyl(DARK, x * 1.35, 0.1, z, 0.2, 0.1, 10, 1, 0, 0, Math.PI / 2); a.box(WOOD, x, 0.42, 0.12, 0.1, 0.6, 0.12); } a.box(trim, 0, 0.7, 0.12, 0.86, 0.1, 0.1); }));
      extra[extra.length - 1].add(part('arm', 0, 0.45, 0.1, a => { a.box(LIGHT, 0, 0.06, -0.4, 0.12, 0.1, 1.0, 0.25); a.cyl(IRON, 0, 0.16, -0.9, 0.2, 0.1, 8); a.rock(STONE2, 0, 0.32, -0.9, 0.17); }));
    } else if (kind === 'flak') { // Harpunen-Balliste
      k.cyl(STONE, 0, 0.4, 0, 0.62, 0.62, 8, 0.8); k.cyl(STONE2, 0, 0.76, 0, 0.58, 0.12, 8);
      extra.push(part('turret', 0, 0.9, 0, a => { a.box(WOOD, 0, 0.1, 0, 0.2, 0.2, 0.5); a.box(DARK, 0, 0.3, 0.05, 0.14, 0.12, 1.1, -0.35); for (const x of [-1, 1]) a.box(trim, x * 0.32, 0.45, 0.36, 0.62, 0.07, 0.08, 0, x * 0.4, x * 0.25); a.box(IRON, 0, 0.45, 0.22, 0.05, 0.05, 1.0, -0.35); a.cone(STONE, 0, 0.66, 0.76, 0.09, 0.26, 4, 1.22); }));
    } else if (kind === 'tesla') { // Runenstein
      k.cyl(STONE2, 0, 0.17, 0, 0.8, 0.16, 8); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; k.box(STONE, Math.cos(a) * 0.62, 0.34, Math.sin(a) * 0.62, 0.2, 0.46, 0.14, 0, -a, 0); }
      k.box(STONE, 0, 0.95, 0, 0.55, 1.5, 0.34); k.cyl(STONE, 0, 1.8, 0, 0.3, 0.22, 4, 0.2, 0, Math.PI / 4);
      for (const z of [-0.18, 0.18]) { k.box('#6ff0ff', 0, 1.2, z, 0.07, 0.5, 0.02); k.box('#6ff0ff', 0.08, 1.3, z, 0.2, 0.06, 0.02, 0, 0, 0.6); k.box('#6ff0ff', -0.07, 0.72, z, 0.2, 0.06, 0.02, 0, 0, -0.6); k.box('#6ff0ff', 0, 0.68, z, 0.07, 0.34, 0.02); }
      extra.push(part('orb', 0, 2.2, 0, a => a.rock('#9ff6ff', 0, 0, 0, 0.18, 0.26)));
      extra[extra.length - 1].material = new T3.MeshBasicMaterial({ color: '#9ff6ff' });
    }
    g.add(k.mesh()); for (const e of extra) g.add(e);
    return (PROTO[id] = g);
  }

  // Truppen: Blickrichtung +z, Füße bei y = 0
  function unitProto(kind) {
    const id = 'u_' + kind; if (PROTO[id]) return PROTO[id];
    const g = new T3.Group(), body = kit(), extra = [];
    const legs = (dx, y, w, h, c, boot) => { for (const s of [-1, 1]) extra.push(part(s < 0 ? 'legL' : 'legR', s * dx, y, 0, p => { p.box(c, 0, -h / 2, 0, w, h, w); p.box(boot, 0, -h + 0.03, w * 0.2, w * 1.1, 0.08, w * 1.4); })); };
    const viking = (tunic, hair) => {
      body.box(tunic, 0, 0.42, 0, 0.3, 0.3, 0.2); body.box(DARK, 0, 0.31, 0, 0.32, 0.06, 0.22); body.box(GOLD, 0, 0.31, 0.12, 0.07, 0.06, 0.02);
      body.ball(SKIN, 0, 0.69, 0, 0.14); body.box('#1a1a22', -0.05, 0.71, 0.13, 0.03, 0.03, 0.02); body.box('#1a1a22', 0.05, 0.71, 0.13, 0.03, 0.03, 0.02);
      body.cone(hair, 0, 0.56, 0.09, 0.11, 0.22, 6, Math.PI); body.ball(IRON, 0, 0.77, -0.01, 0.15, 0.1, 0.15); body.box(GOLD, 0, 0.76, 0.13, 0.04, 0.12, 0.03);
      for (const s of [-1, 1]) body.cone(BONE, s * 0.17, 0.85, 0, 0.045, 0.2, 5, 0, 0, -s * 0.8);
    };
    if (kind === 'sprinter') { // Berserker
      viking('#a8402e', '#e07b28'); legs(0.09, 0.28, 0.11, 0.28, '#4a3a2a', DARK);
      extra.push(part('arm', 0.2, 0.52, 0, p => { p.box(SKIN, 0, -0.1, 0.02, 0.09, 0.24, 0.09); p.box(WOOD, 0, -0.14, 0.2, 0.045, 0.045, 0.46); p.box(STONE, 0, -0.06, 0.38, 0.05, 0.22, 0.14); }));
      body.box(SKIN, -0.2, 0.42, 0.02, 0.09, 0.24, 0.09); body.cyl('#2f6fb0', -0.26, 0.42, 0.08, 0.17, 0.05, 10, 1, Math.PI / 2); body.ball(GOLD, -0.26, 0.42, 0.12, 0.05);
    } else if (kind === 'schuetze') { // Bogenschützin
      viking('#3f8a4a', '#f0d060'); legs(0.09, 0.28, 0.1, 0.28, '#35506a', DARK);
      body.box(DARK, 0.07, 0.48, -0.14, 0.1, 0.3, 0.1, 0, 0, -0.4); for (let i = 0; i < 3; i++) body.box(BONE, 0.14 + i * 0.03, 0.68, -0.14, 0.02, 0.1, 0.02);
      extra.push(part('arm', -0.19, 0.5, 0, p => { p.box(SKIN, 0, 0, 0.1, 0.08, 0.08, 0.24); p.box(WOOD, 0, 0, 0.24, 0.04, 0.56, 0.04); p.box(WOOD, 0, 0.29, 0.19, 0.04, 0.04, 0.13, 0.5); p.box(WOOD, 0, -0.29, 0.19, 0.04, 0.04, 0.13, -0.5); p.box(BONE, 0, 0, 0.14, 0.012, 0.58, 0.012); }));
    } else if (kind === 'titan') { // Steintroll
      body.rock('#7f9a86', 0, 0.84, 0, 0.46, 0.44, 0.3); body.rock('#6f8a76', 0, 1.3, 0.1, 0.24, 0.22); body.ball('#5f9a48', 0, 1.2, -0.2, 0.3, 0.14, 0.22);
      for (const s of [-1, 1]) { body.box('#ffd23f', s * 0.09, 1.34, 0.33, 0.06, 0.05, 0.03); body.cone(BONE, s * 0.1, 1.2, 0.32, 0.035, 0.12, 4); body.cone(STONE2, s * 0.22, 1.5, 0.02, 0.07, 0.24, 5, 0, 0, -s * 0.6); }
      legs(0.2, 0.5, 0.24, 0.5, '#6f8a76', '#55685a');
      for (const s of [-1, 1]) extra.push(part(s > 0 ? 'arm' : 'arm2', s * 0.52, 1.05, 0, p => { p.rock('#7f9a86', 0, 0, 0, 0.18); p.box('#6f8a76', s * 0.04, -0.32, 0.05, 0.18, 0.5, 0.2); p.rock('#8fa896', s * 0.05, -0.62, 0.1, 0.22); }));
    } else if (kind === 'bomber') { // Fass-Gnom
      body.cyl(LIGHT, 0, 0.7, -0.02, 0.25, 0.44, 8); for (const y of [0.55, 0.85]) body.cyl(IRON, 0, y, -0.02, 0.265, 0.06, 8); body.cyl(DARK, 0, 0.97, -0.02, 0.03, 0.12, 5);
      body.box('#c06a20', 0, 0.35, 0.05, 0.24, 0.2, 0.18); body.ball(SKIN, 0, 0.45, 0.22, 0.12); body.cone('#c0392b', 0, 0.6, 0.2, 0.13, 0.2, 6); body.cone(BONE, 0, 0.36, 0.3, 0.08, 0.15, 5, Math.PI);
      legs(0.08, 0.25, 0.1, 0.25, '#4a3a2a', DARK);
      extra.push(part('fire', 0, 1.06, -0.02, p => p.rock('#ffe060', 0, 0, 0, 0.08)));
    } else if (kind === 'drohne') { // Seedrache
      const c = '#2fa7a0', c2 = '#1f7a80';
      body.ball(c, 0, 0, 0, 0.24, 0.22, 0.4); body.ball('#bfe8c8', 0, -0.07, 0.03, 0.18, 0.17, 0.33);
      body.box(c, 0, 0.14, 0.38, 0.16, 0.34, 0.16, 0.6); body.box(c, 0, 0.31, 0.58, 0.24, 0.2, 0.3); body.box(c2, 0, 0.27, 0.76, 0.18, 0.1, 0.14);
      for (const s of [-1, 1]) { body.box('#ffd23f', s * 0.125, 0.36, 0.62, 0.02, 0.06, 0.06); body.cone(BONE, s * 0.08, 0.47, 0.48, 0.04, 0.2, 5, -0.7); }
      for (let i = 0; i < 4; i++) { body.ball(c, 0, -i * 0.03, -0.42 - i * 0.17, 0.14 - i * 0.025); body.cone('#ff7a50', 0, 0.2 - i * 0.05, 0.1 - i * 0.22, 0.05, 0.14, 4); }
      body.box('#ff7a50', 0, -0.1, -1.1, 0.34, 0.03, 0.18);
      for (const s of [-1, 1]) extra.push(part(s < 0 ? 'wingL' : 'wingR', s * 0.18, 0.08, 0, p => { p.box(c2, s * 0.3, 0, 0.08, 0.6, 0.05, 0.1); p.box('#ff9a6a', s * 0.28, -0.01, -0.12, 0.52, 0.02, 0.34); p.box('#ff7a50', s * 0.66, -0.01, -0.06, 0.3, 0.02, 0.2, 0, s * 0.5, 0); }));
    } else if (kind === 'koloss') { // Landkrake
      const c = '#8a3f9a', c2 = '#6c2f7c';
      body.ball(c, 0, 1.28, -0.12, 0.56, 0.68, 0.54); body.ball(c, 0, 0.82, 0.08, 0.52, 0.36, 0.48);
      for (const s of [-1, 1]) { body.ball('#ffe060', s * 0.24, 1.0, 0.46, 0.14); body.box('#1a1020', s * 0.24, 1.0, 0.6, 0.05, 0.13, 0.03); body.box(c2, s * 0.24, 1.18, 0.5, 0.28, 0.08, 0.14, 0, 0, s * 0.3); }
      for (let i = 0; i < 9; i++) body.ball('#c070d0', Math.sin(i * 2.4) * 0.34, 1.35 + (i % 3) * 0.17, -0.12 + Math.cos(i * 2.4) * 0.4, 0.08);
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.39, dx = Math.sin(a), dz = Math.cos(a); const t = part('tent' + i, dx * 0.34, 0.62, dz * 0.34, p => { let y = 0; for (let j = 0; j < 5; j++) { const r = 0.17 - j * 0.026, d = j * 0.17; y = j < 3 ? -j * 0.2 : -0.54 + (j - 3) * 0.04; p.ball(j % 2 ? c2 : c, dx * d, y, dz * d, r); p.ball('#e8a0c8', dx * d, y - r * 0.7, dz * d, r * 0.45); } }); extra.push(t); }
    }
    g.add(body.mesh()); for (const e of extra) g.add(e);
    if (kind === 'drohne') g.scale.setScalar(1.05);
    return (PROTO[id] = g);
  }

  function boat(k, x, z, ry, sail) {
    const c = Math.cos(ry), s = Math.sin(ry), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const B_ = (col, lx, y, lz, w, h, d, rz) => { const [px, pz] = at(lx, lz); k.box(col, px, y, pz, w, h, d, 0, ry, rz || 0); };
    B_(WOOD, 0, -0.35, 0, 2.6, 0.35, 0.9); B_(DARK, 0, -0.14, 0.48, 2.7, 0.14, 0.1); B_(DARK, 0, -0.14, -0.48, 2.7, 0.14, 0.1);
    for (const e of [-1, 1]) { B_(WOOD, e * 1.45, -0.18, 0, 0.55, 0.3, 0.5, e * 0.5); B_(GOLD, e * 1.7, 0.2, 0, 0.14, 0.7, 0.14, -e * 0.25); }
    B_(GOLD, 1.9, 0.52, 0, 0.34, 0.2, 0.18); B_(DARK, 0, 0.8, 0, 0.1, 2.0, 0.1); B_(DARK, 0, 1.62, 0, 0.08, 0.08, 1.7);
    for (let i = 0; i < 5; i++) B_(i % 2 ? SAIL : sail, 0.06, 1.05, -0.64 + i * 0.32, 0.05, 1.05, 0.32);
    for (let i = 0; i < 5; i++) for (const e of [-1, 1]) { const [px, pz] = at(-0.9 + i * 0.45, e * 0.55); k.cyl(i % 2 ? '#c0392b' : '#e0b030', px, -0.18, pz, 0.17, 0.05, 8, 1, Math.PI / 2, 0, -ry); }
  }

  function initScene() {
    T3 = window.THREE;
    R = new T3.WebGLRenderer({ canvas: cv, antialias: true });
    R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFSoftShadowMap;
    scene = new T3.Scene(); scene.background = new T3.Color('#8ec9e8'); scene.fog = new T3.Fog('#8ec9e8', 55, 120);
    camera = new T3.PerspectiveCamera(36, 1, 0.5, 220);
    MAT = new T3.MeshLambertMaterial({ vertexColors: true });
    GHOSTMAT = new T3.MeshBasicMaterial({ color: '#7dff9a', transparent: true, opacity: 0.55 });
    scene.add(new T3.HemisphereLight('#dff1ff', '#6a7a50', 2.0));
    sun = new T3.DirectionalLight('#fff0cc', 2.2); sun.position.set(-14, 26, 10); sun.castShadow = true;
    const small = Math.min(innerWidth, innerHeight) < 700; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 5, far: 70 }); sun.shadow.bias = -0.0008; scene.add(sun);
    // Insel
    const k = kit(), E = N / 2;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const edge = Math.min(x, y, N - 1 - x, N - 1 - y); k.box(edge === 0 ? ((x + y) % 2 ? '#e2cc8e' : '#dac283') : ((x + y) % 2 ? '#74b04a' : '#6aa643'), WX(x + 0.5), -0.1, WZ(y + 0.5), 1, 0.2, 1); }
    k.box('#8a6a46', 0, -0.55, 0, N, 0.7, N); k.box('#6d6a66', 0, -1.4, 0, N - 0.6, 1.1, N - 0.6);
    for (let i = 0; i < 150; i++) { const side = i % 4, t = -E + (i * 7.31 % N), d = E + 0.1 + (i * 0.37 % 0.6); const [x, z] = side === 0 ? [t, d] : side === 1 ? [t, -d] : side === 2 ? [d, t] : [-d, t]; k.rock(i % 3 ? '#7d7a76' : '#928d85', x, -0.9 + (i % 5) * 0.1, z, 0.45 + (i % 4) * 0.18, 0.5, i); }
    for (let i = 0; i < 90; i++) { // Bäume und Steine nur ganz am Rand
      const side = i % 4, t = -E + 0.8 + (i * 5.77 % (N - 1.6)), d = E - 0.75 - (i % 3) * 0.5; const [x, z] = side === 0 ? [t, d] : side === 1 ? [t, -d] : side === 2 ? [d, t] : [-d, t];
      if (i % 5 === 4) { k.rock(STONE, x, 0.15, z, 0.3, 0.22, i); continue; }
      const h = 0.8 + (i % 4) * 0.18; k.cyl(DARK, x, 0.2, z, 0.08, 0.4, 5); for (let j = 0; j < 3; j++) k.cone(j === 2 ? '#3f8a4a' : '#2f7440', x, 0.45 + j * h * 0.27, z, 0.42 - j * 0.1, h * 0.5, 6);
    }
    for (const [x, z, r] of [[-30, -22, 5], [-20, -34, 7], [26, -30, 6], [36, -4, 4], [-36, 12, 4]]) { k.rock('#6f7a86', x, -0.5, z, r, r * 1.1, r); k.cone('#8090a0', x, r * 0.8, z, r * 0.55, r * 1.1, 6); k.cone('#f4f8ff', x, r * 1.22, z, r * 0.23, r * 0.34, 6); }
    boat(k, -4, E + 2.4, 0.1, '#c0392b'); boat(k, E + 2.6, 3, Math.PI / 2 - 0.15, '#2f6fb0');
    k.box(WOOD, -4, -0.2, E + 0.8, 1.0, 0.14, 1.8); for (const x of [-4.4, -3.6]) k.cyl(DARK, x, -0.6, E + 1.6, 0.1, 1, 6);
    const land = k.mesh(); scene.add(land);
    // Meer mit Wellen
    const sg = new T3.PlaneGeometry(260, 260, 90, 90); sg.rotateX(-Math.PI / 2); seaBase = sg.attributes.position.array.slice();
    sea = new T3.Mesh(sg, new T3.MeshPhongMaterial({ color: '#1f7fa8', specular: '#8fd8ff', shininess: 60, flatShading: true })); sea.position.y = -0.9; scene.add(sea);
    // Seeschlange, die um die Insel schwimmt
    serpent = [];
    for (let i = 0; i < 18; i++) {
      const seg = part('seg', 0, 0, 0, p => {
        const r = i === 0 ? 0.7 : 0.62 - i * 0.026;
        if (i === 0) { p.box('#2f8a62', 0, 0.2, 0.2, 0.9, 0.7, 1.3); p.box('#246e4e', 0, 0.05, 1.0, 0.7, 0.3, 0.6); for (const s of [-1, 1]) { p.ball('#ffe060', s * 0.42, 0.45, 0.55, 0.15); p.cone(BONE, s * 0.3, 0.75, -0.15, 0.13, 0.8, 5, -0.8); p.cone(BONE, s * 0.22, -0.18, 1.15, 0.07, 0.25, 4, Math.PI); } }
        else { p.ball(i % 2 ? '#2f8a62' : '#3a9c70', 0, 0, 0, r); p.cone('#e8683a', 0, r, 0, r * 0.35, r * 0.9, 4); }
      });
      seg.castShadow = false; serpent.push(seg); scene.add(seg);
    }
    ray = new T3.Raycaster(); plane = new T3.Plane(new T3.Vector3(0, 1, 0), 0);
    rangeRing = new T3.Mesh(new T3.RingGeometry(0.985, 1, 64), new T3.MeshBasicMaterial({ color: '#ffffff', side: T3.DoubleSide, transparent: true, opacity: 0.8 })); rangeRing.rotation.x = -Math.PI / 2; rangeRing.visible = false; scene.add(rangeRing);
    selBox = new T3.Mesh(new T3.PlaneGeometry(1, 1), new T3.MeshBasicMaterial({ color: '#fff2a0', transparent: true, opacity: 0.45, depthWrite: false })); selBox.rotation.x = -Math.PI / 2; selBox.visible = false; scene.add(selBox);
    const zg = new T3.PlaneGeometry(0.96, 0.96); zg.rotateX(-Math.PI / 2);
    zones = new T3.InstancedMesh(zg, new T3.MeshBasicMaterial({ color: '#ff1a1a', transparent: true, opacity: 0.34, depthWrite: false }), N * N); zones.count = 0; zones.frustumCulled = false; scene.add(zones);
    parts = new T3.InstancedMesh(new T3.BoxGeometry(0.11, 0.11, 0.11), new T3.MeshBasicMaterial(), 320); parts.count = 0; parts.frustumCulled = false; parts.setColorAt(0, new T3.Color('#ffffff')); scene.add(parts);
  }

  function setCam(c, dist, tx, tz) {
    const p = cam.pitch; c.position.set(tx + Math.sin(cam.yaw) * Math.cos(p) * dist, Math.sin(p) * dist, tz + Math.cos(cam.yaw) * Math.cos(p) * dist); c.lookAt(tx, 0, tz); c.updateMatrixWorld();
  }
  const ndc = (sx, sy) => ({ x: sx / W * 2 - 1, y: -(sy / H) * 2 + 1 });
  function unIso(sx, sy) { // Bildschirm -> Rasterfeld auf dem Boden
    setCam(camera, cam.dist, WX(cam.x), WZ(cam.y)); ray.setFromCamera(ndc(sx, sy), camera);
    const v = new T3.Vector3(); if (!ray.ray.intersectPlane(plane, v)) return { x: -99, y: -99 }; return { x: v.x + N / 2, y: v.z + N / 2 };
  }
  function project(x, y, h) { const v = new T3.Vector3(WX(x), h, WZ(y)).project(camera); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, vis: v.z < 1 }; }

  function syncNodes(map, list, keyOfItem, make) {
    const seen = new Set();
    for (const o of list) {
      seen.add(o); const key = keyOfItem(o); let n = map.get(o);
      if (!n || n.key !== key) { if (n) scene.remove(n.obj); n = { key, obj: make(o) }; map.set(o, n); scene.add(n.obj); }
    }
    for (const [o, n] of map) if (!seen.has(o)) { scene.remove(n.obj); map.delete(o); }
  }
  const named = (g, name) => g.getObjectByName(name);
  function makeBuilding(o) {
    if (battle && o.hp <= 0) { const k = kit(), s = B[o.k].s; for (let i = 0; i < (o.k === 'wall' ? 4 : s * 8); i++) { const a = i * 2.4, r = (i % 5) / 5 * s * 0.42; k.rock(i % 3 ? STONE2 : '#3a2a1e', Math.cos(a) * r, 0.1, Math.sin(a) * r, 0.18, 0.12, i); if (i % 4 === 0 && o.k !== 'wall') k.box('#2a1a10', Math.cos(a) * r, 0.25, Math.sin(a) * r, 0.1, 0.1, 0.8, 0.4, a, 0); } return k.mesh(); }
    if (!battle && o.up && o.l === 0) { const s = B[o.k].s, k = kit(); k.box('#8c7a5c', 0, 0.05, 0, s - 0.08, 0.1, s - 0.08); for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(WOOD, x * (s / 2 - 0.25), 0.6, z * (s / 2 - 0.25), 0.11, 1.2, 0.11); k.box(LIGHT, 0, 1.15, s / 2 - 0.25, s - 0.4, 0.1, 0.2); k.box(LIGHT, 0, 0.7, -s / 2 + 0.25, s - 0.4, 0.1, 0.2); for (let i = 0; i < 3; i++) k.box(LIGHT, -0.2, 0.18 + i * 0.09, -0.1 + i * 0.08, s * 0.5, 0.08, 0.18, 0, i * 0.3, 0); return k.mesh(); }
    return buildingProto(o.k, Math.max(1, o.l)).clone();
  }

  function render(dt) {
    if ((battle ? battle : null) !== sceneBattle) { sceneBattle = battle; for (const m of [nodes, unitNodes, campNodes, shotNodes]) { for (const n of m.values()) scene.remove(n.obj || n); m.clear(); } zoneSig = ''; }
    const t = clock, sh = battle ? battle.shake * 0.18 : 0;
    setCam(camera, cam.dist, WX(cam.x) + (Math.random() - 0.5) * sh, WZ(cam.y) + (Math.random() - 0.5) * sh);
    // Meer und Seeschlange
    const P = sea.geometry.attributes.position, a = P.array;
    for (let i = 0; i < a.length; i += 3) a[i + 1] = Math.sin(seaBase[i] * 0.45 + t * 1.3) * 0.16 + Math.cos(seaBase[i + 2] * 0.6 + t) * 0.13;
    P.needsUpdate = true;
    serpent.forEach((s, i) => { const an = t * 0.11 - i * 0.047, r = 18.4 + Math.sin(an * 3) * 1.4; s.position.set(Math.cos(an) * r, -0.9 + Math.sin(t * 2.2 - i * 0.65) * 0.55 + (i === 0 ? 0.65 : 0), Math.sin(an) * r); s.rotation.y = -an; });
    // Gebäude
    const list = battle ? battle.bs : S.b;
    syncNodes(nodes, list, o => o.k + o.l + (battle ? (o.hp > 0 ? '' : 'x') : (o.up && !o.l ? 'b' : '')), makeBuilding);
    for (const [o, n] of nodes) {
      const s = B[o.k].s, g = n.obj; g.position.set(WX(o.x + s / 2), 0, WZ(o.y + s / 2));
      const tur = named(g, 'turret'); if (tur) tur.rotation.y = o.ang != null && battle ? o.ang : Math.sin(t * 0.5 + o.id) * 0.8 + 0.6;
      const arm = named(g, 'arm'); if (arm) arm.rotation.x = battle && o.cd > B[o.k].def.rate - 0.35 ? 1.5 : 0;
      const fl = named(g, 'flag'); if (fl) fl.rotation.y = Math.sin(t * 3 + o.id) * 0.3;
      const fi = named(g, 'fire'); if (fi) fi.scale.set(1 + Math.sin(t * 13) * 0.15, 1 + Math.sin(t * 9) * 0.3, 1 + Math.cos(t * 11) * 0.15);
      const orb = named(g, 'orb'); if (orb) { orb.position.y = 2.2 + Math.sin(t * 2 + o.id) * 0.12; orb.rotation.y = t * 2; }
      if (battle && o.hit > 0 && o.hp > 0) g.position.x += Math.sin(t * 90) * 0.03;
    }
    // eigene Truppen warten im Heerlager
    const camp = [];
    if (!battle) { const hs = S.b.filter(o => o.k === 'hangar' && o.l), owned = Object.keys(U).filter(k => S.army[k] > 0); hs.forEach((hb, hi) => owned.filter((_, i) => i % hs.length === hi).forEach((k, i) => { const id = hb.id + ':' + k; let e = campNodes.get(id); if (!e) { e = unitProto(k).clone(); campNodes.set(id, e); scene.add(e); } const spot = [[1.5, 2.5], [2.4, 1.5], [0.6, 1.5], [2.4, 2.5], [0.6, 2.5], [1.5, 0.6]][i % 6]; e.position.set(WX(hb.x + spot[0]), k === 'drohne' ? 0.9 : 0.1, WZ(hb.y + spot[1])); e.rotation.y = 0.5 + Math.sin(t * 0.6 + i) * 0.3; if (k === 'koloss') e.scale.setScalar(0.75); animUnit(e, k, 0, t, 0); camp.push(id); })); }
    for (const [id, e] of campNodes) if (!camp.includes(id)) { scene.remove(e); campNodes.delete(id); }
    // Truppen im Kampf
    syncNodes(unitNodes, battle ? battle.units : [], u => u.k, u => unitProto(u.k).clone());
    for (const [u, n] of unitNodes) {
      const g = n.obj; g.position.set(WX(u.x), U[u.k].air ? 1.9 + Math.sin(t * 3 + u.id) * 0.1 : 0, WZ(u.y));
      let d = (u.dir || 0) - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rotation.y += d * Math.min(1, dt * 12);
      u.shoot = Math.max(0, (u.shoot || 0) - dt); animUnit(g, u.k, u.walk, t + u.id, u.shoot);
      g.visible = !(u.hit > 0.07);
    }
    // Geschosse
    const shots = battle ? battle.shots : [];
    for (const [s, obj] of shotNodes) if (!shots.includes(s)) { scene.remove(obj); if (s.bolt) obj.geometry.dispose(); shotNodes.delete(s); }
    for (const s of shots) {
      let o = shotNodes.get(s);
      const A = new T3.Vector3(WX(s.x), s.z * ZS, WZ(s.y)), Z = new T3.Vector3(WX(s.tx), s.tz * ZS, WZ(s.ty));
      if (!o) {
        if (s.bolt) { const pts = []; for (let i = 0; i <= 6; i++) { const p = A.clone().lerp(Z, i / 6); if (i && i < 6) p.add(new T3.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.5)); pts.push(p); } o = new T3.Line(new T3.BufferGeometry().setFromPoints(pts), pool.bolt || (pool.bolt = new T3.LineBasicMaterial({ color: '#aef8ff' }))); }
        else { const id = s.arc ? 'stone' : s.splash ? 'water' : 'arrow'; if (!PROTO['s_' + id]) { const k = kit(); if (id === 'stone') k.rock(STONE2, 0, 0, 0, 0.22); else if (id === 'water') k.ball('#d070e0', 0, 0, 0, 0.2); else { k.box(WOOD, 0, 0, 0, 0.045, 0.045, 0.5); k.cone(STONE, 0, 0, 0.32, 0.07, 0.16, 4, Math.PI / 2); k.box(BONE, 0, 0, -0.24, 0.12, 0.02, 0.12); } PROTO['s_' + id] = k.mesh(); } o = PROTO['s_' + id].clone(); }
        shotNodes.set(s, o); scene.add(o);
      }
      if (!s.bolt) { const p = Math.min(1, s.p), at = q_ => { const v = A.clone().lerp(Z, q_); if (s.arc) v.y += Math.sin(q_ * Math.PI) * s.arc * ZS; return v; }; o.position.copy(at(p)); if (s.arc) o.rotation.set(t * 7, t * 5, 0); else o.lookAt(at(Math.min(1.05, p + 0.05))); }
    }
    // Splitter
    const fx = battle ? battle.fx : [], m = new T3.Matrix4(), col = new T3.Color();
    parts.count = Math.min(320, fx.length);
    for (let i = 0; i < parts.count; i++) { const f = fx[i], sc = Math.min(1.4, f.l * 2.4); m.makeScale(sc, sc, sc).setPosition(WX(f.x), f.z * ZS + 0.05, WZ(f.y)); parts.setMatrixAt(i, m); parts.setColorAt(i, col.set(f.c)); }
    parts.instanceMatrix.needsUpdate = true; if (parts.instanceColor) parts.instanceColor.needsUpdate = true;
    // verbotene Zonen im Angriff
    const sig = battle && !battle.over ? 'z' + battle.down + ':' + battle.bs.filter(o => o.hp > 0).length : '';
    if (sig !== zoneSig) { zoneSig = sig; let n = 0; if (sig) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!canDeploy(battle, x + 0.5, y + 0.5)) { m.makeTranslation(WX(x + 0.5), 0.02, WZ(y + 0.5)); zones.setMatrixAt(n++, m); } zones.count = n; zones.instanceMatrix.needsUpdate = true; }
    // Auswahl, Reichweite, Bauvorschau
    selBox.visible = !battle && !!sel; if (selBox.visible) { const s = B[sel.k].s; selBox.position.set(WX(sel.x + s / 2), 0.12, WZ(sel.y + s / 2)); selBox.scale.set(s + 0.25, s + 0.25, 1); }
    rangeRing.visible = !battle && !!sel && !!B[sel.k].def; if (rangeRing.visible) { rangeRing.position.set(selBox.position.x, 0.14, selBox.position.z); rangeRing.scale.setScalar(B[sel.k].def.r); }
    const gk = !battle && ghost && (placing || moving) ? (placing || moving.k) : '';
    if (gk !== ghostKey) { if (ghostNode) scene.remove(ghostNode); ghostNode = null; ghostKey = gk; if (gk) { ghostNode = buildingProto(gk, 1).clone(); ghostNode.traverse(x => { if (x.isMesh) { x.material = GHOSTMAT; x.castShadow = false; } }); scene.add(ghostNode); } }
    if (ghostNode) { const s = B[gk].s; ghostNode.position.set(WX(ghost.x + s / 2), 0.05, WZ(ghost.y + s / 2)); GHOSTMAT.color.set(canPlace(gk, ghost.x, ghost.y, moving) ? '#7dff9a' : '#ff5a4a'); }
    R.render(scene, camera); drawOverlay();
  }
  function animUnit(g, k, walk, t, shoot) {
    const st = Math.sin(walk || 0);
    const l = named(g, 'legL'), r = named(g, 'legR'); if (l) l.rotation.x = st * 0.7; if (r) r.rotation.x = -st * 0.7;
    const arm = named(g, 'arm'); if (arm) arm.rotation.x = shoot > 0 ? (k === 'schuetze' ? -0.25 : -1.5 + (0.15 - shoot) * 14) : (k === 'schuetze' ? 0 : -st * 0.4);
    const a2 = named(g, 'arm2'); if (a2) a2.rotation.x = st * 0.4;
    if (k === 'drohne') { const f = Math.sin(t * 9) * 0.5; named(g, 'wingL').rotation.z = -f; named(g, 'wingR').rotation.z = f; }
    if (k === 'koloss') for (let i = 0; i < 8; i++) { const x = named(g, 'tent' + i); x.rotation.y = Math.sin(t * 2.5 + i) * 0.22; x.position.y = 0.62 + Math.max(0, Math.sin((walk || t) + i * 1.57)) * 0.1; }
    const fi = named(g, 'fire'); if (fi) fi.scale.setScalar(1 + Math.sin(t * 20) * 0.4);
  }
  function label(x, y, text, color) { ctx.font = '800 14px system-ui'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(30,18,8,.85)'; ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y); }
  function bar(x, y, w, f, color) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 7); ctx.fillStyle = color; ctx.fillRect(x - w / 2, y, w * Math.max(0, f), 5); }
  const TOP = { kern: 3.1, mine: 1.4, reaktor: 1.8, speicher: 1.8, fabrik: 2.4, hangar: 1.6, laser: 2.8, moerser: 1.5, flak: 1.9, tesla: 2.8, wall: 1.1 };
  function drawOverlay() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (battle) {
      for (const o of battle.bs) if (o.hp > 0 && o.hp < o.max) { const s = B[o.k].s, p = project(o.x + s / 2, o.y + s / 2, TOP[o.k]); bar(p.x, p.y, s * 18, o.hp / o.max, '#ff5a4a'); }
      for (const u of battle.units) if (u.hp < u.max) { const p = project(u.x, u.y, U[u.k].air ? 2.8 : u.k === 'koloss' ? 2.2 : u.k === 'titan' ? 1.8 : 1.15); bar(p.x, p.y, 24, u.hp / u.max, '#6fe060'); }
    } else for (const o of S.b) {
      const s = B[o.k].s, p = project(o.x + s / 2, o.y + s / 2, TOP[o.k]);
      if (o.up) label(p.x, p.y, '🔨 ' + fmtT(Math.max(0, Math.ceil((o.up - Date.now()) / 1000))), '#ffd23f');
      else if ((o.k === 'mine' || o.k === 'reaktor') && o.buf >= 20) { const y = p.y + Math.sin(clock * 3 + o.id) * 3; ctx.fillStyle = 'rgba(52,34,18,.92)'; ctx.beginPath(); ctx.arc(p.x, y, 14, 0, 7); ctx.fill(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.stroke(); ctx.font = '15px system-ui'; ctx.textAlign = 'center'; ctx.fillText(o.k === 'mine' ? '🪙' : '🍺', p.x, y + 5); }
    }
    for (const f of floats) { const p = project(f.x, f.y, f.h); label(p.x, p.y, f.t, f.c); }
  }
  // kleine 3D-Vorschaubilder für die Menüs
  function iconURL(kind, k) {
    const id = kind + k; if (ICONS[id]) return ICONS[id];
    if (!iconR) iconR = new T3.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    iconR.setSize(220, 176, false);
    const sc = new T3.Scene(); sc.add(new T3.HemisphereLight('#ffffff', '#6a6050', 2.3)); const li = new T3.DirectionalLight('#fff0cc', 2); li.position.set(-3, 6, 4); sc.add(li);
    const o = (kind === 'u' ? unitProto(k) : buildingProto(k, 1)).clone(); sc.add(o);
    if (kind === 'u') o.rotation.y = k === 'drohne' ? 1.7 : 0.55; else { const tur = named(o, 'turret'); if (tur) tur.rotation.y = 0.9; }
    const box = new T3.Box3().setFromObject(o), c = box.getCenter(new T3.Vector3()), r = box.getSize(new T3.Vector3()).length() / 2;
    const ca = new T3.PerspectiveCamera(30, 220 / 176, 0.1, 100), d = r * 3.5; ca.position.set(c.x + d * 0.52, c.y + d * 0.5, c.z + d * 0.69); ca.lookAt(c);
    iconR.render(sc, ca); return (ICONS[id] = iconR.domElement.toDataURL());
  }
  const fmtT = s => s >= 60 ? Math.floor(s / 60) + 'm ' + (s % 60) + 's' : s + 's';
  const num = n => Math.floor(n).toLocaleString('de-DE');

  // ---------- Bauen ----------
  function canPlace(k, x, y, self) {
    const s = B[k].s; if (x < LO || y < LO || x + s > HI || y + s > HI) return false;
    return !S.b.some(o => o !== self && x < o.x + B[o.k].s && o.x < x + s && y < o.y + B[o.k].s && o.y < y + s);
  }
  const buildingAt = (list, x, y) => list.find(o => x >= o.x && y >= o.y && x < o.x + B[o.k].s && y < o.y + B[o.k].s);
  function pay(res, n) { if (S[res] < n) { say(res === 'c' ? 'Nicht genug Gold.' : 'Nicht genug Met.'); return false; } S[res] -= n; return true; }
  function place(x, y) {
    const k = placing, d = B[k];
    if (!canPlace(k, x, y)) { ghost = { x, y }; return say('Hier ist kein Platz.'); }
    if (count(k) >= d.count[kernLv() - 1]) { placing = null; return ui(); }
    if (k !== 'wall' && busy() >= BUILDERS) return say('Beide Baumeister sind beschäftigt.');
    if (!pay(d.res, d.cost[0])) return;
    S.b.push({ id: ++S.nid, k, x, y, l: k === 'wall' ? 1 : 0, up: k === 'wall' ? 0 : Date.now() + TIMES[0] * 1000, buf: 0 });
    if (k !== 'wall' || count(k) >= d.count[kernLv() - 1]) placing = null;
    ghost = null; save(); ui();
  }
  function upgrade(o) {
    const d = B[o.k]; if (o.up || o.l >= MAXLV) return;
    if (o.k !== 'kern' && o.l >= kernLv()) return say('Dafür muss zuerst die Jarlshalle eine Stufe höher.');
    if (o.k !== 'wall' && busy() >= BUILDERS) return say('Beide Baumeister sind beschäftigt.');
    if (!pay(d.res, d.cost[o.l])) return;
    if (o.k === 'wall') o.l++; else o.up = Date.now() + TIMES[o.l] * 1000;
    save(); ui();
  }

  // ---------- Oberfläche ----------
  const css = `
  #nordfeste{position:fixed;inset:0;z-index:55;background:#8ec9e8;color:#fff6e0;font-family:var(--body,system-ui);user-select:none;-webkit-user-select:none;overflow:hidden}
  #nordfeste[hidden]{display:none}
  #nordfeste>canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
  #nordfeste>canvas.nb-over{touch-action:none}
  .nb-top{position:absolute;left:8px;right:8px;top:max(8px,env(safe-area-inset-top));display:flex;gap:6px;flex-wrap:wrap;align-items:center;pointer-events:none;padding-right:62px}
  .nb-top>*{pointer-events:auto}
  .nb-chip{background:rgba(52,34,18,.92);border:2px solid #a8763c;border-radius:99px;padding:5px 11px;font-weight:800;font-size:14px;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,.25)}
  .nb-b{background:linear-gradient(180deg,#8a5a30,#5a381c);border:2px solid #d0a060;color:#fff6e0;border-radius:14px;padding:8px 14px;font:800 14px var(--body,system-ui);cursor:pointer;box-shadow:0 3px 0 #2e1c0c}
  .nb-b:disabled{opacity:.45;cursor:default}.nb-b.go{background:linear-gradient(180deg,#d8482e,#8e2414);border-color:#ffd27a}.nb-b.on{border-color:#fff2a0;box-shadow:0 0 14px #ffe060}
  .nb-bottom{position:absolute;left:0;right:0;bottom:0;padding:8px 8px max(8px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none}
  .nb-bottom>*{pointer-events:auto;max-width:100%}
  .nb-row{display:flex;gap:8px;overflow-x:auto;justify-content:safe center;padding:2px 2px 5px}
  .nb-card{background:rgba(52,34,18,.95);border:2px solid #a8763c;border-radius:16px;padding:10px 12px;display:flex;flex-direction:column;gap:6px;width:min(460px,100%);box-sizing:border-box}
  .nb-card small,.nb-item small{color:#e8cfa4}
  .nb-turn{position:absolute;right:10px;top:92px;display:flex;flex-direction:column;gap:8px}.nb-turn .nb-b{width:44px;height:44px;padding:0;font-size:20px}
  .nb-sheet{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(660px,calc(100% - 20px));max-height:calc(100% - 40px);box-sizing:border-box;overflow:auto;background:rgba(48,30,16,.97);border:3px solid #a8763c;border-radius:18px;padding:14px;box-shadow:0 20px 60px rgba(0,0,0,.55)}
  .nb-sheet[hidden]{display:none}.nb-sheet h3{margin:0 0 10px;display:flex;justify-content:space-between;align-items:center;gap:8px}
  .nb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}
  .nb-item{background:rgba(255,230,180,.08);border:1px solid rgba(220,170,100,.45);border-radius:14px;padding:8px;display:flex;flex-direction:column;gap:4px;align-items:center;text-align:center;color:#fff6e0;font:700 13px var(--body,system-ui)}
  .nb-item img{width:120px;height:96px;pointer-events:none}
  .nb-tbtn{display:flex;flex-direction:column;align-items:center;gap:0;min-width:70px;padding:3px 5px;flex:none}
  .nb-tbtn img{width:55px;height:44px;pointer-events:none}
  @media (max-width:480px){.nb-top .nb-chip,.nb-bottom>.nb-chip{white-space:normal;font-size:12px;text-align:center;border-radius:14px}.nb-top>.nb-chip{flex:1 1 0;min-width:180px}.nb-bottom .nb-b:not(.nb-tbtn){padding:8px 9px;font-size:13px}.nb-row{gap:6px}}`;
  const costTxt = (res, n) => (res === 'c' ? '🪙 ' : '🍺 ') + num(n);
  function ui() {
    if (!page) return;
    const top = page.querySelector('.nb-top'), bot = page.querySelector('.nb-bottom');
    if (battle) {
      top.innerHTML = `<button class="nb-b" data-nb="endbattle">${battle.started ? 'Beenden' : '‹ Zurück'}</button><span class="nb-chip" data-nbbt></span>`;
      bot.innerHTML = `<div class="nb-chip">Tippe neben die roten Zonen, um Krieger abzusetzen</div><div class="nb-row">${Object.keys(U).filter(k => k in battle.left).map(k => `<button class="nb-b nb-tbtn ${pickU === k ? 'on' : ''}" data-nbu="${k}"><img src="${iconURL('u', k)}" alt=""><span data-nbn="${k}">×${battle.left[k]}</span></button>`).join('')}</div>`;
    } else {
      top.innerHTML = `<button class="nb-b" data-nb="back">‹ Spiele</button><span class="nb-chip" data-nbres></span>`;
      let card = '';
      if (placing) card = `<div class="nb-card"><b>${B[placing].n} setzen</b><small>Tippe auf ein freies Feld im markierten Bereich. ${placing === 'wall' ? 'Du kannst mehrere nacheinander setzen.' : ''}</small><button class="nb-b" data-nb="cancel">Fertig</button></div>`;
      else if (moving) card = `<div class="nb-card"><b>${B[moving.k].n} verschieben</b><small>Tippe auf den neuen Platz.</small><button class="nb-b" data-nb="cancel">Abbrechen</button></div>`;
      else if (sel) {
        const d = B[sel.k], max = sel.l >= MAXLV;
        const info = sel.k === 'mine' || sel.k === 'reaktor' ? ` · ${rate(sel)}/s` : sel.k === 'hangar' ? ` · ${armyCap()} Plätze gesamt` : d.def ? ` · Schaden ${Math.round(d.def.dmg * lvMul(Math.max(1, sel.l)))}` : '';
        card = `<div class="nb-card"><b>${d.n} · Stufe ${sel.l}${info}</b><small>${d.d}</small><div class="nb-row">
          ${sel.up ? '<button class="nb-b" disabled>Wird gebaut …</button>' : max ? '<button class="nb-b" disabled>Maximale Stufe</button>' : `<button class="nb-b go" data-nb="up">Ausbauen ${costTxt(d.res, d.cost[sel.l])}</button>`}
          <button class="nb-b" data-nb="move">Verschieben</button>${sel.k === 'fabrik' || sel.k === 'hangar' ? '<button class="nb-b" data-nb="army">Heer</button>' : ''}</div></div>`;
      }
      bot.innerHTML = card + `<div class="nb-row"><button class="nb-b" data-nb="build">🔨 Bauen</button><button class="nb-b" data-nb="army">🪓 Heer</button><button class="nb-b" data-nb="collect">Einsammeln</button><button class="nb-b go" data-nb="map">⚔️ Angriff</button></div>`;
    }
    renderSheet(); hud();
  }
  function hud() {
    const r = page.querySelector('[data-nbres]'); if (r) r.innerHTML = `🪙 ${num(S.c)} &nbsp;🍺 ${num(S.e)} &nbsp;<small>/ ${num(cap())}</small> &nbsp;⚔️ ${armyUsed()}/${armyCap()} &nbsp;🔨 ${BUILDERS - busy()}/${BUILDERS}`;
    const b = page.querySelector('[data-nbbt]'); if (b && battle) { const t = Math.max(0, Math.ceil(battle.time)); b.textContent = `${NAMES[battle.n]} · ${Math.round(battle.down / battle.total * 100)} % · ${'★'.repeat(battle.stars)}${'☆'.repeat(3 - battle.stars)} · ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }
  }
  function renderSheet() {
    const el = page.querySelector('.nb-sheet'); el.hidden = !sheet; if (!sheet) return;
    const head = t => `<h3><span>${t}</span><button class="nb-b" data-nb="close">✕</button></h3>`;
    const scroll = el.scrollTop;
    if (sheet === 'build') el.innerHTML = head('Bauen') + `<div class="nb-grid">${Object.keys(B).filter(k => k !== 'kern').map(k => { const d = B[k], max = d.count[kernLv() - 1], n = count(k); return `<div class="nb-item"><img src="${iconURL('b', k)}" alt=""><b>${d.n} (${n}/${max})</b><small>${d.d}</small><button class="nb-b" data-nbbuild="${k}" ${n >= max ? 'disabled' : ''}>${max === 0 ? 'Ab Jarlshalle ' + (d.count.findIndex(v => v > 0) + 1) : costTxt(d.res, d.cost[0])}</button></div>`; }).join('')}</div>`;
    else if (sheet === 'army') el.innerHTML = head(`Dein Heer ${armyUsed()}/${armyCap()} · 🍺 ${num(S.e)}`) + `<div class="nb-grid">${Object.keys(U).map(k => { const u = U[k], ok = factoryLv() >= u.lv; return `<div class="nb-item"><img src="${iconURL('u', k)}" alt=""><b>${u.n} ×${S.army[k] || 0}</b><small>${u.d}<br>${u.space} Platz · ❤ ${u.hp} · ⚔ ${u.dmg}</small>${ok ? `<div class="nb-row"><button class="nb-b" data-nbtrain="${k}:1">+1 🍺${u.cost}</button><button class="nb-b" data-nbtrain="${k}:5">+5</button></div>` : `<button class="nb-b" disabled>Kriegerhalle Stufe ${u.lv}</button>`}</div>`; }).join('')}</div>`;
    else if (sheet === 'map') el.innerHTML = head('Seekarte: feindliche Festungen') + `<div class="nb-grid">${NAMES.map((n, i) => { const open = i === 0 || (S.stars[i - 1] || 0) > 0, st = S.stars[i] || 0; return `<div class="nb-item"><b>${i + 1}. ${n}</b><span style="color:#ffd23f;font-size:20px">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span><small>Beute bis 🪙 ${num(loot(i))} und 🍺 ${num(loot(i))}</small><button class="nb-b go" data-nbfight="${i}" ${open ? '' : 'disabled'}>${open ? 'Angreifen' : '🔒'}</button></div>`; }).join('')}</div>`;
    else if (sheet === 'result') { const r = battle.result; el.innerHTML = `<div style="text-align:center"><h2 style="margin:6px 0">${r.stars ? 'SIEG!' : 'Rückzug'}</h2><div style="font-size:44px;color:#ffd23f">${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</div><p>${r.pct} % zerstört</p><p>+🪙 ${num(r.c)} &nbsp; +🍺 ${num(r.e)}</p>${r.full ? '<p><small>Dein Lager ist voll – baue Schatzkammern.</small></p>' : ''}<button class="nb-b go" data-nb="home">Zurück ins Dorf</button></div>`; }
    el.scrollTop = scroll;
  }
  function startBattle(n) {
    if (!armyUsed()) { sheet = 'army'; ui(); return say('Heuere zuerst Krieger an.'); }
    const army = {}; for (const k in U) if (S.army[k] > 0) army[k] = S.army[k];
    battle = newBattle(n, army); pickU = Object.keys(army)[0]; sheet = null; sel = placing = moving = null; floats = []; fit(); ui();
  }
  function endBattle() {
    const bt = battle; if (!bt || bt.result) return;
    if (!bt.started) { battle = null; sheet = null; fit(); return ui(); }
    bt.over = true; const f = bt.down / bt.total, first = bt.stars > (S.stars[bt.n] || 0);
    const gain = Math.round(loot(bt.n) * f), c = Math.min(gain, Math.max(0, cap() - S.c)), e = Math.min(gain, Math.max(0, cap() - S.e));
    S.c += c; S.e += e; if (first) S.stars[bt.n] = bt.stars;
    for (const k in bt.left) S.army[k] = bt.left[k]; // abgesetzte Krieger sind verbraucht
    bt.result = { stars: bt.stars, pct: Math.round(f * 100), c, e, full: c < gain || e < gain }; sheet = 'result'; save(true); ui();
  }
  function onClick(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const D = b.dataset;
    if (D.nbbuild) { placing = D.nbbuild; sel = moving = null; sheet = null; ghost = null; return ui(); }
    if (D.nbtrain) { const [k, n] = D.nbtrain.split(':'); let done = 0; for (let i = 0; i < +n; i++) { if (armyUsed() + U[k].space > armyCap()) { if (!done) say('Das Heerlager ist voll.'); break; } if (!pay('e', U[k].cost)) break; S.army[k] = (S.army[k] || 0) + 1; done++; } if (done) save(); return ui(); }
    if (D.nbfight) return startBattle(+D.nbfight);
    if (D.nbu) { pickU = D.nbu; return ui(); }
    const a = D.nb;
    if (a === 'turnl' || a === 'turnr') { cam.yaw += (a === 'turnl' ? -1 : 1) * Math.PI / 4; return; }
    if (a === 'back') close();
    else if (a === 'build' || a === 'army' || a === 'map') { sheet = a; placing = moving = null; ui(); }
    else if (a === 'close') { sheet = null; ui(); }
    else if (a === 'cancel') { placing = moving = ghost = null; ui(); }
    else if (a === 'up' && sel) upgrade(sel);
    else if (a === 'move' && sel) { moving = sel; ghost = null; ui(); }
    else if (a === 'collect') { let n = 0; for (const o of S.b) if (o.k === 'mine' || o.k === 'reaktor') n += collect(o); if (n) save(); else say('Noch nichts zum Einsammeln oder Lager voll.'); hud(); }
    else if (a === 'endbattle') endBattle();
    else if (a === 'home') { battle = null; sheet = null; fit(); ui(); }
  }
  function tap(sx, sy) {
    const p = unIso(sx, sy), x = Math.floor(p.x), y = Math.floor(p.y);
    if (sheet) return;
    if (battle) {
      if (battle.over) return;
      if (!(battle.left[pickU] > 0)) pickU = Object.keys(battle.left).find(k => battle.left[k] > 0) || pickU;
      const first = !battle.started;
      if (!deploy(battle, pickU, p.x, p.y)) { if (battle.left[pickU] > 0) say('Zu nah an den Gebäuden.'); return; }
      if (first || !(battle.left[pickU] > 0)) { if (!(battle.left[pickU] > 0)) pickU = Object.keys(battle.left).find(k => battle.left[k] > 0) || pickU; ui(); }
      else { const n = page.querySelector(`[data-nbn="${pickU}"]`); if (n) n.textContent = '×' + battle.left[pickU]; }
      return;
    }
    if (placing || moving) {
      const s = B[placing || moving.k].s, gx = Math.round(p.x - s / 2), gy = Math.round(p.y - s / 2);
      if (placing) return place(gx, gy);
      if (!canPlace(moving.k, gx, gy, moving)) { ghost = { x: gx, y: gy }; return say('Hier ist kein Platz.'); }
      moving.x = gx; moving.y = gy; sel = moving; moving = ghost = null; save(); return ui();
    }
    const o = buildingAt(S.b, x, y);
    if (o && (o.k === 'mine' || o.k === 'reaktor') && o.buf >= 20 && !o.up && collect(o)) save();
    sel = o || null; ui();
  }
  function fit() { cam.x = N / 2; cam.y = N / 2; cam.yaw = Math.PI / 4; cam.dist = W < H ? Math.min(75, (battle ? 29 : 25) / Math.max(0.35, W / H)) : battle ? 41 : 34; }
  function size() { if (!page || page.hidden) return; dpr = Math.min(2, devicePixelRatio || 1); W = page.clientWidth; H = page.clientHeight; over.width = W * dpr; over.height = H * dpr; R.setPixelRatio(Math.min(1.75, dpr)); R.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); }
  function zoom(f) { cam.dist = Math.max(10, Math.min(80, cam.dist / f)); }
  const clampCam = () => { cam.x = Math.max(2, Math.min(N - 2, cam.x)); cam.y = Math.max(2, Math.min(N - 2, cam.y)); };
  function bindPointer() {
    const pts = new Map(); let moved = 0, pinch = 0, twist = null;
    over.addEventListener('contextmenu', e => e.preventDefault());
    over.addEventListener('pointerdown', e => { over.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = e.button === 2 ? 99 : 0; else { moved = 99; pinch = 0; twist = null; } });
    over.addEventListener('pointermove', e => {
      const o = pts.get(e.pointerId);
      if ((placing || moving) && !o) { const p = unIso(e.clientX, e.clientY), s = B[placing || moving.k].s; ghost = { x: Math.round(p.x - s / 2), y: Math.round(p.y - s / 2) }; }
      if (!o) return;
      const dx = e.clientX - o[0], dy = e.clientY - o[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { // zwei Finger: zoomen und drehen
        const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), an = Math.atan2(b[1] - a[1], b[0] - a[0]);
        if (pinch) zoom(d / pinch); pinch = d; if (twist != null) cam.yaw += Math.atan2(Math.sin(an - twist), Math.cos(an - twist)); twist = an; return;
      }
      if (e.buttons & 2) { cam.yaw -= dx * 0.008; return; } // rechte Maustaste: drehen
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 8) { const p0 = unIso(o[0], o[1]), p1 = unIso(e.clientX, e.clientY); if (p0.x > -90 && p1.x > -90) { cam.x += p0.x - p1.x; cam.y += p0.y - p1.y; clampCam(); } }
    });
    const up = e => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); pinch = 0; twist = null; if (e.type === 'pointerup' && !pts.size && moved <= 8) tap(e.clientX, e.clientY); };
    over.addEventListener('pointerup', up); over.addEventListener('pointercancel', up);
    over.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.12 : 0.89); }, { passive: false });
  }
  let sec = 0, autoSave = 0;
  function frame(ts) {
    if (!page || page.hidden) { raf = 0; return; }
    const dt = Math.min(0.1, last ? (ts - last) / 1000 : 0.016); last = ts; clock += dt;
    // Produktion nach echter Zeit, auch wenn der Tab im Hintergrund war
    const now = Date.now(), real = Math.min(8 * 3600, (now - (S.seen || now)) / 1000); S.seen = now; produce(Math.max(0, real));
    for (const f of floats) { f.y -= 28 * dt; f.l -= dt; } floats = floats.filter(f => f.l > 0);
    if (battle) { stepBattle(battle, dt); if (battle.over && !battle.result) { battle.endT = (battle.endT || 0) + dt; if (battle.endT > 1.4) endBattle(); } }
    sec += dt; autoSave += dt;
    if (sec > 0.25) { sec = 0; if (finishUps()) { say('Ausbau fertig!'); save(); ui(); } else hud(); }
    if (autoSave > 30 && !battle) { autoSave = 0; save(); }
    render(dt); raf = requestAnimationFrame(frame);
  }
  let opening = false;
  const loadThree = () => (window.THREE ? Promise.resolve() : new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'three.min.js?v=158'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); }));
  async function open() {
    if (opening) return; opening = true;
    try {
      await loadThree();
      if (!page) {
        const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
        const el = document.createElement('main'); el.id = 'nordfeste'; el.hidden = true;
        el.innerHTML = '<canvas></canvas><canvas class="nb-over"></canvas><div class="nb-turn"><button class="nb-b" data-nb="turnl" aria-label="Nach links drehen">⟲</button><button class="nb-b" data-nb="turnr" aria-label="Nach rechts drehen">⟳</button></div><div class="nb-top"></div><div class="nb-bottom"></div><div class="nb-sheet" hidden></div>';
        cv = el.querySelector('canvas'); over = el.querySelector('.nb-over'); ctx = over.getContext('2d');
        initScene(); // wirft, wenn das Gerät kein WebGL kann
        page = el; document.body.insertBefore(page, q('#picker'));
        bindPointer(); page.addEventListener('click', onClick);
        addEventListener('resize', size);
        document.addEventListener('visibilitychange', () => { if (document.hidden && page && !page.hidden) save(true); });
      }
      if (!konto() || (await load()) === false) { say('Nordfeste ist noch im Test.'); return; }
      battle = null; sel = placing = moving = sheet = null;
      const hub = q('#hub'); if (hub) hub.hidden = true;
      page.hidden = false; size(); fit(); ui(); last = 0; if (!raf) raf = requestAnimationFrame(frame);
    } catch (e) { console.error(e); say('Nordfeste konnte nicht starten. Dein Gerät braucht 3D-Grafik (WebGL).'); }
    finally { opening = false; }
  }
  function close() { if (battle) endBattle(); save(true); if (page) page.hidden = true; const hub = q('#hub'); if (hub) hub.hidden = false; }
  document.addEventListener('click', e => { if (e.target.closest('[data-nf-open]')) open(); });
  window.Nordfeste = { open, isOpen: () => !!(page && !page.hidden), _dbg: { B, U, enemy, newBattle, stepBattle, deploy, canDeploy, state: () => S, battle: () => battle, start: startBattle, ui, fit, cam } };
})();
