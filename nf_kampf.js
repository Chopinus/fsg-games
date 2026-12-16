// Nordfeste – Kampfsystem ohne Grafik. Ein System für alle Modi:
// Seite 0 greift Gebäude an, Seite 1 verteidigt (Monsterwellen: Seite 0 greift dein Dorf an, deine Helden sind Seite 1).
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('./nf_daten.js')); else root.NFK = make(root.NFD); })(this, D => {
  const { B, U, H, N } = D;
  const lvB = l => 1 + 0.2 * (Math.max(1, l) - 1), lvBD = l => 1 + 0.13 * (Math.max(1, l) - 1), lvU = l => 1 + 0.2 * (Math.max(1, l) - 1);
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const distB = (x, y, o) => Math.hypot(Math.max(o.x - x, 0, x - o.x - o.s), Math.max(o.y - y, 0, y - o.y - o.s));
  const solid = o => o.hp > 0 && !o.trap;
  const counts = o => !o.wall && !o.trap;

  // enc = Begegnung (NFR.encounter), L = Ausrüstung (NFR.loadout), village = eigenes Dorf bei Verteidigung
  function create(enc, L, village, seed) {
    const rnd = D.rng((seed || 1) * 7 + 3);
    const src = enc.defense ? village : enc.bs;
    const bs = src.filter(o => o.l > 0 || !enc.defense).map(o => {
      const d = B[o.k], l = Math.max(1, o.l), rb = 1 + (o.r || 0) * 0.04;
      const hp = Math.round(d.hp * lvB(l) * (enc.defense ? rb * 1.5 : (enc.pvp ? rb : 1) * (enc.hpx || 1)));
      return { id: o.id, k: o.k, x: o.x, y: o.y, s: d.s, l, hp, max: hp, cd: 0, ang: 0.6, stun: 0, slow: 0, hit: 0, atk: 0, wall: o.k === 'palisade', trap: !!d.trap, dm: lvBD(l) * (enc.defense ? rb * (L.god === 'thor' ? 1.08 : 1) : (enc.pvp ? rb : 1) * (enc.dmx || 1)), armed: 1 };
    });
    const bt = {
      enc, L, bs, units: [], shots: [], ev: [], zones: [], left: { ...L.army }, heroLeft: Object.keys(L.heroes), runen: { ...L.runen },
      time: enc.defense ? 600 : 180, t: 0, started: false, over: false, down: 0, stars: 0, core: false, grid: null, uid: 0, rnd,
      total: Math.max(1, bs.filter(counts).length), used: {}, died: {}, spells: {}, heroUses: 0, bossDmg: 0, wave: 0, waveT: 3, defense: !!enc.defense,
    };
    if (enc.boss) {
      const c = N / 2; const u = spawn(bt, enc.boss.k, c + 3.2, c + 3.2, 1, enc.boss.lv);
      const m = enc.boss.mega ? 40 : 3.2; u.hp = u.max = Math.round(u.max * m); u.dmg *= enc.boss.mega ? 0.7 : 0.75 * (enc.dmx || 1); u.boss = 1; u.scale = enc.boss.mega ? 2.2 : 1.7; u.home = { x: u.x, y: u.y }; u.air = 0;
    }
    if (bt.defense) { bt.started = true; for (const k of bt.heroLeft.slice(0, 2)) hero(bt, k, N / 2 + (bt.units.length ? 1.5 : -1.5), N / 2 + 3.5, 1); }
    return bt;
  }

  function stats(bt, k, lvOverride) {
    const u = U[k], m = (bt.L.units && bt.L.units[k]) || { lv: 1 }, lv = lvOverride || m.lv || 1;
    let hp = u.hp * lvU(lv), dmg = u.dmg * lvU(lv), v = u.v, r = u.r, power = 1;
    if (m.spec === 'a' || m.meister) { dmg *= 1.22; if (u.heal) power *= 1.25; }
    if (m.spec === 'b' || m.meister) { if (k === 'bogen') r += 0.8; else if (k === 'gnom' || k === 'ramme') v *= 1.25; else hp *= 1.28; }
    const be = 1 + (m.bond || 0) * 0.04 + (m.variant ? D.VARIANT.bonus : 0); hp *= be; dmg *= be;
    return { hp, dmg, v, r, power, lv, m };
  }
  function spawn(bt, k, x, y, side, lvOverride) {
    const u = U[k], st = side === 0 && !bt.defense ? stats(bt, k, lvOverride) : { hp: u.hp * lvU(lvOverride || 1), dmg: u.dmg * lvU(lvOverride || 1), v: u.v, r: u.r, power: 1, lv: lvOverride || 1, m: {} };
    const o = { id: ++bt.uid, k, side, x, y, hp: st.hp, max: st.hp, dmg: st.dmg, v: st.v, r: st.r, rate: u.rate, power: st.power, lv: st.lv, spec: st.m.spec || null, variant: st.m.variant || 0,
      air: u.air || 0, cd: 0, tg: null, path: null, rep: 0, block: null, dir: 0, moving: 0, atk: 0, hit: 0, born: bt.t, buff: 0, haste: 0, slow: 0, shield: 0, stun: 0, under: 0, hop: 0, sum: 3, revive: u.revive ? 1 : 0, rebirth: u.rebirth ? 1 : 0, kills: 0, scale: 1, heads: 3 };
    bt.units.push(o); bt.ev.push({ t: 'spawn', u: o });
    return o;
  }
  function hero(bt, k, x, y, side) {
    const i = bt.heroLeft.indexOf(k); if (i < 0) return null; bt.heroLeft.splice(i, 1);
    const h = H[k], m = bt.L.heroes[k], god = bt.L.god === 'odin' ? 1.15 : 1, bl = bt.L.bless.includes('hero') ? 1.4 : 1;
    const lv = 1 + 0.075 * (m.l - 1), hp = h.hp * lv * (1 + 0.07 * m.tal[1]) * (1 + m.eq.hp) * god * bl, dmg = h.dmg * lv * (1 + 0.06 * m.tal[0]) * (1 + m.eq.dmg) * god * bl;
    const o = { id: ++bt.uid, k, hero: 1, side, x, y, hp, max: hp, dmg, v: h.v, r: h.r, rate: h.rate, power: (1 + 0.08 * m.tal[2]) * (1 + m.eq.aura), lv: m.l, spec: null, air: 0, cd: 0, tg: null, path: null, rep: 0, block: null, dir: 0, moving: 0, atk: 0, hit: 0, born: bt.t, buff: 0, haste: 0, slow: 0, shield: 0, stun: 0, under: 0, hop: 0, kills: 0, scale: 1.25,
      scd: 4, sMax: h.cd * (1 - 0.04 * m.tal[2]) * (1 - Math.min(0.5, m.eq.cd)) * (bt.L.fest === 'held' ? 0.7 : 1), home: side === 1 ? { x, y } : null };
    bt.units.push(o); bt.ev.push({ t: 'spawn', u: o });
    if (k === 'skadi') { const w = spawn(bt, 'wolfi', x + 0.6, y + 0.3, side, 1); w.hp = w.max = w.max * lv; w.dmg *= lv; }
    return o;
  }
  function ability(bt, o) {
    if (bt.over || !o.hero || o.hp <= 0 || o.scd > 0) return false;
    o.scd = o.sMax; bt.heroUses++; const p = o.power; bt.ev.push({ t: 'skill', u: o, k: o.k });
    const mine = bt.units.filter(u => u.side === o.side && u.hp > 0);
    if (o.k === 'torvald') for (const u of mine) { if (dist(u.x, u.y, o.x, o.y) < 7) { u.buff = 8 * p; u.haste = 8 * p; } }
    else if (o.k === 'skadi') { const tg = o.tg && o.tg.hp > 0 ? center(o.tg) : o; bt.zones.push({ k: 'regen', x: tg.x, y: tg.y, r: 2.6, l: 2.5, dps: o.dmg * 2.4 * p, side: o.side, tick: 0 }); }
    else if (o.k === 'astrid') { bt.zones.push({ k: 'heil', x: o.x, y: o.y, r: 3.4, l: 4, hps: o.max * 0.09 * p, side: o.side, tick: 0 }); if (o.side === 0) for (const b of bt.bs) if (b.hp > 0 && distB(o.x, o.y, b) < 5) b.slow = 6 * p; }
    else if (o.k === 'brokk') { const g = spawn(bt, 'geschuetz', o.x + 0.7, o.y + 0.7, o.side, 1); g.hp = g.max = o.max * 0.5 * p; g.dmg = o.dmg * 0.8 * p; g.life = 20; }
    return true;
  }
  const center = o => (o.s ? { x: o.x + o.s / 2, y: o.y + o.s / 2 } : { x: o.x, y: o.y });

  function canDeploy(bt, x, y) {
    if (x < 0.2 || y < 0.2 || x >= N - 0.2 || y >= N - 0.2) return false;
    const m = bt.enc.weather === 'ebbe' ? 0.5 : 1.2;
    return !bt.bs.some(o => solid(o) && distB(x, y, o) < (o.wall ? m * 0.6 : m));
  }
  function deploy(bt, k, x, y) {
    if (bt.over || bt.defense || !canDeploy(bt, x, y)) return false;
    if (H[k]) { if (bt.units.filter(u => u.hero).length + (bt.heroDead || 0) >= 2) return false; if (!hero(bt, k, x, y, 0)) return false; bt.started = true; return true; }
    if (!(bt.left[k] > 0)) return false;
    bt.left[k]--; bt.used[k] = (bt.used[k] || 0) + 1;
    if (!bt.started) { bt.started = true; if (bt.L.bless.includes('extra')) for (let i = 0; i < 6; i++) spawn(bt, 'skelett', x + bt.rnd() - 0.5, y + bt.rnd() - 0.5, 0, Math.max(1, bt.enc.tier || 1)); }
    spawn(bt, k, x, y, 0);
    return true;
  }
  function cast(bt, k, x, y) {
    if (bt.over || !(bt.runen[k] > 0)) return false;
    bt.runen[k]--; bt.spells[k] = (bt.spells[k] || 0) + 1; const s = D.SPELLS[k];
    if (k === 'heil') bt.zones.push({ k: 'heil', x, y, r: s.r, l: 6, hps: 110, pct: 0.05, side: bt.defense ? 1 : 0, tick: 0 });
    else if (k === 'wut') bt.zones.push({ k: 'wut', x, y, r: s.r, l: 8, side: bt.defense ? 1 : 0, tick: 0 });
    else if (bt.defense) { for (const u of bt.units) if (u.side === 0 && dist(u.x, u.y, x, y) < s.r) u.stun = 5; bt.zones.push({ k: 'frost', x, y, r: s.r, l: 5, side: 1, tick: 0 }); }
    else { for (const o of bt.bs) if (o.hp > 0 && distB(x, y, o) < s.r) o.stun = 5; bt.zones.push({ k: 'frost', x, y, r: s.r, l: 5, side: 0, tick: 0 }); }
    bt.ev.push({ t: 'spell', k, x, y, r: s.r });
    return true;
  }

  // ---------- Wege ----------
  function gridOf(bt) { if (bt.grid) return bt.grid; const g = new Array(N * N).fill(null); for (const o of bt.bs) if (solid(o)) for (let i = 0; i < o.s; i++) for (let j = 0; j < o.s; j++) g[(o.y + j) * N + o.x + i] = o; return (bt.grid = g); }
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
  function findPath(bt, u, tx, ty, tg, reach) {
    const g = gridOf(bt), start = Math.floor(u.y) * N + Math.floor(u.x), cost = new Float32Array(N * N).fill(1e9), from = new Int32Array(N * N).fill(-1), heap = [];
    const push = (f, i) => { heap.push([f, i]); let c = heap.length - 1; while (c) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { let l = c * 2 + 1, r = l + 1, m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return top; };
    cost[start] = 0; push(0, start);
    const wallCost = u.k === 'gnom' || u.k === 'ramme' ? 1 : 8;
    let guard = 0;
    while (heap.length && guard++ < 2500) {
      const c = pop()[1], cx = c % N, cy = (c / N) | 0;
      if (tg ? distB(cx + 0.5, cy + 0.5, tg) <= reach : dist(cx + 0.5, cy + 0.5, tx, ty) <= reach) { const p = []; for (let i = c; i !== start && i >= 0; i = from[i]) p.push(i); return p.reverse(); }
      for (const [dx, dy] of DIRS) {
        const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= N || y >= N) continue;
        const i = y * N + x, o = g[i]; if (o && o !== tg && !o.wall) continue;
        if (dx && dy && (g[cy * N + x] || g[y * N + cx])) continue;
        const nc = cost[c] + (dx && dy ? 1.41 : 1) + (o && o.wall ? wallCost : 0);
        if (nc < cost[i]) { cost[i] = nc; from[i] = c; push(nc + dist(x + 0.5, y + 0.5, tx, ty), i); }
      }
    }
    return null;
  }

  // ---------- Platz halten: niemand steht in einem anderen ----------
  const radius = u => { if (u.boss) return 0.75; const s = U[u.k] ? U[u.k].space || 1 : 2; return s >= 12 ? 0.55 : s >= 8 ? 0.45 : s >= 4 ? 0.36 : 0.27; };
  // steht dort ein Gebäude oder eine Mauer?
  function occupied(bt, x, y, m) {
    if (x < 0.15 || y < 0.15 || x > N - 0.15 || y > N - 0.15) return true;
    const g = gridOf(bt), at = (a, b) => g[(b | 0) * N + (a | 0)];
    return !!(at(x - m, y - m) || at(x + m, y - m) || at(x - m, y + m) || at(x + m, y + m));
  }
  // steht schon jemand (kämpfend) so nah, dass man ineinander wäre?
  const crowded = (bt, u) => bt.units.some(v => v !== u && v.hp > 0 && v.set && !(v.under > 0) && !v.air === !u.air && dist(u.x, u.y, v.x, v.y) < (radius(u) + radius(v)) * 0.85);
  const freeSpot = (bt, u, x, y) => (u.air || !occupied(bt, x, y, 0.1)) && !bt.units.some(v => v !== u && v.hp > 0 && v.spot && !v.air === !u.air && dist(x, y, v.spot.x, v.spot.y) < (radius(u) + radius(v)) * 0.9);
  // nächster freier Angriffsplatz rund um das Ziel (zwei Reihen)
  function findSpot(bt, u, tg, reach) {
    const s = tg.s, step = radius(u) * 1.95, mid = center(tg), far = dist(u.x, u.y, mid.x, mid.y) + 0.3;
    let best = null, bd = 1e9;
    for (const off of [Math.max(0.15, reach - 0.12), reach * 0.5]) {
      const arc = off * Math.PI / 2, side = s + arc, n = Math.max(4, Math.floor(side * 4 / step));
      for (let i = 0; i < n; i++) {
        const t = i * side * 4 / n, q = Math.floor(t / side) % 4, p = t - q * side;
        // ein Viertel: gerade Kante, dann runde Ecke; die anderen drei sind gedreht
        let lx, ly;
        if (p < s) { lx = p - s / 2; ly = -s / 2 - off; } else { const a = (p - s) / off - Math.PI / 2; lx = s / 2 + Math.cos(a) * off; ly = -s / 2 + Math.sin(a) * off; }
        for (let r = 0; r < q; r++) { const h = lx; lx = -ly; ly = h; }
        const x = mid.x + lx, y = mid.y + ly, d = dist(u.x, u.y, x, y);
        if (d >= bd || (tg.wall && d > far)) continue; // an Mauern nur auf der eigenen Seite
        if (freeSpot(bt, u, x, y)) { best = { x, y, tg }; bd = d; }
      }
      if (best) break;
    }
    return best;
  }
  function nudge(bt, u, dx, dy) {
    const ghost = u.air || (U[u.k] || {}).burrow || occupied(bt, u.x, u.y, 0);
    if (ghost || !occupied(bt, u.x + dx, u.y + dy, 0.05)) { u.x += dx; u.y += dy; }
    else if (!occupied(bt, u.x + dx, u.y, 0.05)) u.x += dx;
    else if (!occupied(bt, u.x, u.y + dy, 0.05)) u.y += dy;
    u.x = Math.max(0.15, Math.min(N - 0.15, u.x)); u.y = Math.max(0.15, Math.min(N - 0.15, u.y));
  }
  function spread(bt, dt) {
    const list = bt.units.filter(u => u.hp > 0 && !(u.under > 0));
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j]; if (!a.air !== !b.air) continue;
      let min = radius(a) + radius(b); if (a.side !== b.side) min = Math.min(min, 0.5); // Gegner müssen sich noch treffen können
      let dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) >= min || Math.abs(dy) >= min) continue;
      let d = Math.hypot(dx, dy); if (d >= min) continue;
      if (d < 0.001) { dx = Math.cos(a.id * 2.4); dy = Math.sin(a.id * 2.4); d = 1; }
      const wa = a.boss ? 0.05 : a.set ? 0.2 : 1, wb = b.boss ? 0.05 : b.set ? 0.2 : 1, push = Math.min(min - Math.min(d, min), 3 * dt) / (wa + wb);
      nudge(bt, a, -dx / d * push * wa, -dy / d * push * wa); nudge(bt, b, dx / d * push * wb, dy / d * push * wb);
    }
  }

  // ---------- Schaden ----------
  function hurtB(bt, o, d, src) {
    if (o.hp <= 0 || o.trap) return;
    if (src) { const u = U[src.k]; if (u) { if (o.wall && u.wallx) d *= u.wallx; else if (!o.wall && u.bx) d *= u.bx; } }
    o.hp -= d; o.hit = 0.14;
    if (o.hp > 0) return;
    o.hp = 0; bt.grid = null; bt.ev.push({ t: 'bdie', b: o });
    if (!counts(o)) return;
    bt.down++; if (o.k === 'halle') bt.core = true;
    bt.stars = (bt.down * 2 >= bt.total ? 1 : 0) + (bt.core ? 1 : 0) + (bt.down === bt.total ? 1 : 0);
    if (src && U[src.k] && U[src.k].grow) { src.kills++; src.dmg *= 1 + U[src.k].grow; const g = src.max * U[src.k].grow; src.max += g; src.hp += g; src.scale = Math.min(1.5, 1 + src.kills * 0.025); }
  }
  function hurtU(bt, u, d, kind) {
    if (u.hp <= 0 || u.under > 0) return;
    const def = U[u.k] || {};
    if (def.armor) d *= 1 - def.armor;
    if (u.shield > 0) d *= kind === 'ranged' ? 0.6 : 0.85;
    if (u.boss) { bt.bossDmg += Math.min(d, u.hp); }
    u.hp -= d; u.hit = 0.14;
    if (def.heads && u.hp > 0) { const n = Math.min(7, 3 + Math.floor((1 - u.hp / u.max) * 5)); if (n > u.heads) { u.heads = n; u.dmg *= 1.1; u.hp = Math.min(u.max, u.hp + u.max * 0.04); bt.ev.push({ t: 'grow', u }); } }
    if (u.hp > 0) return;
    if (u.rebirth > 0) { u.rebirth--; u.hp = u.max * (u.spec === 'b' ? 0.75 : 0.5); u.stun = 2; u.under = 2; bt.ev.push({ t: 'rebirth', u }); return; }
    u.hp = 0; if (u.hero) bt.heroDead = (bt.heroDead || 0) + 1;
    if (u.side === 0 && !bt.defense && !H[u.k] && !U[u.k].hidden && !u.revived) bt.died[u.k] = (bt.died[u.k] || 0) + 1;
    bt.ev.push({ t: 'die', u });
  }
  const aoeU = (bt, x, y, r, d, side, air, ground, kind, big) => { for (const u of bt.units) if (u.side === side && u.hp > 0 && (u.air ? air : ground) && dist(u.x, u.y, x, y) <= r) hurtU(bt, u, d * (big && U[u.k] && U[u.k].space >= 5 ? big : 1), kind); };
  const aoeB = (bt, x, y, r, d, src, skip) => { for (const o of bt.bs) if (o !== skip && solid(o) && distB(x, y, o) <= r) hurtB(bt, o, d, src); };

  // ---------- Einheiten ----------
  function nearestUnit(bt, u, side, range, airOk) { let best = null, bd = range; for (const v of bt.units) if (v.side === side && v.hp > 0 && !(v.under > 0) && (airOk || !v.air)) { const d = dist(u.x, u.y, v.x, v.y); if (d < bd) { bd = d; best = v; } } return best; }
  function pickB(bt, u) {
    const def = U[u.k] || {}; let best = null, bd = 1e9;
    const pref = o => def.pref === 'def' ? !!B[o.k].def : def.pref === 'res' ? o.k === 'mine' || o.k === 'brauerei' || o.k === 'speicher' : def.pref === 'wall' ? o.wall : false;
    let any = false; if (def.pref) for (const o of bt.bs) if (solid(o) && pref(o)) { any = true; break; }
    for (const o of bt.bs) {
      if (!solid(o)) continue; if (any ? !pref(o) : o.wall) continue;
      let d = distB(u.x, u.y, o); if (def.dive) d = o.k === 'halle' ? d * 0.2 : B[o.k].def ? d * 0.6 : d;
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  const flies = u => u.air;
  function moveTo(bt, u, tx, ty, tg, reach, dt, sp) {
    let gx = tx, gy = ty; const def = U[u.k] || {};
    if (!u.air && !def.burrow && !u.hero0) {
      if (!u.path || u.rep <= 0) { u.path = findPath(bt, u, tx, ty, tg, reach) || []; u.rep = 1.6 + bt.rnd() * 0.6; }
      while (u.path.length && dist(u.path[0] % N + 0.5, ((u.path[0] / N) | 0) + 0.5, u.x, u.y) < 0.4) u.path.shift();
      if (u.path.length) {
        const c = u.path[0], o = gridOf(bt)[c];
        if (o && o.wall && o !== tg) {
          if (def.jump) u.hop = 0.5; // Wölfe springen
          else if (distB(u.x, u.y, o) <= Math.max(0.5, u.r) + 0.35 && u.side === 0) { u.block = o; u.moving = 0; return; }
        }
        gx = c % N + 0.5; gy = ((c / N) | 0) + 0.5;
      }
    }
    const d = dist(u.x, u.y, gx, gy) || 1, m = Math.min(d, sp * dt);
    u.x += (gx - u.x) / d * m; u.y += (gy - u.y) / d * m; u.dir = Math.atan2(gx - u.x, gy - u.y); u.moving = 1;
    if (def.burrow) { const o = gridOf(bt)[Math.floor(u.y) * N + Math.floor(u.x)]; u.under = o && o !== tg ? 0.15 : Math.max(0, u.under - dt); }
  }
  function shoot(bt, u, tg, d, kind, extra) {
    const from = { x: u.x, y: u.y, z: u.air ? 2.1 : u.k === 'sturm' || u.k === 'krake' ? 1.7 : 0.7 }, to = center(tg);
    bt.shots.push({ x: from.x, y: from.y, z: from.z, tx: to.x, ty: to.y, tz: tg.s ? 0.8 : tg.air ? 2 : 0.5, kind, p: 0, dur: Math.max(0.12, dist(from.x, from.y, to.x, to.y) / 14), d, side: u.side, tg, src: u, ...(extra || {}) });
  }
  function strike(bt, u, tg) {
    const def = U[u.k] || {}, h = H[u.k]; let dmg = u.dmg * (u.buff > 0 ? 1.35 : 1) * (u.side === 0 && !bt.defense && bt.L.god === 'thor' ? 1.08 : 1);
    if (u.side === 0 && bt.L.bless.includes('dmg')) dmg *= 1.2;
    if (def.rage && u.hp < u.max * 0.5) dmg *= 1.5;
    const shotKind = def.shot || (h && h.shot), isB = !!tg.s;
    u.atk = 0.45; bt.ev.push({ t: 'atk', u });
    if (def.boom) {
      for (const o of bt.bs) if (solid(o) && distB(u.x, u.y, o) <= def.boom) hurtB(bt, o, dmg * (u.spec === 'a' ? 1.3 : 1), u);
      if (!isB) aoeU(bt, u.x, u.y, def.boom, dmg, 1 - u.side, 0, 1, 'melee');
      bt.ev.push({ t: 'boom', x: u.x, y: u.y, r: def.boom }); hurtU(bt, u, 1e9); return;
    }
    if (def.vsAir && !isB && tg.air) dmg *= def.vsAir;
    if (def.chain) {
      let cur = tg, from = { x: u.x, y: u.y, z: 2.4 }; const hit = [];
      for (let i = 0; i < def.chain && cur; i++) {
        const p = center(cur), z = cur.s ? 0.9 : cur.air ? 2 : 0.5; bt.ev.push({ t: 'bolt', a: from, b: { x: p.x, y: p.y, z } }); hit.push(cur);
        if (cur.s) hurtB(bt, cur, dmg * Math.pow(0.85, i), u); else hurtU(bt, cur, dmg * Math.pow(0.85, i), 'ranged');
        from = { x: p.x, y: p.y, z };
        cur = isB ? bt.bs.find(o => solid(o) && !o.wall && !hit.includes(o) && distB(p.x, p.y, o) < 4) : bt.units.find(v => v.side !== u.side && v.hp > 0 && !hit.includes(v) && dist(v.x, v.y, p.x, p.y) < 4);
      }
      return;
    }
    if (def.multi && isB) { const n = def.multi + (u.spec === 'a' ? 1 : 0); const near = bt.bs.filter(o => solid(o) && !o.wall && distB(u.x, u.y, o) <= u.r + 0.8).slice(0, n); for (const o of near.length ? near : [tg]) shoot(bt, u, o, dmg, 'tinte'); return; }
    if (def.zap && isB) { tg.stun = Math.max(tg.stun, def.zap * (u.spec === 'a' ? 1.5 : 1)); for (const o of bt.bs) if (B[o.k].def && solid(o) && distB(u.x, u.y, o) < 2) o.stun = Math.max(o.stun, 1.2); }
    if (def.freeze) { if (isB) tg.stun = Math.max(tg.stun, def.freeze); bt.ev.push({ t: 'frost', x: u.x, y: u.y }); }
    if (shotKind) { shoot(bt, u, tg, dmg, shotKind, def.splash ? { splash: def.splash } : null); if (u.k === 'speerin' && u.spec === 'b') shoot(bt, u, tg, dmg * 0.5, shotKind); return; }
    if (isB) { hurtB(bt, tg, dmg, u); if (def.splash) aoeB(bt, center(tg).x, center(tg).y, def.splash, dmg * 0.5, u, tg); }
    else { hurtU(bt, tg, dmg, 'melee'); if (def.splash || def.multi) aoeU(bt, tg.x, tg.y, def.splash || 1.2, dmg * 0.5, tg.side, 0, 1, 'melee'); }
    bt.ev.push({ t: 'hit', x: isB ? (u.x + center(tg).x) / 2 : tg.x, y: isB ? (u.y + center(tg).y) / 2 : tg.y, k: u.k });
  }
  function stepUnit(bt, u, dt) {
    const def = U[u.k] || {}; u.cd -= dt; u.hit -= dt; u.atk -= dt; u.rep -= dt; u.buff -= dt; u.haste -= dt; u.slow -= dt; u.shield -= dt; u.hop -= dt; u.moving = 0;
    if (u.life != null) { u.life -= dt; if (u.life <= 0) { hurtU(bt, u, 1e9); return; } }
    if (u.stun > 0) { u.stun -= dt; if (def.rebirth && u.stun <= 0) u.under = 0; return; }
    u.set = 0; // wird 1, sobald die Einheit an ihrem Platz steht und kämpft
    if (u.hero) { u.scd -= dt; if (bt.defense && u.scd <= 0 && bt.units.some(v => v.side === 0 && v.hp > 0 && dist(u.x, u.y, v.x, v.y) < 5)) ability(bt, u); }
    if (def.aura) for (const v of bt.units) if (v !== u && v.side === u.side && dist(u.x, u.y, v.x, v.y) < 2.8) { if (def.aura === 'shield') v.shield = 0.3; else { v.haste = 0.3; if (u.spec === 'a') v.buff = 0.3; } }
    if (def.summon) { u.sum -= dt; if (u.sum <= 0) { u.sum = def.every; const n = u.spec === 'a' ? 3 : 2; if (bt.units.filter(v => v.k === 'skelett' && v.hp > 0).length < 14) for (let i = 0; i < n; i++) spawn(bt, 'skelett', u.x + bt.rnd() - 0.5, u.y + bt.rnd() - 0.5, u.side, u.lv); } }
    const sp = u.v * (u.haste > 0 ? 1.4 : 1) * (u.slow > 0 ? 0.55 : 1) * (bt.enc.weather === 'sturm' && u.air ? 0.75 : 1) * (u.side === 0 && bt.L.bless.includes('speed') ? 1.25 : 1);
    const rate = u.rate * (u.haste > 0 ? 0.8 : 1) * (u.slow > 0 ? 1.4 : 1);
    // Heiler
    if (def.heal) {
      let best = null, bd = 1; for (const v of bt.units) if (v !== u && v.side === u.side && v.hp > 0 && v.hp < v.max) { const f = v.hp / v.max; if (f < bd) { bd = f; best = v; } }
      const lead = best || bt.units.find(v => v.side === u.side && v.hp > 0 && v !== u && !U[v.k]?.heal);
      if (lead && dist(u.x, u.y, lead.x, lead.y) > u.r) moveTo(bt, u, lead.x, lead.y, null, u.r, dt, sp);
      else if (best && u.cd <= 0) { u.cd = rate; u.atk = 0.5; const h = def.heal * lvU(u.lv) * u.power; const r = u.spec === 'a' ? 2.4 : 1.6; for (const v of bt.units) if (v.side === u.side && v.hp > 0 && dist(v.x, v.y, best.x, best.y) < r) { v.hp = Math.min(v.max, v.hp + h); if (u.spec === 'b') v.shield = 1.5; } bt.ev.push({ t: 'heal', x: best.x, y: best.y, r }); }
      return;
    }
    // Gegner-Einheiten (Boss, Helden, Nahkampf unterwegs)
    const foeSide = 1 - u.side; let foe = null;
    if (u.boss) { foe = nearestUnit(bt, u, 0, 7, true); }
    else if (u.side === 1) foe = nearestUnit(bt, u, 0, u.hero ? 40 : 12, def.air_ok || (H[u.k] && H[u.k].air_ok) || u.air);
    else if (bt.defense) foe = nearestUnit(bt, u, 1, 2.5, true);
    else if (def.pref !== 'wall') { const f = nearestUnit(bt, u, 1, Math.max(2.5, u.r + 0.5), !!(def.air_ok || u.air || (H[u.k] && H[u.k].air_ok))); foe = f; }
    if (foe) {
      u.spot = null;
      const d = dist(u.x, u.y, foe.x, foe.y), reach = u.r + (u.boss ? 1 : 0.35);
      if (d <= reach) { u.set = 1; u.dir = Math.atan2(foe.x - u.x, foe.y - u.y); if (u.cd <= 0) { u.cd = rate; strike(bt, u, foe); } }
      else if (!def.still) moveTo(bt, u, foe.x, foe.y, null, reach, dt, sp);
      return;
    }
    if (u.boss) { if (dist(u.x, u.y, u.home.x, u.home.y) > 1) moveTo(bt, u, u.home.x, u.home.y, null, 0.8, dt, sp); return; }
    if (u.side === 1) { if (!def.still && u.home && dist(u.x, u.y, u.home.x, u.home.y) > 1.5) moveTo(bt, u, u.home.x, u.home.y, null, 1, dt, sp); return; }
    if (def.still) { const tg = pickB(bt, u); if (tg && distB(u.x, u.y, tg) <= u.r && u.cd <= 0) { u.cd = rate; u.dir = Math.atan2(center(tg).x - u.x, center(tg).y - u.y); strike(bt, u, tg); } return; }
    // Gebäude
    if (!u.tg || u.tg.hp <= 0) { u.tg = pickB(bt, u); u.path = null; u.block = null; }
    let tg = u.tg; if (!tg) return;
    if (u.block && u.block.hp > 0) tg = u.block; else u.block = null;
    const reach = u.r + 0.3, c = center(tg), inReach = distB(u.x, u.y, tg) <= reach;
    const fight = () => { u.set = 1; u.dir = Math.atan2(c.x - u.x, c.y - u.y); u.under = 0; if (u.cd <= 0) { u.cd = rate; strike(bt, u, tg); } };
    const walk = () => moveTo(bt, u, c.x, c.y, tg, Math.max(0.55, reach - 0.1), dt, sp);
    if (def.boom) return inReach ? fight() : walk(); // Sprenger laufen direkt hinein
    if (inReach && !crowded(bt, u)) { u.spot = { x: u.x, y: u.y, tg }; return fight(); }
    // sonst einen freien Platz rund um das Ziel suchen
    if (u.spot && (u.spot.tg !== tg || !freeSpot(bt, u, u.spot.x, u.spot.y))) u.spot = null;
    u.spotT = (u.spotT || 0) - dt;
    if (!u.spot && u.spotT <= 0 && distB(u.x, u.y, tg) <= reach + 3) { u.spot = findSpot(bt, u, tg, reach); u.spotT = 0.4; u.path = null; }
    if (!u.spot) return inReach ? fight() : walk(); // noch weit weg oder alles besetzt
    if (dist(u.x, u.y, u.spot.x, u.spot.y) < 0.12) { if (inReach) return fight(); u.spot = null; return walk(); }
    moveTo(bt, u, u.spot.x, u.spot.y, null, 0.75, dt, sp);
  }

  // ---------- Türme ----------
  function stepDef(bt, o, dt) {
    const d = B[o.k]; o.hit -= dt; o.atk -= dt;
    if (o.hp <= 0) return;
    if (d.trap) { if (!o.armed) return; const c = center(o); if (bt.units.some(u => u.side === 0 && u.hp > 0 && !u.air && !(u.under > 0) && dist(u.x, u.y, c.x, c.y) < 0.9)) { o.armed = 0; aoeU(bt, c.x, c.y, d.trap.r, d.trap.dmg * o.dm, 0, 0, 1, 'melee'); bt.ev.push({ t: 'boom', x: c.x, y: c.y, r: d.trap.r }); } return; }
    const w = d.def; if (!w) return;
    if (o.stun > 0) { o.stun -= dt; return; }
    o.slow -= dt; o.cd -= dt * (o.slow > 0 ? 0.5 : 1) * (bt.L.bless.includes('frost') && !bt.defense ? 0.8 : 1);
    const c = center(o), R = w.r * (bt.enc.weather === 'nebel' ? 0.8 : 1);
    let best = null, bd = 1e9;
    for (const u of bt.units) {
      if (u.side !== 0 || u.hp <= 0 || u.under > 0 || (u.air ? !w.air : !w.ground)) continue;
      const dd = dist(u.x, u.y, c.x, c.y); if (dd > R || dd < (w.min || 0)) continue;
      const score = dd - (U[u.k] && U[u.k].taunt ? 4 : 0) - (w.big && U[u.k] && U[u.k].space >= 5 ? 3 : 0);
      if (score < bd) { bd = score; best = u; }
    }
    if (!best) return;
    o.ang = Math.atan2(best.x - c.x, best.y - c.y);
    if (o.cd > 0) return; o.cd = w.rate; o.atk = 0.5; bt.ev.push({ t: 'fire', b: o });
    const dmg = w.dmg * o.dm, z = { bogenturm: 2.1, katapult: 1, harpune: 1.4, runenstein: 2.4, speer: 1.5, frost: 2, feuer: 1.8, strudel: 0.5 }[o.k] || 1.2;
    if (w.chain) {
      let from = { x: c.x, y: c.y, z }, cur = best; const hit = [];
      for (let i = 0; i < w.chain && cur; i++) { const p = { x: cur.x, y: cur.y, z: cur.air ? 2 : 0.5 }; hurtU(bt, cur, dmg, 'ranged'); hit.push(cur); bt.ev.push({ t: 'bolt', a: from, b: p }); from = p; cur = bt.units.find(u => u.side === 0 && u.hp > 0 && !hit.includes(u) && dist(u.x, u.y, p.x, p.y) < 2.2); }
    } else if (w.pull) {
      for (const u of bt.units) if (u.side === 0 && u.hp > 0 && !u.air && dist(u.x, u.y, c.x, c.y) < R) { const dd = dist(u.x, u.y, c.x, c.y) || 1; if (dd > 1.3 && (!U[u.k] || U[u.k].space < 10)) { u.x += (c.x - u.x) / dd * 0.35; u.y += (c.y - u.y) / dd * 0.35; u.path = null; } u.slow = 1.1; hurtU(bt, u, dmg * (dd < 2 ? 1.5 : 0.7), 'melee'); }
      bt.ev.push({ t: 'swirl', x: c.x, y: c.y, r: R });
    } else {
      const kind = o.k === 'katapult' ? 'fels' : o.k === 'harpune' ? 'harpune' : o.k === 'frost' ? 'eis' : o.k === 'feuer' ? 'feuer' : o.k === 'speer' ? 'speer' : 'pfeil';
      const fire = u => bt.shots.push({ x: c.x, y: c.y, z, tx: u.x, ty: u.y, tz: u.air ? 2 : w.arc ? 0 : 0.5, kind, p: 0, dur: w.arc ? 1 : Math.max(0.15, dist(c.x, c.y, u.x, u.y) / 15), d: dmg, side: 1, tg: w.arc ? null : u, splash: w.splash, arc: w.arc ? 2.6 : 0, slow: w.slow, big: w.big, air: w.air, ground: w.ground });
      fire(best);
      if (w.multi) { const other = bt.units.find(u => u !== best && u.side === 0 && u.hp > 0 && !(u.under > 0) && dist(u.x, u.y, c.x, c.y) <= R); if (other) fire(other); }
    }
  }
  function stepShot(bt, s, dt) {
    if (s.tg && s.tg.hp > 0 && !s.tg.s) { s.tx = s.tg.x; s.ty = s.tg.y; }
    s.p += dt / s.dur; if (s.p < 1) return;
    if (s.side === 1 && !s.src) { // Turmgeschoss
      if (s.splash) { for (const u of bt.units) if (u.side === 0 && u.hp > 0 && (u.air ? s.air : s.ground) && dist(u.x, u.y, s.tx, s.ty) <= s.splash) { hurtU(bt, u, s.d * (s.big && U[u.k] && U[u.k].space >= 5 ? s.big : 1), 'ranged'); if (s.slow) u.slow = s.slow; } bt.ev.push({ t: 'impact', k: s.kind, x: s.tx, y: s.ty, r: s.splash }); }
      else if (s.tg) hurtU(bt, s.tg, s.d, 'ranged');
    } else if (s.tg) {
      if (s.tg.s) { hurtB(bt, s.tg, s.d, s.src); if (s.splash) aoeB(bt, s.tx, s.ty, s.splash, s.d * 0.5, s.src, s.tg); }
      else { hurtU(bt, s.tg, s.d, 'ranged'); if (s.splash) aoeU(bt, s.tx, s.ty, s.splash, s.d * 0.5, s.tg.side, 1, 1, 'ranged'); }
      if (s.splash) bt.ev.push({ t: 'impact', k: s.kind, x: s.tx, y: s.ty, r: s.splash });
    }
  }
  function zones(bt, dt) {
    for (const z of bt.zones) {
      z.l -= dt; z.tick -= dt;
      if (z.k === 'wut') for (const u of bt.units) { if (u.side === z.side && dist(u.x, u.y, z.x, z.y) < z.r) { u.buff = 0.3; u.haste = 0.3; } }
      if (z.tick > 0) continue; z.tick = 0.5;
      if (z.k === 'heil') for (const u of bt.units) { if (u.side === z.side && u.hp > 0 && dist(u.x, u.y, z.x, z.y) < z.r) u.hp = Math.min(u.max, u.hp + (z.hps + u.max * (z.pct || 0)) * 0.5); }
      if (z.k === 'regen') { for (const u of bt.units) if (u.side !== z.side && u.hp > 0 && dist(u.x, u.y, z.x, z.y) < z.r) hurtU(bt, u, z.dps * 0.5, 'ranged'); if (z.side === 0) aoeB(bt, z.x, z.y, z.r, z.dps * 0.5, null); bt.ev.push({ t: 'volley', x: z.x, y: z.y, r: z.r }); }
    }
    bt.zones = bt.zones.filter(z => z.l > 0);
  }
  function waves(bt, dt) {
    const alive = bt.units.some(u => u.side === 0 && u.hp > 0), total = bt.enc.waves ? bt.enc.waves.length : bt.enc.waveCount;
    if (alive) return;
    if (bt.waveT > 0) { bt.waveT -= dt; return; }
    if (bt.wave >= total) { bt.over = true; bt.won = true; return; }
    const hall = Math.max(1, ...bt.bs.filter(o => o.k === 'halle').map(o => o.l));
    const list = bt.enc.waves ? bt.enc.waves[bt.wave] : D.nightWave(bt.wave, hall, bt.enc.seed);
    const side = Math.floor(bt.rnd() * 4);
    list.forEach(k => { const t = 4 + bt.rnd() * (N - 8), e = 1 + bt.rnd() * 1.5; const [x, y] = side === 0 ? [t, e] : side === 1 ? [t, N - e] : side === 2 ? [e, t] : [N - e, t]; spawn(bt, k, x, y, 0, Math.max(1, hall - 2 + Math.floor(bt.wave / 5))); });
    bt.wave++; bt.waveT = 2.5; bt.ev.push({ t: 'wave', n: bt.wave });
  }
  function step(bt, dt) {
    if (bt.over) { for (const s of bt.shots) s.p += dt / s.dur; bt.shots = bt.shots.filter(s => s.p < 1); return; }
    if (!bt.started) return;
    bt.t += dt; bt.time -= dt;
    for (const o of bt.bs) stepDef(bt, o, dt);
    for (let i = 0; i < bt.units.length; i++) { const u = bt.units[i]; if (u.hp > 0) stepUnit(bt, u, dt); }
    spread(bt, dt);
    if (bt.L.bless.includes('heal')) for (const u of bt.units) if (u.side === 0 && u.hp > 0) u.hp = Math.min(u.max, u.hp + u.max * 0.012 * dt);
    for (const s of bt.shots) stepShot(bt, s, dt);
    bt.shots = bt.shots.filter(s => s.p < 1);
    zones(bt, dt);
    // Walküre holt einen Gefallenen zurück
    const fallen = bt.units.filter(u => u.hp <= 0 && !u.hero && u.k !== 'walkuere' && !U[u.k].hidden && !U[u.k].boom && !u.revived);
    if (fallen.length) for (const w of bt.units) if (w.hp > 0 && w.revive > 0) { const f = fallen.shift(); if (!f) break; w.revive -= 1; const n = spawn(bt, f.k, f.x, f.y, f.side); n.hp = n.max * 0.6; n.revived = 1; if (bt.died[f.k]) bt.died[f.k]--; bt.ev.push({ t: 'revive', x: f.x, y: f.y }); }
    bt.units = bt.units.filter(u => u.hp > 0);
    if (bt.defense) {
      waves(bt, dt);
      if (!bt.bs.some(o => o.hp > 0 && o.k === 'halle') || bt.time <= 0) { bt.over = true; bt.won = false; }
      return;
    }
    const attackers = bt.units.some(u => u.side === 0 && !U[u.k]?.still);
    const reserves = Object.values(bt.left).some(v => v > 0) || bt.heroLeft.length && bt.units.filter(u => u.hero).length + (bt.heroDead || 0) < 2;
    const bossAlive = bt.units.some(u => u.boss);
    if ((bt.down === bt.total && !bossAlive) || bt.time <= 0 || (!attackers && !reserves && !bt.shots.some(s => s.side === 0))) bt.over = true;
  }
  const result = bt => ({ pct: Math.round(bt.down / bt.total * 100), stars: bt.stars, used: { ...bt.used }, died: { ...bt.died }, spells: { ...bt.spells }, heroUses: bt.heroUses, bossDmg: Math.round(bt.bossDmg), waves: bt.defense ? Math.max(0, bt.wave - (bt.units.some(u => u.side === 0) ? 1 : 0)) : 0 });

  return { create, deploy, canDeploy, cast, ability, step, result, distB, center };
});
