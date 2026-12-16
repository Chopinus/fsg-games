// Nordfeste – Überfälle auf andere Spieler und Clans (Spieler-Idee v115). Läuft nur auf dem Server.
// Überfall-Daten liegen im Konto neben dem Spielstand (acc.nfp), ein Clan im Konto seines Anführers (acc.nfClan).
// Das Dorf des Verteidigers bleibt heil; er verliert höchstens einen kleinen Teil seiner Vorräte und bekommt danach einen Schutzschild.
const crypto = require('crypto');
const D = require('./nf_daten.js');

const MIN_HALL = 3;            // vorher weder angreifen noch angegriffen werden
const DAY_MAX = 8;             // Überfälle pro Tag
const SHIELD = 12 * 36e5;      // Schutzschild nach einer Niederlage
const AGAIN = 24 * 36e5;       // so lange ist derselbe Gegner danach tabu
const REVENGE = 48 * 36e5;     // so lange geht eine Revanche
const FIGHT_MAX = 8 * 6e4;     // danach gilt ein offener Kampf als verloren
const CANCEL_MAX = 2 * 6e4;    // Rückzug ohne Kampf, zählt dann nicht
const ACTIVE = 2 * 6e4;        // wer gerade selbst in Nordfeste spielt, wird nicht überfallen
const STEAL = 0.08, STEAL_CAP = 0.6; // höchstens 8 % der Vorräte und nie mehr als 60 % einer normalen Beute
const STRENGTH = 0.55;         // Spielerdörfer haben mehr Türme als Festungen derselben Stufe
const C_MAX = 12, C_REQ = 20, C_COST = 2000, GOALS = [10, 25, 50];

module.exports = ({ getAccounts, NF, stand, markDirty, keyOfName, isTester }) => {
  const active = new Map(); // Spieler -> zuletzt in Nordfeste (nur im Speicher)
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const accOf = k => { const A = getAccounts(); return k && has(A, k) ? A[k] : null; };
  const nfOf = a => (a && a.nf && a.nfStand === stand && Array.isArray(a.nf.b) ? a.nf : null);
  const nameOf = k => (accOf(k) ? accOf(k).name : '?');
  function pOf(a) {
    if (!a.nfp || a.nfp.st !== stand) a.nfp = { st: stand, tr: 0, w: 0, l: 0, sh: 0, lock: 0, day: [0, 0], hit: {}, log: [], cl: [0, 0], f: null };
    return a.nfp;
  }
  const trOf = k => { const a = accOf(k); return a && a.nfp && a.nfp.st === stand ? a.nfp.tr : 0; };

  // ---------- Clans ----------
  function clans() { // frisch aus den Konten gelesen, so kann nichts auseinanderlaufen
    const list = [], of = new Map();
    for (const [k, a] of Object.entries(getAccounts())) {
      const c = a && a.nfClan; if (!c || !Array.isArray(c.m)) continue;
      c.m = c.m.filter(m => accOf(m) && !of.has(m)); if (!c.m.includes(k)) c.m.unshift(k);
      c.q = (c.q || []).filter(m => accOf(m)); list.push({ c, owner: k }); for (const m of c.m) of.set(m, list[list.length - 1]);
    }
    return { list, of };
  }
  const week = (c, w) => { if (!c.wk || c.wk.w !== w) c.wk = { w, by: {} }; return c.wk; };
  const sum = o => Object.values(o).reduce((a, v) => a + v, 0);
  const weekStars = (c, w) => (c.wk && c.wk.w === w ? sum(c.wk.by) : 0);
  const clanView = (x, w) => ({ id: x.c.id, n: x.c.n, c: x.c.m.length, max: C_MAX, open: !!x.c.open, tr: x.c.m.reduce((a, k) => a + trOf(k), 0), wk: weekStars(x.c, w), o: nameOf(x.owner) });
  const cName = n => String(n || '').trim().replace(/\s+/g, ' ');

  // ---------- Wer darf wen angreifen? ----------
  const ready = S => !!S && S.tut < 0 && NF.hallLv(S) >= MIN_HALL;
  function reason(key, tk, now, C, revenge) { // '' = erlaubt
    const me = accOf(key), a = accOf(tk), S = nfOf(me), T = nfOf(a);
    if (!a || tk === key || isTester(tk)) return 'Diesen Gegner gibt es nicht.';
    if (!ready(T)) return 'Dieses Dorf steht noch unter Anfängerschutz (bis Jarlshalle 3).';
    const c1 = C.of.get(key), c2 = C.of.get(tk); if (c1 && c1 === c2) return 'Deinen eigenen Clan greifst du nicht an.';
    const p = a.nfp && a.nfp.st === stand ? a.nfp : null, diff = NF.hallLv(S) - NF.hallLv(T);
    if (p && p.sh > now) return 'Dieses Dorf hat gerade einen Schutzschild.';
    if (p && p.lock > now) return 'Dieses Dorf wird gerade schon angegriffen.';
    if (now - (active.get(tk) || 0) < ACTIVE) return 'Der Jarl ist gerade selbst in seinem Dorf. Versuch es später.';
    if (!revenge && (diff > 1 || diff < -2)) return diff > 0 ? 'Dieses Dorf ist zu klein für dich.' : 'Dieses Dorf ist noch zu stark für dich.';
    if (!revenge && now - (pOf(me).hit[tk] || 0) < AGAIN) return 'Dieses Dorf hast du heute schon überfallen.';
    return '';
  }
  const canRevenge = (p, tk, now) => p.log.some(e => e.k === tk && e.d && !e.r && now - e.t < REVENGE);
  const steal = (S, res) => Math.floor(Math.max(0, Math.min(S[res] * STEAL, D.LOOT[NF.hallLv(S) - 1] * STEAL_CAP)));
  const bonus = S => D.LOOT[NF.hallLv(S) - 1] * 0.5; // je Vorrat bei 3 Sternen, kommt nicht vom Gegner
  const foeView = (tk, C) => { const a = accOf(tk), T = nfOf(a), c = C.of.get(tk); return { n: a.name, h: NF.hallLv(T), tr: trOf(tk), g: steal(T, 'g'), m: steal(T, 'm'), def: T.b.filter(o => o.l > 0 && D.B[o.k] && D.B[o.k].def).length, clan: c ? c.c.n : '' }; };
  function foes(key, now, C) {
    const S = nfOf(accOf(key)), h = NF.hallLv(S), tr = trOf(key), out = [];
    for (const tk of Object.keys(getAccounts())) { if (!nfOf(accOf(tk)) || reason(key, tk, now, C)) continue; out.push([Math.abs(NF.hallLv(nfOf(accOf(tk))) - h) * 1.5 + Math.abs(trOf(tk) - tr) / 80 + Math.random() * 2.5, tk]); }
    return out.sort((a, b) => a[0] - b[0]).slice(0, 6).map(x => foeView(x[1], C));
  }
  const dayLeft = (p, now) => DAY_MAX - (p.day[0] === NF.dayOf(now) ? p.day[1] : 0);

  // ---------- Kampf abrechnen ----------
  const addLog = (p, e) => { p.log.unshift(e); p.log.length = Math.min(p.log.length, 10); };
  function settle(key, res, now) { // res = null: Kampf nicht zu Ende gespielt, zählt als Niederlage
    const me = accOf(key), p = pOf(me), F = p.f, S = nfOf(me); if (!F) return null; p.f = null;
    const a = accOf(F.k), T = nfOf(a), q = a ? pOf(a) : null, dur = (now - F.t) / 1000;
    if (q && q.lockBy === key) { q.lock = 0; delete q.lockBy; }
    const R = res && typeof res === 'object' ? res : {};
    let pct = Math.max(0, Math.min(100, Math.round(+R.pct || 0))), stars = Math.max(0, Math.min(3, R.stars | 0));
    if (pct < 50 && stars > 1) stars = 1; if (pct < 100 && stars === 3) stars = 2; if (!pct) stars = 0;
    if (dur < 8 || dur * 1000 > FIGHT_MAX) pct = stars = 0; // selbst mit Tempo ×3 geht es nicht schneller
    const out = { mode: 'pvp', ref: a ? a.name : '?', pct, stars, g: 0, m: 0 };
    if (S) { NF.spend(S, R, R.used); S.stats.raids++; S.stats.secs += Math.min(240, dur); }
    let lost = [0, 0];
    if (S && stars) {
      const b = bonus(S) * (pct / 100 * 0.7 + stars * 0.1), f = pct / 100;
      if (T) { lost = [Math.floor(steal(T, 'g') * f), Math.floor(steal(T, 'm') * f)]; T.g -= lost[0]; T.m -= lost[1]; }
      Object.assign(out, NF.gain(S, b + lost[0], b + lost[1])); S.stats.wins++; NF.bump(S, 'raid', 1); NF.bump(S, 'stars', stars);
    }
    const gap = Math.max(-8, Math.min(8, Math.round(((q ? q.tr : 0) - p.tr) / 15)));
    const mine = stars ? Math.max(3, 6 * stars + gap) : -Math.min(p.tr, Math.max(3, 10 - gap));
    const their = stars ? -Math.min(q ? q.tr : 0, Math.ceil(mine * 0.6)) : 5;
    p.tr += mine; out.tr = mine; if (stars) p.w++; else p.l++;
    if (q) {
      q.tr += their; if (stars) q.sh = now + SHIELD;
      addLog(q, { d: 1, k: key, n: me.name, t: now, s: stars, p: pct, g: lost[0], m: lost[1], tr: their });
      addLog(p, { k: F.k, n: a.name, t: now, s: stars, p: pct, g: out.g, m: out.m, tr: mine });
    }
    const c = clans().of.get(key); if (c && stars) { const w = week(c.c, NF.weekOf(now)); w.by[key] = (w.by[key] || 0) + stars; out.clan = stars; }
    markDirty(); return out;
  }

  function info(key, now, extra) {
    const me = accOf(key), p = pOf(me), S = nfOf(me), C = clans(), w = NF.weekOf(now), c = C.of.get(key);
    const top = Object.entries(getAccounts()).filter(([k, a]) => a && a.nfp && a.nfp.st === stand && a.nfp.tr > 0 && !isTester(k)).map(([k, a]) => { const x = C.of.get(k); return { n: a.name, v: a.nfp.tr, clan: x ? x.c.n : '' }; }).sort((a, b) => b.v - a.v).slice(0, 20);
    let mine = null;
    if (c) {
      const leader = c.owner === key, by = c.c.wk && c.c.wk.w === w ? c.c.wk.by : {}, done = p.cl[0] === w ? p.cl[1] : 0, st = weekStars(c.c, w);
      mine = { ...clanView(c, w), leader, members: c.c.m.map(k => ({ n: nameOf(k), tr: trOf(k), wk: by[k] || 0, h: nfOf(accOf(k)) ? NF.hallLv(nfOf(accOf(k))) : 1, lead: k === c.owner })).sort((a, b) => b.tr - a.tr), req: leader ? c.c.q.map(nameOf) : [], goals: GOALS, done, own: by[key] || 0, can: !!by[key] && done < GOALS.filter(g => st >= g).length };
    }
    return { ready: ready(S), tr: p.tr, w: p.w, l: p.l, sh: p.sh, left: dayLeft(p, now), max: DAY_MAX, top, now,
      log: p.log.map(({ k, ...e }) => ({ ...e, rev: !!(e.d && canRevenge(p, k, now) && !reason(key, k, now, C, true)) })),
      clan: mine, clans: C.list.map(x => ({ ...clanView(x, w), asked: x.c.q.includes(key) })).sort((a, b) => b.tr - a.tr || b.c - a.c).slice(0, 30), cost: C_COST, ...(extra || {}) };
  }

  function clanDo(key, what, body, now) {
    const me = accOf(key), S = nfOf(me), C = clans(), x = C.of.get(key), lead = x && x.owner === key, w = NF.weekOf(now);
    const join = (y, k) => { for (const z of C.list) z.c.q = z.c.q.filter(m => m !== k); y.c.m.push(k); };
    const target = () => { const k = keyOfName(String(body.n || '').slice(0, 20)); return accOf(k) ? k : null; };
    if (what === 'clan_neu') {
      if (x) return 'Du bist schon in einem Clan.';
      if (!ready(S)) return 'Clans gibt es ab Jarlshalle 3.';
      const n = cName(body.n); if (!/^[\p{L}\p{N} _.'!&-]{3,20}$/u.test(n)) return 'Der Clanname braucht 3 bis 20 Zeichen (Buchstaben und Zahlen).';
      if (C.list.some(y => y.c.n.toLowerCase() === n.toLowerCase())) return 'Diesen Clannamen gibt es schon.';
      if (S.g < C_COST) return `Einen Clan zu gründen kostet ${C_COST} Gold.`;
      S.g -= C_COST; for (const z of C.list) z.c.q = z.c.q.filter(m => m !== key);
      me.nfClan = { id: crypto.randomBytes(5).toString('hex'), n, m: [key], q: [], open: 0, t: now }; return '';
    }
    if (what === 'clan_rein') {
      if (x) return 'Du bist schon in einem Clan.'; if (!ready(S)) return 'Clans gibt es ab Jarlshalle 3.';
      const y = C.list.find(z => z.c.id === String(body.id || '')); if (!y) return 'Diesen Clan gibt es nicht mehr.';
      if (y.c.q.includes(key)) { y.c.q = y.c.q.filter(m => m !== key); return ''; } // Anfrage zurückziehen
      if (y.c.m.length >= C_MAX) return 'Dieser Clan ist voll.';
      if (y.c.open) { join(y, key); return ''; }
      if (y.c.q.length >= C_REQ) return 'Dieser Clan hat gerade zu viele Anfragen.';
      y.c.q.push(key); return '';
    }
    if (!x) return 'Du bist in keinem Clan.';
    if (what === 'clan_raus') {
      x.c.m = x.c.m.filter(m => m !== key);
      if (lead) { delete me.nfClan; if (x.c.m.length) accOf(x.c.m[0]).nfClan = x.c; } // das älteste Mitglied übernimmt
      return '';
    }
    if (what === 'clan_preis') {
      const p = pOf(me); if (p.cl[0] !== w) p.cl = [w, 0];
      if (!(x.c.wk && x.c.wk.w === w && x.c.wk.by[key])) return 'Hole diese Woche zuerst selbst einen Stern für deinen Clan.';
      if (p.cl[1] >= GOALS.filter(g => weekStars(x.c, w) >= g).length) return 'Noch keine neue Belohnung.';
      p.cl[1]++; const v = D.LOOT[NF.hallLv(S) - 1] * 0.5 * p.cl[1]; return { out: NF.gain(S, v, v) };
    }
    if (!lead) return 'Das darf nur der Anführer.';
    if (what === 'clan_offen') { x.c.open = x.c.open ? 0 : 1; return ''; }
    const k = target(); if (!k) return 'Diesen Spieler gibt es nicht.';
    if (what === 'clan_ja' || what === 'clan_nein') {
      if (!x.c.q.includes(k)) return 'Diese Anfrage gibt es nicht mehr.';
      x.c.q = x.c.q.filter(m => m !== k); if (what === 'clan_nein') return '';
      if (C.of.has(k)) return 'Schon in einem anderen Clan.'; if (x.c.m.length >= C_MAX) return 'Dein Clan ist voll.';
      join(x, k); return '';
    }
    if (what === 'clan_kick') { if (k === key || !x.c.m.includes(k)) return 'Das geht nicht.'; x.c.m = x.c.m.filter(m => m !== k); return ''; }
    return 'Unbekannt.';
  }

  function action(key, body, now) { // Spielstand muss vorhanden sein, Anmeldung ist schon geprüft
    const me = accOf(key), p = pOf(me), S = nfOf(me), what = String(body.do || 'info');
    if (p.f && now - p.f.t > FIGHT_MAX) settle(key, null, now);
    const full = extra => [200, { ...info(key, now, extra), save: S }], err = m => [200, { error: m }];
    if (what === 'info') return [200, info(key, now)];
    if (what === 'suche') return ready(S) ? [200, { foes: foes(key, now, clans()) }] : err('Überfälle gibt es ab Jarlshalle 3.');
    if (what === 'start') {
      if (!ready(S)) return err('Überfälle gibt es ab Jarlshalle 3.');
      if (p.f) settle(key, null, now); // vorheriger Kampf wurde einfach verlassen
      const C = clans(), tk = keyOfName(String(body.n || '').slice(0, 20)), rev = canRevenge(p, tk, now);
      const no = reason(key, tk, now, C, rev); if (no) return err(no);
      if (dayLeft(p, now) < 1) return err(`Heute hast du schon ${DAY_MAX} Überfälle gemacht. Morgen geht es weiter.`);
      NF.tick(S, now);
      if (!NF.spaceOf(S.army) && !Object.keys(S.held).length) return err('Heuere zuerst Krieger an.');
      const a = accOf(tk), T = nfOf(a), h = NF.hallLv(T), q = pOf(a), d = NF.dayOf(now);
      p.day = [d, (p.day[0] === d ? p.day[1] : 0) + 1]; p.f = { k: tk, t: now, sh: p.sh, hit: p.hit[tk] || 0, rev: rev ? 1 : 0 }; p.sh = 0; // wer angreift, verliert seinen Schild
      for (const k in p.hit) if (now - p.hit[k] > AGAIN) delete p.hit[k]; p.hit[tk] = now;
      if (rev) for (const e of p.log) if (e.d && e.k === tk) e.r = 1; // jede Revanche nur einmal
      q.lock = now + FIGHT_MAX; q.lockBy = key;
      S.last = Object.fromEntries(Object.entries(S.army).filter(([, n]) => n > 0)); S.fight = null; markDirty();
      const m = D.TOUGH[h] * STRENGTH;
      return [200, { save: S, now, seed: 1 + crypto.randomInt(99990), enc: { mode: 'pvp', pvp: 1, ref: a.name, n: 'Dorf von ' + a.name, theme: 0, weather: 'klar', tier: h, hpx: m, dmx: m,
        bs: T.b.filter(o => o.l > 0 && D.B[o.k]).map(o => ({ id: o.id, k: o.k, x: o.x, y: o.y, l: o.l, r: o.r || 0 })) } }];
    }
    if (what === 'ende') {
      const F = p.f; if (!F) return [200, { error: 'Dieser Kampf ist schon abgerechnet.', save: S, now }];
      if (body.cancel && now - F.t < CANCEL_MAX) { // nur angesehen, nicht gekämpft
        const a = accOf(F.k), q = a && pOf(a); if (q && q.lockBy === key) { q.lock = 0; delete q.lockBy; }
        p.f = null; p.day[1] = Math.max(0, p.day[1] - 1); p.sh = F.sh; if (F.hit) p.hit[F.k] = F.hit; else delete p.hit[F.k];
        if (F.rev) for (const e of p.log) if (e.d && e.k === F.k) delete e.r;
        markDirty(); return [200, { save: S, now }];
      }
      const out = settle(key, body.cancel ? null : body.r, now); return [200, { out, save: S, now }];
    }
    if (what.startsWith('clan_')) { const r = clanDo(key, what, body, now); if (typeof r === 'string' && r) return err(r); markDirty(); return full(r && r.out ? { out: r.out } : null); }
    return err('Unbekannt.');
  }
  // Kurzmeldung beim Laden: neue Angriffe auf das eigene Dorf seit dem letzten Mal
  function news(key) { const a = accOf(key), p = a && a.nfp; if (!p || p.st !== stand) return []; if (p.f && Date.now() - p.f.t > FIGHT_MAX) settle(key, null, Date.now()); const list = p.log.filter(e => e.d && e.t > (p.seen || 0)); if (list.length) { p.seen = Math.max(...list.map(e => e.t)); markDirty(); } return list.map(({ n, s, g, m, tr }) => ({ n, s, g, m, tr })); }
  return { action, news, touch: (key, now) => active.set(key, now) };
};
