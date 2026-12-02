'use strict';
// Casino: Jetons an Freunde schenken (Spieler-Idee v87). Wird von konten.js aufgerufen, alle Prüfungen laufen hier auf dem Server.
// Grenzen gegen Missbrauch: nur an befreundete Konten, höchstens 10.000 pro Geschenk, je Konto und Tag höchstens 20.000 gesendet
// und 20.000 empfangen, Sender ohne Schulden und mit mindestens 1.000 Rest, Senderkonto mindestens 3 Tage alt, nicht am Tisch,
// kurze Pause zwischen Geschenken. Geschenke zählen nicht für die Wochen-Rangliste (siehe net()).
const MAX_ONE = 10000, MAX_OUT = 20000, MAX_IN = 20000, MIN = 100, KEEP = 1000, AGE_DAYS = 3, GAP_MS = 20000, LOG = 20;
const tries = new Map(); // Bremse gegen Durchprobieren: höchstens 8 Versuche pro Minute und Konto (nur im Speicher)

// Tageszähler (Tag wie im Casino) und Wochenzähler (für die Rangliste) des Kontos
const day = (z, d) => (z.gd && z.gd.day === d ? z.gd : (z.gd = { day: d, o: 0, i: 0 }));
const week = z => (z.gw && z.gw.wk === z.wk ? z.gw : (z.gw = { wk: z.wk, o: 0, i: 0 }));
// Netto-Geschenke dieser Casino-Woche: erhaltene werden in der Rangliste abgezogen, gesendete wieder dazugezählt
const net = z => (z && z.gw && z.gw.wk === z.wk ? (z.gw.i || 0) - (z.gw.o || 0) : 0);
const fmt = n => Math.floor(n).toLocaleString('de-DE');
const log = (z, e) => { (z.gl = z.gl || []).unshift(e); if (z.gl.length > LOG) z.gl.length = LOG; };

// C: { accounts, czAcc, czDay, czSeated, czRelease, areFriends, friendKeys, markDirty, note(from, to, text) }
function info(key, z, C) {
  const d = day(z, C.czDay()), acc = C.accounts[key], age = acc && acc.created ? (Date.now() - acc.created) / 864e5 : Infinity;
  const friends = C.friendKeys(key).map(k => C.accounts[k]).filter(a => a && a.cz).map(a => a.name).sort((a, b) => a.localeCompare(b));
  return { gifts: { friends, max: MAX_ONE, outLeft: Math.max(0, MAX_OUT - d.o), inLeft: Math.max(0, MAX_IN - d.i), keep: KEEP,
    young: age < AGE_DAYS ? acc.created + AGE_DAYS * 864e5 : 0, log: (z.gl || []).map(e => ({ t: e.t, n: e.n, out: !!e.out, who: e.who })) } };
}
function give(key, acc, z, body, C) {
  const now = Date.now(), tr = (tries.get(key) || []).filter(t => now - t < 60000);
  if (tr.length >= 8) return [429, { error: 'Langsam! Versuch es gleich noch einmal.' }];
  tries.set(key, [...tr, now]);
  const n = Math.floor(Number(body.n) || 0), rk = C.keyOfName(String(body.who || '')), ra = rk && C.accounts[rk];
  if (!ra || rk === key) return [400, { error: 'Such dir einen Freund aus, dem du etwas schenken willst.' }];
  if (!C.areFriends(key, rk) || !C.areFriends(rk, key)) return [403, { error: 'Schenken geht nur an Freunde.' }];
  if (!ra.cz || !(ra.tokens || []).length) return [409, { error: `${ra.name} war noch nie im Casino – erst dann kann man beschenkt werden.` }];
  if (!(n >= MIN && n <= MAX_ONE)) return [400, { error: `Ein Geschenk muss zwischen ${fmt(MIN)} und ${fmt(MAX_ONE)} Jetons liegen.` }];
  if (acc.created && now - acc.created < AGE_DAYS * 864e5) return [403, { error: `Schenken geht erst, wenn dein Konto ${AGE_DAYS} Tage alt ist.` }];
  if ((z.d || 0) > 0) return [409, { error: 'Mit Schulden bei der Bank kannst du nichts verschenken.' }];
  if ((z.w || 0) - n < KEEP) return [409, { error: `Dir müssen nach dem Geschenk noch mindestens ${fmt(KEEP)} Jetons bleiben.` }];
  if (now - (z.gt || 0) < GAP_MS) return [429, { error: 'Warte ein paar Sekunden bis zum nächsten Geschenk.' }];
  const dOut = day(z, C.czDay()); if (dOut.o + n > MAX_OUT) return [409, { error: `Du kannst heute nur noch ${fmt(Math.max(0, MAX_OUT - dOut.o))} Jetons verschenken.` }];
  const rz = C.czAcc(rk); // Wochenwechsel des Empfängers zuerst erledigen
  const dIn = day(rz, C.czDay()); if (dIn.i + n > MAX_IN) return [409, { error: `${ra.name} kann heute nur noch ${fmt(Math.max(0, MAX_IN - dIn.i))} Jetons geschenkt bekommen.` }];
  if (C.czSeated.has(rk) && !C.czRelease(rk)) return [409, { error: `${ra.name} sitzt gerade an einem Tisch – versuch es gleich noch mal.` }]; // sonst überschreibt der Platz das Geschenk
  // Buchung: Sender sitzt nicht am Tisch (prüft konten.js vorher), Empfänger auch nicht – beide Stände liegen also nur hier
  z.w -= n; dOut.o += n; week(z).o += n; z.gt = now; z.t = now;
  rz.w = Math.min(1e12, (rz.w || 0) + n); dIn.i += n; week(rz).i += n; rz.t = now;
  log(z, { t: now, n, out: 1, who: ra.name }); log(rz, { t: now, n, out: 0, who: acc.name });
  (rz.gp = rz.gp || []).push({ n, msg: `Geschenk von ${acc.name} 🎁` }); if (rz.gp.length > 5) rz.gp.splice(0, rz.gp.length - 5);
  C.markDirty(); try { C.note(key, rk, `🎁 Ich habe dir ${fmt(n)} Casino-Jetons geschenkt!`); } catch {}
  return [200, { ok: true, msg: `🎁 ${fmt(n)} Jetons an ${ra.name} verschenkt.` }];
}
module.exports = { info, give, net };
