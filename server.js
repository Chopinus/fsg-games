// Spiele-Hub – Server
// Liefert die Webseite aus und hält alle Spielrunden im Speicher.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const GZ = new Map(); // komprimierte Dateien, nach ETag
const { WebSocketServer } = require('ws');

const GAMES = {
  uno: require('./uno.js'),
  schach: require('./schach.js'),
  maedn: require('./maedn.js'),
  vier: require('./vier.js'),
  party: require('./party.js'),
  maler: require('./maler.js'),
  slf: require('./slf.js'),
  spion: require('./spion.js'),
  kniffel: require('./kniffel.js'),
  siedler: require('./siedler.js'),
  casino: require('./casino.js'),
  welt: require('./welt_mp.js'),
  quiz: require('./quiz.js'),
  werwolf: require('./werwolf.js'),
  agenten: require('./agenten.js'),
  schiffe: require('./schiffe.js'),
  lichtrad: require('./lichtrad.js'),
  arena: require('./arena.js'),
  turnier: require('./turnier.js'),
  duell: require('./duell.js'),
  tycoon: require('./tycoon.js'), // Stadtbaron (Spieler-Idee v89)
  minigolf: require('./minigolf.js'), // Spieler-Idee v92
  dart: require('./dart_srv.js'), // Spieler-Idee v113
};
// Umzug: Ist auf diesem Render-Dienst die Umgebungsvariable MOVED_TO gesetzt (z. B. https://onegame.onrender.com),
// zeigt jede Seite nur noch den Umzugs-Hinweis. Spielstände werden dann hier weder geladen noch gespeichert,
// damit dieser alte Dienst die Spielstand-Datei des neuen nicht überschreibt.
// (MOVE_TO ohne D wird auch akzeptiert; fehlt https://, wird es ergänzt)
const MOVED = (s => (s && !/^https?:\/\//i.test(s) ? 'https://' + s : s))(String(process.env.MOVED_TO || process.env.MOVE_TO || '').trim().replace(/\/+$/, ''));
const konten = MOVED ? null : require('./konten.js');
// Casino: Jetons gehören dem Hub-Konto. Hier merkt sich der Server, welches Konto zu welchem Spieler gehört.
const ACC_OF = new Map();
// Admin (z. B. Chop): bekommt im Spiel einen goldenen Namen mit rotem ADMIN-Schild – geprüft über das angemeldete Konto, nicht über den Spielernamen
const isAdm = pid => !!(konten && konten.isAdmin && konten.isAdmin(ACC_OF.get(pid)));
if (konten && konten.czAcc) GAMES.casino.setBank({
  accOf: pid => ACC_OF.get(pid) || null,
  acc: k => konten.czAcc(k),
  sync: (k, w) => konten.czSync(k, w),
  seated: konten.czSeated,
  isAdmin: k => konten.isAdmin(k),
  maxBet: k => konten.czMaxBet(k),
  roomLive: (id, k) => !czRelease(k, id),
});
if (konten && konten.matheApi) GAMES.maedn.setApi({ isMath: pid => konten.matheApi.has(ACC_OF.get(pid)) }); // Mensch ärgere dich nicht: Würfel der Mathematiker
if (konten && konten.chessApi) GAMES.schach.setApi({ accOf: pid => ACC_OF.get(pid) || null, ...konten.chessApi }); // Schach: Elo (Spieler-Idee v63)
if (konten && konten.hubLook) GAMES.minigolf.setApi({ look: pid => { const k = ACC_OF.get(pid); return k ? konten.hubLook(k) : {}; } }); // Minigolf: Bälle und Böden aus dem Taler-Laden (v97)
if (konten && konten.hubLook) GAMES.dart.setApi({ look: pid => { const k = ACC_OF.get(pid); return k ? konten.hubLook(k) : {}; } }); // Dart: Pfeile und Scheiben aus dem Taler-Laden (v113)
if (konten && konten.kdApi) GAMES.duell.setApi({ accOf: pid => ACC_OF.get(pid) || null, ...konten.kdApi }); // Kristallduell: Decks, Stufen, Belohnungen
if (konten && konten.setCzRelease) konten.setCzRelease(k => czRelease(k));
// Admin hat den Jetonstand gesetzt: auch den Platz am Tisch anpassen, sonst überschreibt der Tisch den neuen Stand
if (konten && konten.setCzSetHook) konten.setCzSetHook((k, w) => { for (const r of rooms.values()) { if (r.game !== 'casino' || !r.state || !r.state.seats) continue; for (const x of r.state.seats) if (x && x.acc === k) { x.chips = w; if (x.stack != null) x.stack = 0; pushRoom(r); } } });

// ---------- Freunde: Live-Status, Einladungen, Chat-Benachrichtigung ----------
// Online = mindestens eine offene Verbindung mit diesem Konto; "where" = in welchem Spiel (Hub, Dungeon, Runde …)
// Schulden im Casino abarbeiten durch Spielen: jede Minute, in der jemand in einem anderen Spiel aktiv ist (nicht Hub, nicht Casino)
setInterval(() => {
  if (!konten || !konten.czPlayWork) return;
  const now = Date.now(), ks = new Set();
  for (const c of clients) if (c.acc && c.where && !['Game Hub', 'Casino'].includes(c.where) && now - (c.act || 0) < 90e3) ks.add(c.acc);
  for (const k of ks) { try { const pay = konten.czPlayWork(k); if (pay) sendToAcc(k, { t: 'cz_playwork', pay }); } catch (e) { console.error('Schulden abarbeiten:', e); } }
}, 60e3).unref();
function presenceOf(k) { let on = false, where = null; for (const c of clients) if (c.acc === k) { on = true; if (c.where && (!where || c.where !== 'Game Hub')) where = c.where; } return { on, where }; }
function sendToAcc(k, m) { let n = 0; for (const c of clients) if (c.acc === k) { send(c, m); n++; } return n; }
const frPingT = new Map();
function pingFriends(k) { if (!k || !konten || !konten.friendKeys) return; if (frPingT.has(k)) return; frPingT.set(k, setTimeout(() => { frPingT.delete(k); for (const f of konten.friendKeys(k)) sendToAcc(f, { t: 'fr_ping' }); }, 400)); }
if (konten && konten.setPresence) { konten.setPresence(presenceOf); konten.setChatHook((from, to, kind) => sendToAcc(to, { t: kind === 'req' ? 'fr_req' : kind === 'fr' ? 'fr_ping' : 'fr_msg', from: konten.accName(from) })); }
const inviteT = new Map();
function handleFriendMsg(c, m) {
  if (m.t === 'alive') { c.act = Date.now(); return true; } // Spieler ist aktiv (Tippen/Tasten) – zählt fürs Schulden-Abarbeiten
  if (m.t === 'act') c.act = Date.now(); // Spielzug = auch aktiv (Nachricht läuft danach normal weiter)
  if (m.t === 'where') { const w = clean(m.g, 24) || null; if (w !== c.where) { c.where = w; pingFriends(c.acc); } return true; }
  if (m.t === 'invite') {
    if (!c.acc) return send(c, { t: 'err', msg: 'Melde dich mit deinem Konto an, um Freunde einzuladen.' }), true;
    const tk = konten.keyOfName(String(m.to || '').slice(0, 20)); if (!konten.areFriends(c.acc, tk)) return send(c, { t: 'err', msg: 'Ihr seid nicht befreundet.' }), true;
    const last = inviteT.get(c.acc + '>' + tk) || 0; if (Date.now() - last < 4000) return true; inviteT.set(c.acc + '>' + tk, Date.now());
    const game = clean(m.game, 24) || 'Game Hub', r = m.room && rooms.get(String(m.room)), inv = { t: 'invite', id: rid(), from: konten.accName(c.acc), game, room: r ? r.id : null, roomName: r ? r.name : null };
    const n = sendToAcc(tk, inv); send(c, n ? { t: 'invite_sent', to: konten.accName(tk), game } : { t: 'err', msg: konten.accName(tk) + ' ist gerade offline.' }); return true;
  }
  if (m.t === 'invite_answer') { if (!c.acc) return true; const tk = konten.keyOfName(String(m.to || '').slice(0, 20)); if (!konten.areFriends(c.acc, tk)) return true;
    sendToAcc(tk, { t: 'invite_answer', from: konten.accName(c.acc), ok: !!m.ok, game: clean(m.game, 24) }); return true; }
  if (m.t === 'dg') { relayDungeon(c, m); return true; }
  return false;
}
// Dungeon-Koop (Spieler-Idee v47): Der Gastgeber rechnet das Spiel, Gäste schicken Eingaben, der Gastgeber Schnappschüsse.
// Der Server reicht nur weiter – nur zwischen angemeldeten, befreundeten Konten, nur an offene Dungeon-Seiten,
// höchstens 16 KB pro Nachricht (siehe maxPayload) und höchstens ~30 Nachrichten pro Sekunde und Verbindung.
const DG_RATE = 30, DG_BURST = 60, DG_MAX = 16 * 1024;
function relayDungeon(c, m) {
  if (!c.acc || !konten || !konten.areFriends) return;
  const now = Date.now(); // Ratenbremse (Token-Eimer): füllt sich mit 30/s, maximal 60 auf Vorrat
  c.dgTok = Math.min(DG_BURST, (c.dgTok ?? DG_BURST) + (now - (c.dgT || now)) / 1000 * DG_RATE); c.dgT = now;
  if (c.dgTok < 1) return; c.dgTok -= 1;
  if (!m.d || typeof m.d !== 'object' || Array.isArray(m.d)) return;
  let body; try { body = JSON.stringify(m.d); } catch { return; }
  if (body.length > DG_MAX) return;
  const to = (Array.isArray(m.to) ? m.to : [m.to]).slice(0, 3); if (!to.length) return;
  const from = konten.accName(c.acc), done = new Set();
  for (const n of to) {
    const tk = konten.keyOfName(String(n || '').slice(0, 20)); if (!tk || tk === c.acc || done.has(tk) || !konten.areFriends(c.acc, tk)) continue; done.add(tk);
    const msg = '{"t":"dg","from":' + JSON.stringify(from) + ',"d":' + body + '}';
    for (const x of clients) if (x.acc === tk && x.where === 'Dungeon' && x.ws.readyState === 1) x.ws.send(msg);
  }
}
const MOVED_HOST = MOVED.replace(/^https?:\/\//i, '');
if (MOVED) console.log(`Umzugs-Modus: alle Seiten zeigen den Hinweis auf ${MOVED}`);
const MOVED_PAGE = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Wir sind umgezogen</title><style>
:root{color-scheme:dark}*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px 16px;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#f4ecdf;
background:radial-gradient(ellipse at 50% 120%,#5a2c12 0%,#1c1424 45%,#0b0a14 100%)}
.card{max-width:520px;width:100%;text-align:center;padding:36px 28px;border-radius:20px;background:rgba(28,22,40,.85);border:1px solid rgba(255,190,110,.25);box-shadow:0 20px 60px rgba(0,0,0,.5)}
.fire{font-size:54px;line-height:1;filter:drop-shadow(0 0 18px rgba(255,150,60,.7))}
h1{margin:14px 0 10px;font-size:clamp(26px,6vw,34px);color:#ffd27a}
p{margin:0 0 14px;font-size:17px;line-height:1.5;color:#e9dccb}
.url{display:inline-block;margin:6px 0 22px;padding:8px 14px;border-radius:10px;background:rgba(255,210,122,.1);border:1px dashed rgba(255,210,122,.45);font-weight:700;color:#ffd27a;word-break:break-all}
a.btn{display:inline-block;padding:14px 34px;border-radius:999px;background:#ffb547;color:#2a1608;font-weight:800;font-size:18px;text-decoration:none;box-shadow:0 8px 24px rgba(255,150,60,.35)}
a.btn:hover{background:#ffc66a}small{display:block;margin-top:20px;color:rgba(233,220,203,.6);font-size:14px}
</style></head><body><main class="card"><div class="fire">🔥</div><h1>Wir sind umgezogen!</h1>
<p>Die Spiele gibt es ab jetzt auf einer neuen Website. Bitte spiele ab sofort dort weiter:</p>
<div class="url">${MOVED_HOST}</div><br><a class="btn" href="${MOVED}/">Zur neuen Website</a>
<small>Dein Ritterlauf-Spielstand mit Name und Passwort ist dort weiterhin da. Melde dich einfach mit denselben Daten an.<br>Speichere dir am besten die neue Adresse als Lesezeichen.</small></main></body></html>`;
const ROOM_CAP = 12;           // Personen pro Raum (inkl. Zuschauer)
const IDLE_MS = 30 * 60 * 1000; // Räume ohne verbundene Spieler verschwinden nach 30 Min.

const STATIC = {
  '/': 'index.html', '/index.html': 'index.html', '/app.js': 'app.js', '/mathe_wuerfel.js': 'mathe_wuerfel.js', '/style.css': 'style.css',
  '/mini.js': 'mini.js', '/ritter.js': 'ritter.js', '/spiele2.js': 'spiele2.js', '/welt.js': 'welt.js', '/casino_ui.js': 'casino_ui.js', '/insel.js': 'insel.js', '/ideen.js': 'ideen.js', '/dungeon.html': 'dungeon.html', '/freunde.js': 'freunde.js', '/wortle_ui.js': 'wortle_ui.js', '/siedler_ui.js': 'siedler_ui.js', '/spiele3.js': 'spiele3.js', '/spiele4.js': 'spiele4.js', '/raetsel_ui.js': 'raetsel_ui.js', '/turmwacht.js': 'turmwacht.js', '/galgen.js': 'galgen.js', '/dart.js': 'dart.js', '/kreativ.js': 'kreativ.js', '/kreativ_bilder.js': 'kreativ_bilder.js', '/kreativ_pixel.json': 'kreativ_pixel.json', '/hub_ui.js': 'hub_ui.js', '/spiele5.js': 'spiele5.js', '/duell_karten.js': 'duell_karten.js', '/kd_zentrale.js': 'kd_zentrale.js', '/tycoon_ui.js': 'tycoon_ui.js', '/minigolf_bahnen.js': 'minigolf_bahnen.js', '/minigolf_ui.js': 'minigolf_ui.js', '/three.min.js': 'three.min.js', '/stillepost_ui.js': 'stillepost_ui.js', '/schach_ui.js': 'schach_ui.js', '/schach.js': 'schach.js', '/nordfeste.js': 'nordfeste.js', '/nf_daten.js': 'nf_daten.js', '/nf_regeln.js': 'nf_regeln.js', '/nf_kampf.js': 'nf_kampf.js', '/nf_modelle.js': 'nf_modelle.js', '/nf_gebaeude.js': 'nf_gebaeude.js', '/nf_welt.js': 'nf_welt.js',
};
const TYPES = { '.json': 'application/json; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

// Sounddateien: gesucht im Ordner sounds/ (Groß-/Kleinschreibung egal), sonst neben server.js oder in ritter/
const SOUND_DIRS = (() => {
  const out = [];
  try { for (const d of fs.readdirSync(__dirname, { withFileTypes: true })) if (d.isDirectory() && /^(sounds?|audio|musik|bilder|images?|grafik)$/i.test(d.name)) out.push(path.join(__dirname, d.name)); } catch {}
  try { for (const d of fs.readdirSync(__dirname, { withFileTypes: true })) if (d.isDirectory() && d.name.toLowerCase() === 'ritter') out.push(path.join(__dirname, d.name)); } catch {}
  out.push(__dirname);
  return out;
})();
function soundFile(name) {
  for (const d of SOUND_DIRS) {
    try { const hit = fs.readdirSync(d).find(f => f.toLowerCase() === name.toLowerCase()); if (hit) return path.join(d, hit); } catch {}
  }
  return path.join(SOUND_DIRS[0], name);
}
{
  const n = SOUND_DIRS.map(d => { try { return [path.relative(__dirname, d) || 'Hauptordner', fs.readdirSync(d).filter(f => /\.(mp3|jpg|png|webp)$/i.test(f)).length]; } catch { return null; } }).filter(x => x && x[1]);
  console.log(n.length ? 'Sounds und Bilder gefunden: ' + n.map(([d, c]) => `${c} Dateien in ${d}`).join(', ') : 'FEHLER Sounds: keine mp3-Dateien gefunden. Ordner "sounds" neben server.js anlegen. Ordner von server.js: ' + __dirname);
}

// Musik: Streaming mit Range-Anfragen (nötig für iPhone/Safari), lange Browser-Zwischenspeicherung
function sendSound(req, res, file) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); res.end(); return; }
    const base = { 'Content-Type': { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' }[path.extname(file).toLowerCase()] || 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=2592000', ETag: '"' + st.size + '-' + Math.floor(st.mtimeMs) + '"' };
    if (req.headers['if-none-match'] === base.ETag) { res.writeHead(304, base); res.end(); return; }
    let a = 0, b = st.size - 1, code = 200;
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (m && (m[1] || m[2])) {
      if (m[1]) { a = Number(m[1]); if (m[2]) b = Math.min(b, Number(m[2])); } else { a = Math.max(0, st.size - Number(m[2])); }
      if (a > b || a >= st.size) { res.writeHead(416, { 'Content-Range': 'bytes */' + st.size }); res.end(); return; }
      code = 206; base['Content-Range'] = `bytes ${a}-${b}/${st.size}`;
    }
    base['Content-Length'] = b - a + 1;
    res.writeHead(code, base);
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file, { start: a, end: b }).on('error', () => res.destroy()).pipe(res);
  });
}

// Ritterlauf ist in Teile aufgeteilt. Der Server setzt sie in fester Reihenfolge zu /ritter.js zusammen.
// Gesucht wird im Ordner ritter/ (Groß-/Kleinschreibung egal) und direkt neben server.js.
// Fehlen Teile, wird wie früher die einzelne Datei ritter.js geliefert.
const RITTER_PARTS = ['1_spiel.js', '2_audio.js', '3_grafik.js', '4_oberflaeche.js'];
function ritterDir() {
  const dirs = [];
  try { for (const d of fs.readdirSync(__dirname, { withFileTypes: true })) if (d.isDirectory() && d.name.toLowerCase() === 'ritter') dirs.push(path.join(__dirname, d.name)); } catch {}
  dirs.push(__dirname);
  return dirs.find(d => RITTER_PARTS.every(p => fs.existsSync(path.join(d, p)))) || null;
}
{
  const d = ritterDir(), single = fs.existsSync(path.join(__dirname, 'ritter.js'));
  if (d) console.log('Ritterlauf: Teile gefunden in ' + (path.relative(__dirname, d) || 'Hauptordner'));
  else if (single) console.log('Ritterlauf: einzelne Datei ritter.js wird benutzt');
  else {
    const found = [];
    (function walk(dir, depth) { if (depth > 2) return; try { for (const x of fs.readdirSync(dir, { withFileTypes: true })) { if (x.name === 'node_modules' || x.name.startsWith('.')) continue; const p = path.join(dir, x.name); if (x.isDirectory()) walk(p, depth + 1); else if (RITTER_PARTS.includes(x.name)) found.push(path.relative(__dirname, p)); } } catch {} })(__dirname, 0);
    console.log('FEHLER Ritterlauf: weder Ordner ritter/ mit allen 4 Teilen noch ritter.js gefunden. Gefundene Teile: ' + (found.join(', ') || 'keine') + '. Ordner von server.js: ' + __dirname);
  }
}
// Gzip-Zwischenspeicher: pro Dateiversion (ETag) einmal asynchron komprimieren
function gzipOnce(etag, data) {
  let p = GZ.get(etag); if (p) return Promise.resolve(p);
  p = GZP.get(etag); if (p) return p;
  p = new Promise((ok, no) => zlib.gzip(data, { level: 7 }, (err, gz) => { GZP.delete(etag); if (err) return no(err); GZ.set(etag, gz); if (GZ.size > 40) GZ.delete(GZ.keys().next().value); ok(gz); }));
  GZP.set(etag, p); return p;
}
const GZP = new Map();
// Nach dem Start die großen Dateien schon vorab komprimieren, damit die ersten Besucher nicht warten
setTimeout(() => { for (const f of new Set(Object.values(STATIC))) readStatic(f, (err, data) => { if (!err && data.length > 1024) gzipOnce('"' + crypto.createHash('sha1').update(data).digest('hex').slice(0, 16) + '"', data).catch(() => {}); }); }, 1500).unref();
function readStatic(file, cb) {
  const d = file === 'ritter.js' ? ritterDir() : null;
  if (!d) { fs.readFile(path.join(__dirname, file), cb); return; }
  Promise.all(RITTER_PARTS.map(p => fs.promises.readFile(path.join(d, p))))
    .then(parts => cb(null, Buffer.concat(parts)), err => cb(err));
}

// Geräte-Kennung als Cookie (vom Server gesetzt, HttpOnly): pro Gerät darf nur ein neues Konto angelegt werden
const DEV_RE = /(?:^|;\s*)fsgd=([a-f0-9]{32})(?:;|$)/;
function devOf(req, res) {
  const m = DEV_RE.exec(req.headers.cookie || ''); if (m) return m[1];
  const id = crypto.randomBytes(16).toString('hex');
  const secure = /https/.test(String(req.headers['x-forwarded-proto'] || '')) ? '; Secure' : '';
  res.setHeader('Set-Cookie', `fsgd=${id}; Max-Age=34560000; Path=/; HttpOnly; SameSite=Lax${secure}`);
  return ''; // neu vergeben: zählt erst ab der nächsten Anfrage
}

// ---------- Datenverkehr-Protokoll ----------
// Zählt, wie viele Bytes der Server verschickt (Dateien, API, WebSocket-Nachrichten) und schreibt
// alle 10 Minuten eine Übersicht ins Render-Log, wenn mehr als 30 MB rausgingen. So sieht man bei
// einem Ausreißer sofort, welche Datei/Nachricht und welches Gerät dahintersteckt.
const TRAFFIC = { by: new Map(), dev: new Map(), total: 0, hour: 0, start: Date.now() };
function countTraffic(key, dev, n) {
  if (!n) return; TRAFFIC.total += n; TRAFFIC.hour += n;
  TRAFFIC.by.set(key, (TRAFFIC.by.get(key) || 0) + n);
  if (dev) TRAFFIC.dev.set(dev, (TRAFFIC.dev.get(dev) || 0) + n);
}
{
  const WS = require('ws').WebSocket, orig = WS.prototype.send;
  WS.prototype.send = function (data, ...rest) {
    try { const str = typeof data === 'string' ? data : ''; const m = /"(?:t|type|op|g)"\s*:\s*"([\w-]{1,24})"/.exec(str.slice(0, 200)); countTraffic('ws:' + (m ? m[1] : '?'), this._fsgDev, str ? Buffer.byteLength(str) : (data && data.length) || 0); } catch {}
    return orig.call(this, data, ...rest);
  };
}
const mb = n => (n / 1048576).toFixed(1) + ' MB';
setInterval(() => {
  const min = Math.round((Date.now() - TRAFFIC.start) / 60000);
  if (TRAFFIC.total > 30 * 1048576) {
    const top = (m, k) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, k).map(([n, v]) => `${n} ${mb(v)}`).join(' · ');
    console.log(`DATENVERKEHR letzte ${min} min: ${mb(TRAFFIC.total)} | Top: ${top(TRAFFIC.by, 8)} | Top-Geräte: ${top(TRAFFIC.dev, 5)}`);
  }
  TRAFFIC.by.clear(); TRAFFIC.dev.clear(); TRAFFIC.total = 0; TRAFFIC.start = Date.now();
}, 10 * 60e3).unref();
setInterval(() => { console.log(`Datenverkehr letzte Stunde: ${mb(TRAFFIC.hour)}`); TRAFFIC.hour = 0; }, 60 * 60e3).unref();

// ---------- Bremse für Musik/Bilder ----------
// Alle Sounds und Bilder zusammen sind nur wenige MB und bleiben im Browser gespeichert. Wer in 10 Minuten
// viel mehr lädt, ist eine Schleife oder ein Skript (z. B. am 11.11. ein Server, der niederlage.mp3 ~30x pro Sekunde abrief).
// Geräte mit Hub-Cookie: bis 60 MB je 10 min; ohne Cookie (kein normaler Browser) je IP nur 10 MB.
const MEDIA_BLOCK_IPS = new Set(['34.73.178.26']);
const MEDIA = new Map(); let mediaT = Date.now();
function mediaBlocked(req) {
  if (Date.now() - mediaT > 10 * 60e3) { MEDIA.clear(); mediaT = Date.now(); }
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (MEDIA_BLOCK_IPS.has(ip)) return true;
  const dm = DEV_RE.exec(req.headers.cookie || ''), key = dm ? 'd' + dm[1] : 'ip' + ip, cap = (dm ? 60 : 10) * 1048576;
  const used = MEDIA.get(key) || 0;
  if (used > cap) { if (!MEDIA.has(key + '!')) { MEDIA.set(key + '!', 1); console.log(`Downloads gebremst: ${dm ? 'Gerät ' + dm[1].slice(0, 6) : 'IP ' + ip} (${(used / 1048576).toFixed(0)} MB in 10 min)`); } return true; }
  // grobe Schätzung vorab: Dateigröße des angefragten Stücks (Range-Anfragen zählen nur ihren Teil)
  try { const st = fs.statSync(soundFile(path.basename(req.url.split('?')[0]))); const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ''); const n = m && m[1] ? (m[2] ? Number(m[2]) - Number(m[1]) + 1 : st.size - Number(m[1])) : st.size; MEDIA.set(key, used + Math.max(0, Math.min(n, st.size))); } catch {}
  return false;
}

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  { // Bytes dieser Antwort mitzählen
    const dm = DEV_RE.exec(req.headers.cookie || ''), dev = dm ? dm[1].slice(0, 6) : String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    const key = url.startsWith('/api/') ? '/api/' + url.split('/')[2] : url.length > 40 ? url.slice(0, 40) : url;
    const w = res.write, e = res.end; let n = 0;
    res.write = function (ch, ...r) { if (ch) n += typeof ch === 'string' ? Buffer.byteLength(ch) : ch.length; return w.call(this, ch, ...r); };
    res.end = function (ch, ...r) { if (ch && typeof ch !== 'function') n += typeof ch === 'string' ? Buffer.byteLength(ch) : ch.length; countTraffic(key, dev, n); return e.call(this, ch, ...r); };
  }
  if (url === '/' || url.endsWith('.html') || url.startsWith('/api/')) req.dev = devOf(req, res);
  if (url === '/health') { res.end('ok'); return; }
  if (MOVED) {
    if (url.startsWith('/api/')) { res.writeHead(410, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify({ error: `Die Spiele sind umgezogen auf ${MOVED_HOST}. Bitte spiele dort weiter.` })); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(req.method === 'HEAD' ? undefined : MOVED_PAGE); return;
  }
  if (url.startsWith('/api/')) { api(req, res, url.slice(5)); return; }
  if (/^\/(sounds|bilder)\/[a-z0-9_-]+\.(mp3|jpg|png|webp)$/.test(url)) {
    if (mediaBlocked(req)) { res.writeHead(429, { 'Retry-After': '600', 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Zu viele Downloads – bitte später wieder.'); return; }
    sendSound(req, res, soundFile(path.basename(url))); return;
  }
  const file = STATIC[url];
  if (!file) { res.writeHead(302, { Location: '/' }); res.end(); return; }
  readStatic(file, (err, data) => {
    if (err) { console.log('Datei fehlt: ' + file); res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(file === 'ritter.js' ? 'console.error("Ritterlauf fehlt auf dem Server: Ordner ritter/ mit 1_spiel.js, 2_audio.js, 3_grafik.js, 4_oberflaeche.js hochladen.")' : 'Fehler'); return; }
    // ETag: Fingerabdruck der Datei. Damit erkennen offene Spiele ein Update und Browser laden nur Geändertes neu.
    const etag = '"' + crypto.createHash('sha1').update(data).digest('hex').slice(0, 16) + '"';
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, { ETag: etag, 'Cache-Control': 'no-cache', Vary: 'Accept-Encoding' }); res.end(); return; }
    // Komprimiert ausliefern, wenn der Browser es kann (ritter.js wird so etwa 70 % kleiner)
    const head = { 'Content-Type': TYPES[path.extname(file)], 'Cache-Control': 'no-cache', ETag: etag, Vary: 'Accept-Encoding' };
    if (/\bgzip\b/.test(req.headers['accept-encoding'] || '') && data.length > 1024) {
      // Komprimieren läuft im Hintergrund (blockiert den Server nicht) und nur einmal pro Dateiversion
      gzipOnce(etag, data).then(gz => { res.writeHead(200, { ...head, 'Content-Encoding': 'gzip', 'Content-Length': gz.length }); res.end(req.method === 'HEAD' ? undefined : gz); },
        () => { res.writeHead(200, head); res.end(req.method === 'HEAD' ? undefined : data); });
      return;
    }
    res.writeHead(200, head);
    res.end(req.method === 'HEAD' ? undefined : data);
  });
});

// Spielstände (Ritterlauf) mit Name und Passwort
function api(req, res, action) {
  const reply = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
  if (req.method !== 'POST') return reply(405, { error: 'Nur POST' });
  let body = '';
  req.on('data', ch => { body += ch; if (body.length > 131072) { reply(413, { error: 'Zu groß' }); req.destroy(); } });
  req.on('end', async () => {
    if (res.writableEnded) return;
    let data = {};
    try { data = JSON.parse(body || '{}'); } catch { return reply(400, { error: 'Ungültige Anfrage' }); }
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    if (data && typeof data === 'object') data._dev = req.dev || '';
    try { const [code, obj] = await konten.handle(action, data, ip); reply(code, obj); }
    catch (e) { console.error(e); reply(500, { error: 'Da ist etwas schiefgelaufen.' }); }
  });
}

// perMessageDeflate: Nachrichten (Spielstände, Rundenlisten) komprimiert senden – spart viel Datenvolumen
const wss = new WebSocketServer({ server, maxPayload: 16 * 1024, perMessageDeflate: { threshold: 600, zlibDeflateOptions: { level: 5 }, serverNoContextTakeover: false, clientNoContextTakeover: true } });
const clients = new Set();
const rooms = new Map();

const clean = (s, max = 16) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max);
const rid = () => crypto.randomBytes(4).toString('hex');
const send = (c, m) => { if (c.ws.readyState === 1) c.ws.send(JSON.stringify(m)); };
const online = (r, pid) => [...clients].some(c => c.pid === pid && c.room === r.id);

function summary(r) {
  const G = GAMES[r.game];
  return {
    id: r.id, game: r.game, name: r.name, status: r.status,
    players: r.players.map(p => ({ name: p.name, host: p.id === r.host, adm: isAdm(p.id), hb: badgeOf(p.id) })),
    seats: G.seats, full: r.players.length >= ROOM_CAP,
  };
}
let roomsTimer = null;
function broadcastRooms() {
  if (roomsTimer) return;
  roomsTimer = setTimeout(() => {
    roomsTimer = null;
    // Nur Runden zeigen, in denen gerade wirklich jemand sitzt (nicht nur irgendwo im Hub online ist)
    const list = roomList(), js = JSON.stringify(list);
    // Rundenliste nur an alle schicken, wenn sie sich wirklich geändert hat (sonst nur die kleine Online-Zahl)
    if (js !== lastRoomsJs) { lastRoomsJs = js; const nOnline = onlineCount(); lastOnline = nOnline; lastOnlineAt = Date.now(); for (const c of clients) send(c, { t: 'rooms', rooms: list, online: nOnline }); }
    else broadcastOnline();
  }, 250);
}
let lastRoomsJs = '', lastOnline = -1, lastOnlineAt = 0, onlineTimer = null;
const roomList = () => [...rooms.values()].filter(r => !r.private && r.players.some(p => online(r, p.id))).sort((a, b) => b.created - a.created).map(summary);
// Wie viele Leute sind gerade auf der Seite? (pro Gerät gezählt, mehrere Tabs zählen einmal)
const onlineCount = () => new Set([...clients].map(c => c.dev || c.pid || c)).size;
function broadcastOnline() { // höchstens alle 10 s an alle
  if (onlineTimer) return; const wait = Math.max(0, 10000 - (Date.now() - lastOnlineAt));
  onlineTimer = setTimeout(() => { onlineTimer = null; const n = onlineCount(); lastOnlineAt = Date.now(); if (n === lastOnline) return; lastOnline = n; for (const c of clients) send(c, { t: 'online', n }); }, wait);
}
const sendRooms = c => send(c, { t: 'rooms', rooms: roomList(), online: onlineCount() });
// Hub-Level: Wenn eine Runde endet, bekommt jeder Mitspieler mit Konto EP (Sieger mehr). Nur Runden ab 20 Sekunden.
function winnersOf(r, G) {
  try { if (G.winners) return G.winners(r) || []; const s = r.state || {};
    if (s.result && s.result.winner && s[s.result.winner]) return [s[s.result.winner]];
    if (typeof s.winner === 'string') return [s.winner]; } catch (e) { console.error(e); }
  return [];
}
function hubRoundEnd(r, G) {
  if (!konten || !konten.hubEvent || ['casino', 'welt'].includes(r.game) || !r.t0 || Date.now() - r.t0 < 20000) return;
  const win = new Set(winnersOf(r, G));
  for (const p of r.players) { const k = ACC_OF.get(p.id); if (!k) continue;
    const g = konten.hubEvent(k, 'play', 1) + konten.hubEvent(k, 'play:' + r.game, 1) + (win.has(p.id) ? konten.hubEvent(k, 'win', 1) + konten.hubEvent(k, 'win:' + r.game, 1) : 0);
    if (g) for (const c of clients) if (c.pid === p.id) send(c, { t: 'hub_xp', g, win: win.has(p.id) }); }
}
const badgeOf = pid => { const k = ACC_OF.get(pid); return k && konten && konten.hubBadge ? konten.hubBadge(k) : null; };
function pushRoom(r) {
  r.updated = Date.now();
  const G = GAMES[r.game];
  if (r.status === 'ended' && r._st !== 'ended') hubRoundEnd(r, G);
  r._st = r.status;
  for (const c of clients) {
    if (c.room !== r.id) continue;
    let view = null;
    try { view = G.view(r, c.pid); } catch (e) { console.error(e); }
    send(c, {
      t: 'room',
      room: {
        id: r.id, game: r.game, name: r.name, host: r.host, status: r.status, me: c.pid, priv: !!r.private, code: r.code || null,
        min: G.min, seats: G.seats,
        players: r.players.map(p => ({ id: p.id, name: p.name, online: online(r, p.id), adm: isAdm(p.id), hb: badgeOf(p.id) })),
        view,
      },
    });
  }
  broadcastRooms();
}
function sendChat(c, r) { if (r.chat && r.chat.length) send(c, { t: 'rchat', id: r.id, list: r.chat, full: true }); }
function pushSoon(r) {
  if (r.soon) return;
  r.soon = setTimeout(() => { r.soon = null; if (rooms.has(r.id)) pushRoom(r); }, 250);
}
function deleteRoom(r) {
  if (r.timer) clearTimeout(r.timer);
  if (konten && konten.czSeated && r.state && r.state.seats) for (const x of r.state.seats) if (x && x.acc) { konten.czSync(x.acc, x.chips + (x.stack || 0)); if (konten.czSeated.get(x.acc) === r.id) konten.czSeated.delete(x.acc); } // Casino: Jetons sichern, Platz freigeben
  rooms.delete(r.id);
  for (const c of clients) if (c.room === r.id) { c.room = null; send(c, { t: 'closed' }); }
  broadcastRooms();
}
// Casino: Sitzt ein Konto noch an einem Tisch, an dem es gar nicht mehr ist (Zum Hub gegangen, Verbindung weg, Raum weg),
// wird der Platz freigegeben und die Jetons kommen aufs Konto. Gibt true zurück, wenn das Konto jetzt frei ist.
function czRelease(k, rid) {
  const S = konten && konten.czSeated; if (!S) return true;
  rid = rid || S.get(k); if (!rid) return true;
  const r = rooms.get(rid), seat = r && r.state && (r.state.seats || []).find(x => x && x.acc === k);
  if (!seat) { if (S.get(k) === rid) S.delete(k); return true; }
  if ([...clients].some(c => c.pid === seat.id && c.room === r.id)) return false; // wirklich noch am Tisch
  if (r.players.some(p => p.id === seat.id)) leaveRoom(r, seat.id); else { try { GAMES.casino.onLeave(r, seat.id); } catch (e) { console.error(e); } pushRoom(r); }
  if (S.get(k) === rid) S.delete(k);
  return true;
}
function leaveRoom(r, pid) {
  const i = r.players.findIndex(p => p.id === pid);
  if (i < 0) return;
  const name = r.players[i].name;
  r.players.splice(i, 1);
  if (!r.players.length) { deleteRoom(r); return; }
  if (r.host === pid) r.host = r.players[0].id;
  try { GAMES[r.game].onLeave?.(r, pid, name); } catch (e) { console.error(e); }
  pushRoom(r);
}

// Neuen Raum anlegen, c ist Gastgeber (auch für die Schach-Warteschlange)
function makeRoom(game, c, name, m) {
  const G = GAMES[game];
  const r = {
    id: rid(), game, name: name || `${G.title} mit ${c.name}`,
    host: c.pid, players: [{ id: c.pid, name: c.name }], status: 'lobby', state: null,
    created: Date.now(), updated: Date.now(), timer: null,
  };
  r.push = () => pushRoom(r);
  r.cast = d => { const msg = JSON.stringify({ t: 'cast', d }); for (const x of clients) if (x.room === r.id && x.ws.readyState === 1) x.ws.send(msg); };
  G.init?.(r, m || {});
  rooms.set(r.id, r);
  c.room = r.id;
  return r;
}
function handle(c, m) {
  if (m.t === 'hello') {
    const key = String(m.key || '');
    if (key.length < 8 || key.length > 64) return;
    c.pid = 'p' + crypto.createHash('sha256').update(key).digest('hex').slice(0, 12);
    c.name = clean(m.name);
    send(c, { t: 'hi', pid: c.pid });
    const r = rooms.get(m.room);
    if (r && r.players.some(p => p.id === c.pid)) { c.room = r.id; pushRoom(r); sendChat(c, r); } else send(c, { t: 'closed' });
    sendRooms(c); broadcastRooms();
    return;
  }
  if (!c.pid) return;
  if (handleFriendMsg(c, m)) return;
  if (m.t === 'gplay') { if (konten && konten.gsPlay) konten.gsPlay(m.k, c.dev || c.pid); return; }
  if (m.t === 'konto') { // Hub-Konto für diese Verbindung (Casino-Jetons liegen beim Konto)
    const k = konten && konten.tokenKey && m.name && m.token ? konten.tokenKey(String(m.name).slice(0, 20), String(m.token).slice(0, 64)) : null;
    const bn = k && konten.banOf && konten.banOf(m.name); if (bn) { konten.banDev(c.dev, bn); send(c, { t: 'ban', msg: konten.banText(bn), until: bn.until, why: bn.why, min: bn.min }); try { c.ws.close(); } catch {} return; }
    const oldAcc = c.acc; c.acc = k || null; if (k) ACC_OF.set(c.pid, k); else ACC_OF.delete(c.pid); if (m.where) c.where = clean(m.where, 24); if (oldAcc !== c.acc) { pingFriends(oldAcc); pingFriends(c.acc); }
    if (c.room && rooms.get(c.room)) pushRoom(rooms.get(c.room)); broadcastRooms(); // Admin-Schild sofort zeigen
    return;
  }
  if (typeof m.t === 'string' && m.t.startsWith('achat')) { allChat(c, m); return; } // All-Chat im Hub
  if (typeof m.t === 'string' && m.t.startsWith('i_')) { ISL.handle(c, m); return; } // Inselreich
  if (typeof m.t === 'string' && m.t.startsWith('chq')) { CHQ.handle(c, m); return; } // Schach-Warteschlange (v86)
  if (m.t === 'create' || m.t === 'join') CHQ.drop(c); // wer einen Raum betritt, sucht nicht mehr
  if (m.t === 'name') {
    c.name = clean(m.name);
    const r = rooms.get(c.room);
    const p = r && r.players.find(p => p.id === c.pid);
    if (p && c.name) { p.name = c.name; pushRoom(r); }
    return;
  }
  if (m.t === 'create') {
    const G = GAMES[m.game];
    if (!G) return;
    if (!c.name) return send(c, { t: 'err', msg: 'Gib zuerst deinen Namen ein.' });
    if (rooms.size > 200) return send(c, { t: 'err', msg: 'Gerade sind zu viele Räume offen. Versuch es gleich noch mal.' });
    pushRoom(makeRoom(m.game, c, clean(m.name, 30), m));
    return;
  }
  if (m.t === 'join') {
    const code = String(m.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    if (m.code != null) { // Beitreten mit Code (private Lobby); höchstens 10 Versuche pro Minute
      const now = Date.now(); c.codeT = (c.codeT || []).filter(t => now - t < 60000);
      if (c.codeT.length >= 10) return send(c, { t: 'err', msg: 'Zu viele Versuche – warte kurz.' });
      c.codeT.push(now);
    }
    const r = m.code != null ? [...rooms.values()].find(x => x.code && x.code === code) : rooms.get(m.room);
    if (!r) return send(c, { t: 'err', msg: m.code != null ? 'Zu diesem Code gibt es keine Runde.' : 'Diese Runde gibt es nicht mehr.' });
    if (r.banned && r.banned.has(c.pid)) return send(c, { t: 'err', msg: 'Du wurdest aus dieser Runde entfernt.' });
    if (!c.name) return send(c, { t: 'err', msg: 'Gib zuerst deinen Namen ein.' });
    if (!r.players.some(p => p.id === c.pid)) {
      if (r.players.length >= ROOM_CAP) return send(c, { t: 'err', msg: 'Diese Runde ist voll.' });
      r.players.push({ id: c.pid, name: c.name });
      try { GAMES[r.game].onJoin?.(r, c.pid, c.name); } catch (e) { console.error(e); }
    }
    c.room = r.id;
    pushRoom(r); sendChat(c, r);
    return;
  }
  const r = rooms.get(c.room);
  if (m.t === 'hub') { c.room = null; send(c, { t: 'closed' }); if (r && r.game === 'casino') leaveRoom(r, c.pid); else if (r) pushRoom(r); return; } // Casino: Zum Hub = aufstehen
  if (!r) return;
  const G = GAMES[r.game];
  if (m.t === 'leave') { c.room = null; send(c, { t: 'closed' }); leaveRoom(r, c.pid); return; }
  if (m.t === 'close') { if (r.host === c.pid) deleteRoom(r); return; }
  if (m.t === 'priv') { // Spieler-Idee: private Lobby mit Code – taucht nicht in „Offene Runden“ auf
    if (r.host !== c.pid || r.game === 'casino' || r.game === 'welt') return;
    r.private = !!m.on;
    if (r.private && !r.code) { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; do r.code = Array.from(crypto.randomBytes(5), b => A[b % A.length]).join(''); while ([...rooms.values()].some(x => x !== r && x.code === r.code)); }
    pushRoom(r); return;
  }
  if (m.t === 'kick') { // Gastgeber entfernt jemanden aus der Lobby (kommt mit demselben Gerät nicht wieder rein)
    if (r.host !== c.pid || r.status !== 'lobby' || r.game === 'casino' || m.id === c.pid) return;
    const p = r.players.find(p => p.id === m.id); if (!p) return;
    (r.banned = r.banned || new Set()).add(p.id);
    for (const x of clients) if (x.pid === p.id && x.room === r.id) { x.room = null; send(x, { t: 'closed' }); send(x, { t: 'err', msg: 'Du wurdest aus der Runde entfernt.' }); }
    leaveRoom(r, p.id); return;
  }
  if (m.t === 'start') {
    if (r.host !== c.pid) return;
    if (r.players.length < G.min && !(G.solo && G.solo(r, m))) return send(c, { t: 'err', msg: `Es braucht mindestens ${G.min} Spieler.` });
    G.start(r, m); r.t0 = Date.now(); r._st = r.status;
    pushRoom(r);
    return;
  }
  if (m.t === 'chat') { // Raum-Chat (Spieler-Idee): kurze Nachrichten an alle im Raum, höchstens 5 in 10 Sekunden
    if (!r.players.some(p => p.id === c.pid)) return;
    const text = clean(m.m, 200); if (!text) return;
    const now = Date.now(); c.chatT = (c.chatT || []).filter(t => now - t < 10000);
    if (c.chatT.length >= 5) return send(c, { t: 'err', msg: 'Nicht so schnell – warte kurz mit der nächsten Nachricht.' });
    c.chatT.push(now);
    const p = r.players.find(p => p.id === c.pid), e = { id: c.pid, n: (p && p.name) || 'Gast', m: text, adm: isAdm(c.pid), ts: now };
    r.chat = r.chat || []; r.chat.push(e); if (r.chat.length > 40) r.chat.shift();
    const msg = JSON.stringify({ t: 'rchat', id: r.id, list: [e] });
    for (const x of clients) if (x.room === r.id && x.ws.readyState === 1) x.ws.send(msg);
    return;
  }
  if (m.t === 'act') {
    if (!r.players.some(p => p.id === c.pid) || !m.a || typeof m.a !== 'object') return;
    const err = G.act(r, c.pid, m.a);
    if (err && typeof err === 'object') { if (err.reply) send(c, { t: 'cast', d: err.reply }); return; } // Antwort nur an diesen Spieler
    if (err === 'quiet') return;
    if (err === 'soon') { pushSoon(r); return; } // häufige Live-Updates gebündelt senden
    if (typeof err === 'string') send(c, { t: 'err', msg: err });
    pushRoom(r);
  }
}

// ---------- All-Chat: ein gemeinsamer Chat für alle im Game Hub ----------
// Schreiben nur mit angemeldetem Konto (Name = Kontoname, nicht fälschbar). Die letzten 60 Nachrichten bleiben im Speicher.
const ALLCHAT = [], ACH_MUTE = new Map(); let achId = 0;
const achPub = ({ k, ...x }) => x; // Kontoschlüssel bleibt auf dem Server
function allChat(c, m) {
  if (m.t === 'achat_get') return send(c, { t: 'achat', full: 1, list: ALLCHAT.map(achPub), adm: !!(konten && konten.isAdmin && konten.isAdmin(c.acc)) });
  const adm = !!(konten && konten.isAdmin && konten.isAdmin(c.acc));
  if (m.t === 'achat_del') { // Admin: Nachricht löschen (und auf Wunsch den Schreiber 1 Stunde stummschalten)
    if (!adm) return;
    const i = ALLCHAT.findIndex(x => x.mid === Number(m.mid)); if (i < 0) return;
    const [x] = ALLCHAT.splice(i, 1); if (m.mute && x.k) ACH_MUTE.set(x.k, Date.now() + 3600e3);
    const msg = JSON.stringify({ t: 'achat', del: x.mid }); for (const y of clients) if (y.ws.readyState === 1) y.ws.send(msg);
    return;
  }
  if (m.t !== 'achat') return;
  if (!c.acc) return send(c, { t: 'err', msg: 'Melde dich mit deinem Konto an, um im All-Chat zu schreiben.' });
  if ((ACH_MUTE.get(c.acc) || 0) > Date.now()) return send(c, { t: 'err', msg: 'Du kannst gerade nicht im All-Chat schreiben.' });
  const text = clean(m.m, 200); if (!text) return;
  const now = Date.now(); c.achT = (c.achT || []).filter(t => now - t < 15000);
  if (c.achT.length >= 4) return send(c, { t: 'err', msg: 'Nicht so schnell – warte kurz mit der nächsten Nachricht.' });
  if (c.achLast === text && now - (c.achLastT || 0) < 30000) return send(c, { t: 'err', msg: 'Diese Nachricht hast du gerade schon geschickt.' });
  c.achT.push(now); c.achLast = text; c.achLastT = now;
  const e = { mid: ++achId, k: c.acc, n: (konten.accName && konten.accName(c.acc)) || c.name || 'Gast', m: text, adm, hb: konten.hubBadge ? konten.hubBadge(c.acc) : null, w: c.where || '', ts: now };
  ALLCHAT.push(e); if (ALLCHAT.length > 60) ALLCHAT.shift();
  const msg = JSON.stringify({ t: 'achat', list: [achPub(e)] }); for (const y of clients) if (y.ws.readyState === 1) y.ws.send(msg);
}

const ISL = require('./insel_srv.js')(send, konten); // Inselreich: offene Welt für alle
const CHQ = require('./schach_queue.js')({ send, clients, makeRoom, rooms, games: GAMES, pushRoom, accOf: pid => ACC_OF.get(pid) || null, rating: k => (konten && konten.chessApi ? konten.chessApi.rating(k) : null) }); // Schach-Warteschlange (v86)

wss.on('connection', (ws, req) => {
  { const dm = DEV_RE.exec((req && req.headers.cookie) || ''); ws._fsgDev = dm ? dm[1].slice(0, 6) : String((req && req.headers['x-forwarded-for']) || '').split(',')[0].trim(); }
  const c = { ws, pid: null, name: '', room: null, alive: true, dev: ((DEV_RE.exec((req && req.headers.cookie) || '') || [])[1]) || '' };
  { const bn = konten && konten.banOfDev && konten.banOfDev(c.dev); if (bn) { try { ws.send(JSON.stringify({ t: 'ban', msg: konten.banText(bn), until: bn.until, why: bn.why, min: bn.min })); ws.close(); } catch {} return; } }
  clients.add(c);
  ws.on('pong', () => { c.alive = true; });
  ws.on('message', buf => {
    let m;
    try { m = JSON.parse(buf); } catch { return; }
    if (!m || typeof m !== 'object') return;
    try { handle(c, m); } catch (e) { console.error(e); send(c, { t: 'err', msg: 'Da ist etwas schiefgelaufen.' }); }
  });
  ws.on('close', () => {
    clients.delete(c); if (c.acc) pingFriends(c.acc);
    ISL.drop(c); CHQ.drop(c, true);
    const r = rooms.get(c.room);
    if (r) pushRoom(r);
    broadcastRooms();
  });
});

// Verbindungen lebendig halten und alte Räume aufräumen
setInterval(() => {
  for (const c of clients) {
    if (!c.alive) { c.ws.terminate(); continue; }
    c.alive = false;
    try { c.ws.ping(); } catch {}
  }
  const now = Date.now();
  for (const r of rooms.values()) {
    const anyOnline = r.players.some(p => online(r, p.id));
    if (anyOnline) { r.emptySince = 0; continue; }
    r.emptySince = r.emptySince || now;
    // Wartende oder beendete Runden ohne Spieler: nach 2 Min. weg. Laufende Spiele: 30 Min. Zeit zum Zurückkommen.
    const limit = (r.status === 'lobby' || r.status === 'ended') && !['casino', 'welt'].includes(r.game) ? 2 * 60 * 1000 : IDLE_MS;
    if (now - r.emptySince > limit) deleteRoom(r);
  }
}, 30000);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Spiele-Hub läuft auf Port ${PORT}`));
