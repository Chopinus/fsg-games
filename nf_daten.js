// Nordfeste – alle Zahlen zentral (Gebäude, Truppen, Helden, Festungen, Modi). Läuft im Browser und im Server.
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.NFD = make(); })(this, () => {
  const N = 34, LO = 3, HI = 31; // Insel 34×34, Baugebiet 28×28
  const MAXHALL = 10;
  // Je Jarlshallen-Stufe 1..10
  const HALL_UP = [0, 60, 900, 3600, 4 * 3600, 8 * 3600, 16 * 3600, 24 * 3600, 48 * 3600, 72 * 3600];
  const BUILD_T = [10, 60, 600, 2700, 2 * 3600, 5 * 3600, 10 * 3600, 18 * 3600, 30 * 3600, 48 * 3600];
  const RAIDS = [3, 6, 12, 25, 40, 60, 85, 115, 150, 180];
  const LOOT = [400, 700, 1200, 2000, 3200, 5000, 7500, 11000, 15000, 20000];
  const TOTAL = [2500, 8800, 29000, 98000, 450000, 1500000, 3900000, 8700000, 17000000, 27000000];
  const HALL_PRICE = [0, 1400, 4600, 16000, 53000, 150000, 370000, 820000, 1500000, 2400000]; // Ausbau der Jarlshalle auf Stufe 1..10
  const HOLZ_MIN = [2, 2, 3, 10, 20, 30, 45, 60, 60, 60]; // Minuten Bauzeit, die 1 Schiffsholz je Jarlshalle spart
  const MINE_H = [60, 90, 120, 150, 180, 200, 220, 240, 260, 280]; // je Mine und Stunde
  const BUILDER_REQ = [{ hall: 1, stars: 0 }, { hall: 1, stars: 0 }, { hall: 3, stars: 12 }, { hall: 5, stars: 45 }, { hall: 7, stars: 100 }];
  const FREE_FINISH = 180, OFFLINE_H = 12;

  // s = Kantenlänge, c = Anzahl je Hallenstufe, w = Kostengewicht, tf = Zeitfaktor, res = womit bezahlt
  const T = (a) => a; const ONE = (from) => Array.from({ length: 10 }, (_, i) => (i + 1 >= from ? 1 : 0));
  const B = {
    halle:      { n: 'Jarlshalle', s: 4, c: ONE(1), w: 0, tf: 1, res: 'g', hp: 2200, cat: 'dorf', d: 'Das Herz deiner Feste. Höhere Stufen schalten alles Weitere frei.' },
    mine:       { n: 'Goldmine', s: 2, c: T([2, 2, 3, 3, 4, 4, 5, 5, 6, 6]), w: 6, tf: 0.7, res: 'm', hp: 500, cat: 'dorf', d: 'Fördert Gold, auch während du weg bist.' },
    brauerei:   { n: 'Metbrauerei', s: 2, c: T([2, 2, 3, 3, 4, 4, 5, 5, 6, 6]), w: 6, tf: 0.7, res: 'g', hp: 500, cat: 'dorf', d: 'Braut Met für Krieger und Forschung.' },
    speicher:   { n: 'Schatzkammer', s: 2, c: T([1, 1, 2, 2, 2, 3, 3, 3, 4, 4]), w: 8, tf: 0.8, res: 'm', hp: 900, cat: 'dorf', d: 'Vergrößert dein Lager.' },
    kriegerhalle:{ n: 'Kriegerhalle', s: 3, c: ONE(1), w: 12, tf: 1, res: 'm', hp: 800, cat: 'heer', d: 'Hier heuerst du Krieger an.' },
    heerlager:  { n: 'Heerlager', s: 3, c: T([1, 1, 1, 2, 2, 2, 3, 3, 4, 4]), w: 9, tf: 0.8, res: 'm', hp: 600, cat: 'heer', d: 'Platz für dein Heer.' },
    schmiede:   { n: 'Runenschmiede', s: 3, c: ONE(3), w: 10, tf: 1, res: 'm', hp: 700, cat: 'heer', d: 'Erforscht stärkere Truppenstufen.' },
    brutstaette:{ n: 'Brutstätte', s: 3, c: ONE(3), w: 8, tf: 1, res: 'm', hp: 600, cat: 'heer', max5: 3, d: 'Brütet Bestien aus und zieht sie auf.' },
    heldenhalle:{ n: 'Heldenhalle', s: 3, c: ONE(4), w: 12, tf: 1, res: 'g', hp: 900, cat: 'heer', max5: 4, d: 'Heimat deiner Helden.' },
    hain:       { n: 'Seherinnenhain', s: 3, c: ONE(5), w: 10, tf: 1, res: 'm', hp: 600, cat: 'heer', max5: 5, d: 'Ritzt Zauberrunen für den Kampf.' },
    werft:      { n: 'Werft', s: 3, c: ONE(2), w: 9, tf: 1, res: 'g', hp: 700, cat: 'modus', max5: 2, mode: 'fahrt', d: 'Startet Wikingerfahrten.' },
    thing:      { n: 'Thingplatz', s: 3, c: ONE(4), w: 8, tf: 1, res: 'g', hp: 600, cat: 'modus', mode: 'pruefung', d: 'Prüfungen für deine Einheiten.' },
    hoehle:     { n: 'Höhlentor', s: 3, c: ONE(5), w: 10, tf: 1, res: 'g', hp: 900, cat: 'modus', max5: 5, mode: 'hoehle', d: 'Führt in die Höhlen der Tiefe.' },
    horn:       { n: 'Wellenhorn', s: 2, c: ONE(5), w: 9, tf: 1, res: 'm', hp: 600, cat: 'modus', max5: 5, mode: 'nacht', d: 'Ruft die Nacht der Ungeheuer.' },
    hafen:      { n: 'Handelshafen', s: 3, c: ONE(3), w: 7, tf: 1, res: 'g', hp: 600, cat: 'dorf', max5: 3, d: 'Händlerschiffe tauschen Waren.' },
    leuchtturm: { n: 'Leuchtturm', s: 2, c: ONE(3), w: 6, tf: 1, res: 'g', hp: 600, cat: 'dorf', single: 1, d: 'Erkundet Festungen vor dem Angriff.' },
    trophaeen:  { n: 'Trophäenhalle', s: 3, c: ONE(4), w: 6, tf: 1, res: 'g', hp: 700, cat: 'dorf', single: 1, d: 'Zeigt Banner. Jeder besiegte Boss bringt 2 % mehr Beute.' },
    bogenturm:  { n: 'Bogenturm', s: 2, c: T([1, 2, 2, 3, 3, 4, 4, 5, 5, 6]), w: 10, tf: 1, res: 'g', hp: 620, cat: 'def', d: 'Schnelle Pfeile gegen Boden und Luft.', def: { r: 7, dmg: 15, rate: 0.7, air: 1, ground: 1 } },
    katapult:   { n: 'Katapult', s: 2, c: T([0, 1, 1, 1, 2, 2, 3, 3, 4, 4]), w: 11, tf: 1, res: 'm', hp: 650, cat: 'def', d: 'Felsen mit Flächenschaden, nur gegen Bodentruppen.', def: { r: 9, min: 2.5, dmg: 34, rate: 3.2, splash: 1.5, ground: 1, arc: 1 } },
    harpune:    { n: 'Drachenharpune', s: 2, c: T([0, 0, 1, 1, 2, 2, 2, 3, 3, 3]), w: 11, tf: 1, res: 'g', hp: 600, cat: 'def', d: 'Starke Harpunen, nur gegen Flieger.', def: { r: 8, dmg: 60, rate: 1.2, air: 1 } },
    runenstein: { n: 'Runenstein', s: 2, c: T([0, 0, 0, 1, 1, 2, 2, 2, 3, 3]), w: 13, tf: 1, res: 'm', hp: 700, cat: 'def', d: 'Sein Blitz springt auf 3 Gegner.', def: { r: 5, dmg: 26, rate: 1.3, chain: 3, air: 1, ground: 1 } },
    speer:      { n: 'Speerschleuder', s: 2, c: T([0, 0, 0, 1, 1, 2, 2, 3, 3, 4]), w: 11, tf: 1, res: 'g', hp: 620, cat: 'def', d: 'Dreht sich und wirft Speere auf zwei Gegner.', def: { r: 6, dmg: 13, rate: 0.75, multi: 2, air: 1, ground: 1 } },
    frost:      { n: 'Frostturm', s: 2, c: T([0, 0, 0, 0, 1, 1, 2, 2, 2, 3]), w: 12, tf: 1, res: 'm', hp: 650, cat: 'def', d: 'Eisnebel, der Gegner verlangsamt.', def: { r: 5.5, dmg: 18, rate: 1.4, splash: 1.6, slow: 2.5, air: 1, ground: 1 } },
    feuer:      { n: 'Feuerdrache', s: 3, c: T([0, 0, 0, 0, 0, 1, 1, 2, 2, 3]), w: 20, tf: 1.1, res: 'm', hp: 1100, cat: 'def', d: 'Speit Feuer auf große Gegner und Gruppen.', def: { r: 6.5, dmg: 70, rate: 2.2, splash: 1.3, ground: 1, air: 1, big: 1.5 } },
    strudel:    { n: 'Strudelbrunnen', s: 2, c: T([0, 0, 0, 0, 0, 0, 1, 1, 2, 2]), w: 13, tf: 1, res: 'm', hp: 700, cat: 'def', d: 'Zieht Bodentruppen an und zermalmt sie.', def: { r: 4, dmg: 22, rate: 1, pull: 1, ground: 1 } },
    falle:      { n: 'Falle', s: 1, c: T([0, 0, 2, 3, 4, 6, 8, 10, 12, 14]), w: 1.2, tf: 0, res: 'g', hp: 1, cat: 'def', hidden: 1, d: 'Unsichtbar für Angreifer, explodiert einmal pro Kampf.', trap: { r: 1.4, dmg: 140 } },
    palisade:   { n: 'Palisade', s: 1, c: T([20, 40, 60, 80, 100, 120, 140, 160, 180, 200]), w: 0.22, tf: 0, res: 'g', hp: 550, cat: 'def', d: 'Hält Bodentruppen auf. Sofort fertig.' },
  };
  const maxLevel = (k, hall) => { const d = B[k]; if (d.single) return 1; if (d.max5) return Math.max(0, Math.min(5, 1 + Math.floor((hall - d.max5) / 1.25))); return hall; };

  // Kosten: je Stufe so skaliert, dass die Summe aller Ausbauten einer Hallenstufe zur Tabelle passt
  const nice = v => { if (v <= 0) return 0; const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return Math.round(v / p) * p; };
  const COST = {}; for (const k in B) COST[k] = [];
  const HALL_COST = []; // Kosten für den Ausbau der Halle AUF Stufe i+1
  (() => {
    for (let h = 1; h <= 10; h++) {
      const hallPart = HALL_PRICE[h - 1]; HALL_COST[h - 1] = hallPart;
      let fixed = 0, weight = 0; const ups = [];
      for (const k in B) {
        if (k === 'halle') continue; const d = B[k], now = d.c[h - 1], before = h > 1 ? d.c[h - 2] : 0, lv = maxLevel(k, h), lvB = h > 1 ? maxLevel(k, h - 1) : 0;
        if (lv > lvB && lv > 0) { ups.push(k); weight += d.w * now; } // alle auf die neue Stufe
        for (let i = before; i < now; i++) for (let l = 1; l < lv; l++) fixed += COST[k][l - 1] || 0; // neue holen auf
        if (lv === lvB && lv > 0) for (let i = before; i < now; i++) fixed += COST[k][lv - 1] || 0;
      }
      const unit = Math.max(TOTAL[h - 1] * 0.45, TOTAL[h - 1] - hallPart - fixed) / (weight || 1);
      for (const k of ups) { const l = maxLevel(k, h); for (let i = (h > 1 ? maxLevel(k, h - 1) : 0); i < l; i++) COST[k][i] = nice(unit * B[k].w); }
    }
    COST.halle = HALL_COST.slice();
  })();
  const buildTime = (k, level) => { // Sekunden für den Ausbau AUF level
    const d = B[k]; if (k === 'halle') return HALL_UP[level - 1];
    if (!d.tf) return 0; let h = level;
    if (d.max5) h = d.max5 + Math.round((level - 1) * 1.25);
    if (d.single) h = d.c.findIndex(v => v > 0) + 1;
    return Math.round(BUILD_T[Math.min(10, h) - 1] * d.tf);
  };

  // ---------- Truppen ----------
  // hall = ab Halle, sp = Platz, hp, dmg, rate (s), r = Reichweite, v = Tempo
  const unit = (n, hall, art, sp, hp, dmg, rate, r, v, role, weak, x) => ({ n, hall, art, space: sp, hp, dmg, rate, r, v, role, weak, ...(x || {}) });
  const U = {
    berserker:  unit('Berserker', 1, 'Krieger', 1, 95, 15, 0.8, 0.5, 2.3, 'Schneller Nahkämpfer, Wut bei wenig Leben.', 'Katapult', { rage: 1, spec: ['Doppelaxt', 'Bärenhaut'] }),
    bogen:      unit('Bogenschützin', 1, 'Krieger', 1, 62, 13, 0.95, 3.6, 1.9, 'Schießt über Mauern.', 'Bogenturm', { shot: 'pfeil', air_ok: 1, spec: ['Brandpfeile', 'Weitschuss'] }),
    troll:      unit('Steintroll', 2, 'Krieger', 5, 820, 38, 1.5, 0.7, 1.1, 'Hält viel aus und zieht Türme auf sich.', 'Feuerdrache', { pref: 'def', taunt: 1, spec: ['Granitfäuste', 'Moospanzer'] }),
    speerin:    unit('Speerwerferin', 2, 'Krieger', 2, 110, 24, 1.2, 3.2, 1.8, 'Stark gegen Flieger.', 'Nahkämpfer', { shot: 'speer', air_ok: 1, vsAir: 2.5, spec: ['Harpunenspitze', 'Doppelwurf'] }),
    gnom:       unit('Fass-Gnom', 3, 'Krieger', 2, 85, 75, 1, 0.5, 2.7, 'Sprengt Löcher in Mauern.', 'Fallen', { pref: 'wall', boom: 1.7, wallx: 22, spec: ['Doppelte Ladung', 'Schnelle Beine'] }),
    krabbe:     unit('Riesenkrabbe', 3, 'Bestie', 4, 520, 30, 1.2, 0.6, 1.5, 'Gepanzert, gräbt sich unter Mauern durch.', 'Runenstein', { burrow: 1, armor: 0.2, spec: ['Knackschere', 'Dickschale'] }),
    schild:     unit('Schildmaid', 4, 'Krieger', 3, 430, 22, 1.1, 0.6, 1.5, 'Ihr Schildwall schützt alle dahinter.', 'Katapult', { aura: 'shield', spec: ['Rabenschild', 'Rammstoß'] }),
    wolf:       unit('Wolfsreiter', 4, 'Krieger', 4, 300, 34, 0.9, 0.7, 3.2, 'Springt über Mauern zu Minen und Lagern.', 'Speerschleuder', { pref: 'res', jump: 1, spec: ['Beutejäger', 'Leitwolf'] }),
    drache:     unit('Seedrache', 5, 'Bestie', 6, 420, 55, 1.2, 2.6, 1.8, 'Flieger mit Wasserstrahl.', 'Drachenharpune', { air: 1, shot: 'wasser', splash: 0.8, air_ok: 1, spec: ['Sturzflut', 'Schuppenpanzer'] }),
    skaldin:    unit('Skaldin', 5, 'Krieger', 3, 190, 10, 1.1, 3, 1.9, 'Ihr Lied macht Verbündete schneller.', 'Frostturm', { aura: 'haste', shot: 'note', air_ok: 1, spec: ['Kriegslied', 'Heldenlied'] }),
    riese:      unit('Frostriese', 6, 'Krieger', 10, 1500, 85, 1.8, 0.9, 0.95, 'Friert Türme beim Schlag ein.', 'Feuerdrache', { freeze: 2.5, spec: ['Gletscherkeule', 'Eispanzer'] }),
    qualle:     unit('Nebelqualle', 6, 'Bestie', 5, 330, 18, 1, 1.2, 1.4, 'Schwebt und legt Türme kurz lahm.', 'Bogenturm', { air: 1, zap: 3, pref: 'def', spec: ['Langer Nebel', 'Zäher Schirm'] }),
    ramme:      unit('Rammbock-Brüder', 6, 'Krieger', 6, 700, 60, 1.6, 0.7, 1.6, 'Brechen Mauern und Gebäude.', 'Strudelbrunnen', { bx: 2.2, wallx: 5, spec: ['Eisenwidder', 'Eilschritt'] }),
    walkuere:   unit('Walküre', 7, 'Krieger', 8, 620, 70, 1.2, 0.9, 2, 'Fliegt und holt einen Gefallenen zurück.', 'Drachenharpune', { air: 1, revive: 1, spec: ['Sturzlanze', 'Zweite Gnade'] }),
    weber:      unit('Runenweber', 7, 'Krieger', 6, 300, 0, 1, 3.5, 1.7, 'Heilt und schützt Truppen.', 'Speerschleuder', { heal: 42, spec: ['Großer Kreis', 'Runenschild'] }),
    fenris:     unit('Fenriswolf', 7, 'Bestie', 12, 1300, 80, 1, 0.9, 2.1, 'Wird mit jedem zerstörten Gebäude stärker.', 'Frostturm', { grow: 0.06, spec: ['Blutmond', 'Kettenbrecher'] }),
    krake:      unit('Landkrake', 8, 'Bestie', 16, 2600, 70, 1.5, 2.4, 0.9, 'Trifft viele Ziele gleichzeitig.', 'Feuerdrache', { multi: 4, shot: 'tinte', spec: ['Zehn Arme', 'Tintenflut'] }),
    draugr:     unit('Draugr-Kapitän', 8, 'Krieger', 9, 800, 45, 1.2, 0.7, 1.4, 'Beschwört Skelettruderer.', 'Runenstein', { summon: 'skelett', every: 6, spec: ['Volle Mannschaft', 'Fluchklinge'] }),
    phoenix:    unit('Phönix', 9, 'Bestie', 14, 900, 95, 1.2, 2.6, 2, 'Steht einmal aus der Asche auf.', 'Frostturm', { air: 1, rebirth: 1, shot: 'feuer', splash: 1.1, air_ok: 1, spec: ['Glutsturm', 'Ewige Asche'] }),
    hydra:      unit('Hydra', 9, 'Bestie', 18, 2800, 75, 1.1, 1.3, 1.1, 'Bekommt neue Köpfe, wenn sie Schaden nimmt.', 'Feuerdrache', { heads: 1, spec: ['Giftzähne', 'Wuchernde Hälse'] }),
    sturm:      unit('Sturmriesin', 10, 'Krieger', 22, 3000, 120, 1.8, 3.5, 1, 'Kettenblitz über das halbe Dorf.', 'Harpunen und Speere', { chain: 5, shot: 'blitz', air_ok: 1, spec: ['Donnerhammer', 'Wolkenmantel'] }),
    schlange:   unit('Weltenschlangen-Jungtier', 10, 'Bestie', 25, 3600, 150, 1.6, 1.4, 1.6, 'Taucht ab und bricht mitten im Dorf auf.', 'Strudelbrunnen', { burrow: 1, dive: 1, splash: 1.5, spec: ['Giftmaul', 'Urschuppen'] }),
    // nur im Kampf: beschworene und feindliche Wesen
    skelett:    unit('Skelettruderer', 0, 'Wesen', 1, 70, 12, 0.9, 0.5, 2, '', '', { hidden: 1 }),
    wolfi:      unit('Weißer Wolf', 0, 'Wesen', 1, 320, 30, 0.8, 0.5, 3, '', '', { hidden: 1 }),
    geschuetz:  unit('Brokks Geschütz', 0, 'Wesen', 1, 500, 28, 0.55, 6, 0, '', '', { hidden: 1, shot: 'pfeil', air_ok: 1, still: 1 }),
  };
  const UKEYS = Object.keys(U).filter(k => !U[k].hidden);
  const RES_T = [0, 300, 1800, 2 * 3600, 6 * 3600, 16 * 3600, 36 * 3600, 72 * 3600]; // Forschung AUF Stufe 2..8
  const unitMaxLevel = smith => (smith <= 0 ? 1 : Math.min(8, smith)); // Runenschmiede-Stufe = höchste Truppenstufe
  const resCost = (k, level) => nice((LOOT[Math.max(U[k].hall, level) - 1] || 20000) * (0.8 + level * 0.55) * 1.15);
  // Met je Heerplatz nach Jarlshalle: ein volles Heer kostet gut die Hälfte der Beute eines Angriffs
  const SPACE_M = [8, 10, 13, 14, 17, 21, 23, 27, 29, 33];
  const unitCost = (k, hall) => SPACE_M[hall - 1] * U[k].space;
  const campCap = l => 16 + 3 * (l - 1);
  const armyAt = hall => B.heerlager.c[hall - 1] * campCap(hall);
  const hatchTime = k => [0, 0, 120, 600, 1800, 3600, 3 * 3600, 6 * 3600, 12 * 3600, 20 * 3600, 36 * 3600][U[k].hall];
  const hatchCost = k => nice(LOOT[U[k].hall - 1] * 1.7);
  const VARIANT = { name: 'seltene Farbe', bonus: 0.08, chance: 0.3 };

  // ---------- Helden ----------
  const H = {
    torvald: { n: 'Jarl Torvald', hall: 4, max: 40, hp: 900, dmg: 48, rate: 1.1, r: 0.8, v: 1.7, skill: 'Kriegshorn', sd: 'Truppen in der Nähe werden kurz stärker und schneller.', cd: 25 },
    skadi:   { n: 'Jägerin Skadi', hall: 5, max: 35, hp: 520, dmg: 44, rate: 0.9, r: 4.5, v: 1.9, shot: 'eis', air_ok: 1, skill: 'Pfeilregen', sd: 'Eisiger Pfeilhagel. Ihr weißer Wolf kämpft immer mit.', cd: 22 },
    astrid:  { n: 'Seherin Astrid', hall: 7, max: 30, hp: 620, dmg: 30, rate: 1.1, r: 4, v: 1.7, shot: 'rabe', air_ok: 1, skill: 'Heilkreis', sd: 'Heilt Truppen und bremst nahe Türme mit der Zeitrune.', cd: 24 },
    brokk:   { n: 'Schmied Brokk', hall: 8, max: 30, hp: 1100, dmg: 40, rate: 1, r: 0.8, v: 1.5, skill: 'Geschütz', sd: 'Stellt im Kampf ein Geschütz auf.', cd: 28 },
  };
  const heroTime = l => Math.round(Math.min(72, Math.max(1, Math.pow((l - 1) / 38, 1.7) * 72)) * 3600);
  const heroCost = (k, l) => nice(LOOT[Math.min(10, H[k].hall + Math.floor(l / 6)) - 1] * (0.5 + l * 0.05) * 1.15);
  const heroLevelCap = (k, hall) => Math.min(H[k].max, Math.round(H[k].max * (hall - H[k].hall + 1) / (11 - H[k].hall)));
  const TALENTS = [{ n: 'Kraft', d: '+6 % Schaden je Punkt' }, { n: 'Zähigkeit', d: '+7 % Leben je Punkt' }, { n: 'Meisterschaft', d: 'Fähigkeit 8 % stärker und schneller bereit' }];
  const TAL_MAX = 8, talentPoints = l => Math.floor(l / 2);
  const SLOTS = { waffe: { n: 'Waffe', stat: 'dmg', names: ['Eisenklinge', 'Runenaxt', 'Drachenzahn', 'Sturmbrecher'] }, helm: { n: 'Helm', stat: 'hp', names: ['Lederkappe', 'Hörnerhelm', 'Flügelhelm', 'Krone der Tiefe'] }, amulett: { n: 'Amulett', stat: 'cd', names: ['Knochenkette', 'Bernsteinauge', 'Thorshammer', 'Herz der Hydra'] }, banner: { n: 'Banner', stat: 'aura', names: ['Leinenbanner', 'Rabenbanner', 'Wolfsbanner', 'Walhallbanner'] } };
  const RARITY = [{ n: 'gewöhnlich', col: '#cfd6dc', v: 0.05 }, { n: 'selten', col: '#59b7ff', v: 0.1 }, { n: 'episch', col: '#c77dff', v: 0.17 }, { n: 'legendär', col: '#ffb020', v: 0.27 }];

  const SPELLS = { heil: { n: 'Heilrune', d: 'Heilt Truppen im Kreis.', col: '#6fe06a', r: 3 }, wut: { n: 'Wutrune', d: 'Truppen im Kreis schlagen härter und laufen schneller.', col: '#ff6a3a', r: 3 }, frost: { n: 'Frostrune', d: 'Friert Türme im Kreis ein.', col: '#8fe6ff', r: 3.2 } };
  const spellSlots = l => (l ? 1 + Math.ceil(l / 1) : 0);
  const spellCost = hall => nice(LOOT[hall - 1] * 0.1);

  const GODS = { odin: { n: 'Odin', d: 'Helden 15 % stärker' }, thor: { n: 'Thor', d: 'Truppen und Türme 8 % mehr Schaden' }, freya: { n: 'Freya', d: '8 % mehr Beute und Minenertrag' } };
  const WEATHER = { klar: { n: 'Klar', icon: '☀️', d: '' }, nebel: { n: 'Nebel', icon: '🌫️', d: 'Türme sehen 20 % kürzer' }, sturm: { n: 'Sturm', icon: '⛈️', d: 'Flieger sind 25 % langsamer' }, ebbe: { n: 'Ebbe', icon: '🌊', d: 'Du darfst näher an Gebäuden landen' } };
  const FESTS = [{ k: 'holz', n: 'Fest der Werft', d: 'Wikingerfahrten bringen 50 % mehr Schiffsholz.' }, { k: 'beute', n: 'Erntefest', d: 'Angriffe bringen 15 % mehr Beute.' }, { k: 'held', n: 'Fest der Helden', d: 'Heldenfähigkeiten laden 30 % schneller.' }, { k: 'ei', n: 'Brutfest', d: 'Höhlen und Fahrten finden doppelt so viele Eier.' }];

  // ---------- Kampagne: 9 Regionen zu je 10 Festungen ----------
  const REGIONS = [
    { n: 'Küste', boss: 'krabbe', bn: 'Panzerkönig', ground: '#79b34b', sand: '#e6cf91', sky: '#9fd4ee', sea: '#2189ad', col: '#c0392b', special: 'Ruhige Gewässer.', w: 'klar' },
    { n: 'Fjorde', boss: 'troll', bn: 'Fjordtroll', ground: '#5f9a58', sand: '#b9b3a2', sky: '#a9c9dc', sea: '#1d6f8f', col: '#2f6fb0', special: 'Enge Täler: mehr Palisaden.', w: 'klar', walls: 1.4 },
    { n: 'Moor', boss: 'hydra', bn: 'Moorhydra', ground: '#6d7f42', sand: '#8d7a56', sky: '#a8b596', sea: '#4a6a55', col: '#6a8f2f', special: 'Viele Fallen und Nebel.', w: 'nebel', traps: 2 },
    { n: 'Eismeer', boss: 'riese', bn: 'Eisfürst', ground: '#dcebf2', sand: '#b8d4e4', sky: '#cfe6f4', sea: '#2a7fa8', col: '#4fb4d8', special: 'Frosttürme überall.', w: 'klar', fav: 'frost' },
    { n: 'Vulkaninseln', boss: 'phoenix', bn: 'Aschevogel', ground: '#5a4a42', sand: '#3a2f2c', sky: '#d8a58a', sea: '#2d5a6a', col: '#e0622a', special: 'Feuerdrachen bewachen die Beute.', w: 'klar', fav: 'feuer' },
    { n: 'Geisterriff', boss: 'draugr', bn: 'Geisterkapitän', ground: '#5f7f78', sand: '#9fb0a2', sky: '#8fa8b0', sea: '#1f5a60', col: '#5fd0a8', special: 'Ebbe: Landen an neuen Stellen.', w: 'ebbe' },
    { n: 'Trollgebirge', boss: 'troll', bn: 'Bergkönig', ground: '#8a9a6a', sand: '#9a948a', sky: '#b9cfe0', sea: '#256a88', col: '#8a6a4a', special: 'Doppelte Mauern.', w: 'klar', walls: 1.8 },
    { n: 'Sturmsee', boss: 'sturm', bn: 'Sturmmutter', ground: '#6f8a60', sand: '#a89a78', sky: '#6c7f98', sea: '#174a6a', col: '#5a5fd0', special: 'Sturm bremst deine Flieger.', w: 'sturm' },
    { n: 'Abgrund', boss: 'schlange', bn: 'Weltenschlange', ground: '#4a4560', sand: '#6a5a70', sky: '#4a3f68', sea: '#221f4a', col: '#b050c0', special: 'Hier wartet die Weltenschlange.', w: 'nebel', fav: 'runenstein' },
  ];
  const A1 = ['Möwen', 'Treibholz', 'Salz', 'Raben', 'Wolfs', 'Eisen', 'Knochen', 'Nebel', 'Runen', 'Sturm', 'Drachen', 'Troll', 'Frost', 'Glut', 'Geister'];
  const A2 = ['klippe', 'bucht', 'riff', 'fjord', 'schanze', 'hafen', 'fels', 'hort', 'turm', 'lager'];
  const FORTS = 90;
  const fortInfo = i => { const reg = Math.floor(i / 10), pos = i % 10, tier = Math.min(10, 1 + Math.floor(i * 10 / FORTS)), boss = pos === 9; return { i, reg, pos, tier, boss, n: boss ? 'Boss: ' + REGIONS[reg].bn : A1[(i * 7 + reg) % A1.length] + A2[(i * 3) % A2.length] }; };

  // Zufall mit festem Startwert
  const rng = seed => { let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

  // Baut eine gegnerische Festung. tier 1..10, f = 0..1 wie voll, extra = Regionsbesonderheiten
  function fort(seed, tier, f, extra) {
    const rnd = rng(seed * 7919 + 17), L = [], used = new Uint8Array(N * N), X = extra || {}, t = Math.max(1, Math.min(10, tier));
    const lv = () => Math.max(1, Math.min(10, t - (rnd() < 0.75 - f * 0.55 ? 1 : 0)));
    const free = (x, y, s) => { if (x < LO || y < LO || x + s > HI || y + s > HI) return false; for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) if (used[(y + j) * N + x + i]) return false; return true; };
    const put = (k, x, y, l) => { const s = B[k].s; if (!free(x, y, s)) return false; for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) used[(y + j) * N + x + i] = 1; L.push({ id: L.length + 1, k, x, y, l: k === 'halle' ? t : Math.min(l, maxLevel(k, 10)) }); return true; };
    const c = N / 2; put('halle', c - 2, c - 2, t);
    const cnt = k => { const n = B[k].c[t - 1] * (0.45 + 0.55 * f); return n <= 0 ? 0 : Math.max(1, Math.round(n)); };
    const wallBudget = Math.round(B.palisade.c[t - 1] * (0.25 + 0.6 * f) * (X.walls || 1));
    const rings = []; if (t >= 2 && wallBudget >= 20) rings.push(4 + Math.min(1, Math.floor(rnd() * 2))); if (wallBudget >= 100) rings.push(9);
    let walls = 0;
    for (const R of rings) { const a = c - R, b = c + R - 1, gap = rnd() < 0.4; for (let i = a; i <= b; i++) for (const [x, y] of [[i, a], [i, b], [a, i], [b, i]]) { if (walls >= wallBudget * 1.2 || (gap && y === b && Math.abs(i - c) < 1)) continue; if (put('palisade', x, y, Math.max(1, t - 1))) walls++; } }
    const scatter = (k, num, near, far) => { for (let i = 0, tr = 0; i < num && tr < 900; tr++) { const s = B[k].s, a = rnd() * 6.283, d = near + rnd() * (far - near) + tr / 150; if (put(k, Math.round(c + Math.cos(a) * d - s / 2), Math.round(c + Math.sin(a) * d - s / 2), lv())) i++; } };
    const share = [0, 0.55, 0.6, 0.65, 0.7, 0.72, 0.75, 0.78, 0.8, 0.82, 0.85][t] * (0.55 + 0.45 * f);
    for (const k of ['bogenturm', 'katapult', 'runenstein', 'speer', 'frost', 'feuer', 'strudel', 'harpune']) {
      let n = B[k].c[t - 1] ? Math.max(k === 'bogenturm' ? 1 : 0, Math.round(B[k].c[t - 1] * share + rnd() * 0.4 - 0.2)) : 0;
      if (X.fav === k) n = Math.max(1, n + 1);
      scatter(k, n, 2.5, 8);
    }
    scatter('speicher', cnt('speicher'), 3, 9); scatter('kriegerhalle', 1, 6, 11); scatter('heerlager', Math.max(1, cnt('heerlager') - 1), 8, 13);
    scatter('mine', cnt('mine'), 7, 13); scatter('brauerei', cnt('brauerei'), 7, 13);
    const traps = Math.round(B.falle.c[t - 1] * f * 0.7) + (X.traps && t >= 2 ? X.traps : 0);
    scatter('falle', traps, 5, 11);
    return L;
  }
  const TOUGH = [0, 1.1, 1.6, 2.0, 2.3, 2.8, 2.4, 3.2, 2.8, 3.1, 2.8]; // Gegnerstärke je Stufe, am Kampfsimulator abgestimmt
  function campaignFort(i) {
    const F = fortInfo(i), R = REGIONS[F.reg];
    const first = Math.ceil((F.tier - 1) * FORTS / 10), step = (i - first) / 8; // 0..1 innerhalb der Stufe
    const bs = fort(i + 1, F.tier, F.boss ? 0.6 : 0.1 + step * 0.65, R);
    const m = TOUGH[F.tier] * (0.72 + 0.4 * step) * (F.boss ? 0.85 : 1) * (i < 3 ? 0.6 : 1);
    return { ...F, bs, weather: F.pos % 3 === 0 && !F.boss ? 'klar' : R.w, theme: F.reg, boss: F.boss ? { k: R.boss, lv: Math.max(1, F.tier - 3), n: R.bn } : null, hpx: m, dmx: m };
  }

  // ---------- Nacht der Ungeheuer ----------
  const NIGHT_POOL = [['skelett', 1], ['berserker', 1], ['krabbe', 3], ['wolf', 4], ['troll', 4], ['drache', 5], ['qualle', 5], ['riese', 7], ['fenris', 8], ['krake', 8], ['hydra', 9], ['schlange', 10]];
  function nightWave(w, hall, seed) {
    const rnd = rng(seed * 131 + w), pool = NIGHT_POOL.filter(p => p[1] <= Math.min(10, hall + Math.floor(w / 6))), out = [];
    let budget = Math.round(armyAt(hall) * (0.12 + w * 0.045));
    while (budget > 0 && out.length < 24) { const [k] = pool[Math.floor(rnd() * pool.length)]; const sp = U[k].space; if (sp > budget && out.length) break; out.push(k); budget -= sp; }
    return out;
  }

  // ---------- Aufgaben ----------
  const QUESTS = [
    { k: 'raid', t: 'Gewinne {n} Angriffe', n: 3 }, { k: 'stars', t: 'Sammle {n} Sterne', n: 6 }, { k: 'collect', t: 'Sammle {n} Mal Erträge ein', n: 6 }, { k: 'train', t: 'Heuere {n} Krieger an', n: 20 },
    { k: 'upgrade', t: 'Starte {n} Ausbauten', n: 3 }, { k: 'wall', t: 'Setze oder verstärke {n} Palisaden', n: 8 }, { k: 'mode', t: 'Spiele {n} Mal einen Spielmodus', n: 1, hall: 2 }, { k: 'spell', t: 'Wirke {n} Zauberrunen', n: 3, hall: 5 }, { k: 'hero', t: 'Nutze {n} Mal eine Heldenfähigkeit', n: 3, hall: 4 },
  ];
  const WEEKLY = [{ k: 'raid', t: 'Gewinne {n} Angriffe', n: 30 }, { k: 'stars', t: 'Sammle {n} Sterne', n: 60 }, { k: 'upgrade', t: 'Starte {n} Ausbauten', n: 20 }];
  const BANNERS = ['#c0392b', '#2f6fb0', '#e0b030', '#3f8a4a', '#7d4fb0', '#1f1f2a', '#e8e4da', '#e0702a'];

  return { TOUGH, HOLZ_MIN, N, LO, HI, MAXHALL, HALL_UP, BUILD_T, RAIDS, LOOT, TOTAL, MINE_H, BUILDER_REQ, FREE_FINISH, OFFLINE_H, B, COST, maxLevel, buildTime, nice,
    U, UKEYS, RES_T, unitMaxLevel, resCost, unitCost, campCap, armyAt, hatchTime, hatchCost, VARIANT, H, heroTime, heroCost, heroLevelCap, TALENTS, TAL_MAX, talentPoints, SLOTS, RARITY,
    SPELLS, spellSlots, spellCost, GODS, WEATHER, FESTS, REGIONS, FORTS, fortInfo, fort, campaignFort, nightWave, rng, QUESTS, WEEKLY, BANNERS };
});
