// Nordfeste – Spielregeln: Spielstand und alle Aktionen. Browser und Server nutzen dieselbe Datei,
// der Server prüft jede Aktion mit seiner eigenen Uhr.
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('./nf_daten.js')); else root.NFR = make(root.NFD); })(this, D => {
  const { B, U, H, COST, N, LO, HI } = D;
  const DAY = 864e5;
  const dayOf = t => Math.floor((t + 36e5) / DAY), weekOf = t => Math.floor((dayOf(t) + 3) / 7);

  const fresh = now => ({
    v: 2, t: now, pt: now, seed: 1 + (now % 100000), nid: 1, g: 3000, m: 3000, holz: 0, holzDay: [0, 0], split: 0, futter: 0, eier: {},
    b: [], army: {}, last: {}, res: {}, forsch: null, spec: {}, meister: {}, beast: {}, brut: null, held: {}, inv: [], runen: {}, stars: {},
    tut: 0, tips: {}, q: null, wk: null, god: { k: null, w: -1 }, fight: null, fahrt: null, cave: null, night: { d: 0, n: 0, best: 0 }, tower: 0, boss: { w: 0, v: 0, claimed: 0 },
    rag: 0, legend: 0, banner: 0, deal: { d: 0, done: [] }, stats: { raids: 0, wins: 0, secs: 0 },
  });
  const valid = s => !!(s && s.v === 2 && Array.isArray(s.b) && s.army && s.stars && s.held);

  // Alten Prototyp-Spielstand übernehmen
  function migrate(old, now) {
    const S = fresh(now), map = { kern: 'halle', mine: 'mine', reaktor: 'brauerei', speicher: 'speicher', fabrik: 'kriegerhalle', hangar: 'heerlager', laser: 'bogenturm', moerser: 'katapult', flak: 'harpune', tesla: 'runenstein', wall: 'palisade' };
    const um = { sprinter: 'berserker', schuetze: 'bogen', titan: 'troll', bomber: 'gnom', drohne: 'drache', koloss: 'krake' };
    S.tut = -1; S.g = Math.max(3000, +old.c || 0); S.m = Math.max(3000, +old.e || 0);
    const todo = (old.b || []).filter(o => map[o.k]).sort((a, b) => (map[a.k] === 'halle' ? -1 : map[b.k] === 'halle' ? 1 : 0));
    for (const o of todo) {
      const k = map[o.k]; let x = (o.x | 0) + 5, y = (o.y | 0) + 5, ok = canPlace(S, k, x, y);
      for (let r = 1; !ok && r < 20; r++) for (let dx = -r; dx <= r && !ok; dx++) for (let dy = -r; dy <= r && !ok; dy++) if (canPlace(S, k, x + dx, y + dy)) { x += dx; y += dy; ok = true; }
      if (ok) S.b.push({ id: ++S.nid, k, x, y, l: Math.max(1, Math.min(10, o.l | 0)), up: 0, buf: 0 });
    }
    for (const k in old.army || {}) if (um[k] && U[um[k]].hall <= hallLv(S)) S.army[um[k]] = old.army[k] | 0;
    for (const k in old.stars || {}) S.stars[k] = old.stars[k];
    if (!S.b.some(o => o.k === 'halle')) { S.b = []; S.tut = 0; }
    return S;
  }

  // ---------- Ableitungen ----------
  const hallB = S => S.b.find(o => o.k === 'halle');
  const hallLv = S => { const h = hallB(S); return h ? Math.max(1, h.l) : 1; };
  const count = (S, k) => S.b.reduce((a, o) => a + (o.k === k), 0);
  const lvOf = (S, k) => S.b.reduce((a, o) => (o.k === k && o.l > a ? o.l : a), 0);
  const starSum = S => Object.values(S.stars).reduce((a, v) => a + v, 0);
  const builders = S => D.BUILDER_REQ.filter(r => hallLv(S) >= r.hall && starSum(S) >= r.stars).length;
  const busy = S => S.b.filter(o => o.up).length;
  const CAPS = [];
  const capFor = h => CAPS[h] || (CAPS[h] = (() => { let m = (COST.halle[h] || COST.halle[9]); for (const k in B) if (k !== 'halle') m = Math.max(m, COST[k][Math.min(h, D.maxLevel(k, h)) - 1] || 0); if (h > 2) for (const k of D.UKEYS) if (U[k].hall <= h) m = Math.max(m, D.hatchCost(k), D.resCost(k, Math.min(8, h))); return D.nice(Math.max(4000, m * 1.15)); })());
  const cap = S => capFor(hallLv(S)) + S.b.reduce((a, o) => a + (o.k === 'speicher' && o.l ? D.LOOT[o.l - 1] * 3 : 0), 0);
  const armyCap = S => S.b.reduce((a, o) => a + (o.k === 'heerlager' && o.l ? D.campCap(o.l) : 0), 0);
  const spaceOf = army => Object.entries(army).reduce((a, [k, n]) => a + (U[k] ? U[k].space * n : 0), 0);
  const bonus = (S, now) => {
    const god = S.god.k, fest = D.FESTS[weekOf(now) % D.FESTS.length].k;
    const bosses = lvOf(S, 'trophaeen') ? D.REGIONS.filter((_, i) => S.stars[i * 10 + 9] > 0).length : 0;
    return { loot: 1 + (god === 'freya' ? 0.08 : 0) + (fest === 'beute' ? 0.15 : 0) + bosses * 0.02 + S.rag * 0.1, prod: 1 + (god === 'freya' ? 0.08 : 0) + S.rag * 0.1, god, fest };
  };
  const mineRate = o => (o.l ? D.MINE_H[o.l - 1] : 0);
  const bufMax = o => mineRate(o) * D.OFFLINE_H;
  const unlockedUnit = (S, k) => { const u = U[k]; if (!u || u.hidden || u.hall > hallLv(S) || !lvOf(S, 'kriegerhalle')) return false; return u.art !== 'Bestie' || !!S.beast[k]; };
  const unitLv = (S, k) => S.res[k] || 1;
  const spellMax = S => (lvOf(S, 'hain') ? 1 + lvOf(S, 'hain') : 0);
  const spellCount = S => Object.values(S.runen).reduce((a, v) => a + v, 0);

  function canPlace(S, k, x, y, self) {
    const s = B[k].s; if (!Number.isInteger(x) || !Number.isInteger(y) || x < LO || y < LO || x + s > HI || y + s > HI) return false;
    return !S.b.some(o => o !== self && x < o.x + B[o.k].s && o.x < x + s && y < o.y + B[o.k].s && o.y < y + s);
  }
  const rand = S => { S.seed = (S.seed * 16807) % 2147483647 || 1; return S.seed / 2147483647; };

  // ---------- Zeit: fertige Bauten, Produktion, neue Aufgaben ----------
  function tick(S, now) {
    const done = [], bo = bonus(S, now);
    const dt = Math.max(0, now - S.pt) / 36e5; // Stunden seit letzter Produktion
    for (const o of S.b) if ((o.k === 'mine' || o.k === 'brauerei') && o.l) {
      let h = dt; if (o.up) h = Math.max(0, (now - Math.max(o.up, S.pt)) / 36e5); // während des Ausbaus ruht die Mine
      const l = o.up && now >= o.up ? o.l + 1 : o.l;
      o.buf = Math.min(Math.max(D.MINE_H[l - 1] * D.OFFLINE_H, o.buf || 0), (o.buf || 0) + D.MINE_H[l - 1] * h * bo.prod);
    }
    S.pt = Math.max(S.pt, now);
    for (const o of S.b) if (o.up && now >= o.up) { o.up = 0; o.l++; if (S.tut >= 0 && o.l === 1 && (o.k === 'mine' || o.k === 'brauerei')) o.buf = 250; done.push({ t: 'b', k: o.k, l: o.l, id: o.id }); }
    if (S.forsch && now >= S.forsch.up) { S.res[S.forsch.k] = unitLv(S, S.forsch.k) + 1; done.push({ t: 'res', k: S.forsch.k }); S.forsch = null; }
    if (S.brut && now >= S.brut.up) {
      const k = S.brut.k, had = S.beast[k]; if (!had) S.beast[k] = { bond: 0, variant: 0 };
      let rare = false; if (S.brut.egg && !S.beast[k].variant && rand(S) < D.VARIANT.chance) { S.beast[k].variant = 1; rare = true; }
      else if (S.brut.egg && had) S.futter += 3;
      done.push({ t: 'brut', k, rare, neu: !had }); S.brut = null;
    }
    for (const k in S.held) { const h = S.held[k]; if (h.up && now >= h.up) { h.up = 0; h.l++; done.push({ t: 'held', k }); } }
    // Helden erscheinen mit der Heldenhalle
    if (lvOf(S, 'heldenhalle')) for (const k in H) if (!S.held[k] && hallLv(S) >= H[k].hall) { S.held[k] = { l: 1, up: 0, tal: [0, 0, 0], eq: {} }; done.push({ t: 'neuheld', k }); }
    const d = dayOf(now), w = weekOf(now), h = hallLv(S);
    if (!S.q || S.q.d !== d) {
      const rnd = D.rng(d * 97 + 5), pool = D.QUESTS.filter(q => !q.hall || h >= q.hall), list = [];
      while (list.length < 3 && pool.length) { const q = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; list.push({ k: q.k, n: q.n, have: 0, c: 0 }); }
      S.q = { d, list };
    }
    if (!S.wk || S.wk.w !== w) { const q = D.WEEKLY[w % D.WEEKLY.length]; S.wk = { w, k: q.k, n: q.n, have: 0, c: 0 }; }
    if (S.boss.w !== w) S.boss = { w, v: 0, claimed: 0 };
    return done;
  }
  const bump = (S, k, n) => { for (const q of (S.q ? S.q.list : []).concat(S.wk ? [S.wk] : [])) if (q.k === k) q.have = Math.min(q.n, q.have + n); };

  function pay(S, res, n) { if (S[res] < n) return false; S[res] -= n; return true; }
  const gain = (S, g, m) => { const c = cap(S), ag = Math.max(0, Math.min(g, c - S.g)), am = Math.max(0, Math.min(m, c - S.m)); S.g += Math.round(ag); S.m += Math.round(am); return { g: Math.round(ag), m: Math.round(am), full: ag < g - 1 || am < m - 1 }; };
  const addEgg = S => { const pool = D.UKEYS.filter(k => U[k].art === 'Bestie' && U[k].hall <= hallLv(S)); if (!pool.length) { S.futter += 4; return { futter: 4 }; } const k = pool[Math.floor(rand(S) * pool.length)]; S.eier[k] = (S.eier[k] || 0) + 1; return { egg: k }; };
  function addItem(S, boost) {
    const slots = Object.keys(D.SLOTS), slot = slots[Math.floor(rand(S) * slots.length)];
    const x = rand(S) + (boost || 0) + (hallLv(S) - 5) * 0.03, r = x > 1.12 ? 3 : x > 0.88 ? 2 : x > 0.52 ? 1 : 0;
    const it = { id: ++S.nid, s: slot, r };
    if (S.inv.length >= 60) { S.futter += 2 + r * 2; return { futter: 2 + r * 2 }; }
    S.inv.push(it); return { item: it };
  }

  // ---------- Kämpfe ----------
  const BLESSINGS = [
    { k: 'dmg', n: 'Thors Zorn', d: '+20 % Schaden' }, { k: 'hp', n: 'Eisenhaut', d: '+25 % Leben' }, { k: 'speed', n: 'Windschritt', d: '+25 % Tempo' }, { k: 'heal', n: 'Lebensquell', d: 'Truppen heilen langsam' },
    { k: 'hero', n: 'Ahnengeist', d: 'Helden +40 %' }, { k: 'frost', n: 'Kalte Waffen', d: 'Türme feuern 20 % langsamer' }, { k: 'extra', n: 'Verstärkung', d: '6 Skelettruderer ziehen mit' },
  ];
  // Alles, was der Kampf über eine Begegnung wissen muss
  function encounter(S, mode, ref, now) {
    const h = hallLv(S), W = D.weekOf, rnd = D.rng((ref | 0) * 31 + dayOf(now));
    if (mode === 'kampagne') { const i = ref | 0; if (i < 0 || i >= D.FORTS || !(i === 0 || S.stars[i - 1] > 0)) return null; return { ...D.campaignFort(i), mode, ref: i }; }
    if (mode === 'tut') {
      const bs = [{ id: 1, k: 'halle', x: 15, y: 15, l: 1 }, { id: 2, k: 'speicher', x: 12, y: 17, l: 1 }, { id: 3, k: 'mine', x: 20, y: 14, l: 1 }];
      if (ref) { let id = 3; for (let i = 11; i <= 22; i++) for (const [x, y] of [[i, 12], [i, 21], [11, i], [22, i]]) if (x <= 22 && y >= 12 && y <= 21 && !bs.some(o => o.x === x && o.y === y)) bs.push({ id: ++id, k: 'palisade', x, y, l: 1 }); }
      return { mode, ref: ref ? 1 : 0, n: ref ? 'Piratenwall' : 'Piratenlager', theme: 0, weather: 'klar', hpx: 0.5, dmx: 0.5, bs };
    }
    if (mode === 'tutdef') return { mode, ref: 0, n: 'Gegenangriff', defense: 1, theme: 0, weather: 'klar', waves: [['skelett', 'skelett', 'skelett']], dmx: 1, hpx: 1 };
    if (mode === 'nacht') { if (!lvOf(S, 'horn')) return null; return { mode, ref: 0, n: 'Nacht der Ungeheuer', defense: 1, theme: 8, night: 1, weather: 'klar', seed: S.seed, waveCount: 8 + lvOf(S, 'horn') * 2, hpx: 1, dmx: 1 }; }
    if (mode === 'fahrt') {
      const F = S.fahrt; if (!F) return null; const tier = Math.max(1, h - (F.leg < F.legs - 1 ? 1 : 0)), f = 0.1 + 0.5 * F.leg / F.legs;
      return { mode, ref: F.leg, n: `Wikingerfahrt ${F.leg + 1}/${F.legs}`, theme: (F.seed + F.leg) % 9, weather: ['klar', 'sturm', 'nebel', 'ebbe'][(F.seed + F.leg * 3) % 4], bs: D.fort(F.seed + F.leg, tier, f), hpx: 0.85, dmx: 0.75, tier };
    }
    if (mode === 'hoehle') {
      const C = S.cave; if (!C || C.pick) return null; const tier = Math.max(1, h - 2);
      return { mode, ref: C.room, n: `Höhlen der Tiefe ${C.room + 1}/5`, theme: 8, cave: 1, weather: 'klar', bs: D.fort(C.seed + C.room * 11, tier, 0.05 + C.room * 0.12).filter(o => o.k !== 'mine' && o.k !== 'brauerei' && o.k !== 'heerlager'), hpx: 0.8 + C.room * 0.08, dmx: 0.6 + C.room * 0.07, bless: C.bless, tier };
    }
    if (mode === 'pruefung') {
      const k = ref; if (!U[k] || U[k].hidden || !lvOf(S, 'thing') || U[k].hall > h) return null;
      const tier = Math.max(1, U[k].hall), army = { [k]: Math.max(1, Math.round(D.armyAt(Math.max(4, tier)) * 0.75 / U[k].space)) };
      if (U[k].heal || k === 'skaldin' || k === 'gnom' || k === 'schild') army.troll = Math.round(D.armyAt(Math.max(4, tier)) * 0.3 / 5), army.bogen = 12;
      return { mode, ref: k, n: 'Prüfung: ' + U[k].n, theme: 6, weather: 'klar', bs: D.fort(500 + D.UKEYS.indexOf(k), tier, 0.15), hpx: 0.75, dmx: 0.6, army, fixed: 1, armyLv: Math.max(3, Math.min(8, tier)), tier };
    }
    if (mode === 'turm') { if (h < 10) return null; const n = S.tower + 1; return { mode, ref: n, n: `Turm der Tiefe, Ebene ${n}`, theme: 8, weather: ['klar', 'nebel', 'sturm'][n % 3], bs: D.fort(9000 + n, 10, Math.min(1, 0.4 + n * 0.03)), hpx: 1 + n * 0.05, dmx: 0.9 + n * 0.04 }; }
    if (mode === 'boss') { if (h < 10) return null; return { mode, ref: weekOf(now), n: 'Wochen-Boss: Weltenschlange', theme: 8, weather: 'klar', bs: D.fort(weekOf(now), 6, 0.1).filter(o => o.k !== 'palisade'), hpx: 0.8, dmx: 0.5, boss: { k: 'schlange', lv: 10, n: 'Weltenschlange', mega: 1 } }; }
    return null;
  }
  // Truppen und Boni, mit denen man in diesen Kampf zieht
  function loadout(S, enc, now) {
    const army = enc.fixed ? { ...enc.army } : enc.mode === 'nacht' || enc.mode === 'tutdef' ? {} : Object.fromEntries(Object.entries(S.army).filter(([k, n]) => n > 0 && U[k]));
    const units = {};
    for (const k in U) {
      const be = S.beast[k], lv = enc.fixed ? enc.armyLv : unitLv(S, k);
      units[k] = { lv, spec: S.spec[k] || null, meister: S.meister[k] || 0, bond: be ? be.bond : 0, variant: be ? be.variant : 0 };
    }
    const heroes = {};
    if (!enc.fixed && !enc.mode.startsWith('tut')) for (const k in S.held) {
      const h = S.held[k], st = { dmg: 0, hp: 0, cd: 0, aura: 0 };
      for (const s in h.eq) { const it = S.inv.find(i => i.id === h.eq[s]); if (it) st[D.SLOTS[s].stat] += D.RARITY[it.r].v; }
      heroes[k] = { l: h.l, tal: h.tal.slice(), eq: st };
    }
    const runen = enc.fixed || enc.mode.startsWith('tut') ? {} : { ...S.runen };
    return { army, units, heroes, runen, god: S.god.k, fest: bonus(S, now).fest, bless: enc.bless || [] };
  }
  const lootBase = (S, enc) => { const h = hallLv(S), tier = enc.tier || h; return D.LOOT[h - 1] * (tier >= h - 1 ? 1 : Math.max(0.2, tier / (h - 1))); };

  function finishFight(S, R, now) {
    const F = S.fight; if (!F) return { error: 'Kein laufender Kampf.' };
    const enc = encounter(S, F.mode, F.ref, F.t); S.fight = null; if (!enc) return { error: 'Kampf abgelaufen.' };
    const dur = (now - F.t) / 1000;
    let pct = Math.max(0, Math.min(100, Math.round(+R.pct || 0))), stars = Math.max(0, Math.min(3, R.stars | 0));
    if (pct < 50 && stars > 1) stars = 1; if (pct < 100 && stars === 3) stars = 2;
    if (dur < 4 && pct > 0 && !enc.defense) pct = stars = 0;
    const h = hallLv(S), bo = bonus(S, now), out = { mode: F.mode, ref: F.ref, pct, stars };
    S.stats.secs += Math.min(240, dur);
    // verbrauchte Truppen und Runen
    if (!enc.fixed) {
      const spent = F.mode === 'fahrt' ? R.died : F.mode === 'hoehle' ? {} : R.used;
      for (const k in spent || {}) if (Object.prototype.hasOwnProperty.call(S.army, k)) S.army[k] = Math.max(0, S.army[k] - Math.max(0, spent[k] | 0));
      for (const k in R.spells || {}) if (D.SPELLS[k] && Object.prototype.hasOwnProperty.call(S.runen, k)) { const n = Math.min(S.runen[k], Math.max(0, R.spells[k] | 0)); S.runen[k] -= n; bump(S, 'spell', n); }
      if (R.heroUses) bump(S, 'hero', Math.min(8, R.heroUses | 0));
    }
    if (F.mode === 'kampagne') {
      const base = lootBase(S, enc), prev = S.stars[F.ref] || 0;
      let v = base * (pct / 100 * 1.6 + stars * 0.2) + Math.max(0, stars - prev) * base * 0.5;
      v *= bo.loot; Object.assign(out, gain(S, v / 2, v / 2));
      if (stars > prev) S.stars[F.ref] = stars;
      if (stars) { bump(S, 'raid', 1); bump(S, 'stars', stars); S.stats.wins++; }
      S.stats.raids++;
      if (stars && !prev && enc.boss) Object.assign(out, addItem(S, 0.3), addEgg(S));
      if (h >= 10 && stars) { S.legend += stars; }
    } else if (F.mode === 'tut') { Object.assign(out, gain(S, 600, 600)); }
    else if (F.mode === 'fahrt') {
      const Fa = S.fahrt; bump(S, 'mode', 1);
      if (stars) {
        const wood = Math.round((Fa.legs >= 6 ? 3 : 2) * (bo.fest === 'holz' ? 1.5 : 1)); S.holz = Math.min(60, S.holz + wood); out.holz = wood; Fa.leg++;
        if (Fa.leg >= Fa.legs) { out.done = 1; if (rand(S) < (Fa.legs >= 6 ? 0.9 : 0.45) * (bo.fest === 'ei' ? 2 : 1)) Object.assign(out, addEgg(S)); S.futter += Fa.legs; out.futter = Fa.legs; S.fahrt = null; }
      } else { S.fahrt = null; out.over = 1; }
    } else if (F.mode === 'hoehle') {
      const C = S.cave; bump(S, 'mode', 1);
      if (stars) {
        C.room++;
        if (C.room === 3) Object.assign(out, addItem(S, 0));
        if (C.room >= 5) { out.done = 1; Object.assign(out, addItem(S, 0.2 + lvOf(S, 'hoehle') * 0.04)); if (rand(S) < 0.6 * (bo.fest === 'ei' ? 2 : 1)) Object.assign(out, addEgg(S)); S.cave = null; }
        else { const pool = BLESSINGS.map(b => b.k).filter(k => !C.bless.includes(k)); C.pick = []; while (C.pick.length < 3 && pool.length) C.pick.push(pool.splice(Math.floor(rand(S) * pool.length), 1)[0]); }
      } else { S.cave = null; out.over = 1; }
    } else if (F.mode === 'nacht') {
      const waves = Math.max(0, Math.min(enc.waveCount, R.waves | 0, Math.floor(dur / 3)));
      const d = dayOf(now); if (S.night.d !== d) { S.night.d = d; S.night.n = 0; }
      const f = S.night.n < 3 ? 1 : 0.3; S.night.n++; S.night.best = Math.max(S.night.best, waves);
      out.waves = waves; out.split = Math.round((waves + Math.floor(waves / 5) * 3) * f); S.split += out.split; bump(S, 'mode', 1);
    } else if (F.mode === 'pruefung') {
      bump(S, 'mode', 1); if (stars >= 2 && !S.meister[F.ref]) { S.meister[F.ref] = 1; out.meister = F.ref; }
    } else if (F.mode === 'turm') {
      if (stars && F.ref === S.tower + 1) { S.tower++; out.floor = S.tower; S.split += 4; out.split = 4; if (S.tower % 5 === 0) Object.assign(out, addItem(S, 0.35)); S.legend += stars; }
    } else if (F.mode === 'boss') {
      const dmg = Math.max(0, Math.min(Math.round(+R.bossDmg || 0), Math.round(dur * 4000))); out.bossDmg = dmg; S.boss.v = Math.max(S.boss.v, dmg); bump(S, 'mode', 1);
    }
    return { ok: true, out };
  }

  // ---------- Aktionen ----------
  const ACT = {
    build(S, a) {
      const d = B[a.k]; if (!d) return 'Unbekanntes Gebäude.';
      const h = hallLv(S); if (a.k !== 'halle' && !hallB(S)) return 'Zuerst die Jarlshalle.';
      if (count(S, a.k) >= d.c[h - 1]) return 'Mehr davon erlaubt die Jarlshalle noch nicht.';
      if (!canPlace(S, a.k, a.x, a.y)) return 'Hier ist kein Platz.';
      const t = a.k === 'halle' ? 0 : D.buildTime(a.k, 1), cost = a.k === 'halle' ? 0 : COST[a.k][0];
      if (t && busy(S) >= builders(S)) return 'Alle Baumeister sind beschäftigt.';
      if (!pay(S, d.res, cost)) return d.res === 'g' ? 'Nicht genug Gold.' : 'Nicht genug Met.';
      S.b.push({ id: ++S.nid, k: a.k, x: a.x, y: a.y, l: t ? 0 : 1, up: t ? a.now + t * 1000 : 0, buf: 0 });
      bump(S, a.k === 'palisade' ? 'wall' : 'upgrade', 1);
    },
    move(S, a) { const o = S.b.find(x => x.id === a.id); if (!o || !canPlace(S, o.k, a.x, a.y, o)) return 'Hier ist kein Platz.'; o.x = a.x; o.y = a.y; },
    upgrade(S, a) {
      const o = S.b.find(x => x.id === a.id); if (!o || o.up) return 'Gerade nicht möglich.';
      const d = B[o.k], max = o.k === 'halle' ? 10 : D.maxLevel(o.k, hallLv(S));
      if (o.l >= max) return o.l >= (d.single ? 1 : d.max5 ? 5 : 10) ? 'Höchste Stufe erreicht.' : 'Dafür muss zuerst die Jarlshalle höher.';
      const t = D.buildTime(o.k, o.l + 1), cost = COST[o.k][o.l];
      if (t && busy(S) >= builders(S)) return 'Alle Baumeister sind beschäftigt.';
      if (!pay(S, d.res, cost)) return d.res === 'g' ? 'Nicht genug Gold.' : 'Nicht genug Met.';
      if (t) o.up = a.now + t * 1000; else o.l++;
      bump(S, o.k === 'palisade' ? 'wall' : 'upgrade', 1);
    },
    finish(S, a) {
      const tgt = a.what === 'forsch' ? S.forsch : a.what === 'brut' ? S.brut : a.what === 'held' ? S.held[a.id] : S.b.find(x => x.id === a.id);
      if (!tgt || !tgt.up) return 'Hier läuft nichts.';
      if (tgt.up - a.now > D.FREE_FINISH * 1000 + 3000) return 'Kostenlos erst unter 3 Minuten.';
      tgt.up = a.now; tick(S, a.now);
    },
    holz(S, a) {
      const o = S.b.find(x => x.id === a.id); if (!o || !o.up) return 'Hier wird nicht gebaut.';
      const d = dayOf(a.now); if (S.holzDay[0] !== d) S.holzDay = [d, 0];
      const n = Math.min(S.holz, 12 - S.holzDay[1], Math.ceil((o.up - a.now) / 36e5)); if (n < 1) return S.holz < 1 ? 'Kein Schiffsholz.' : 'Heute wurden schon 12 Stück verbaut.';
      S.holz -= n; S.holzDay[1] += n; o.up = Math.max(a.now, o.up - n * 36e5); tick(S, a.now);
    },
    collect(S, a) {
      let g = 0, m = 0; const c = cap(S);
      for (const o of S.b) if ((o.k === 'mine' || o.k === 'brauerei') && (!a.id || o.id === a.id)) {
        const res = o.k === 'mine' ? 'g' : 'm', n = Math.floor(Math.min(o.buf || 0, Math.max(0, c - S[res]))); if (n < 1) continue; o.buf -= n; S[res] += n; if (res === 'g') g += n; else m += n;
      }
      if (!g && !m) return 'Noch nichts zu holen oder das Lager ist voll.';
      bump(S, 'collect', 1); return { out: { g, m } };
    },
    train(S, a) {
      if (!unlockedUnit(S, a.k)) return 'Noch nicht freigeschaltet.';
      const cost = D.unitCost(a.k, hallLv(S)); let done = 0;
      for (let i = 0; i < Math.min(200, a.n | 0); i++) { if (spaceOf(S.army) + U[a.k].space > armyCap(S) || !pay(S, 'm', cost)) break; S.army[a.k] = (S.army[a.k] || 0) + 1; done++; }
      if (!done) return spaceOf(S.army) + U[a.k].space > armyCap(S) ? 'Das Heerlager ist voll.' : 'Nicht genug Met.';
      bump(S, 'train', done);
    },
    dismiss(S, a) { if (!S.army[a.k]) return 'Keine da.'; const n = Math.max(1, Math.min(S.army[a.k], a.n | 0)); S.army[a.k] -= n; S.m = Math.min(cap(S), S.m + n * D.unitCost(a.k, hallLv(S))); },
    refill(S) {
      let done = 0;
      for (const k in S.last) while ((S.army[k] || 0) < S.last[k] && unlockedUnit(S, k) && spaceOf(S.army) + U[k].space <= armyCap(S) && pay(S, 'm', D.unitCost(k, hallLv(S)))) { S.army[k] = (S.army[k] || 0) + 1; done++; }
      if (!done) return 'Nichts nachzuheuern.'; bump(S, 'train', done);
    },
    research(S, a) {
      const smith = lvOf(S, 'schmiede'), k = a.k; if (!smith) return 'Du brauchst die Runenschmiede.';
      if (S.forsch) return 'Es wird schon geforscht.';
      if (!unlockedUnit(S, k)) return 'Noch nicht freigeschaltet.';
      const next = unitLv(S, k) + 1; if (next > D.unitMaxLevel(smith)) return 'Dafür muss die Runenschmiede höher.';
      if (!pay(S, 'm', D.resCost(k, next))) return 'Nicht genug Met.';
      S.forsch = { k, up: a.now + D.RES_T[next - 1] * 1000 };
    },
    spec(S, a) { if (unitLv(S, a.k) < 5) return 'Ab Truppenstufe 5.'; if (a.s !== 'a' && a.s !== 'b') return 'Unbekannt.'; S.spec[a.k] = a.s; },
    hatch(S, a) {
      const u = U[a.k]; if (!lvOf(S, 'brutstaette')) return 'Du brauchst die Brutstätte.';
      if (!u || u.art !== 'Bestie' || u.hall > hallLv(S)) return 'Noch nicht freigeschaltet.';
      if (S.brut) return 'Das Nest ist belegt.';
      const egg = !!(a.egg && S.eier[a.k] > 0);
      if (!egg && S.beast[a.k]) return 'Schon geschlüpft. Mit einem Ei kannst du eine seltene Farbe finden.';
      if (!egg && !pay(S, 'm', D.hatchCost(a.k))) return 'Nicht genug Met.';
      if (egg) S.eier[a.k]--;
      const t = D.hatchTime(a.k) * (1 - (lvOf(S, 'brutstaette') - 1) * 0.08);
      S.brut = { k: a.k, egg, up: a.now + t * 1000 };
    },
    feed(S, a) { const be = S.beast[a.k]; if (!be) return 'Noch nicht geschlüpft.'; const max = Math.min(5, lvOf(S, 'brutstaette')); if (be.bond >= max) return 'Brutstätte ausbauen, um weiter aufzuziehen.'; const cost = 5 + be.bond * 5; if (S.futter < cost) return `Du brauchst ${cost} Bestienfutter.`; S.futter -= cost; be.bond++; },
    heroUp(S, a) {
      const h = S.held[a.k]; if (!h || h.up) return 'Gerade nicht möglich.';
      if (h.l >= D.heroLevelCap(a.k, hallLv(S))) return h.l >= H[a.k].max ? 'Höchststufe erreicht.' : 'Dafür muss die Jarlshalle höher.';
      if (!pay(S, 'g', D.heroCost(a.k, h.l + 1))) return 'Nicht genug Gold.';
      h.up = a.now + D.heroTime(h.l + 1) * 1000;
    },
    talent(S, a) { const h = S.held[a.k]; if (!h || ![0, 1, 2].includes(a.i)) return 'Unbekannt.'; if (h.tal[0] + h.tal[1] + h.tal[2] >= D.talentPoints(h.l)) return 'Keine freien Punkte.'; if (h.tal[a.i] >= D.TAL_MAX) return 'Ast ist voll.'; h.tal[a.i]++; },
    resetTalents(S, a) { const h = S.held[a.k]; if (h) h.tal = [0, 0, 0]; },
    equip(S, a) { const h = S.held[a.k], it = S.inv.find(i => i.id === a.item); if (!h || !it) return 'Unbekannt.'; for (const k in S.held) for (const s in S.held[k].eq) if (S.held[k].eq[s] === it.id) delete S.held[k].eq[s]; h.eq[it.s] = it.id; },
    salvage(S, a) { const i = S.inv.findIndex(x => x.id === a.item); if (i < 0) return 'Unbekannt.'; if (Object.values(S.held).some(h => Object.values(h.eq).includes(a.item))) return 'Wird gerade getragen.'; S.futter += 2 + S.inv[i].r * 3; S.inv.splice(i, 1); },
    carve(S, a) { if (!D.SPELLS[a.k]) return 'Unbekannt.'; if (spellCount(S) >= spellMax(S)) return 'Mehr Runen fasst der Hain nicht.'; if (a.k === 'frost' && lvOf(S, 'hain') < 2) return 'Ab Hain Stufe 2.'; if (!pay(S, 'm', D.spellCost(hallLv(S)))) return 'Nicht genug Met.'; S.runen[a.k] = (S.runen[a.k] || 0) + 1; },
    trade(S, a) {
      const l = lvOf(S, 'hafen'); if (!l) return 'Du brauchst den Handelshafen.';
      const d = dayOf(a.now); if (S.deal.d !== d) S.deal = { d, done: [] };
      const x = D.LOOT[hallLv(S) - 1], i = a.i | 0;
      if (i === 0) { const v = Math.min(S.g, x); if (!v) return 'Kein Gold.'; S.g -= v; gain(S, 0, v * 0.8); return; }
      if (i === 1) { const v = Math.min(S.m, x); if (!v) return 'Kein Met.'; S.m -= v; gain(S, v * 0.8, 0); return; }
      if (S.deal.done.includes(i)) return 'Das Schiff hat nichts mehr davon.';
      if (i === 2) { if (!pay(S, 'g', Math.round(x * 0.4))) return 'Nicht genug Gold.'; S.futter += 4 + l; }
      else if (i === 3) { if (!pay(S, 'm', Math.round(x * 0.4))) return 'Nicht genug Met.'; S.futter += 4 + l; }
      else if (i === 4 && l >= 3) { if (!pay(S, 'g', x * 2)) return 'Nicht genug Gold.'; S.deal.done.push(i); return { out: addEgg(S) }; }
      else return 'Nicht im Angebot.';
      S.deal.done.push(i);
    },
    god(S, a) { if (hallLv(S) < 3) return 'Ab Jarlshalle 3.'; if (!D.GODS[a.k]) return 'Unbekannt.'; const w = weekOf(a.now); if (S.god.k && S.god.w === w) return 'Nur einmal pro Woche wechselbar.'; S.god = { k: a.k, w }; },
    rune(S, a) { const o = S.b.find(x => x.id === a.id); if (!o || !(B[o.k].def || B[o.k].trap)) return 'Nur für Türme und Fallen.'; const r = o.r || 0; if (r >= 10) return 'Voll verstärkt.'; const c = 5 + 3 * r; if (S.split < c) return `Du brauchst ${c} Runensplitter.`; S.split -= c; o.r = r + 1; },
    claim(S, a) {
      const weekly = a.i === 'w', q = weekly ? S.wk : S.q.list[a.i | 0]; if (!q || q.c || q.have < q.n) return 'Noch nicht erfüllt.';
      q.c = 1; const x = D.LOOT[hallLv(S) - 1];
      if (weekly) { const r = gain(S, x * 1.5, x * 1.5); S.holz = Math.min(60, S.holz + (lvOf(S, 'werft') ? 6 : 0)); S.futter += 10; return { out: { ...r, ...(hallLv(S) >= 3 ? addEgg(S) : {}) } }; }
      S.futter += 1; return { out: gain(S, x * 0.25, x * 0.25) };
    },
    bossClaim(S, a) { const x = D.LOOT[9], t = [20000, 60000, 150000]; const n = t.filter(v => S.boss.v >= v).length; if (n <= S.boss.claimed) return 'Noch keine neue Belohnung.'; const out = {}; for (let i = S.boss.claimed; i < n; i++) { Object.assign(out, gain(S, x, x), addItem(S, 0.2 + i * 0.2)); S.split += 10; } S.boss.claimed = n; return { out }; },
    fightStart(S, a) {
      const e = encounter(S, a.mode, a.ref, a.now); if (!e) return 'Dieser Kampf ist gerade nicht möglich.';
      if (!e.defense && !e.fixed && !spaceOf(S.army) && !(Object.keys(S.held).length && a.mode !== 'tut')) return 'Heuere zuerst Krieger an.';
      S.fight = { mode: a.mode, ref: e.ref, t: a.now };
      if (a.mode === 'kampagne') S.last = Object.fromEntries(Object.entries(S.army).filter(([, n]) => n > 0));
    },
    fightEnd(S, a) { const r = finishFight(S, a.r || {}, a.now); return r.error ? r.error : { out: r.out }; },
    fightCancel(S) { S.fight = null; },
    fahrtStart(S, a) { if (!lvOf(S, 'werft')) return 'Du brauchst die Werft.'; if (S.fahrt) return 'Dein Boot ist schon unterwegs.'; const legs = [3, 4, 6][a.i | 0]; if (!legs || (legs === 6 && lvOf(S, 'werft') < 2)) return 'Dafür muss die Werft höher.'; S.fahrt = { legs, leg: 0, seed: Math.floor(rand(S) * 9000) + 1 }; },
    fahrtStop(S) { S.fahrt = null; },
    caveStart(S, a) {
      if (!lvOf(S, 'hoehle')) return 'Du brauchst das Höhlentor.'; if (S.cave) return 'Du bist schon unten.';
      if (!Object.keys(S.held).length) return 'In die Höhlen geht es nur mit Held.';
      if (!pay(S, 'm', D.nice(D.LOOT[hallLv(S) - 1] * 0.2))) return 'Nicht genug Met.';
      S.cave = { room: 0, bless: [], seed: Math.floor(rand(S) * 9000) + 1, pick: null };
    },
    bless(S, a) { const C = S.cave; if (!C || !C.pick || !C.pick.includes(a.k)) return 'Unbekannt.'; C.bless.push(a.k); C.pick = null; },
    caveStop(S) { S.cave = null; },
    tut(S, a) { const s = a.s | 0; if (S.tut >= 0 && (s === -1 || s > S.tut)) { S.tut = s; if (s === -1) { gain(S, 1500, 1500); } } },
    tip(S, a) { S.tips[String(a.k).slice(0, 24)] = 1; },
    banner(S, a) { const i = a.i | 0; if (i < 0 || i >= D.BANNERS.length || i > 1 + Math.floor(S.legend / 20) + D.REGIONS.filter((_, r) => S.stars[r * 10 + 9] > 0).length) return 'Noch nicht freigeschaltet.'; S.banner = i; },
    ragnarok(S, a) {
      if (hallLv(S) < 10) return 'Erst ab Jarlshalle 10.';
      const keep = { rag: S.rag + 1, meister: S.meister, beast: S.beast, inv: S.inv, banner: S.banner, legend: S.legend, stats: S.stats, tower: S.tower, tips: S.tips, seed: S.seed, nid: S.nid, eier: S.eier, split: S.split };
      Object.assign(S, fresh(a.now), keep, { tut: -1, b: [{ id: keep.nid + 1, k: 'halle', x: 15, y: 15, l: 1, up: 0, buf: 0 }], nid: keep.nid + 1 });
    },
    // Nur während der Testphase (Konto Chop): Abkürzungen zum Ausprobieren
    test(S, a) {
      if (a.what === 'res') { S.g = S.m = cap(S); S.holz = 60; S.split += 200; S.futter += 200; for (const k of D.UKEYS) if (U[k].art === 'Bestie' && U[k].hall <= hallLv(S)) S.eier[k] = (S.eier[k] || 0) + 1; }
      else if (a.what === 'time') { for (const o of S.b) if (o.up) o.up = a.now; if (S.forsch) S.forsch.up = a.now; if (S.brut) S.brut.up = a.now; for (const k in S.held) if (S.held[k].up) S.held[k].up = a.now; tick(S, a.now); }
      else if (a.what === 'hall') {
        if (!hallB(S)) S.b.push({ id: ++S.nid, k: 'halle', x: 15, y: 15, l: 1, up: 0, buf: 0 });
        else if (hallB(S).l < 10) { hallB(S).l++; hallB(S).up = 0; }
        const h = hallLv(S); S.tut = -1;
        for (const o of S.b) if (o.k !== 'halle') { o.l = Math.max(o.l, D.maxLevel(o.k, h)); o.up = 0; }
        const order = ['kriegerhalle', 'schmiede', 'brutstaette', 'heldenhalle', 'hain', 'werft', 'thing', 'hoehle', 'horn', 'hafen', 'leuchtturm', 'trophaeen', 'heerlager', 'speicher', 'mine', 'brauerei', 'bogenturm', 'katapult', 'harpune', 'runenstein', 'speer', 'frost', 'feuer', 'strudel', 'falle'];
        const spot = k => { const s = B[k].s, cx = N / 2 - s / 2; const want = B[k].def ? 6 : B[k].trap ? 9 : 10; let best = null, bd = 1e9; for (let x = LO; x <= HI - s; x++) for (let y = LO; y <= HI - s; y++) { const d = Math.abs(Math.hypot(x - cx, y - cx) - want); if (d < bd && canPlace(S, k, x, y)) { bd = d; best = [x, y]; } } return best; };
        for (const k of order) while (count(S, k) < B[k].c[h - 1]) { const p = spot(k); if (!p) break; S.b.push({ id: ++S.nid, k, x: p[0], y: p[1], l: D.maxLevel(k, h), up: 0, buf: 0 }); }
        for (const k of D.UKEYS) if (U[k].art === 'Bestie' && U[k].hall <= h && !S.beast[k]) S.beast[k] = { bond: 0, variant: 0 };
        tick(S, a.now);
      } else if (a.what === 'reset') { const f = fresh(a.now); for (const k in S) delete S[k]; Object.assign(S, f); }
      else return 'Unbekannt.';
    },
  };
  function apply(S, a, now) {
    if (!a || !Object.prototype.hasOwnProperty.call(ACT, a.op)) return { error: 'Unbekannte Aktion.' };
    // Namen wie „__proto__“ nie als Schlüssel durchlassen
    for (const f of ['k', 'id', 'what', 's', 'ref', 'mode', 'item', 'i']) if (typeof a[f] === 'string' && a[f] in Object.prototype) return { error: 'Unbekannt.' };
    tick(S, now);
    const r = ACT[a.op](S, { ...a, now });
    if (typeof r === 'string') return { error: r };
    S.t = now; tick(S, now);
    return { ok: true, out: r && r.out };
  }

  return { fresh, valid, migrate, tick, apply, encounter, loadout, BLESSINGS, hallLv, hallB, count, lvOf, starSum, builders, busy, cap, armyCap, spaceOf, bonus, mineRate, bufMax, unlockedUnit, unitLv, spellMax, spellCount, canPlace, dayOf, weekOf };
});
