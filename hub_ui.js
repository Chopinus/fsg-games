'use strict';
// Game Hub – neue Startseite: Kategorien, Suche, animierte Spielkacheln, Hub-Level und Wochen-Aufgaben.
(function () {
  const css = `
  .hx-hero{position:relative;border-radius:24px;padding:22px 20px;overflow:hidden;background:linear-gradient(135deg,#2b1f4a,#1b1726 55%,#3a1f2e);border:1px solid #3d3452;isolation:isolate}
  .hx-hero::before,.hx-hero::after{content:"";position:absolute;width:320px;height:320px;border-radius:50%;filter:blur(60px);opacity:.55;z-index:-1;animation:hxblob 14s ease-in-out infinite alternate}
  .hx-hero::before{background:#ff7a3d;left:-80px;top:-140px}.hx-hero::after{background:#7a3dff;right:-90px;bottom:-160px;animation-delay:-6s}
  @keyframes hxblob{0%{transform:translate(0,0) scale(1)}50%{transform:translate(60px,30px) scale(1.15)}100%{transform:translate(-30px,50px) scale(.95)}}
  .hx-hero h1{font-family:var(--display);font-weight:400;font-size:clamp(40px,9vw,72px);line-height:.92;margin:0;background:linear-gradient(90deg,#fff,#ffd27a 40%,#ff8fd0 70%,#9fe9ff);-webkit-background-clip:text;background-clip:text;color:transparent;background-size:200% 100%;animation:hxshine 8s linear infinite}
  @keyframes hxshine{to{background-position:-200% 0}}
  .hx-hero p{margin:8px 0 0;color:#d9cfe9;max-width:56ch}
  .hx-hero{padding-bottom:26px}
  .hx-idea{position:absolute;right:14px;bottom:14px;width:58px;height:58px;border-radius:50%;border:2px solid rgba(255,214,102,.75);background:radial-gradient(circle at 35% 30%,#fff3c4,#ffd166 45%,#e8a21a);box-shadow:0 0 0 0 rgba(255,209,102,.55),0 8px 22px rgba(0,0,0,.35);cursor:pointer;display:grid;place-items:center;animation:hxidea 2.8s ease-in-out infinite;transition:transform .15s}
  .hx-idea span{font-size:28px;filter:drop-shadow(0 1px 1px rgba(0,0,0,.25))}
  .hx-idea:hover{transform:scale(1.08) rotate(-6deg)}.hx-idea:active{transform:scale(.95)}
  .hx-idea::after{content:"Ideen";position:absolute;bottom:-18px;font:800 11px var(--body);color:#ffe7a6;letter-spacing:.04em}
  @keyframes hxidea{0%,100%{box-shadow:0 0 0 0 rgba(255,209,102,.5),0 8px 22px rgba(0,0,0,.35)}50%{box-shadow:0 0 0 10px rgba(255,209,102,0),0 8px 22px rgba(0,0,0,.35)}}
  @media (max-width:520px){.hx-idea{width:50px;height:50px;right:12px;bottom:16px}.hx-idea span{font-size:24px}.hx-hero p{padding-right:44px}}
  .hx-t .pill.t-brett{background:#3b6fd6;color:#fff}.hx-t .pill.t-party{background:#d63b8f;color:#fff}.hx-t .pill.t-action{background:#e0602a;color:#fff}.hx-t .pill.t-taeglich{background:#27a06a;color:#fff}.hx-t .pill.t-welten{background:#7a5ad6;color:#fff}.hx-t .pill.t-kreativ{background:linear-gradient(90deg,#ff5fa2,#ffb03f);color:#fff}
  .hx-sec{cursor:pointer}
  .hx-stats{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
  .hx-stats span{font-size:13px;font-weight:800;padding:5px 11px;border-radius:99px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12)}
  .hx-stats .live::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:#3dff8a;margin-right:6px;box-shadow:0 0 8px #3dff8a;animation:pulse 1.6s infinite}
  .hx-lv{display:grid;grid-template-columns:auto 1fr auto;gap:14px;align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:12px 14px;cursor:pointer;transition:transform .15s}
  .hx-lv:hover{transform:translateY(-2px)}
  .hx-ring{--p:0;width:58px;height:58px;border-radius:50%;background:conic-gradient(#ffb547 calc(var(--p)*1%),#2e2742 0);display:grid;place-items:center;transition:--p 1s}
  .hx-ring b{width:46px;height:46px;border-radius:50%;background:var(--surface);display:grid;place-items:center;font:400 20px var(--display);color:var(--accent)}
  .hx-lv .bar{height:8px;border-radius:99px;background:#2e2742;overflow:hidden;margin-top:6px}.hx-lv .bar i{display:block;height:100%;background:linear-gradient(90deg,#ffb547,#ff7a3d);border-radius:99px;transition:width 1s}
  .hx-lv small{color:var(--muted)}
  .hx-q{display:flex;gap:6px}.hx-q i{width:10px;height:10px;border-radius:50%;background:#2e2742}.hx-q i.d{background:#3dff8a;box-shadow:0 0 6px #3dff8a}.hx-q.day{justify-content:flex-end;margin-top:4px}.hx-q.day i{width:8px;height:8px}.hx-q.day i.d{background:#ffcf3d;box-shadow:0 0 6px #ffcf3d}
  .hx-bar{position:sticky;top:0;z-index:5;margin:0 -16px;padding:10px 16px;background:linear-gradient(var(--bg) 70%,transparent);display:flex;flex-direction:column;gap:8px}
  .hx-cats{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}.hx-cats::-webkit-scrollbar{display:none}
  .hx-cats button{flex:0 0 auto;border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:99px;padding:9px 14px;font:800 14px var(--body);cursor:pointer;transition:all .2s}
  .hx-cats button.on{background:var(--accent);color:#1b1400;border-color:var(--accent);box-shadow:0 6px 18px rgba(255,181,71,.35)}
  .hx-search{font-size:16px;padding:10px 14px}
  #tiles.hx{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
  .hx-t{position:relative;display:flex;flex-direction:column;border-radius:20px;overflow:hidden;background:var(--surface);border:1px solid var(--line);text-align:left;animation:hxin .45s both;transition:transform .2s,box-shadow .2s,border-color .2s;cursor:pointer}
  .hx-t:hover{transform:translateY(-4px);box-shadow:0 16px 36px rgba(0,0,0,.4);border-color:#5a4d7a}
  @keyframes hxin{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}
  .hx-t .art{position:relative;height:108px;display:flex;align-items:center;justify-content:center;gap:6px;background:var(--g);overflow:hidden}
  .hx-t .art::after{content:"";position:absolute;inset:0;background:linear-gradient(120deg,transparent 30%,rgba(255,255,255,.18) 45%,transparent 60%);transform:translateX(-120%);transition:transform .7s}
  .hx-t:hover .art::after{transform:translateX(120%)}
  .hx-t .art > *{transition:transform .3s}.hx-t:hover .art > *{transform:scale(1.08) rotate(-2deg)}
  .hx-t .bd{padding:12px 14px 14px;display:flex;flex-direction:column;gap:6px;flex:1}
  .hx-t b{font-size:17px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  .hx-t .sub{color:var(--muted);font-size:13.5px;line-height:1.35;flex:1}
  .hx-t .go{align-self:flex-start;margin-top:4px}
  .hx-t .pill{font-size:10.5px}.hx-t .pill.new{background:#ff3fa4;color:#fff;animation:hxnew 2s ease-in-out infinite}.hx-t .pill.day{background:#27a06a;color:#fff}
  @keyframes hxnew{50%{box-shadow:0 0 12px #ff3fa4}}
  .hx-t.big{grid-column:span 2}@media (max-width:560px){.hx-t.big{grid-column:auto}}
  .hx-t.big .art{height:140px}
  .hx-spot{display:grid;grid-template-columns:1.5fr 1fr;gap:12px;margin:4px 0 14px}
  @media (max-width:760px){.hx-spot{grid-template-columns:1fr}}
  .hx-spot h3{margin:0 0 8px;font:400 18px var(--display);color:#ffe9a8;display:flex;align-items:center;gap:8px}
  .hx-spot h3 small{font:600 12px var(--body);color:var(--muted)}
  .hx-disc{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}
  .hx-dc{position:relative;display:flex;gap:12px;align-items:center;padding:12px;border-radius:18px;background:var(--g);border:1px solid rgba(255,210,63,.45);box-shadow:0 0 0 1px rgba(255,210,63,.12),0 8px 24px rgba(0,0,0,.35);cursor:pointer;overflow:hidden;animation:hxdc .5s both}
  .hx-dc::before{content:"";position:absolute;inset:-40%;background:conic-gradient(from 0deg,transparent 0 70%,rgba(255,230,140,.25) 80%,transparent 90%);animation:hxspin 6s linear infinite;pointer-events:none}
  .hx-dc>*{position:relative} .hx-dc .ar{flex:none;width:76px;height:76px;display:grid;place-items:center;border-radius:14px;background:rgba(0,0,0,.25);overflow:hidden}
  .hx-dc .ar>*{transform:scale(.8)} .hx-dc .tx{min-width:0;flex:1} .hx-dc b{display:block;font-size:16px} .hx-dc .sub{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:12.5px;color:#e6dcf5;margin:2px 0 6px}
  .hx-dc .tag{display:inline-block;font-size:10.5px;font-weight:800;background:#ffd23f;color:#3a2600;padding:1px 8px;border-radius:99px;transform:rotate(-2deg);margin-bottom:3px}
  @keyframes hxspin{to{transform:rotate(360deg)}} @keyframes hxdc{from{opacity:0;transform:translateY(10px) scale(.97)}}
  .hx-top{display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:18px;background:linear-gradient(160deg,rgba(255,120,40,.18),rgba(255,255,255,.04));border:1px solid rgba(255,150,60,.35)}
  .hx-tr{display:flex;align-items:center;gap:10px;padding:6px 8px;border-radius:12px;background:rgba(0,0,0,.22);cursor:pointer;transition:transform .15s}
  .hx-tr:hover{transform:translateX(3px)} .hx-tr .md{font-size:26px;flex:none} .hx-tr b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .hx-tr .n{font-weight:800;font-size:13px;color:#ffd9a8;white-space:nowrap}
  .hx-tr.p1{background:linear-gradient(90deg,rgba(255,210,63,.3),rgba(0,0,0,.2))}
  .hx-sec{grid-column:1/-1;margin:10px 0 0;font:400 18px var(--display);color:#d9cfe9;display:flex;align-items:center;gap:8px}
  .hx-sec::after{content:"";flex:1;height:1px;background:var(--line)}
  .hx-empty{grid-column:1/-1}
  /* Kachel-Bilder */
  .qz-art{display:flex;gap:6px}.qz-art i{width:30px;height:30px;border-radius:8px;background:var(--c);display:grid;place-items:center;font-style:normal;color:#fff;font-size:15px;box-shadow:0 4px 0 rgba(0,0,0,.3);animation:hxbob 2.4s ease-in-out infinite}
  .qz-art i:nth-child(2){animation-delay:.2s}.qz-art i:nth-child(3){animation-delay:.4s}.qz-art i:nth-child(4){animation-delay:.6s}
  @keyframes hxbob{50%{transform:translateY(-6px)}}
  .ww2-art{position:relative;width:96px;height:64px}.ww2-art b{position:absolute;right:6px;top:0;font-size:40px;filter:drop-shadow(0 0 14px rgba(255,250,200,.8))}.ww2-art i{position:absolute;left:8px;bottom:-4px;font-size:44px;font-style:normal;animation:hxhowl 3s ease-in-out infinite;transform-origin:bottom}
  @keyframes hxhowl{50%{transform:rotate(-8deg)}}
  .ag-art{display:grid;grid-template-columns:repeat(3,26px);gap:4px}.ag-art i{height:18px;border-radius:4px;background:#e9e0cc}.ag-art .ag-r{background:#ff5a6e}.ag-art .ag-b{background:#4da3ff}.ag-art .ag-x{background:#111}
  .sv-art{display:grid;grid-template-columns:repeat(3,22px);gap:3px;padding:5px;border-radius:8px;background:#0f3d6e}.sv-art i{height:22px;border-radius:3px;background:rgba(120,190,255,.25);position:relative}.sv-art .hit{background:radial-gradient(#ffd23f,#ff6b3d 50%,#8a1f12);animation:hxbob 1.4s infinite}.sv-art .miss::after{content:"";position:absolute;inset:7px;border-radius:50%;background:#cfe8ff}
  .ka-art{position:relative;width:100px;height:60px}.ka-art i{position:absolute;width:var(--s);height:var(--s);border-radius:50%;background:radial-gradient(circle at 30% 30%,#fff,var(--c) 40%,rgba(0,0,0,.4));box-shadow:0 0 12px var(--c);animation:hxbob 3s ease-in-out infinite}
  .ka-art i:nth-child(2){animation-delay:-1s}.ka-art i:nth-child(3){animation-delay:-2s}
  .tu-art{font-size:52px;filter:drop-shadow(0 0 16px rgba(255,210,63,.7));animation:hxbob 2.6s ease-in-out infinite}
  .rx-art{display:grid;grid-template-columns:repeat(3,24px);gap:3px}.rx-art i{height:24px;border-radius:5px;background:#fff3;display:grid;place-items:center;font:800 13px var(--body);font-style:normal;color:#fff}.rx-art i.f{background:#ffb547;color:#1b1400}
  .tw-art{font-size:46px;display:flex;gap:2px;align-items:flex-end}.tw-art span{animation:hxbob 2s ease-in-out infinite}.tw-art span:nth-child(2){font-size:30px;animation-delay:.3s}
  /* Aufgaben-Fenster */
  .hx-panel{position:fixed;inset:0;z-index:50;background:rgba(10,8,20,.7);backdrop-filter:blur(4px);display:flex;align-items:flex-end;justify-content:center;animation:hxfade .25s both}
  @keyframes hxfade{from{opacity:0}to{opacity:1}}
  .hx-sheet{width:min(100%,620px);max-height:88vh;overflow:auto;background:var(--bg);border:1px solid var(--line);border-radius:22px 22px 0 0;padding:18px 16px 26px;display:flex;flex-direction:column;gap:12px;animation:hxsheet .35s cubic-bezier(.2,.9,.3,1) both}
  @media (min-width:700px){.hx-panel{align-items:center}.hx-sheet{border-radius:22px}}
  .hx-pf-top{display:flex;gap:12px;align-items:center}.hx-pf-av{font-size:42px;width:64px;height:64px;display:grid;place-items:center;border-radius:50%;background:var(--surface2,rgba(255,255,255,.08))}
  .hx-pf-n{font-size:20px;display:block}.hx-pf-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
  .hx-pf-grid>div{background:var(--surface2,rgba(255,255,255,.06));border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;gap:2px;min-width:0}.hx-pf-grid b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hx-pf-grid small{color:var(--muted)}
  .hx-pf-form{display:flex;gap:8px;flex-wrap:wrap}.hx-pf-form input{flex:1;min-width:150px}
  @keyframes hxsheet{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
  .hx-quest{display:grid;grid-template-columns:1fr auto;gap:4px 10px;padding:12px;border-radius:14px;background:var(--surface);border:1px solid var(--line)}
  .hx-quest.d{border-color:#27a06a;background:linear-gradient(90deg,rgba(39,160,106,.18),var(--surface))}
  .hx-quest .bar{grid-column:1/-1;height:8px;border-radius:99px;background:#2e2742;overflow:hidden}.hx-quest .bar i{display:block;height:100%;background:linear-gradient(90deg,#3dff8a,#22c4ff)}
  .hx-tl{display:inline-flex;align-items:center;gap:4px;margin-top:5px;padding:2px 9px;border-radius:99px;background:#3a2f12;border:1px solid #8a6a1f;color:#ffd75e;font:800 12px var(--body);cursor:pointer}
  .hx-tl:hover{background:#4a3c15}
  .hbav{margin-right:3px}
  .hx-tabs{display:flex;flex-wrap:wrap;gap:6px}.hx-tabs button{border:1px solid var(--line);background:var(--surface);border-radius:99px;padding:7px 12px;font:800 13px var(--body);color:var(--fg);cursor:pointer}.hx-tabs button.on{background:var(--accent);color:#1b1726;border-color:var(--accent)}
  .hx-shop{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}
  .hx-it{display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 8px;border-radius:14px;background:var(--surface);border:1px solid var(--line);text-align:center}
  .hx-it .e{font-size:30px;line-height:1.1}.hx-it b{font-size:13px}.hx-it.on{border-color:#3dff8a;box-shadow:0 0 0 1px #3dff8a inset}
  .hx-it button{border:0;border-radius:99px;padding:5px 10px;font:800 12px var(--body);cursor:pointer;background:#ffb547;color:#2a1a00}
  .hx-it button.own{background:#2e2742;color:var(--fg)}.hx-it button:disabled{opacity:.45;cursor:default}
  .hx-tx{display:grid;grid-template-columns:1fr 1fr;gap:8px}@media (max-width:440px){.hx-tx{grid-template-columns:1fr}}
  .hx-tx div{padding:12px;border-radius:14px;background:linear-gradient(135deg,#2a2140,#1f1930);border:1px solid var(--line);display:flex;flex-direction:column;gap:6px}
  .hx-tx button{align-self:flex-start;border:0;border-radius:99px;padding:6px 12px;font:800 12px var(--body);cursor:pointer;background:#ffb547;color:#2a1a00}.hx-tx button:disabled{opacity:.45;cursor:default}
  .hx-cols{display:flex;flex-wrap:wrap;gap:6px}
  .hx-cols button{border:1px solid var(--line);background:var(--surface);border-radius:99px;padding:7px 12px;font:800 13px var(--body);color:var(--fg);cursor:pointer}
  .hx-cols button.on{outline:2px solid var(--accent)}.hx-cols button:disabled{opacity:.4}
  /* EP-Meldung & Aufstieg */
  .hx-xp{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:70;background:linear-gradient(90deg,#ffb547,#ff7a3d);color:#1b1400;font:800 16px var(--body);padding:10px 18px;border-radius:99px;box-shadow:0 10px 30px rgba(255,140,60,.45);animation:hxxp 2.6s ease-out forwards;pointer-events:none}
  @keyframes hxxp{0%{opacity:0;transform:translate(-50%,20px) scale(.8)}15%{opacity:1;transform:translate(-50%,0) scale(1.05)}25%{transform:translate(-50%,0) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-30px)}}
  .hx-up{position:fixed;inset:0;z-index:80;display:grid;place-items:center;background:radial-gradient(circle,rgba(255,181,71,.35),rgba(10,8,20,.85));animation:hxfade .3s both;cursor:pointer}
  .hx-up div{text-align:center;animation:hxpopup .7s cubic-bezier(.2,1.4,.4,1) both}
  .hx-up .n{font:400 clamp(80px,24vw,170px) var(--display);color:#ffd23f;text-shadow:0 0 40px rgba(255,210,63,.8),0 8px 0 #7a4a00;line-height:1}
  @keyframes hxpopup{from{transform:scale(.3) rotate(-10deg);opacity:0}to{transform:none;opacity:1}}
  /* Namensfarben */
  .hbn.nc-gold{background:linear-gradient(90deg,#ffe58a,#ffb300,#ffe58a);-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:800}
  .hbn.nc-fire{background:linear-gradient(90deg,#ff3d00,#ffb300,#ff3d00);background-size:200%;-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:800;animation:hxshine 3s linear infinite}
  .hbn.nc-rainbow{background:linear-gradient(90deg,#ff4d4d,#ffb347,#ffe14d,#4dff88,#4dc3ff,#b04dff,#ff4d4d);background-size:200%;-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:800;animation:hxshine 4s linear infinite}
  .hbn.nc-galaxy{background:linear-gradient(90deg,#7a3dff,#22e3ff,#ff3fa4,#7a3dff);background-size:200%;-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:800;animation:hxshine 5s linear infinite}
  .hblv{display:inline-block;margin-left:5px;font:800 10px var(--body);padding:1px 5px;border-radius:6px;background:#3a2f5a;color:#ffd27a;vertical-align:1px}
  /* Favoriten */
  .hx-fav{position:absolute;top:8px;right:8px;z-index:2;width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(10,8,20,.45);color:rgba(255,255,255,.75);font-size:20px;line-height:1;display:grid;place-items:center;cursor:pointer;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);transition:transform .15s,background .2s,color .2s}
  .hx-fav:hover{transform:scale(1.12)}
  .hx-fav.on{color:#ffd23f;background:rgba(60,40,0,.6);border-color:#ffd23f;text-shadow:0 0 10px rgba(255,210,63,.9)}
  .hx-fav.pop{animation:hxfavpop .5s cubic-bezier(.3,1.6,.5,1)}
  @keyframes hxfavpop{0%{transform:scale(1)}35%{transform:scale(1.6) rotate(-15deg)}100%{transform:scale(1)}}
  .hx-t.isfav{border-color:#a8862a;box-shadow:0 0 0 1px rgba(255,210,63,.25)}
  .hx-sec.fav{color:#ffd23f;cursor:default}.hx-sec.fav::after{background:linear-gradient(90deg,#a8862a,transparent)}
  .hx-favhint{grid-column:1/-1;margin:2px 0 -4px;color:var(--muted);font-size:13px}
  .hx-spark{position:fixed;pointer-events:none;z-index:90;color:#ffd23f;font-size:16px;animation:hxspark .7s ease-out forwards}
  @keyframes hxspark{to{transform:translate(var(--dx),var(--dy)) scale(.3);opacity:0}}
  /* All-Chat */
  #achat{position:fixed;left:calc(env(safe-area-inset-left,0px) + 12px);bottom:calc(env(safe-area-inset-bottom,0px) + 12px);z-index:19;font-family:var(--body)}
  #achat .ac-btn{position:relative;display:flex;align-items:center;gap:8px;height:52px;padding:0 18px 0 14px;border-radius:99px;border:1px solid #5a4d7a;background:linear-gradient(135deg,#2c2245,#1d1830);color:#fff;font:800 15px var(--body);box-shadow:0 8px 22px rgba(0,0,0,.5);cursor:pointer;transition:transform .15s}
  #achat .ac-btn:hover{transform:translateY(-2px)} #achat .ac-btn span.e{font-size:22px}
  #achat .ac-btn.ping{animation:acping .6s}
  @keyframes acping{30%{transform:scale(1.08)}}
  #achat .ac-badge{position:absolute;top:-5px;right:-5px;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:#ff3fa4;color:#fff;font-size:12px;line-height:22px;text-align:center;box-shadow:0 0 12px rgba(255,63,164,.7)}
  #achat .ac-panel{width:min(380px,calc(100vw - 24px));height:min(480px,calc(100vh - 120px));display:flex;flex-direction:column;background:#1b1628;border:1px solid #4a3f66;border-radius:18px;box-shadow:0 18px 50px rgba(0,0,0,.6);overflow:hidden;animation:acin .25s cubic-bezier(.2,1.2,.4,1) both;transform-origin:bottom left}
  @keyframes acin{from{transform:scale(.7);opacity:0}to{transform:none;opacity:1}}
  #achat .ac-head{display:flex;align-items:center;gap:8px;padding:10px 10px 10px 14px;background:linear-gradient(90deg,#3a2470,#1f6a8a);color:#fff}
  #achat .ac-head b{flex:1;font-size:16px} #achat .ac-head small{opacity:.8;font-weight:600}
  #achat .ac-head button{border:0;background:rgba(255,255,255,.15);color:#fff;width:34px;height:34px;border-radius:50%;font-size:16px;cursor:pointer}
  #achat .ac-list{flex:1;overflow-y:auto;padding:10px 12px;display:flex;flex-direction:column;gap:8px;overscroll-behavior:contain}
  #achat .ac-m{display:flex;flex-direction:column;gap:2px;max-width:88%;animation:acmsg .3s ease-out both}
  @keyframes acmsg{from{transform:translateY(10px);opacity:0}to{transform:none;opacity:1}}
  #achat .ac-m .h{font-size:12.5px;color:#b9aed0;display:flex;gap:6px;align-items:center;flex-wrap:wrap}
  #achat .ac-m .h time{opacity:.6;font-size:11px}
  #achat .ac-m .t{background:#2a2340;border:1px solid #3d3452;border-radius:4px 14px 14px 14px;padding:7px 11px;font-size:15px;line-height:1.35;word-break:break-word;color:#f4ede1}
  #achat .ac-m.me{align-self:flex-end;align-items:flex-end} #achat .ac-m.me .t{background:linear-gradient(135deg,#6a3fd6,#3a6ad6);border-color:transparent;border-radius:14px 4px 14px 14px;color:#fff}
  #achat .ac-m .wh{font-size:10.5px;padding:0 6px;border-radius:6px;background:#2f6a5a;color:#c9ffe9}
  #achat .ac-m .del{border:0;background:none;color:#ff6b6b;cursor:pointer;font-size:12px;padding:0 2px}
  #achat .ac-form{display:flex;gap:6px;padding:8px;border-top:1px solid #3d3452;background:#211b31}
  #achat .ac-form input{flex:1;min-width:0;font-size:16px;padding:9px 12px;border-radius:12px;border:1px solid #4a3f66;background:#151121;color:#fff}
  #achat .ac-form button{border:0;border-radius:12px;padding:0 14px;background:#ffb547;color:#2a1a00;font-weight:800;font-size:15px;cursor:pointer}
  #achat .ac-login{padding:12px;text-align:center;color:#b9aed0;font-size:14px;border-top:1px solid #3d3452}
  #achat .ac-empty{margin:auto;color:#8f84a8;text-align:center;font-size:14px}
  @media (max-width:520px){#achat .ac-btn{padding:0 14px 0 12px;height:48px}#achat .ac-btn .l{display:none}}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const q = s => document.querySelector(s);
  const esc2 = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const konto2 = () => { try { const k = JSON.parse(localStorage.getItem('fsg.konto') || 'null'); return k && k.name && k.token ? k : null; } catch { return null; } };
  async function call(a, body) { const k = konto2(); if (!k) return { error: 'login' }; try { const r = await fetch('/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: k.name, token: k.token, ...(body || {}) }) }); return await r.json(); } catch { return { error: 'net' }; } }

  // Jedes Spiel gehört genau zu einer Kategorie (und trägt genau dieses eine Schild)
  const CATS = [['alle', '📚 Alle'], ['brett', '🎲 Brett & Karten'], ['party', '🎉 Party & Raten'], ['action', '⚡ Action & Glück'], ['taeglich', '🧩 Täglich'], ['welten', '🌍 Welten & Solo'], ['kreativ', '🎨 Kreativ']];
  const TAG = { brett: 'Brett & Karten', party: 'Party', action: 'Action', taeglich: 'Täglich', welten: 'Solo', kreativ: 'Kreativ' };
  const CAT_OF = {
    uno: 'brett', schach: 'brett', vier: 'brett', maedn: 'brett', kniffel: 'brett', siedler: 'brett', schiffe: 'brett', turnier: 'brett', duell: 'brett', tycoon: 'brett',
    quiz: 'party', galgen: 'party', werwolf: 'party', agenten: 'party', maler: 'party', slf: 'party', spion: 'party', party: 'party',
    lichtrad: 'action', dart: 'action', arena: 'action', minigolf: 'action', casino: 'action',
    wortle: 'taeglich', sudoku: 'taeglich', nono: 'taeglich', verb: 'taeglich', mathe: 'taeglich', tief: 'taeglich',
    wortle: 'taeglich', sudoku: 'taeglich', nono: 'taeglich', verb: 'taeglich', mathe: 'taeglich', tief: 'taeglich', memory: 'taeglich', kasten: 'taeglich', kreuz: 'taeglich', mwoche: 'taeglich',
    malen: 'kreativ', pixel: 'kreativ', puzzle: 'kreativ',
    ritter: 'welten', turmwacht: 'welten', nordfeste: 'welten', dungeon: 'welten', insel: 'welten', welt: 'welten',
  };
  const G = k => (typeof GAMES !== 'undefined' ? GAMES.find(g => g.key === k) : null);
  // Spiele im Test (test: 1) sieht nur Chop; der Server prüft das beim Speichern noch einmal
  function isTestUser() { try { const k = JSON.parse(localStorage.getItem('fsg.konto') || 'null'); return !!(k && k.token && String(k.name).toLowerCase() === 'chop'); } catch { return false; } }
  window.addEventListener('fsg-konto', () => setTimeout(() => renderTiles(), 50));
  // Kacheln: k = Schlüssel, cats = Kategorien, act = Attribut für den Klick
  function catalog() {
    const room = k => { const g = G(k); return g ? { k, t: g.title, s: g.sub, art: g.art, act: `data-create="${k}"`, btn: k === 'party' ? 'Party starten' : 'Neue Runde', neu: g.neu } : null; };
    const L = [
      { k: 'ritter', t: 'Ritterlauf', s: 'Deine Heldengruppe kämpft sich durch Gegnerwellen. Klassen, Runen, Wiedergeburt und Bestenliste.', art: '<span class="rl-art"></span>', act: 'data-solo="1"', btn: 'Spielen', pill: 'Solo', g: 'linear-gradient(135deg,#5a2c12,#2a1608)', cats: ['solo', 'top'], big: 1 },
      { k: 'turmwacht', t: 'Turmwacht', s: 'Tower Defense: 10 Türme mit je zwei Ausbaupfaden, Tarn- und Bleigegner, Bosse und Fähigkeiten. Wie weit kommst du?', art: '<span class="tw-art"><span>🏰</span><span>🏹</span></span>', act: 'data-tw-open="1"', btn: 'Spielen', neu: 1, pill: 'Solo', g: 'linear-gradient(135deg,#2f6f2a,#14361a)', cats: ['solo', 'top'] },
      { k: 'nordfeste', t: 'Nordfeste', s: 'Baue dein Wikingerdorf, heuere Berserker, Trolle und Seeungeheuer an und erobere 90 Festungen – in 3D.', art: '<span style="font-size:48px;filter:drop-shadow(0 4px 8px rgba(0,0,0,.5))">🐉</span>', act: 'data-nf-open="1"', btn: 'Spielen', neu: 1, g: 'linear-gradient(135deg,#1f7fa8,#0d2a40)', cats: ['solo', 'top'] },
      { k: 'sudoku', t: 'Tages-Sudoku', s: 'Jeden Tag ein neues Sudoku – wer löst es heute am schnellsten?', art: '<span class="rx-art">' + ['5', '', '3', '', '7', '', '1', '', '9'].map((x, i) => `<i class="${i % 2 ? 'f' : ''}">${x}</i>`).join('') + '</span>', act: 'data-rx-open="sudoku"', btn: 'Rätseln', g: 'linear-gradient(135deg,#3a2f7a,#1d1840)' },
      { k: 'nono', t: 'Nonogramm', s: 'Male nach Zahlen: Aus den Hinweisen am Rand entsteht jeden Tag ein neues Pixelbild.', art: '<span class="rx-art">' + [1, 0, 1, 1, 1, 1, 0, 1, 0].map(f => `<i class="${f ? 'f' : ''}"></i>`).join('') + '</span>', act: 'data-rx-open="nono"', btn: 'Rätseln', g: 'linear-gradient(135deg,#7a3a2f,#2e1410)' },
      { k: 'wortle', t: 'Wörtle', s: 'Jeden Tag ein neues Wort mit 5 Buchstaben – 6 Versuche. Plus freies Spiel.', art: '<span class="wd-art">🟩</span>', act: 'data-wd-open="1"', btn: 'Spielen', day: 1, g: 'linear-gradient(135deg,#1f6a3a,#0f2e1c)', cats: ['taeglich'] },
      { k: 'tief', t: 'Tieftauchen', s: 'Nenne zu 7 Kategorien möglichst unbekannte Begriffe – je seltener, desto tiefer tauchst du. Neu jeden Tag!', art: '<span style="font-size:46px;filter:drop-shadow(0 0 14px rgba(34,196,255,.7))">🤿</span>', act: 'data-rx-open="tief"', btn: 'Abtauchen', day: 1, neu: 1, g: 'linear-gradient(180deg,#0b5a8a,#04122a)', cats: ['taeglich'] },
      { k: 'mathe', t: 'Mathe-Blitz', s: '60 Sekunden Kopfrechnen gegen die Uhr – wer schafft heute die meisten?', art: '<span style="font:400 40px var(--display);color:#ffd23f;text-shadow:0 0 18px rgba(255,210,63,.6)">7×8</span>', act: 'data-rx-open="mathe"', btn: 'Los', day: 1, neu: 1, g: 'linear-gradient(135deg,#6a3a00,#2a1600)', cats: ['taeglich'] },
      { k: 'memory', t: 'Tages-Memory', s: '18 Paare, für alle dieselbe Kartenlage – wer findet heute alle mit den wenigsten Zügen?', art: '<span class="rx-art">' + ['🍎', '', '🦊', '', '🍎', '', '🦊', '', ''].map(x => `<i class="${x ? 'f' : ''}">${x}</i>`).join('') + '</span>', act: 'data-rx-open="memory"', btn: 'Aufdecken', day: 1, neu: 1, g: 'linear-gradient(135deg,#4a2a7a,#1c1236)', cats: ['taeglich'] },
      { k: 'kasten', t: 'Buchstabenkasten', s: '12 Buchstaben um einen Kasten: Verkette Wörter, bis alle Buchstaben benutzt sind – mit möglichst wenigen Wörtern.', art: '<span style="display:grid;place-items:center;width:64px;height:64px;border:3px solid #fff;border-radius:6px;font:800 22px var(--body);color:#ffb547;box-shadow:0 0 18px rgba(255,181,71,.5)">ABC</span>', act: 'data-rx-open="kasten"', btn: 'Rätseln', day: 1, neu: 1, g: 'linear-gradient(135deg,#7a2a4a,#2a0f1c)', cats: ['taeglich'] },
      { k: 'kreuz', t: 'Mini-Kreuzworträtsel', s: 'Ein kleines Kreuzworträtsel mit deutschen Hinweisen – jeden Tag ein neues. Wer ist am schnellsten?', art: '<span class="rx-art">' + ['K', 'U', 'H', '', '', 'A', 'T', '', 'L'].map(x => `<i style="${x ? 'background:#fff;color:#1b1400' : 'background:#1b1630'}">${x}</i>`).join('') + '</span>', act: 'data-rx-open="kreuz"', btn: 'Rätseln', day: 1, neu: 1, g: 'linear-gradient(135deg,#2a4a7a,#0f1c36)', cats: ['taeglich'] },
      { k: 'mwoche', t: 'Mathe-Wochenprüfung', s: 'Einmal pro Woche: 90 Sekunden schwere Rechenaufgaben – eigene Wochen-Rangliste und 150 EP.', art: '<span style="font:400 34px var(--display);color:#ff8a3d;text-shadow:0 0 18px rgba(255,138,61,.6)">17×13</span>', act: 'data-rx-open="mwoche"', btn: 'Antreten', neu: 1, g: 'linear-gradient(135deg,#7a2a00,#2a0e00)', cats: ['taeglich'] },
      { k: 'verb', t: 'Verbindungen', s: '16 Wörter, 4 geheime Gruppen. Finde die Gemeinsamkeiten!', art: '<span class="rx-art" style="grid-template-columns:repeat(4,20px)">' + ['#f9df6d', '#a0c35a', '#b0c4ef', '#ba81c5'].map(c => `<i style="background:${c}"></i>`.repeat(2)).join('') + '</span>', act: 'data-rx-open="verb"', btn: 'Los', day: 1, neu: 1, g: 'linear-gradient(135deg,#5a3d8a,#241840)', cats: ['taeglich'] },
      { ...room('quiz'), g: 'linear-gradient(135deg,#3b2a8a,#1a1440)', cats: ['freunde', 'party', 'top'], big: 1 },
      { k: 'dart', t: 'Dart', s: 'Zielen, nach oben wischen, treffen: 301, Punktejagd oder Rund um die Uhr – allein oder online zu viert.', art: '<span style="font-size:50px;filter:drop-shadow(0 0 14px rgba(255,63,90,.6))">🎯</span>', act: 'data-dt-open="1"', btn: 'Werfen', neu: 1, g: 'linear-gradient(135deg,#7a1f2a,#1f3a1a)' }, // Spieler-Idee v109
      { k: 'galgen', t: 'Galgenmännchen', s: 'Errate das Wort Buchstabe für Buchstabe, bevor das Strichmännchen am Galgen hängt – solo mit 8 Kategorien oder zu zweit an einem Gerät.', art: '<span style="font:400 26px var(--display);letter-spacing:4px;color:#fff;text-shadow:0 0 14px rgba(255,255,255,.4)">G_LG_N</span>', act: 'data-gg-open="1"', btn: 'Raten', neu: 1, g: 'linear-gradient(135deg,#3a4a5a,#141c26)' }, // Spieler-Idee v110
      { ...room('werwolf'), g: 'linear-gradient(160deg,#1c2a6a,#0a0d24)', cats: ['freunde', 'party', 'top'] },
      { ...room('arena'), g: 'radial-gradient(circle at 30% 30%,#1a2060,#05060f)', cats: ['freunde', 'party', 'top'] },
      { ...room('minigolf'), g: 'linear-gradient(135deg,#2f7d3a,#123d1c)', cats: ['freunde', 'party', 'top'] },
      { ...room('lichtrad'), g: 'linear-gradient(135deg,#06081a,#141a3a)', cats: ['freunde', 'party', 'top'] },
      { ...room('tycoon'), g: 'linear-gradient(135deg,#2f6d5c,#10261f)', cats: ['freunde', 'top'] }, // Stadtbaron (Spieler-Idee v89)
      { ...room('agenten'), g: 'linear-gradient(135deg,#6a2030,#1f3a6a)', cats: ['freunde', 'party'] },
      { ...room('schiffe'), g: 'linear-gradient(180deg,#0f3d6e,#08223f)', cats: ['freunde', 'top'] },
      { ...room('turnier'), g: 'linear-gradient(135deg,#6a4a00,#2a1d00)', cats: ['freunde', 'party'] },
      { ...room('duell'), act: 'data-kdz="1"', btn: 'Spielen', g: 'radial-gradient(circle at 50% 40%,#3a1f6a,#0d0a18)', cats: ['freunde'], big: 1 },
      { k: 'malen', t: 'Malen nach Zahlen', s: 'Wähle ein Bild, tippe die Felder mit der passenden Farbe an – bis das ganze Gemälde leuchtet. Über 100 Motive.', art: '<span style="display:grid;grid-template-columns:repeat(3,22px);gap:2px">' + ['#ff7a8a', '#ffd23f', '#7ad7ff', '#fff', '#ff7a8a', '#9bdc6a', '#fff', '#fff', '#ffd23f'].map((c, i) => `<i style="height:22px;border-radius:4px;background:${c};font:800 11px system-ui;color:#777;display:grid;place-items:center">${c === '#fff' ? (i % 3) + 1 : ''}</i>`).join('') + '</span>', act: 'data-kr-open="malen"', btn: 'Malen', neu: 1, g: 'linear-gradient(135deg,#ff8a6a,#7a4dff)' },
      { k: 'pixel', t: 'Pixel Art', s: 'Pixel für Pixel nach Zahlen ausmalen: Tiere, Essen, Figuren und Landschaften – mit dem Finger einfach drüberwischen.', art: '<span style="display:grid;grid-template-columns:repeat(5,12px);gap:1px">' + '0110011111111110111000100'.split('').map((v, i) => `<i style="height:12px;background:${v === '1' ? ['#ff4d6d', '#ff8fa3'][i % 2] : 'rgba(255,255,255,.15)'}"></i>`).join('') + '</span>', act: 'data-kr-open="pixel"', btn: 'Ausmalen', neu: 1, g: 'linear-gradient(135deg,#3ac2ff,#7a4dff)' },
      { k: 'puzzle', t: 'Puzzle', s: 'Echte Puzzleteile zum Ziehen: 12 bis 108 Teile, wunderschöne Landschaften und unendlich viele Zufallsbilder.', art: '<span style="font-size:52px;filter:drop-shadow(0 0 14px rgba(255,210,63,.6))">🧩</span>', act: 'data-kr-open="puzzle"', btn: 'Puzzeln', neu: 1, g: 'linear-gradient(135deg,#2fb38a,#1f4a8a)' },
      { k: 'dungeon', t: 'Dungeon', s: 'Pixel-Dungeon-Crawler mit Helden, Artefakten und Bossen – auch im Koop. Testversion v0.1.', art: '<span class="dg-art"></span>', act: 'data-dungeon="1"', btn: 'Spielen', pill: 'v0.1 Test', g: 'linear-gradient(135deg,#2a1a3a,#0d0814)', cats: ['solo'] },
      { k: 'insel', t: 'Inselreich', s: 'Offene Pixelwelt für alle: Inseln erkunden, bauen, segeln und gemeinsam spielen.', art: '<span class="is-art"></span>', act: 'data-insel="1"', btn: 'Spielen', pill: 'Welt', g: 'linear-gradient(135deg,#0f5a7a,#082a3a)', cats: ['solo'] },
      { k: 'welt', t: 'Würfelwelt', s: 'Unendliche Würfelwelt – abbauen, bauen, entdecken. Kreativ- oder Überlebensmodus.', art: '<span class="ww-art"></span>', act: 'data-welt="1"', btn: 'Spielen', pill: 'Welt', g: 'linear-gradient(135deg,#3a6a2a,#1a2e12)', cats: ['solo'] },
      { k: 'casino', t: 'Casino Aurum', s: 'Blackjack, Roulette, Poker, Pferderennen, Automat und Glücksrad – nur mit Spieljetons.', art: '<span class="cz-art"></span>', act: 'data-casino="1"', btn: 'Spielen', pill: 'Spielgeld', g: 'linear-gradient(135deg,#5a0f1f,#1f0610)', cats: ['solo', 'freunde'] },
      ...['uno', 'schach', 'vier', 'maedn', 'kniffel', 'siedler'].map(k => ({ ...room(k), g: 'linear-gradient(135deg,#2e2742,#1e1a2c)', cats: ['freunde'] })),
      ...['party', 'maler', 'slf', 'spion'].map(k => ({ ...room(k), g: 'linear-gradient(135deg,#3a2342,#1e1a2c)', cats: ['party', 'freunde'] })),
    ];
    return L.filter(x => x && x.t && CAT_OF[x.k] && (!x.test || isTestUser())).map(x => ({ ...x, c: CAT_OF[x.k] }));
  }
  let cat = 'alle', term = '', FAV = [];
  try { FAV = JSON.parse(localStorage.getItem('fsg.favs') || '[]'); if (!Array.isArray(FAV)) FAV = []; } catch { FAV = []; }
  try { cat = localStorage.getItem('fsg.hubcat2') || 'alle'; } catch {}
  if (!CATS.some(c => c[0] === cat)) cat = 'alle';
  function tileHTML(x, i) {
    const pills = `<span class="pill t-${x.c}">${TAG[x.c]}</span>`;
    const fv = FAV.includes(x.k);
    return `<div class="hx-t ${x.big && cat !== 'alle' ? 'big' : ''} ${fv ? 'isfav' : ''}" data-hxt="${x.k}" style="--g:${x.g};animation-delay:${Math.min(i, 14) * 0.035}s"><div class="art">${x.art}<button class="hx-fav ${fv ? 'on' : ''}" data-hxfav="${x.k}" title="${fv ? 'Aus den Favoriten nehmen' : 'Als Favorit oben anheften'}" aria-label="Favorit">${fv ? '★' : '☆'}</button></div>
      <div class="bd"><b>${esc2(x.t)} ${pills}</b><span class="sub">${esc2(x.s)}</span><button class="btn small go" ${x.act}>${esc2(x.btn)}</button>${x.k === 'schach' && window.SchachUI ? SchachUI.tileBtn() : ''}</div></div>`;
  }
  function renderTiles() {
    const el = q('#tiles'); if (!el) return; el.classList.add('hx');
    let L = catalog();
    const t = term.trim().toLowerCase();
    if (t) L = L.filter(x => (x.t + ' ' + x.s + ' ' + TAG[x.c]).toLowerCase().includes(t));
    else if (cat !== 'alle') L = L.filter(x => x.c === cat);
    let html;
    const favs = FAV.map(k => L.find(x => x.k === k)).filter(Boolean); // Favoriten in der Reihenfolge, in der sie angeheftet wurden
    if (!t && cat === 'alle') {
      let i = 0; const rest = L.filter(x => !FAV.includes(x.k));
      html = (favs.length ? '<h3 class="hx-sec fav">⭐ Favoriten</h3>' + favs.map(x => tileHTML(x, i++)).join('') : '<p class="hx-favhint">Tipp: Mit ☆ an einem Spiel heftest du es als Favorit ganz oben an.</p>')
        + CATS.slice(1).map(([c, n]) => { const g = rest.filter(x => x.c === c); return g.length ? `<h3 class="hx-sec" data-hxc="${c}">${n}</h3>` + g.map(x => tileHTML(x, i++)).join('') : ''; }).join('');
    } else html = [...favs, ...L.filter(x => !FAV.includes(x.k))].map(tileHTML).join('');
    el.innerHTML = L.length ? html : '<div class="empty hx-empty">Nichts gefunden. Probier ein anderes Wort.</div>';
    document.querySelectorAll('.hx-cats button').forEach(b => b.classList.toggle('on', !t && b.dataset.hxc === cat));
  }
  // Ganze Kachel anklickbar (nicht nur der Knopf)
  document.addEventListener('click', e => {
    const t = e.target.closest('.hx-t'); if (!t || e.target.closest('button')) return;
    const b = t.querySelector('button.go'); if (b) b.click();
  });
  // Kreativ-Ecke (Malen nach Zahlen, Pixel Art, Puzzle) erst beim ersten Öffnen laden
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-kr-open]'); if (!b) return;
    const m = b.dataset.krOpen; if (window.Kreativ) { Kreativ.open(m); return; }
    const t0 = b.textContent; b.disabled = true; b.textContent = 'Lädt …';
    const load = src => new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
    load('kreativ_bilder.js?v=2').then(() => load('kreativ.js?v=3')).then(() => { b.disabled = false; b.textContent = t0; window.Kreativ && Kreativ.open(m); }).catch(() => { b.disabled = false; b.textContent = t0; if (window.toast) toast('Konnte nicht geladen werden.'); });
  }, true);
  // Turmwacht erst beim ersten Öffnen laden
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-tw-open]'); if (!b || window.Turmwacht) return;
    e.stopImmediatePropagation(); b.disabled = true; b.textContent = 'Lädt …';
    const sc = document.createElement('script'); sc.src = 'turmwacht.js?v=3'; sc.onload = () => { b.disabled = false; b.textContent = 'Spielen'; window.Turmwacht && Turmwacht.open(); }; sc.onerror = () => { b.disabled = false; b.textContent = 'Spielen'; toast('Turmwacht konnte nicht geladen werden.'); }; document.body.appendChild(sc);
  }, true);

  // Dart erst beim ersten Öffnen laden (Spieler-Idee v109)
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-dt-open]'); if (!b || window.Dart) return;
    e.stopImmediatePropagation(); b.disabled = true; b.textContent = 'Lädt …';
    const sc = document.createElement('script'); sc.src = 'dart.js?v=2'; sc.onload = () => { b.disabled = false; b.textContent = 'Werfen'; window.Dart && Dart.open(); }; sc.onerror = () => { b.disabled = false; b.textContent = 'Werfen'; toast('Dart konnte nicht geladen werden.'); }; document.body.appendChild(sc);
  }, true);

  // Online-Dart (Spieler-Idee v113): dart.js auch laden, wenn man in eine Dart-Runde kommt
  const dartLobby = () => { needDart(); return ''; };
  function needDart() {
    if (window.Dart || needDart.busy) return; needDart.busy = true;
    const sc = document.createElement('script'); sc.src = 'dart.js?v=2'; sc.onload = () => { needDart.busy = false; if (typeof room !== 'undefined' && room && room.game === 'dart') renderRoom(); }; sc.onerror = () => { needDart.busy = false; sc.remove(); toast('Dart konnte nicht geladen werden.'); }; document.body.appendChild(sc);
  }
  window.LobbyExtra = Object.assign({ dart: dartLobby }, window.LobbyExtra || {});
  if (window.Spiele2) Spiele2.dart = (st, v) => { if (window.Dart) Dart.render(st, v); else { setMode(st, 'dartladen'); st.innerHTML = '<p class="status">Dart wird geladen …</p>'; needDart(); } };
  window.HubLook = () => (LV && LV.eq) || {};
  window.HubShop = tab => { if (!LV || !LV.shop) return false; shopTab = tab; shop(); return true; };

  // Galgenmännchen erst beim ersten Öffnen laden (Spieler-Idee v110)
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-gg-open]'); if (!b || window.Galgen) return;
    e.stopImmediatePropagation(); b.disabled = true; b.textContent = 'Lädt …';
    const sc = document.createElement('script'); sc.src = 'galgen.js?v=1'; sc.onload = () => { b.disabled = false; b.textContent = 'Raten'; window.Galgen && Galgen.open(); }; sc.onerror = () => { b.disabled = false; b.textContent = 'Raten'; toast('Galgenmännchen konnte nicht geladen werden.'); }; document.body.appendChild(sc);
  }, true);

  // Nordfeste erst beim ersten Öffnen laden
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-nf-open]'); if (!b || window.Nordfeste) return;
    e.stopImmediatePropagation(); b.disabled = true; b.textContent = 'Lädt …';
    const sc = document.createElement('script'); sc.src = 'nordfeste.js?v=9'; sc.onload = () => { b.disabled = false; b.textContent = 'Spielen'; window.Nordfeste && Nordfeste.open(); }; sc.onerror = () => { b.disabled = false; b.textContent = 'Spielen'; toast('Nordfeste konnte nicht geladen werden.'); }; document.body.appendChild(sc);
  }, true);

  /* ---------- Kopf, Kategorien, Level-Karte ---------- */
  function build() {
    const brand = q('#hub .brand'); if (brand && !q('.hx-hero')) {
      brand.outerHTML = `<header class="hx-hero"><h1>Game·Hub</h1><p>Über 25 Spiele für dich und deine Freunde – jeder auf seinem eigenen Gerät. Starte eine Runde, löse die Tagesrätsel oder steig in offene Runden ein.</p>
        <div class="hx-stats"><span class="live" id="hubOnline">${window.__fsgOnline ? `<b>${window.__fsgOnline}</b> online` : 'Live'}</span><span data-hxrooms style="cursor:pointer">0 offene Runden</span><span>🧩 Neue Rätsel jeden Tag</span></div><button class="hx-idea" data-vz-open="1" title="Ideen & Vorschläge" aria-label="Ideen und Vorschläge"><span>💡</span></button></header><div data-hxlv></div>`;
    }
    const sec = q('#tiles') && q('#tiles').closest('section');
    if (sec && !q('.hx-bar')) {
      const h2 = sec.querySelector('h2'); if (h2) h2.remove();
      const bar = document.createElement('div'); bar.className = 'hx-bar';
      bar.innerHTML = `<div class="hx-cats">${CATS.map(([k, n]) => `<button data-hxc="${k}">${n}</button>`).join('')}</div><input class="hx-search" type="search" placeholder="🔍 Spiel suchen …" autocomplete="off">`;
      sec.insertBefore(bar, q('#tiles'));
      const sp = document.createElement('div'); sp.id = 'hxSpot'; sec.insertBefore(sp, bar); gsLoad();
      bar.addEventListener('click', e => { const b = e.target.closest('[data-hxc]'); if (!b) return; cat = b.dataset.hxc; term = ''; bar.querySelector('input').value = ''; try { localStorage.setItem('fsg.hubcat2', cat); } catch {} renderTiles(); });
      bar.querySelector('input').addEventListener('input', e => { term = e.target.value; renderTiles(); });
      bar.querySelector('input').addEventListener('keydown', e => e.stopPropagation());
    }
    // Übersichtlicher: Wer angemeldet ist, braucht das Namensfeld nicht ganz oben
    const pan = q('#hub > .panel'), rs = q('#rooms') && q('#rooms').closest('section');
    if (pan && rs && konto2() && !pan.dataset.moved) { pan.dataset.moved = 1; rs.after(pan); }
    // Offene Runden direkt unter die Level-Karte, wenn welche da sind
    renderTiles(); lvLoad();
  }
  // ---------- Entdecken & Top 3 (Spielstatistik vom Server) ----------
  let GS = null;
  const BIG = ['duell', 'ritter', 'nordfeste', 'turmwacht', 'insel', 'welt', 'tycoon', 'siedler', 'minigolf', 'lichtrad', 'arena', 'schach', 'agenten', 'dungeon', 'quiz'];
  async function gsLoad() { try { const r = await fetch('/api/hub_games', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); if (r.ok) { GS = await r.json(); renderSpot(); } } catch {} }
  setInterval(gsLoad, 10 * 60e3);
  function seeded(arr, seed) { let h = 0; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function renderSpot() {
    const el = q('#hxSpot'); if (!el || !GS) return;
    const L = catalog(), by = k => L.find(x => x.k === k), d7 = GS.d7 || {}, d3 = GS.d3 || {};
    // Entdecken: große Spiele, die in der letzten Woche wenig gespielt wurden – jeden Tag eine andere Auswahl
    const cand = BIG.filter(by).sort((a, b) => (d7[a] || 0) - (d7[b] || 0)).slice(0, 6);
    const picks = seeded(cand, GS.day || '').slice(0, 2).map(by);
    const top = Object.entries(d3).filter(([k, n]) => k !== 'casino' && by(k) && n > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const dc = x => `<div class="hx-dc" style="--g:${x.g}" data-hxdc="${x.k}"><div class="ar">${x.art}</div><div class="tx"><span class="tag">💎 Geheimtipp</span><b>${esc2(x.t)}</b><span class="sub">${esc2(x.s)}</span><button class="btn small go" ${x.act} data-gp="${x.k}">${esc2(x.btn)}</button></div></div>`;
    el.className = 'hx-spot';
    el.innerHTML = `<div><h3>✨ Heute entdecken <small>wechselt jeden Tag</small></h3><div class="hx-disc">${picks.map(dc).join('')}</div></div>
      ${top.length >= 3 ? `<div><h3>🔥 Top 3 <small>letzte 3 Tage</small></h3><div class="hx-top">${top.map(([k, n], i) => `<div class="hx-tr p${i + 1}" data-hxtop="${k}"><span class="md">${['🥇', '🥈', '🥉'][i]}</span><b>${esc2(by(k).t)}</b><span class="n">👥 ${n} Spieler</span></div>`).join('')}</div></div>` : ''}`;
  }
  // Klick auf Entdecken-Karte / Top-3-Zeile startet das Spiel wie die Kachel
  document.addEventListener('click', e => {
    const d = e.target.closest('.hx-dc'); if (d && !e.target.closest('button')) { const b = d.querySelector('button.go'); if (b) b.click(); return; }
    const t = e.target.closest('[data-hxtop]'); if (t) { const b = document.querySelector(`.hx-t[data-hxt="${t.dataset.hxtop}"] button.go`); if (b) b.click(); }
  });
  // Spielstarts zählen (ein Gerät pro Spiel und Tag) – für Entdecken und Top 3
  document.addEventListener('click', e => {
    let k = null; const b = e.target.closest('.hx-t button.go, .hx-dc button.go');
    if (b) k = (b.closest('[data-hxt]') || {}).dataset ? b.closest('[data-hxt]') && b.closest('[data-hxt]').dataset.hxt : null;
    if (b && !k) k = b.dataset.gp;
    const j = e.target.closest('[data-join]'); if (j && typeof rooms !== 'undefined') { const r = rooms.find(x => x.id === j.dataset.join); if (r) k = r.game; }
    if (k && typeof send === 'function') send({ t: 'gplay', k });
  }, true);
  let LV = null;
  async function lvLoad() {
    const box = q('[data-hxlv]'); if (!box) return;
    if (!konto2()) { box.innerHTML = `<div class="hx-lv" data-hxacct><div class="hx-ring" style="--p:0"><b>?</b></div><div><b>Hub-Level & Wochen-Aufgaben</b><br><small>Melde dich mit deinem Konto an: Jedes Spiel gibt Erfahrung, Level schalten Namensfarben frei.</small></div><span>›</span></div>`; return; }
    const r = await call('hub_state'); if (r.error) return; LV = r; lvCard(); favMerge(r.favs);
    if (r.news && r.news.lv) levelUp(r.news.lv);
  }
  function lvCard() {
    const box = q('[data-hxlv]'); if (!box || !LV) return;
    const p = Math.round((LV.into / LV.need) * 100);
    box.innerHTML = `<div class="hx-lv" data-hxquests><div class="hx-ring" style="--p:${p}"><b>${LV.lv}</b></div>
      <div><b>Level ${LV.lv} · ${esc2(LV.ttl || LV.title)}</b><div class="bar"><i style="width:${p}%"></i></div><small>${LV.into} / ${LV.need} EP bis Level ${LV.lv + 1}</small><br><span class="hx-tl" data-hxshop title="Taler-Laden öffnen">💰 ${LV.tl || 0} Taler · Laden ›</span></div>
      <div style="text-align:right"><small>Wochen-Aufgaben</small><div class="hx-q">${LV.quests.map(x => `<i class="${x.done ? 'd' : ''}"></i>`).join('')}</div>${LV.daily ? `<div class="hx-q day" title="Tages-Aufgaben"><small style="font-size:9px;line-height:8px">☀️</small>${LV.daily.map(x => `<i class="${x.done ? 'd' : ''}"></i>`).join('')}</div>` : ''}</div></div>`;
  }
  function panel() {
    if (!LV) return;
    const d = Math.floor(LV.weekLeft / 864e5), hh = Math.floor((LV.weekLeft % 864e5) / 36e5);
    const P = document.createElement('div'); P.className = 'hx-panel';
    const qHTML = x => `<div class="hx-quest ${x.done ? 'd' : ''}"><b>${x.done ? '✅ ' : ''}${esc2(x.t)}</b><span class="note">+${x.xp} EP</span><div class="bar"><i style="width:${Math.round((x.p / x.n) * 100)}%"></i></div><small class="note">${x.p} / ${x.n}</small></div>`;
    // Spieler-Idee v93: Tages-Aufgaben mit Countdown bis Mitternacht
    const dEnd = Date.now() + (LV.dayLeft || 0), cd = () => { const s = Math.max(0, Math.floor((dEnd - Date.now()) / 1000)); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
    P.innerHTML = `<div class="hx-sheet"><div class="row" style="justify-content:space-between;align-items:center"><h2>${LV.daily ? '☀️ Tages-Aufgaben' : '📜 Wochen-Aufgaben'}</h2><button class="btn ghost small" data-hxx>✕</button></div>
      ${LV.daily ? `<p class="note">Neue Tages-Aufgaben in <b data-hxcd>${cd()}</b> · Für alle gleich, um Mitternacht gibt es neue.</p>${LV.daily.map(qHTML).join('')}<h2>📜 Wochen-Aufgaben</h2>` : ''}
      <p class="note">Neue Aufgaben in ${d} T ${hh} Std. · Jede erledigte Aufgabe gibt Bonus-EP.</p>
      ${LV.quests.map(qHTML).join('')}
      <h2>💰 Hub-Taler: ${LV.tl || 0}</h2><p class="note">Jede erledigte Aufgabe bringt auch Taler (Tages-Aufgabe +${LV.tlr ? LV.tlr.daily : 10}, alle drei +${LV.tlr ? LV.tlr.dailyAll : 20} extra, Wochen-Aufgabe +${LV.tlr ? LV.tlr.weekly : 30}).</p><button class="btn small" data-hxshop style="align-self:flex-start">🛒 Zum Taler-Laden</button>
      <h2>🎨 Namensfarbe</h2><p class="note">Wird in Runden und Lobbys neben deinem Level angezeigt.</p>
      <div class="hx-cols">${LV.colors.map(c => `<button data-hxcol="${c.id}" class="${LV.nc === c.id ? 'on' : ''}" ${LV.lv < c.lv ? 'disabled' : ''}><span class="hbn ${['gold', 'fire', 'rainbow', 'galaxy'].includes(c.css) ? 'nc-' + c.css : ''}" style="${c.css && !['gold', 'fire', 'rainbow', 'galaxy'].includes(c.css) ? 'color:' + c.css : ''}">${esc2(c.n)}</span>${LV.lv < c.lv ? ` · Lv ${c.lv}` : ''}</button>`).join('')}</div>
      <h2>🏅 Titel</h2><p class="note">${LV.titles.map(([l, n]) => `<span style="${LV.lv >= l ? 'color:var(--accent);font-weight:800' : ''}">Lv ${l} ${esc2(n)}</span>`).join(' · ')}</p>
      <p class="note">EP gibt es für jede Runde im Hub (Sieg = mehr), gelöste Tagesrätsel, Wörtle und Turmwacht.</p></div>`;
    document.body.appendChild(P);
    const tick = setInterval(() => { const el = P.querySelector('[data-hxcd]'); if (!P.isConnected) { clearInterval(tick); return; } if (el) el.textContent = cd(); if (dEnd <= Date.now()) { clearInterval(tick); P.remove(); lvLoad(); } }, 1000);
    P.addEventListener('click', async e => {
      if (e.target === P || e.target.closest('[data-hxx]')) { P.remove(); return; }
      const c = e.target.closest('[data-hxcol]'); if (c && !c.disabled) { const r = await call('hub_color', { c: c.dataset.hxcol }); if (r.error) { toast(r.error); return; } LV = r; P.remove(); lvCard(); panel(); toast('Namensfarbe gespeichert – sie erscheint ab deiner nächsten Runde.'); }
    });
  }
  document.addEventListener('click', e => {
    const sh = e.target.closest('.hx-sec[data-hxc]'); if (sh) { const b = q(`.hx-cats [data-hxc="${sh.dataset.hxc}"]`); if (b) b.click(); }
    if (e.target.closest('[data-hxshop]')) { const op = e.target.closest('.hx-panel'); if (op) op.remove(); shop(); return; }
    if (e.target.closest('[data-hxquests]')) panel();
    if (e.target.closest('[data-hxrooms]')) { const r = q('#rooms'); if (r) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    if (e.target.closest('[data-hxacct]')) { const b = q('[data-acct="open"]'); if (b) { b.click(); b.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }
  });
  // Spieler-Ideen v78, v96, v97: Taler-Laden (Profilbilder, Titel, Minigolf) und Tausch in Casino-Jetons / Kristallduell-Funken
  let shopTab = 'av';
  function shop() {
    if (!LV || !LV.shop) return;
    const P = document.createElement('div'); P.className = 'hx-panel'; document.body.appendChild(P);
    const T = LV.tlr || {}, render = () => {
      const S = LV.shop, own = new Set(LV.own || []), eq = LV.eq || {}, cat = S[shopTab] ? shopTab : 'av';
      const item = x => { const has = own.has(cat + ':' + x.id), on = has && eq[cat] === x.id;
        return `<div class="hx-it ${on ? 'on' : ''}">${x.e ? `<span class="e">${x.e}</span>` : `<span class="e">🏅</span>`}<b>${esc2(x.n)}</b>
          ${has ? `<button class="own" data-hxeq="${x.id}">${on ? '✓ Angelegt' : 'Anlegen'}</button>` : `<button data-hxbuy="${x.id}" ${LV.tl < x.p ? 'disabled' : ''}>${x.p} 💰 kaufen</button>`}</div>`; };
      P.innerHTML = `<div class="hx-sheet"><div class="row" style="justify-content:space-between;align-items:center"><h2>🛒 Taler-Laden</h2><button class="btn ghost small" data-hxx>✕</button></div>
        <div class="hx-quest"><b style="font-size:20px">💰 ${LV.tl} Taler</b><span class="note">insgesamt ${LV.tls || 0}</span>
          <small class="note" style="grid-column:1/-1">So gibt es Taler: +${T.round} pro Runde im Hub (Sieg +${T.win}, höchstens ${T.roundCap} am Tag – heute ${LV.dtl || 0}), +${T.daily} pro Tages-Aufgabe, +${T.dailyAll} wenn alle drei erledigt sind, +${T.weekly} pro Wochen-Aufgabe und +${T.level} pro Level-Aufstieg.</small></div>
        <h2>🔁 Tauschen</h2><div class="hx-tx">${Object.entries(LV.tausch || {}).map(([k, x]) => `<div><b>${x.e} ${esc2(x.t)}</b><span class="note">für ${x.p} Taler · heute noch ${Math.max(0, x.left)}×</span><button data-hxtx="${k}" ${x.left <= 0 || LV.tl < x.p ? 'disabled' : ''}>Tauschen</button></div>`).join('')}</div>
        <div class="hx-tabs">${Object.entries(S).map(([k, c]) => `<button data-hxtab="${k}" class="${k === cat ? 'on' : ''}">${esc2(c.n)}</button>`).join('')}</div>
        <p class="note">${esc2(S[cat].t)}${eq[cat] ? ` <button class="btn ghost small" data-hxeq="">Ablegen</button>` : ''}</p>
        <div class="hx-shop">${S[cat].items.map(item).join('')}</div></div>`;
    };
    render();
    const upd = (r, msg) => { if (r.error) { toast(r.error === 'login' ? 'Bitte melde dich an.' : r.error === 'net' ? 'Keine Verbindung.' : r.error); return; } LV = r; render(); lvCard(); if (msg) toast(msg); };
    P.addEventListener('click', async e => {
      if (e.target === P || e.target.closest('[data-hxx]')) { P.remove(); return; }
      const tb = e.target.closest('[data-hxtab]'); if (tb) { shopTab = tb.dataset.hxtab; render(); return; }
      const b = e.target.closest('[data-hxbuy]'); if (b && !b.disabled) { b.disabled = true; upd(await call('hub_buy', { cat: shopTab, id: b.dataset.hxbuy }), 'Gekauft und angelegt! 🎉'); return; }
      const q2 = e.target.closest('[data-hxeq]'); if (q2) { const id = q2.dataset.hxeq, cur = (LV.eq || {})[shopTab]; upd(await call('hub_equip', { cat: shopTab, id: id === cur ? '' : id }), id && id !== cur ? 'Angelegt – sichtbar ab deiner nächsten Runde.' : 'Abgelegt.'); return; }
      const tx = e.target.closest('[data-hxtx]'); if (tx && !tx.disabled) { tx.disabled = true; const r = await call('hub_tausch', { k: tx.dataset.hxtx }); upd(r, r.got ? `Getauscht: ${r.got} gutgeschrieben!` : ''); }
    });
  }
  function levelUp(lv) {
    const o = document.createElement('div'); o.className = 'hx-up';
    o.innerHTML = `<div><div style="font:400 26px var(--display);color:#fff">LEVEL UP!</div><div class="n">${lv}</div><div style="color:#fff;font-weight:800">${LV ? esc2(LV.title) : ''}</div><p class="note" style="color:#ddd">Tippen zum Schließen</p></div>`;
    document.body.appendChild(o); o.addEventListener('click', () => o.remove()); setTimeout(() => o.remove(), 4500);
    if (window.g3confetti) g3confetti(120);
  }
  window.addEventListener('fsg-hubxp', e => {
    const m = e.detail || {}; const t = document.createElement('div'); t.className = 'hx-xp'; t.textContent = `+${m.g} EP${m.win ? ' · Sieg! 🏆' : ''}`;
    document.body.appendChild(t); setTimeout(() => t.remove(), 2700);
    const old = LV && LV.lv, oldTl = LV ? LV.tl || 0 : null; setTimeout(async () => { const r = await call('hub_state'); if (r.error) return; LV = r; lvCard(); if (old && r.lv > old) levelUp(r.lv);
      if (oldTl != null && (r.tl || 0) > oldTl) { const t2 = document.createElement('div'); t2.className = 'hx-xp'; t2.style.bottom = '140px'; t2.textContent = `+${r.tl - oldTl} 💰 Taler`; document.body.appendChild(t2); setTimeout(() => t2.remove(), 2700); } }, 600);
  });
  window.addEventListener('fsg-konto', () => setTimeout(lvLoad, 300));
  // Zahlen im Kopf: offene Runden
  setInterval(() => { const e = q('[data-hxrooms]'); if (e && typeof rooms !== 'undefined') e.textContent = `${rooms.length} offene Runde${rooms.length === 1 ? '' : 'n'}`; }, 1500);
  // Zurück zum Hub (nach Rätseln, Turmwacht …): Level neu laden
  new MutationObserver(() => { const hub = q('#hub'); if (hub && !hub.hidden && konto2() && (!lvLoad.t || Date.now() - lvLoad.t > 15000)) { lvLoad.t = Date.now(); lvLoad(); } }).observe(q('#hub'), { attributes: true, attributeFilter: ['hidden'] });

  /* ---------- Favoriten: bleiben immer ganz oben (im Browser und beim Konto gespeichert) ---------- */
  function favSave() { try { localStorage.setItem('fsg.favs', JSON.stringify(FAV)); } catch {} if (konto2()) call('hub_favs', { favs: FAV }); }
  function favMerge(srv) { // Vom Konto: gilt, sobald dort welche gespeichert sind
    if (!Array.isArray(srv)) { if (FAV.length) call('hub_favs', { favs: FAV }); return; }
    if (srv.join() === FAV.join()) return; FAV = srv.slice(); try { localStorage.setItem('fsg.favs', JSON.stringify(FAV)); } catch {} renderTiles();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-hxfav]'); if (!b) return; e.stopPropagation();
    const k = b.dataset.hxfav, on = !FAV.includes(k);
    FAV = on ? [...FAV, k] : FAV.filter(x => x !== k); favSave();
    if (on) { const r = b.getBoundingClientRect(); for (let i = 0; i < 8; i++) { const sp = document.createElement('i'); sp.className = 'hx-spark'; sp.textContent = '★'; const a = (i / 8) * Math.PI * 2; sp.style.cssText = `left:${r.left + r.width / 2 - 8}px;top:${r.top + r.height / 2 - 10}px;--dx:${Math.cos(a) * 46}px;--dy:${Math.sin(a) * 46}px`; document.body.appendChild(sp); setTimeout(() => sp.remove(), 750); } }
    renderTiles();
    const nb = q(`[data-hxfav="${k}"]`); if (nb) { nb.classList.add('pop'); if (on) nb.closest('.hx-t').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    if (window.toast) toast(on ? '⭐ Als Favorit oben angeheftet' : 'Aus den Favoriten genommen');
  }, true);

  /* ---------- All-Chat: ein Chat für alle im Game Hub ---------- */
  const AC = { list: [], open: false, seen: 0, adm: false, got: false };
  const acTime = ts => new Date(ts).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  function acMsg(m) {
    if (m.del != null) { AC.list = AC.list.filter(x => x.mid !== m.del); AC.seen = Math.min(AC.seen, AC.list.length); acRender(); return; }
    if (!Array.isArray(m.list)) return;
    if (m.full) { AC.list = m.list.slice(); AC.adm = !!m.adm; AC.seen = AC.got ? Math.min(AC.seen, AC.list.length) : AC.list.length; AC.got = true; }
    else { const myName = (konto2() || {}).name; AC.list.push(...m.list); if (AC.open || m.list.every(x => myName && x.n.toLowerCase() === myName.toLowerCase())) AC.seen = AC.list.length; else { const b = q('#achat .ac-btn'); if (b) { b.classList.remove('ping'); void b.offsetWidth; b.classList.add('ping'); } } }
    if (AC.list.length > 60) { AC.seen = Math.max(0, AC.seen - (AC.list.length - 60)); AC.list = AC.list.slice(-60); }
    acRender();
  }
  function acVisible() { const hub = q('#hub'); return !!hub && !hub.hidden && hub.offsetParent !== null && (typeof room === 'undefined' || !room); }
  function acRender() {
    let el = q('#achat');
    if (!el) {
      el = document.createElement('div'); el.id = 'achat'; document.body.appendChild(el);
      el.innerHTML = `<button class="ac-btn" data-ac="toggle" aria-label="All-Chat öffnen"><span class="e">💬</span><span class="l">All-Chat</span><span class="ac-badge" hidden></span></button>
        <div class="ac-panel" hidden><div class="ac-head"><b>🌍 All-Chat <small>· für alle im Hub</small></b><button data-ac="toggle" aria-label="Schließen">✕</button></div><div class="ac-list"></div><div class="ac-foot"></div></div>`;
      el.addEventListener('click', e => {
        if (e.target.closest('[data-ac="toggle"]')) { AC.open = !AC.open; acRender(); if (AC.open) { const i = el.querySelector('input'); if (i && matchMedia('(pointer:fine)').matches) i.focus(); } return; }
        const d = e.target.closest('[data-acdel]'); if (d && AC.adm) { const mute = confirm('Nachricht löschen. Soll der Schreiber zusätzlich 1 Stunde lang nicht schreiben dürfen? (OK = ja, Abbrechen = nur löschen)'); send({ t: 'achat_del', mid: Number(d.dataset.acdel), mute }); return; }
        if (e.target.closest('[data-aclogin]')) { AC.open = false; acRender(); const b = q('[data-acct="open"]'); if (b) { b.click(); b.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }
      });
      el.addEventListener('submit', e => { e.preventDefault(); const i = el.querySelector('input'), t = i.value.trim(); if (!t) return; send({ t: 'achat', m: t.slice(0, 200) }); i.value = ''; });
      el.addEventListener('keydown', e => e.stopPropagation()); el.addEventListener('keyup', e => e.stopPropagation());
    }
    const vis = acVisible(); el.hidden = !vis; if (!vis) return;
    const panel = el.querySelector('.ac-panel'), btn = el.querySelector('.ac-btn'), badge = el.querySelector('.ac-badge');
    panel.hidden = !AC.open; btn.hidden = AC.open;
    if (AC.open) AC.seen = AC.list.length;
    const unread = AC.list.length - AC.seen; badge.hidden = unread <= 0; badge.textContent = unread > 9 ? '9+' : unread;
    if (!AC.open) return;
    const foot = el.querySelector('.ac-foot'), want = konto2() ? 'form' : 'login';
    if (foot.dataset.m !== want) { foot.dataset.m = want; foot.innerHTML = want === 'form' ? '<form class="ac-form"><input maxlength="200" placeholder="Nachricht an alle …" autocomplete="off" enterkeyhint="send"><button>Senden</button></form>' : '<div class="ac-login">Mitlesen kann jeder. Zum Schreiben <a href="#" data-aclogin="1">melde dich mit deinem Konto an</a>.</div>'; }
    const box = el.querySelector('.ac-list'), atEnd = box.scrollTop + box.clientHeight >= box.scrollHeight - 10, myName = ((konto2() || {}).name || '').toLowerCase();
    const html = AC.list.map(x => `<div class="ac-m ${x.n.toLowerCase() === myName ? 'me' : ''}" data-mid="${x.mid}"><div class="h">${hbHTML(x.n, x.hb, x.adm)}${x.w && x.w !== 'Game Hub' ? `<span class="wh">${esc2(x.w)}</span>` : ''}<time>${acTime(x.ts)}</time>${AC.adm ? `<button class="del" data-acdel="${x.mid}" title="Löschen">🗑</button>` : ''}</div><div class="t">${esc2(x.m)}</div></div>`).join('') || '<p class="ac-empty">Noch ist es still hier.<br>Sag allen Hallo! 👋</p>';
    if (box.dataset.h !== html) { box.innerHTML = html; box.dataset.h = html; if (atEnd || !box.dataset.s) { box.scrollTop = box.scrollHeight; box.dataset.s = 1; } }
  }
  setInterval(() => { const el = q('#achat'), vis = acVisible(); if (!el || el.hidden === vis) acRender(); }, 600);
  window.addEventListener('fsg-konto', () => setTimeout(() => { send({ t: 'achat_get' }); acRender(); }, 400));
  // Spieler-Idee v101: eigenes Profil – Übersicht, Namen ändern (Konto, Spielstände und Freunde bleiben), Passwort ändern
  const dDE = t => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  function setKontoName(neu) { // neuen Namen überall im Browser eintragen (Hub, Ritterlauf, Inselreich)
    for (const k of ['fsg.konto', 'fsg.ritter.konto', 'insel.konto']) { try { const a = JSON.parse(localStorage.getItem(k) || 'null'); if (a && a.name && a.token) { a.name = neu; localStorage.setItem(k, JSON.stringify(a)); } } catch {} }
  }
  async function profil() {
    const k = konto2(); if (!k) { const b = q('[data-acct="open"]'); if (b) b.click(); return; }
    const old = q('.hx-panel.hx-prof'); if (old) old.remove();
    const P = document.createElement('div'); P.className = 'hx-panel hx-prof'; P.innerHTML = '<div class="hx-sheet"><p class="note">Profil wird geladen …</p></div>'; document.body.appendChild(P);
    const [me, lv] = await Promise.all([call('me_info'), LV ? Promise.resolve(LV) : call('hub_state')]);
    if (!P.isConnected) return;
    if (me.error) { P.querySelector('.hx-sheet').innerHTML = `<p class="note">${esc2(me.error === 'login' ? 'Bitte melde dich an.' : me.error)}</p><button class="btn ghost small" data-hxx>Schließen</button>`; }
    else {
      const L = lv && !lv.error ? lv : null, p = L ? Math.round((L.into / L.need) * 100) : 0;
      const avIt = L && L.eq && L.eq.av && L.shop && L.shop.av ? (L.shop.av.items || []).find(x => x.id === L.eq.av && (L.own || []).includes('av:' + x.id)) : null, av = avIt ? avIt.e : '👤';
      P.querySelector('.hx-sheet').innerHTML = `<div class="row" style="justify-content:space-between;align-items:center"><h2>👤 Mein Profil</h2><button class="btn ghost small" data-hxx>✕</button></div>
        <div class="hx-pf-top"><span class="hx-pf-av">${esc2(av)}</span><div><b class="hx-pf-n">${typeof hbHTML === 'function' ? hbHTML(me.name, null, me.admin) : esc2(me.name)}</b>
          <small class="note">${L ? `Level ${L.lv} · ${esc2(L.ttl || L.title || '')}` : ''}</small></div></div>
        ${L ? `<div class="bar"><i style="width:${p}%"></i></div><small class="note">${L.into} / ${L.need} EP bis Level ${L.lv + 1}</small>` : ''}
        <div class="hx-pf-grid">
          <div><b>${me.created ? dDE(me.created) : '–'}</b><small>Konto seit</small></div>
          <div><b>${me.friends}</b><small>Freunde</small></div>
          <div><b>${me.guild ? esc2(me.guild) : '–'}</b><small>Gilde</small></div>
          <div><b>💰 ${L ? L.tl || 0 : '–'}</b><small>Hub-Taler</small></div>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn small ghost" data-hxquests>📜 Aufgaben & Namensfarbe</button><button class="btn small ghost" data-hxshop>🛒 Taler-Laden</button></div>
        <h2>✏️ Namen ändern</h2>
        ${me.admin ? '<p class="note">Admin-Konten behalten ihren Namen.</p>' : `<p class="note">Dein Konto bleibt dasselbe: Spielstände, Freunde, Gilde, Level und Taler bleiben erhalten – nur der angezeigte Name ändert sich. Anmelden kannst du dich danach mit dem neuen und mit deinen alten Namen; niemand anderes kann sie belegen. Neuer Name höchstens alle ${me.days} Tage (Groß-/Kleinschreibung jederzeit).</p>
        <form class="hx-pf-form" data-pfname><input name="n" maxlength="20" placeholder="Neuer Name" value="${esc2(me.name)}" autocomplete="off"><button class="btn small" type="submit" ${me.next ? 'data-wait="1"' : ''}>Speichern</button></form>
        ${me.next ? `<small class="note">Nächste Namensänderung ab ${dDE(me.next)} möglich.</small>` : ''}
        ${me.logins.length ? `<small class="note">Anmelden geht auch mit: ${me.logins.map(esc2).join(', ')}</small>` : ''}`}
        <h2>🔑 Passwort ändern</h2>
        <form class="hx-pf-form" data-pfpw><input name="p" type="password" maxlength="60" placeholder="Neues Passwort (mind. 4 Zeichen)" autocomplete="new-password"><input name="p2" type="password" maxlength="60" placeholder="Wiederholen" autocomplete="new-password"><button class="btn small" type="submit">Ändern</button></form>
        <small class="note">Danach sind deine anderen Geräte abgemeldet.</small>`;
    }
    P.addEventListener('click', e => { if (e.target === P || e.target.closest('[data-hxx]')) P.remove(); else if (e.target.closest('[data-hxquests],[data-hxshop]')) P.remove(); });
    const fN = P.querySelector('[data-pfname]'); if (fN) fN.onsubmit = async e => { e.preventDefault(); const neu = fN.n.value.trim().replace(/\s+/g, ' '); if (!neu || neu === me.name) return;
      if (!confirm(`Deinen Namen wirklich in „${neu}“ ändern?` + (neu.toLowerCase() === me.name.toLowerCase() ? '' : ` Danach geht das erst wieder in ${me.days} Tagen.`))) return;
      fN.querySelector('button').disabled = true; const r = await call('rename', { neu }); fN.querySelector('button').disabled = false;
      if (r.error) { toast(r.error); return; }
      setKontoName(r.name); window.dispatchEvent(new Event('fsg-konto'));
      const k2 = konto2(); if (k2 && typeof send === 'function') send({ t: 'konto', name: k2.name, token: k2.token });
      const nk = q('#nick'); if (nk && nk.value.trim().toLowerCase() === String(r.old).toLowerCase()) { nk.value = r.name.slice(0, 16); nk.dispatchEvent(new Event('change')); }
      toast(`✅ Du heißt jetzt ${r.name}`); P.remove(); profil(); };
    const fP = P.querySelector('[data-pfpw]'); if (fP) fP.onsubmit = async e => { e.preventDefault(); const a = fP.p.value, b = fP.p2.value;
      if (a.length < 4) { toast('Das Passwort braucht mindestens 4 Zeichen.'); return; } if (a !== b) { toast('Die beiden Passwörter sind nicht gleich.'); return; }
      fP.querySelector('button').disabled = true; const r = await call('password', { pass: a }); fP.querySelector('button').disabled = false;
      if (r.error || !r.token) { toast(r.error || 'Das hat nicht geklappt.'); return; }
      for (const key of ['fsg.konto', 'fsg.ritter.konto', 'insel.konto']) { try { const o = JSON.parse(localStorage.getItem(key) || 'null'); if (o && o.name && o.token) { o.token = r.token; localStorage.setItem(key, JSON.stringify(o)); } } catch {} }
      window.dispatchEvent(new Event('fsg-konto')); const k2 = konto2(); if (k2 && typeof send === 'function') send({ t: 'konto', name: k2.name, token: k2.token });
      fP.reset(); toast('🔑 Passwort geändert. Andere Geräte sind jetzt abgemeldet.'); };
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-hxprof]')) profil(); });
  window.HubUI = { renderTiles, refresh: lvLoad, chat: acMsg, games: () => catalog().map(x => x.t), profil };
  build();
})();
