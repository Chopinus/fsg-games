// Nordfeste – Fortschritts-Simulation: spielt die Regeln mit erfundener Uhr durch und
// zählt Spielstunden und Kalendertage je Jarlshalle.   Aufruf: node nf_simulation.js [Sitzungen pro Tag] [Minuten je Sitzung]
// Kämpfe werden nicht nachgespielt: angenommen sind 3 Minuten je Angriff, 70 % Zerstörung und 2 Sterne.
const D = require('./nf_daten.js'), R = require('./nf_regeln.js');
const PER_DAY = +process.argv[2] || 4, MIN = +process.argv[3] || 25;
const START = Date.UTC(2027, 0, 4, 7);
let now = START, played = 0, raids = 0;
const S = R.fresh(now); S.tut = -1;
const ap = (op, a) => R.apply(S, { op, ...(a || {}) }, now);
const spot = k => { for (let y = D.LO; y < D.HI; y++) for (let x = D.LO; x < D.HI; x++) if (R.canPlace(S, k, x, y)) return { x, y }; return null; };
ap('build', { k: 'halle', x: 15, y: 15 });

// nächste sinnvolle Bauaufgaben, billigste zuerst; die Halle erst, wenn der Rest (außer Mauern) fertig ist
function todo() {
  const h = R.hallLv(S), list = [];
  for (const k in D.B) {
    if (k === 'halle') continue;
    const d = D.B[k];
    if (R.count(S, k) < d.c[h - 1]) list.push({ k, cost: D.COST[k][0], res: d.res, wall: k === 'palisade' });
  }
  for (const o of S.b) if (o.k !== 'halle' && !o.up && o.l < D.maxLevel(o.k, h)) list.push({ id: o.id, k: o.k, cost: D.COST[o.k][o.l], res: D.B[o.k].res, wall: o.k === 'palisade' });
  const pending = S.b.some(o => o.up) || list.some(t => !t.wall);
  const hall = R.hallB(S);
  if (!pending && h < 10 && !hall.up) list.push({ id: hall.id, k: 'halle', cost: D.COST.halle[h], res: D.B.halle.res });
  return list.sort((a, b) => (a.wall - b.wall) || a.cost - b.cost);
}
function spend() {
  let again = true;
  while (again) {
    again = false;
    for (const t of todo()) {
      let r;
      if (t.id) r = ap('upgrade', { id: t.id });
      else { const p = spot(t.k); if (!p) continue; r = ap('build', { k: t.k, ...p }); }
      if (r.ok) { again = true; break; }
    }
  }
  for (const o of S.b) if (o.up && (o.up - now) / 1000 <= D.FREE_FINISH) ap('finish', { id: o.id });
  for (const o of S.b) if (o.up && S.holz) ap('holz', { id: o.id });
  if (!S.forsch) for (const k of D.UKEYS.slice().sort((a, b) => R.unitLv(S, a) - R.unitLv(S, b))) if (R.unlockedUnit(S, k) && ap('research', { k }).ok) break;
  for (const k in S.held) ap('heroUp', { k });
  S.q && S.q.list.forEach((_, i) => ap('claim', { i })); ap('claim', { i: 'w' });
}
// angegriffen wird, solange für die nächsten Bauten (so viele wie Baumeister) oder die Forschung etwas fehlt
function wants() {
  const need = { g: 0, m: 0 }; for (const t of todo().slice(0, R.builders(S))) need[t.res] += t.cost;
  const c = R.cap(S);
  return S.g < Math.min(c, need.g) || S.m < Math.min(c, need.m);
}
function raid() {
  if (!R.spaceOf(S.army) && !ap('refill').ok) ap('train', { k: 'berserker', n: 200 });
  let i = 0; while (i < 89 && S.stars[i] > 0) i++;
  // erst neue Festungen bis zur eigenen Stufe, sonst die stärkste besiegte wiederholen
  if (D.fortInfo(i).tier > R.hallLv(S) + 0 && i > 0) i--;
  if (!ap('fightStart', { mode: 'kampagne', ref: i }).ok) return false;
  now += 180000; played += 180; raids++;
  ap('fightEnd', { r: { pct: 70, stars: 2, used: { ...S.army }, spells: {} } });
  return true;
}
const rows = []; let lastHall = 1, guard = 0;
const day = () => (now - START) / 864e5;
while (R.hallLv(S) < 10 && guard++ < 4000) {
  const begin = now, slot = (guard - 1) % PER_DAY;
  R.tick(S, now); ap('collect'); spend();
  played += 120; now += 120000;
  while ((now - begin) / 60000 < MIN) {
    if (!wants()) { // nichts zu holen: auf einen kurzen Bau warten, sonst aufhören
      const next = Math.min(...S.b.filter(o => o.up).map(o => o.up));
      if (!Number.isFinite(next) || (next - begin) / 60000 >= MIN) break;
      played += Math.max(1, (next - now) / 1000); now = Math.max(now + 1000, next); spend(); continue;
    }
    if (!raid()) break;
    spend();
  }
  if (R.hallLv(S) > lastHall) { lastHall = R.hallLv(S); rows.push([lastHall, played / 3600, day(), raids, R.starSum(S)]); }
  // nächste Sitzung: tagsüber gleich verteilt, über Nacht Pause
  const gap = slot === PER_DAY - 1 ? 24 - (PER_DAY - 1) * (14 / PER_DAY) : 14 / PER_DAY;
  now = begin + gap * 36e5;
}
console.log(`${PER_DAY} Sitzungen pro Tag, höchstens ${MIN} Minuten`);
console.log('Halle | Spielstunden | Kalendertag | Angriffe | Sterne');
for (const [h, hrs, d, n, st] of rows) console.log(`${String(h).padStart(5)} | ${hrs.toFixed(1).padStart(12)} | ${d.toFixed(1).padStart(11)} | ${String(n).padStart(8)} | ${st}`);
let open = 0; for (const t of todo()) if (!t.wall) open++;
console.log(`Ende: Halle ${R.hallLv(S)}, Tag ${day().toFixed(0)}, ${(played / 3600).toFixed(0)} Spielstunden, offene Aufgaben ${open}`);
