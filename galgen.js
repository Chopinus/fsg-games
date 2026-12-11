// Galgenmännchen (Spieler-Idee v110): Wörter Buchstabe für Buchstabe erraten, bevor das Strichmännchen am Galgen hängt.
// Solo mit Wortliste nach Kategorien oder „Zu zweit“: Einer gibt auf demselben Gerät ein geheimes Wort ein, der andere rät.
(() => {
  const q = s => document.querySelector(s);
  const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = m => (typeof toast === 'function' ? toast(m) : alert(m));
  const css = `
  #galgen{max-width:760px;margin:0 auto;padding:max(12px,env(safe-area-inset-top)) 12px 30px;display:flex;flex-direction:column;gap:12px}
  .gg-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.gg-top h2{flex:1;margin:0}
  .gg-stat{display:flex;gap:8px;flex-wrap:wrap}.gg-stat span{background:var(--surface);border:1px solid var(--line);border-radius:99px;padding:6px 12px;font-weight:800;font-size:14px}
  .gg-modes{display:flex;gap:8px;flex-wrap:wrap}.gg-modes button.on{border-color:var(--accent)!important;color:var(--accent)}
  .gg-board{background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:14px;display:grid;grid-template-columns:minmax(150px,230px) 1fr;gap:14px;align-items:center}
  .gg-board svg{width:100%;height:auto;display:block}
  .gg-board svg .p{stroke:var(--fg);stroke-width:5;stroke-linecap:round;fill:none;opacity:0;transition:opacity .35s}
  .gg-board svg .p.on{opacity:1}.gg-board svg .w{stroke:#a07a4a}
  .gg-board svg.lost .m{stroke:#ff6b6b}.gg-board svg.won .m{stroke:#3dff8a}
  .gg-cat{color:var(--muted);font-weight:700;margin:0 0 6px}
  .gg-word{display:flex;flex-wrap:wrap;gap:6px 6px;font:400 clamp(22px,5vw,34px) var(--display);letter-spacing:.02em}
  .gg-word i{font-style:normal;min-width:1.05em;text-align:center;border-bottom:4px solid var(--line);line-height:1.25}
  .gg-word i.sp{border:none;min-width:.6em}.gg-word i.miss{color:#ff6b6b}
  .gg-left{margin:10px 0 0;font-weight:700}
  .gg-msg{margin:8px 0 0;font-weight:800;font-size:18px}.gg-msg.win{color:#3dff8a}.gg-msg.lose{color:#ff6b6b}
  .gg-keys{display:grid;grid-template-columns:repeat(10,1fr);gap:6px}
  .gg-keys button{border:1px solid var(--line);background:var(--surface2);color:var(--fg);border-radius:10px;padding:10px 0;font:800 17px var(--body);cursor:pointer;touch-action:manipulation}
  .gg-keys button.hit{background:#1f6a3a;border-color:#3dff8a;color:#fff}.gg-keys button.no{background:#4a1f26;border-color:#7a2f3a;color:#c99}
  .gg-keys button:disabled{cursor:default}
  .gg-own{background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:10px}
  .gg-own input{font:700 20px var(--body);padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--fg);-webkit-text-security:disc}
  .gg-own input.show{-webkit-text-security:none}
  @media (max-width:560px){.gg-board{grid-template-columns:1fr}.gg-board svg{max-width:190px;margin:0 auto}.gg-keys{gap:4px}.gg-keys button{padding:9px 0;font-size:15px}}
  `;
  // Kategorien mit bekannten Wörtern (nur Großbuchstaben, Umlaute erlaubt, kein ß)
  const WORDS = {
    'Tiere': 'ELEFANT GIRAFFE KROKODIL PINGUIN SCHMETTERLING EICHHÖRNCHEN NILPFERD KÄNGURU MEERSCHWEINCHEN DELFIN KRÄHE MARIENKÄFER REGENWURM WALROSS SCHILDKRÖTE FLEDERMAUS ZEBRA PAPAGEI HAMSTER IGEL FUCHS DACHS ADLER EULE QUALLE TINTENFISCH SEEPFERDCHEN LÖWE TIGER WOLF BIBER ESEL ZIEGE KAMEL ALPAKA PFAU STORCH FLAMINGO HUMMEL AMEISE HEUSCHRECKE FROSCH SALAMANDER',
    'Essen & Trinken': 'PFANNKUCHEN SPAGHETTI KARTOFFEL ERDBEERE BROKKOLI SCHOKOLADE APFELSTRUDEL BRATWURST BREZEL GURKENSALAT KÄSEKUCHEN WASSERMELONE ZITRONE ANANAS POMMES LASAGNE MÜSLI HONIG PFIRSICH KAKAO ORANGENSAFT MARMELADE SPINAT ZWIEBEL KNOBLAUCH TOMATE PAPRIKA BANANE BLAUBEERE KIRSCHE CROISSANT PIZZA BURGER NUDELSUPPE GUMMIBÄRCHEN POPCORN LEBKUCHEN PUDDING',
    'Schule & Alltag': 'HAUSAUFGABEN TASCHENRECHNER BLEISTIFT RADIERGUMMI SCHULRANZEN TAFEL PAUSENHOF STUNDENPLAN WÖRTERBUCH LINEAL FÜLLER TURNHALLE KLASSENFAHRT ZEUGNIS FERIEN MATHEMATIK ERDKUNDE BIOLOGIE GESCHICHTE ZAHNBÜRSTE KÜHLSCHRANK STAUBSAUGER WASCHMASCHINE REGENSCHIRM SCHLÜSSEL KOPFKISSEN WECKER FERNBEDIENUNG HANDTUCH',
    'Sport & Freizeit': 'FUSSBALL BASKETBALL SCHWIMMBAD TRAMPOLIN SKATEBOARD FAHRRAD TISCHTENNIS VOLLEYBALL HANDBALL KLETTERWAND ACHTERBAHN RIESENRAD ZELTLAGER LAGERFEUER SCHLITTSCHUH SKISPRINGEN MARATHON TORWART SCHIEDSRICHTER ELFMETER MEDAILLE POKAL SPIELPLATZ ANGELN REITEN TAUCHEN SURFEN BOWLING MINIGOLF',
    'Berufe': 'FEUERWEHRMANN POLIZISTIN ÄRZTIN BÄCKER LEHRERIN ASTRONAUT TIERARZT MECHANIKER GÄRTNERIN PILOT KOCH FRISEURIN ZAHNARZT ARCHITEKT JOURNALISTIN PROGRAMMIERER SCHREINER ELEKTRIKER BRIEFTRÄGER BAUARBEITER KAPITÄN DETEKTIV ZAUBERER SCHAUSPIELERIN MUSIKER RICHTERIN KRANKENPFLEGER FÖRSTER',
    'Natur & Wetter': 'REGENBOGEN GEWITTER SCHNEEMANN VULKAN WASSERFALL SONNENUNTERGANG WIRBELSTURM NEBEL HAGEL GLETSCHER WÜSTE DSCHUNGEL TROPFSTEINHÖHLE ERDBEBEN STERNSCHNUPPE VOLLMOND SONNENBLUME LÖWENZAHN TANNENBAUM KASTANIE PILZ WIESE BACH OZEAN INSEL KLIPPE DÜNE GRASHALM',
    'Fantasie & Abenteuer': 'DRACHE RITTER PRINZESSIN ZAUBERSTAB SCHATZKARTE PIRATENSCHIFF EINHORN VAMPIR GESPENST HEXENBESEN KRISTALLKUGEL ZWERG RIESE ROBOTER RAUMSCHIFF AUSSERIRDISCHER BURGGRABEN SCHWERT SCHILD ZAUBERTRANK SCHATZTRUHE LABYRINTH DSCHINN FLASCHENGEIST KOBOLD MEERJUNGFRAU WERWOLF MUMIE',
    'Technik & Verkehr': 'COMPUTER TASTATUR BILDSCHIRM KOPFHÖRER LAUTSPRECHER SPIELKONSOLE SMARTPHONE LADEKABEL DRUCKER HUBSCHRAUBER FLUGZEUG STRASSENBAHN MOTORRAD FEUERWEHRAUTO KRANKENWAGEN TRAKTOR UBOOT SEGELBOOT RAKETE BAGGER AMPEL TANKSTELLE AUTOBAHN BAHNHOF FAHRSTUHL ROLLTREPPE',
  };
  const CATS = Object.keys(WORDS);
  const KEYS = 'QWERTZUIOPÜASDFGHJKLÖÄYXCVBNM'.split('');
  const MAXF = 10; // Fehlversuche, bis das Männchen hängt
  let page = null, S = null, mode = 'solo', cat = 'alle', own = null;
  const stats = { win: 0, lose: 0, streak: 0, best: 0 };
  try { Object.assign(stats, JSON.parse(localStorage.getItem('fsg.galgen') || '{}')); } catch {}
  const saveStats = () => { try { localStorage.setItem('fsg.galgen', JSON.stringify(stats)); } catch {} };
  const norm = s => String(s || '').toUpperCase().replace(/ß/g, 'SS').replace(/[^A-ZÄÖÜ \-]/g, '').replace(/\s+/g, ' ').trim();
  const isLetter = c => /[A-ZÄÖÜ]/.test(c);
  function pickWord() {
    const c = cat === 'alle' ? CATS[(Math.random() * CATS.length) | 0] : cat;
    const L = WORDS[c].split(' '); let w;
    do { w = L[(Math.random() * L.length) | 0]; } while (L.length > 1 && S && S.word === w);
    return { word: w, cat: c };
  }
  function newRound(word, catName, two) {
    S = { word, cat: catName, two: !!two, guessed: new Set(), wrong: 0, over: false, won: false };
    render();
  }
  const solved = () => [...S.word].every(c => !isLetter(c) || S.guessed.has(c));
  function guess(c) {
    if (!S || S.over || !isLetter(c) || S.guessed.has(c)) return;
    S.guessed.add(c);
    if (!S.word.includes(c)) S.wrong++;
    if (solved()) { S.over = true; S.won = true; }
    else if (S.wrong >= MAXF) { S.over = true; }
    if (S.over && !S.two) {
      if (S.won) { stats.win++; stats.streak++; stats.best = Math.max(stats.best, stats.streak); } else { stats.lose++; stats.streak = 0; }
      saveStats();
    }
    render();
  }
  // Teile des Bildes: 4 Galgenteile, Seil, dann das Männchen (Kopf, Körper, Arme, Beine)
  function svg() {
    const n = S ? S.wrong : 0, P = (i, d, cls) => `<path class="p ${cls} ${n > i ? 'on' : ''}" d="${d}"/>`;
    return `<svg viewBox="0 0 200 220" class="${S && S.over ? (S.won ? 'won' : 'lost') : ''}" aria-label="Galgen mit ${n} von ${MAXF} Teilen">
      ${P(0, 'M20 205 Q60 188 100 205', 'w')}${P(1, 'M60 198 V20', 'w')}${P(2, 'M60 20 H140', 'w')}${P(3, 'M60 55 L95 20', 'w')}${P(4, 'M140 20 V48', 'w')}
      <circle class="p m ${n > 5 ? 'on' : ''}" cx="140" cy="66" r="18"/>${P(6, 'M140 84 V140', 'm')}${P(7, 'M140 98 L116 122', 'm')}${P(8, 'M140 98 L164 122', 'm')}${P(9, 'M140 140 L120 176 M140 140 L160 176', 'm')}
      ${S && S.over && !S.won ? '<path class="p m on" d="M131 60 l6 6 m0 -6 l-6 6 M143 60 l6 6 m0 -6 l-6 6" style="stroke-width:3"/>' : ''}
      ${S && S.won ? '<path class="p m on" d="M132 72 q8 7 16 0" style="stroke-width:3"/>' : ''}
    </svg>`;
  }
  function render() {
    if (!page) return;
    const body = page.querySelector('[data-ggbody]');
    page.querySelector('[data-ggstat]').innerHTML = `<span>🏆 ${stats.win} gelöst</span><span>🔥 Serie ${stats.streak}</span><span>⭐ Beste Serie ${stats.best}</span>`;
    page.querySelectorAll('[data-ggmode]').forEach(b => b.classList.toggle('on', b.dataset.ggmode === mode));
    if (mode === 'zwei' && (!S || !S.two)) {
      body.innerHTML = `<div class="gg-own"><b>👥 Zu zweit an einem Gerät</b><p class="note" style="margin:0">Spieler 1 gibt heimlich ein Wort (oder mehrere Wörter) ein, dann gibt er das Gerät weiter. Spieler 2 rät.</p>
        <input data-ggown maxlength="30" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Geheimes Wort"><input data-gghint maxlength="30" autocomplete="off" placeholder="Tipp / Kategorie (freiwillig)" style="-webkit-text-security:none">
        <div class="gg-modes"><button class="btn small ghost" data-gg="showown">👁 Wort zeigen</button><button class="btn small" data-gg="startown">Los – Gerät weitergeben</button></div></div>`;
      return;
    }
    if (!S) { const p = pickWord(); newRound(p.word, p.cat, false); return; }
    const left = MAXF - S.wrong;
    body.innerHTML = `${mode === 'solo' ? `<div class="gg-modes"><button class="btn small ghost ${cat === 'alle' ? 'on' : ''}" data-ggcat="alle">🎲 Alle</button>${CATS.map(c => `<button class="btn small ghost ${cat === c ? 'on' : ''}" data-ggcat="${h(c)}">${h(c)}</button>`).join('')}</div>` : ''}
      <div class="gg-board">${svg()}<div><p class="gg-cat">${S.cat ? 'Kategorie: ' + h(S.cat) : 'Wort von Spieler 1'} · ${[...S.word].filter(isLetter).length} Buchstaben</p>
        <div class="gg-word">${[...S.word].map(c => !isLetter(c) ? `<i class="sp">${c === ' ' ? '' : h(c)}</i>` : S.guessed.has(c) ? `<i>${c}</i>` : S.over ? `<i class="miss">${c}</i>` : '<i>&nbsp;</i>').join('')}</div>
        <p class="gg-left">${S.over ? '' : `❤️ Noch ${left} ${left === 1 ? 'Fehlversuch' : 'Fehlversuche'}`}</p>
        ${S.over ? `<p class="gg-msg ${S.won ? 'win' : 'lose'}">${S.won ? `🎉 Gelöst mit ${S.wrong} ${S.wrong === 1 ? 'Fehler' : 'Fehlern'}!` : '💀 Erwischt! Das Wort war ' + h(S.word) + '.'}</p><div class="gg-modes" style="margin-top:8px"><button class="btn" data-gg="next">${mode === 'zwei' ? 'Neues Wort eingeben' : 'Nächstes Wort'}</button></div>` : ''}
      </div></div>
      <div class="gg-keys">${KEYS.map(k => { const u = S.guessed.has(k); return `<button data-ggk="${k}" class="${u ? (S.word.includes(k) ? 'hit' : 'no') : ''}" ${u || S.over ? 'disabled' : ''}>${k}</button>`; }).join('')}</div>`;
  }
  function open() {
    if (!page) {
      const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      page = document.createElement('main'); page.id = 'galgen'; page.hidden = true; document.body.insertBefore(page, q('#picker'));
      page.innerHTML = `<div class="gg-top"><button class="btn ghost small" data-gg="back">‹ Spiele</button><h2>🪢 Galgenmännchen</h2><div class="gg-stat" data-ggstat></div></div>
        <div class="gg-modes"><button class="btn small ghost" data-ggmode="solo">🎲 Solo</button><button class="btn small ghost" data-ggmode="zwei">👥 Zu zweit</button></div>
        <div data-ggbody></div><p class="note">Tippe Buchstaben an oder nutze die Tastatur. Nach ${MAXF} falschen Buchstaben hängt das Männchen.</p>`;
      page.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.ggk) { guess(b.dataset.ggk); return; }
        if (b.dataset.ggmode) { if (mode !== b.dataset.ggmode) { mode = b.dataset.ggmode; S = null; } render(); return; }
        if (b.dataset.ggcat) { cat = b.dataset.ggcat; const p = pickWord(); newRound(p.word, p.cat, false); return; }
        const a = b.dataset.gg;
        if (a === 'back') close();
        else if (a === 'next') { if (mode === 'zwei') { S = null; render(); } else { const p = pickWord(); newRound(p.word, p.cat, false); } }
        else if (a === 'showown') { const i = page.querySelector('[data-ggown]'); i.classList.toggle('show'); }
        else if (a === 'startown') {
          const w = norm(page.querySelector('[data-ggown]').value), hint = String(page.querySelector('[data-gghint]').value || '').trim().slice(0, 30);
          if ([...w].filter(isLetter).length < 2) { say('Bitte ein Wort mit mindestens 2 Buchstaben eingeben.'); return; }
          newRound(w, hint, true);
        }
      });
      page.addEventListener('keydown', e => { if (e.target.matches('[data-ggown]') && e.key === 'Enter') page.querySelector('[data-gg="startown"]').click(); });
      addEventListener('keydown', e => {
        if (!page || page.hidden || e.target.closest('input,textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
        const k = e.key.toUpperCase(); if (k.length === 1 && isLetter(k)) { e.preventDefault(); guess(k); }
        else if (e.key === 'Enter' && S && S.over) { const b = page.querySelector('[data-gg="next"]'); if (b) b.click(); }
      });
    }
    const hub = q('#hub'); if (hub) hub.hidden = true;
    page.hidden = false; scrollTo(0, 0); render();
  }
  function close() { if (page) page.hidden = true; const hub = q('#hub'); if (hub) hub.hidden = false; }
  document.addEventListener('click', e => { if (e.target.closest('[data-gg-open]')) open(); });
  window.Galgen = { open, isOpen: () => !!(page && !page.hidden) };
})();
