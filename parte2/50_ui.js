// parte2/ui.js — interface minimalista da Parte 2: mira e dica de interacao, legendas, pensamentos,
// cartoes de dia/horario, documentos, inventario, celular de 2009, escolhas de dialogo, binoculo e telas pretas.
(function (P) {
  const U = P.ui = {};
  const $ = id => document.getElementById(id);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  U.el = el;
  const CSS = `
  @font-face{font-family:'Pixelify P2';font-weight:400;font-display:block;src:url(data:font/woff2;base64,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) format('woff2')}
  @font-face{font-family:'Pixelify P2';font-weight:700;font-display:block;src:url(data:font/woff2;base64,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) format('woff2')}
  /* conversa (radio, telefone, cara a cara): letra pixelada branca com tarja preta, respostas em amarelo; fonte Pixelify Sans (licenca OFL) */
  #p2 .conversa{position:absolute;left:50%;bottom:9%;transform:translateX(-50%);width:min(700px,64vw);font-family:'Pixelify P2',monospace;opacity:0;transition:opacity .2s;pointer-events:none}
  #p2 .conversa.on{opacity:1}
  #p2.toqueOn .conversa{left:calc(50% - 100px);width:min(640px,calc(100vw - 420px));bottom:7%}
  #p2 .conversa .quem{display:inline-block;font:400 clamp(11px,1.25vw,15px)/1 'Pixelify P2',monospace;letter-spacing:.14em;text-transform:uppercase;color:#121009;background:#e8c64a;padding:4px 8px 3px;margin-bottom:7px}
  #p2 .conversa .quem.eu{background:#d8d2c2}
  #p2 .conversa .quem.radio{background:#8fd0a8}
  #p2 .conversa .fala{font:700 clamp(17px,2.55vw,31px)/1.52 'Pixelify P2',monospace;color:#fbf8f0;letter-spacing:.035em;min-height:1.5em}
  #p2 .conversa .fala span{background:rgba(4,4,4,.93);padding:.04em .3em .08em;-webkit-box-decoration-break:clone;box-decoration-break:clone;text-shadow:2px 2px 0 rgba(0,0,0,.6)}
  #p2 .conversa .fala i{font-style:normal;opacity:0}
  #p2 .conversa .opcoes{margin-top:12px;display:flex;flex-direction:column;gap:4px;pointer-events:auto}
  #p2 .conversa .opcoes button{all:unset;cursor:pointer;display:flex;align-items:baseline;gap:.75em;font:400 clamp(14px,1.75vw,22px)/1.25 'Pixelify P2',monospace;text-transform:uppercase;letter-spacing:.07em;color:#e8c64a;text-shadow:2px 2px 0 rgba(0,0,0,.85),0 0 8px rgba(0,0,0,.7);padding:4px 6px;-webkit-tap-highlight-color:transparent}
  #p2 .conversa .opcoes button::before{content:'';flex:none;width:.5em;height:.5em;background:currentColor;box-shadow:2px 2px 0 rgba(0,0,0,.85);opacity:.45;transform:translateY(-.05em)}
  #p2 .conversa .opcoes button.sel,#p2 .conversa .opcoes button:hover{color:#fff2a8;background:rgba(0,0,0,.55)}
  #p2 .conversa .opcoes button.sel::before,#p2 .conversa .opcoes button:hover::before{opacity:1}
  #p2 .conversa .opcoes button:active{color:#fff}
  #p2 .conversa .pontos{display:flex;gap:.45em;padding:8px 6px;font-size:clamp(14px,1.75vw,22px)}
  #p2 .conversa .pontos b{display:block;width:.42em;height:.42em;background:#e8c64a;box-shadow:2px 2px 0 rgba(0,0,0,.85)}
  #p2 .conversa .pontos b{animation:p2pontos 1.2s infinite}
  #p2 .conversa .pontos b:nth-child(2){animation-delay:.2s}#p2 .conversa .pontos b:nth-child(3){animation-delay:.4s}
  @keyframes p2pontos{0%,100%{opacity:.5}40%{opacity:1}}
  #p2{position:fixed;inset:0;z-index:60;background:#000;color:#e8e2d4;font-family:Georgia,'Times New Roman',serif;overflow:hidden;user-select:none;-webkit-user-select:none}
  #p2.oculto{display:none}
  #p2 canvas.p2tela{position:absolute;inset:0;width:100%;height:100%;display:block}
  #p2 .camada{position:absolute;inset:0;pointer-events:none}
  #p2 .mira{position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px 0 0 -2px;border-radius:50%;background:rgba(255,255,255,.55);box-shadow:0 0 3px #000;transition:all .15s}
  #p2 .mira.ativa{width:8px;height:8px;margin:-4px 0 0 -4px;background:rgba(255,255,255,.9)}
  #p2 .dica{position:absolute;left:50%;top:calc(50% + 26px);transform:translateX(-50%);font-size:15px;letter-spacing:.02em;text-shadow:0 1px 4px #000,0 0 10px #000;opacity:0;transition:opacity .15s;white-space:nowrap}
  #p2 .dica b{display:inline-block;min-width:18px;padding:1px 6px;margin-right:8px;border:1px solid rgba(255,255,255,.6);border-radius:3px;font:600 12px/16px system-ui,sans-serif}
  #p2 .dica.on{opacity:1}
  #p2 .legenda{position:absolute;left:50%;bottom:9%;transform:translateX(-50%);max-width:min(860px,88vw);text-align:center;font-size:21px;line-height:1.4;text-shadow:0 1px 3px #000,0 0 12px #000;opacity:0;transition:opacity .25s}
  #p2 .legenda.on{opacity:1}
  #p2 .legenda .quem{display:block;font:600 12px/1 system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#c9b98a;margin-bottom:6px}
  #p2 .legenda.radio .quem{color:#8fc0a0}
  #p2 .legenda.pensa{font-style:italic;color:#d9d4c8}
  #p2 .legenda.grande{font-size:27px}
  #p2 .aviso{position:absolute;left:28px;top:24px;max-width:420px;font:14px/1.45 system-ui,sans-serif;color:#ddd6c6;text-shadow:0 1px 3px #000;opacity:0;transition:opacity .4s}
  #p2 .aviso.on{opacity:.92}
  #p2 .aviso small{display:block;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#a89a78;margin-bottom:3px}
  #p2 .cartao{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:0;transition:opacity 1.2s;text-align:center}
  #p2 .cartao.on{opacity:1}
  #p2 .cartao .c1{font:600 13px/1 system-ui,sans-serif;letter-spacing:.5em;text-transform:uppercase;color:#a89a78;margin-bottom:18px}
  #p2 .cartao .c2{font-size:46px;letter-spacing:.06em}
  #p2 .cartao .c3{margin-top:14px;font-size:17px;color:#bdb39c;font-style:italic}
  #p2 .hora{position:absolute;right:34px;bottom:30px;font:300 34px/1 'Courier New',monospace;letter-spacing:.1em;color:#e8e2d4;text-shadow:0 0 8px #000;opacity:0;transition:opacity 1s}
  #p2 .hora.on{opacity:.9}
  #p2 .hora small{display:block;font:11px/1 system-ui;letter-spacing:.3em;color:#a89a78;margin-bottom:6px;text-align:right}
  #p2 .preto{position:absolute;inset:0;background:#000;opacity:0;transition:opacity 1s;pointer-events:none}
  #p2 .faixa{position:absolute;left:0;right:0;height:0;background:#000;transition:height .8s}
  #p2 .faixa.cima{top:0}#p2 .faixa.baixo{bottom:0}
  #p2 .faixa.on{height:9vh}
  #p2 .binoc{position:absolute;inset:0;opacity:0;transition:opacity .25s;pointer-events:none;background:#000;-webkit-mask-image:radial-gradient(circle at calc(50% - 21vmin) 50%,transparent 0 33vmin,#000 34vmin),radial-gradient(circle at calc(50% + 21vmin) 50%,transparent 0 33vmin,#000 34vmin);mask-image:radial-gradient(circle at calc(50% - 21vmin) 50%,transparent 0 33vmin,#000 34vmin),radial-gradient(circle at calc(50% + 21vmin) 50%,transparent 0 33vmin,#000 34vmin);-webkit-mask-composite:source-in;mask-composite:intersect}
  #p2 .binoc.on{opacity:1}
  #p2 .binoc::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.04) 0 2px,transparent 2px 4px)}
  #p2 .modal{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);pointer-events:auto;opacity:0;transition:opacity .2s}
  #p2 .modal.on{opacity:1}
  #p2 .fechar{position:absolute;right:16px;top:12px;font:600 12px system-ui;color:#7a6a50;cursor:pointer;letter-spacing:.1em}
  #p2 .inv{width:min(760px,94vw);background:rgba(14,13,11,.96);border:1px solid #3a352a;padding:26px 30px;font-family:system-ui,sans-serif;color:#ddd6c6}
  #p2 .inv h3{margin:0 0 16px;font:600 12px/1 system-ui;letter-spacing:.3em;text-transform:uppercase;color:#a89a78}
  #p2 .inv .grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:10px}
  #p2 .inv .item{border:1px solid #3a352a;padding:12px 8px;text-align:center;cursor:pointer;font-size:13px;min-height:88px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px}
  #p2 .inv .item:hover,#p2 .inv .item.sel{border-color:#c9b98a;background:rgba(201,185,138,.08)}
  #p2 .inv .item i{font-style:normal;font-size:26px}
  #p2 .inv .info{margin-top:18px;border-top:1px solid #3a352a;padding-top:14px;min-height:74px;font-size:14px;line-height:1.5}
  #p2 .inv .info b{display:block;font-size:16px;margin-bottom:4px;color:#efe6cf}
  #p2 .inv .info em{display:block;color:#a89a78;font-size:12.5px;margin-top:4px}
  #p2 .inv .info button{margin-top:8px}
  #p2 button.p2b{font:600 13px system-ui;letter-spacing:.06em;color:#e8e2d4;background:transparent;border:1px solid #5a5240;padding:9px 18px;cursor:pointer}
  #p2 button.p2b:hover{border-color:#c9b98a;background:rgba(201,185,138,.1)}
  #p2 .escolhas{position:absolute;left:50%;bottom:18%;transform:translateX(-50%);display:flex;flex-direction:column;gap:8px;pointer-events:auto;min-width:min(560px,90vw)}
  #p2 .escolhas button{font:16px Georgia,serif;text-align:left;color:#efe6cf;background:rgba(10,10,8,.78);border:1px solid #4a4434;padding:11px 18px;cursor:pointer}
  #p2 .escolhas button:hover,#p2 .escolhas button.sel{border-color:#c9b98a;background:rgba(40,36,26,.9)}
  #p2 .escolhas button b{font:600 12px system-ui;color:#a89a78;margin-right:12px}
  #p2 .cel{width:250px;height:470px;background:linear-gradient(#2a2c30,#18191b);border-radius:26px;padding:56px 16px 70px;box-shadow:0 20px 60px #000,inset 0 0 0 2px #3a3c40;position:relative;font-family:Tahoma,Verdana,sans-serif}
  #p2 .cel::before{content:'';position:absolute;left:50%;top:22px;width:50px;height:6px;margin-left:-25px;border-radius:3px;background:#0a0a0a}
  #p2 .cel .visor{height:100%;background:#c8d8c0;color:#1a2a1a;font-size:12.5px;overflow:hidden;display:flex;flex-direction:column;box-shadow:inset 0 0 12px rgba(0,0,0,.35)}
  #p2 .cel .barra{display:flex;justify-content:space-between;padding:3px 6px;background:#a8c0a0;font-size:11px;font-weight:bold}
  #p2 .cel .corpo{flex:1;overflow:auto;padding:6px}
  #p2 .cel .msg{margin:0 0 7px;padding:5px 7px;background:rgba(255,255,255,.35);border-radius:3px;line-height:1.35}
  #p2 .cel .msg.eu{background:rgba(40,70,40,.18);margin-left:18px}
  #p2 .cel .msg small{display:block;font-size:10px;opacity:.7}
  #p2 .cel .msg.falhou small{color:#8a1a1a;opacity:1;font-weight:bold}
  #p2 .cel .lista div{padding:6px;border-bottom:1px solid rgba(0,0,0,.15);cursor:pointer}
  #p2 .cel .lista div:hover{background:rgba(0,0,0,.08)}
  #p2 .cel .lista div b{display:block}
  #p2 .cel .teclas{position:absolute;left:16px;right:16px;bottom:16px;display:flex;justify-content:space-between}
  #p2 .cel .teclas span{font:11px Tahoma;color:#aaa;cursor:pointer;padding:6px 8px;border:1px solid #444;border-radius:8px}
  #p2 .menu{position:absolute;inset:0;pointer-events:auto;display:flex;align-items:center;background:linear-gradient(90deg,rgba(0,0,0,.92) 0,rgba(0,0,0,.7) 38%,rgba(0,0,0,0) 70%)}
  #p2 .menu .col{margin-left:9vw;max-width:440px}
  #p2 .menu .sup{font:600 12px system-ui;letter-spacing:.42em;text-transform:uppercase;color:#a89a78}
  #p2 h1,#p2 h2,#p2 h3{font-family:Georgia,'Times New Roman',serif;text-shadow:none;color:inherit;-webkit-text-stroke:0}
  #p2 .menu h1{font-weight:normal;font-size:54px;line-height:1.02;margin:14px 0 8px;letter-spacing:.02em}
  #p2 .menu .nota{font-size:14.5px;line-height:1.55;color:#bdb39c;font-style:italic;margin:0 0 34px;max-width:390px}
  #p2 .menu nav{display:flex;flex-direction:column;align-items:flex-start;gap:4px}
  #p2 .menu nav button{font:21px Georgia,serif;color:#d8d0bc;background:none;border:none;padding:6px 0;cursor:pointer;letter-spacing:.03em;transition:color .15s,padding .15s}
  #p2 .menu nav button:hover:not(:disabled){color:#fff;padding-left:10px}
  #p2 .menu nav button:disabled{color:#5a5446;cursor:default}
  #p2 .menu .rod{position:absolute;left:9vw;bottom:28px;font:12px system-ui;color:#6a6252}
  #p2 .cfg{width:min(520px,92vw);background:rgba(14,13,11,.97);border:1px solid #3a352a;padding:26px 30px;font-family:system-ui;color:#ddd6c6;pointer-events:auto;max-height:calc(100% - 16px);max-height:calc(100dvh - 16px);overflow-y:auto;-webkit-overflow-scrolling:touch;box-sizing:border-box}
  #p2 .cfg h3{margin:0 0 18px;font:600 12px/1 system-ui;letter-spacing:.3em;text-transform:uppercase;color:#a89a78}
  #p2 .cfg label{display:grid;grid-template-columns:150px 1fr 46px;align-items:center;gap:12px;margin:12px 0;font-size:14px}
  #p2 .cfg input[type=range]{width:100%;accent-color:#c9b98a}
  #p2 .cfg select{background:#1a1814;color:#ddd;border:1px solid #4a4434;padding:6px}
  #p2 .cfg .linha{display:flex;gap:10px;justify-content:flex-end;margin-top:20px}
  #p2 .cfg .linha{position:sticky;bottom:-26px;background:rgba(14,13,11,.97);padding:10px 0 14px;margin-bottom:-14px}
  @media (max-height:560px){#p2 .cfg{padding:14px 22px}#p2 .cfg h3{margin:0 0 8px}#p2 .cfg label{margin:5px 0;font-size:13px;grid-template-columns:120px 1fr 46px}#p2 .cfg .linha{margin-top:8px}}
  #p2 .creditos{max-width:620px;text-align:center;line-height:1.7;font-size:16px;pointer-events:auto}
  #p2 .creditos h2{font-weight:normal;font-size:34px;margin-bottom:24px}
  #p2 .creditos small{display:block;font:11px system-ui;letter-spacing:.3em;text-transform:uppercase;color:#a89a78;margin-top:18px}
  #p2 .clique{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:12px;background:rgba(0,0,0,.6);pointer-events:auto;cursor:pointer;font-size:20px}
  #p2 .clique small{font:13px system-ui;color:#a89a78}
  #p2 .carregando{position:absolute;right:30px;bottom:26px;font:12px system-ui;letter-spacing:.2em;color:#a89a78;text-transform:uppercase}
  #p2 .pular{position:absolute;right:28px;top:24px;font:12px system-ui;letter-spacing:.15em;color:rgba(255,255,255,.5);opacity:0;transition:opacity .4s}
  #p2 .pular.on{opacity:1}
  #p2 .cel .respostas{margin-top:8px;border-top:1px dashed #6a7a50;padding-top:6px}#p2 .cel .respostas small{display:block;opacity:.7}#p2 .cel .respostas button{display:block;width:100%;margin-top:4px;background:#2c3420;color:#cfe0a8;border:1px solid #6a7a50;font:11px monospace;padding:4px;text-align:left;cursor:pointer}
  #p2 .toqueUI{position:absolute;inset:0;pointer-events:none}
  #p2 .toqueUI .bt{zoom:var(--tb,1);position:absolute;pointer-events:auto;width:62px;height:62px;border-radius:50%;border:2px solid rgba(210,206,206,.4);background:rgba(10,8,6,.55);color:#d2cece;font:11px/1.1 "Special Elite","Courier New",monospace;letter-spacing:.5px;display:grid;place-items:center;text-align:center;box-shadow:0 0 14px rgba(232,0,30,.12);transition:transform .08s,background .15s;-webkit-tap-highlight-color:transparent}
  #p2 .toqueUI .bt.ic{background:radial-gradient(circle at 50% 32%,rgba(70,62,54,.82),rgba(12,10,8,.82) 72%);border:2px solid rgba(220,212,196,.55);box-shadow:inset 0 0 0 3px rgba(0,0,0,.35),inset 0 2px 5px rgba(255,255,255,.12),0 3px 10px rgba(0,0,0,.55),0 0 14px rgba(232,0,30,.14);color:#e6dfcf}
  #p2 .toqueUI .bt.ic svg{width:74%;height:74%;display:block;pointer-events:none;stroke-width:1.6;fill:rgba(230,222,204,.2);filter:drop-shadow(0 1px 2px rgba(0,0,0,.75))}
  #p2 .toqueUI .bt.usar.ic svg{width:70%;height:70%}
  #p2 .toqueUI .bt[data-k=LUZ]{color:#ffd98a}#p2 .toqueUI .bt[data-k=LUZ] svg{fill:rgba(255,217,138,.28)}
  #p2 .toqueUI .bt[data-k=LUZ].on{color:#fff3c8;border-color:#ffd98a;background:radial-gradient(circle at 50% 35%,rgba(255,190,70,.55),rgba(60,30,10,.85) 75%);box-shadow:inset 0 0 0 3px rgba(0,0,0,.3),0 0 18px rgba(255,200,90,.55)}
  #p2 .toqueUI .bt[data-k="BINÓC."].on{border-color:#cfe4ff;background:radial-gradient(circle at 50% 35%,rgba(120,170,230,.45),rgba(10,16,30,.85) 75%)}
  #p2 .toqueUI .bt[data-k=USAR]{color:#f0e8d6}
  #p2 .toqueUI .bt[data-k=II] svg{fill:none;stroke-width:2.2}
  #p2 .toqueUI.cine .bt:not(.usar):not([data-k=II]),#p2 .toqueUI.cine .joyDica{opacity:0;pointer-events:none} /* nas cenas so ficam pausa e o USAR (segure para pular) */
  #p2 .toqueUI .bt{transition:transform .08s,background .15s,opacity .3s}
  #p2 .toqueUI .bt.ap{transform:scale(.9);background:radial-gradient(circle,rgba(232,0,30,.5),rgba(40,6,8,.85))}
  #p2 .toqueUI .bt.on{border-color:#d2cece;background:radial-gradient(circle,rgba(232,0,30,.55),rgba(40,6,8,.85))}
  #p2 .toqueUI .bt.usar{width:80px;height:80px;font-size:14px}
  #p2 .toqueUI .bt.usar.pode{border-color:#d2cece;background:rgba(232,0,30,.6);animation:p2pulsar 1s infinite}
  @keyframes p2pulsar{0%,100%{box-shadow:0 0 0 0 rgba(232,0,30,.55)}50%{box-shadow:0 0 0 10px rgba(232,0,30,0)}}
  #p2 .toqueUI .joy{position:absolute;width:124px;height:124px;margin:-62px 0 0 -62px;border-radius:50%;border:2px solid rgba(210,206,206,.35);background:rgba(0,0,0,.28);display:none;pointer-events:none;transform:scale(var(--tb,1))}
  #p2 .toqueUI .joy i{position:absolute;left:37px;top:37px;width:46px;height:46px;border-radius:50%;background:rgba(210,206,206,.45);border:2px solid rgba(210,206,206,.6)}
  #p2 .toqueUI .joyDica{position:absolute;left:calc(70px + env(safe-area-inset-left));bottom:calc(60px + env(safe-area-inset-bottom));width:96px;height:96px;border-radius:50%;border:2px dashed rgba(210,206,206,.22);pointer-events:none;display:grid;place-items:center;color:rgba(210,206,206,.4);font:10px "Special Elite",monospace}
  @media (max-width:700px){#p2 .menu h1{font-size:38px}#p2 .legenda{font-size:17px}}
  @media (max-height:560px){#p2 .menu .col{max-height:100%;overflow:auto;padding:12px 0}#p2 .menu h1{font-size:32px;margin:6px 0 4px}#p2 .menu .nota{font-size:12.5px;margin:0 0 10px}#p2 .menu nav button{font-size:17px;padding:3px 0}#p2 .menu .rod{display:none}}
  `;
  let raiz, ui = {};
  U.criar = function () {
    if (raiz) return raiz;
    const st = el('style'); st.textContent = CSS; document.head.appendChild(st);
    raiz = el('div'); raiz.id = 'p2'; raiz.className = 'oculto'; document.body.appendChild(raiz);
    // o preto fica embaixo dos textos: legendas, cartoes de dia e telas do epilogo aparecem sobre a tela escura
    ui.preto = el('div', 'preto'); raiz.appendChild(ui.preto);
    const cam = el('div', 'camada'); raiz.appendChild(cam); ui.camada = cam;
    ui.binoc = el('div', 'binoc'); cam.appendChild(ui.binoc);
    ui.mira = el('div', 'mira'); cam.appendChild(ui.mira);
    ui.dica = el('div', 'dica'); cam.appendChild(ui.dica);
    ui.legenda = el('div', 'legenda'); cam.appendChild(ui.legenda);
    ui.aviso = el('div', 'aviso'); cam.appendChild(ui.aviso);
    ui.hora = el('div', 'hora'); cam.appendChild(ui.hora);
    ui.faixaC = el('div', 'faixa cima'); ui.faixaB = el('div', 'faixa baixo'); cam.append(ui.faixaC, ui.faixaB);
    ui.cartao = el('div', 'cartao'); cam.appendChild(ui.cartao);
    ui.pular = el('div', 'pular', 'Segure Espaço para pular'); cam.appendChild(ui.pular);
    ui.modais = el('div', 'camada'); raiz.appendChild(ui.modais);
    U.raiz = raiz; U.ui = ui;
    return raiz;
  };
  U.mostrar = v => { raiz.classList.toggle('oculto', !v); document.body.classList.toggle('naTorre', !!v); };

  // ---------- mira e dica ----------
  let dicaAtual = '';
  U.dica = (txt, tecla) => {
    const t = txt ? (tecla || 'E') + '|' + txt : '';
    if (t === dicaAtual) return; dicaAtual = t;
    ui.mira.classList.toggle('ativa', !!txt);
    if (txt) { ui.dica.innerHTML = ''; ui.dica.append(el('b', '', P.toque && P.toque.ativo ? '●' : (tecla || 'E')), document.createTextNode(txt)); }
    ui.dica.classList.toggle('on', !!txt);
  };
  U.miraVisivel = v => { ui.mira.style.display = v ? '' : 'none'; if (!v) U.dica(null); };

  // ---------- legendas (falas e pensamentos) ----------
  let legT = null, filaPensar = [];
  // ---------- caixa de conversa (enquanto P.dialogo roda): a fala fica no mesmo lugar ate a proxima ----------
  let cv = null, cvDigita = null;
  function caixaConversa() {
    if (cv) return cv;
    cv = { box: el('div', 'conversa'), quem: el('div', 'quem'), fala: el('div', 'fala'), opcoes: el('div', 'opcoes') };
    const topo = el('div'); topo.appendChild(cv.quem);
    cv.box.append(topo, cv.fala, cv.opcoes); ui.camada.appendChild(cv.box); return cv;
  }
  function pontos() { const c = caixaConversa(); c.opcoes.innerHTML = ''; const p = el('div', 'pontos'); p.append(el('b'), el('b'), el('b')); c.opcoes.appendChild(p); }
  U.conversa = on => {
    const c = caixaConversa(); U._conversa = !!on; clearInterval(cvDigita);
    if (on) { c.fala.innerHTML = ''; c.quem.style.visibility = 'hidden'; pontos(); ui.legenda.classList.remove('on'); requestAnimationFrame(() => c.box.classList.add('on')); }
    else c.box.classList.remove('on');
  };
  function falaConversa(quem, txt, o) {
    const c = caixaConversa(); clearInterval(cvDigita);
    const eu = /^ethan$/i.test(quem || '');
    c.quem.textContent = eu ? 'Você' : (quem || '') + (o.radio ? ' · rádio' : '');
    c.quem.className = 'quem' + (eu ? ' eu' : o.radio ? ' radio' : ''); c.quem.style.visibility = quem ? '' : 'hidden';
    // texto aparece letra por letra (as que faltam ja ocupam o lugar, entao nada pula)
    const sp = el('span'), vis = document.createTextNode(''), resto = el('i', '', txt); sp.appendChild(vis); c.fala.innerHTML = ''; c.fala.append(sp, resto);
    let n = 0; const passo = Math.max(1, Math.round(txt.length / 40));
    cvDigita = setInterval(() => { n = Math.min(txt.length, n + passo); vis.nodeValue = txt.slice(0, n); resto.textContent = txt.slice(n); if (n >= txt.length) clearInterval(cvDigita); }, 22);
  }
  U.legenda = (quem, txt, o) => {
    o = o || {};
    if (U._conversa) { if (txt) falaConversa(quem, txt, o); return; } // a fala fica na caixa ate a proxima
    clearTimeout(legT);
    if (!txt) { ui.legenda.classList.remove('on'); return; }
    if (J.cfg.d.legendas === false && !o.forcar) return;
    ui.legenda.className = 'legenda' + (o.radio ? ' radio' : '') + (quem ? '' : ' pensa') + (J.cfg.d.legendaGrande ? ' grande' : '');
    ui.legenda.innerHTML = '';
    if (quem) ui.legenda.appendChild(el('span', 'quem', quem));
    ui.legenda.appendChild(document.createTextNode(txt));
    requestAnimationFrame(() => ui.legenda.classList.add('on'));
    if (o.dur) legT = setTimeout(() => ui.legenda.classList.remove('on'), o.dur * 1000);
  };
  // pensamento do Ethan (texto em italico, some sozinho)
  U.pensar = (txt, dur) => { U.legenda(null, txt, { dur: dur || Math.max(2.6, txt.length * 0.06), forcar: true }); };
  // aviso no canto (objetivo, sistema)
  let avT = null;
  // a missao atual fica FIXA no canto ate ser cumprida; avisos rapidos aparecem por cima e depois ela volta
  let avTemp = false;
  const mostrarObj = () => { const o = P.estado.objetivo || ''; ui.aviso.innerHTML = ''; ui.aviso.dataset.o = o; if (o) { ui.aviso.appendChild(el('small', '', 'Missão')); ui.aviso.appendChild(document.createTextNode(o)); } };
  U.aviso = (txt, titulo, dur) => {
    clearTimeout(avT); avTemp = true; ui.aviso.innerHTML = ''; ui.aviso.dataset.o = '';
    if (titulo) ui.aviso.appendChild(el('small', '', titulo));
    ui.aviso.appendChild(document.createTextNode(txt)); ui.aviso.classList.add('on');
    avT = setTimeout(() => { ui.aviso.classList.remove('on'); avT = setTimeout(() => { avTemp = false; }, 450); }, (dur || 5) * 1000);
  };
  U.objetivo = txt => { P.estado.objetivo = txt || ''; if (txt) U.aviso(txt, 'Nova missão', 5); };
  setInterval(() => {
    if (avTemp || !ui.aviso) return; const o = P.estado.objetivo || '', G = P.jogo;
    const quer = !!o && !(P.cinema && P.cinema.ativa) && G && G.ativo && G.modo === 'jogo';
    if (quer && ui.aviso.dataset.o !== o) mostrarObj();
    ui.aviso.classList.toggle('on', quer);
  }, 400);
  // cartao de titulo (dia, capitulo) e horario
  U.cartao = (c1, c2, c3, dur) => new Promise(res => {
    ui.cartao.innerHTML = '';
    if (c1) ui.cartao.appendChild(el('div', 'c1', c1)); if (c2) ui.cartao.appendChild(el('div', 'c2', c2)); if (c3) ui.cartao.appendChild(el('div', 'c3', c3));
    ui.cartao.classList.add('on');
    setTimeout(() => { ui.cartao.classList.remove('on'); setTimeout(res, 1200); }, (dur || 3.2) * 1000);
  });
  U.hora = (txt, titulo, dur) => {
    ui.hora.innerHTML = ''; ui.hora.appendChild(el('small', '', titulo || '')); ui.hora.appendChild(document.createTextNode(txt));
    ui.hora.classList.add('on'); clearTimeout(U._horaT); U._horaT = setTimeout(() => ui.hora.classList.remove('on'), (dur || 4) * 1000);
  };
  U.preto = (v, seg) => new Promise(res => { ui.preto.style.transition = 'opacity ' + (seg === undefined ? 1 : seg) + 's'; ui.preto.style.opacity = v; setTimeout(res, (seg === undefined ? 1 : seg) * 1000 + 30); });
  U.faixas = v => { ui.faixaC.classList.toggle('on', v); ui.faixaB.classList.toggle('on', v); };
  U.binoculo = v => { ui.binoc.classList.toggle('on', v); U.miraVisivel(!v); };
  U.botaoPular = v => { ui.pular.textContent = P.toque && P.toque._ok ? 'Segure o botão da mão para pular' : 'Segure Espaço para pular'; ui.pular.classList.toggle('on', v); };
  const fecharTxt = k => P.toque && P.toque._ok ? 'Fechar' : 'Fechar  [' + k + ']'; // no celular nao tem tecla

  // ---------- modais (documento, inventario, celular): o jogo solta o mouse enquanto estao abertos ----------
  let modalAtual = null;
  U.modalAberto = () => !!modalAtual;
  function abrirModal(conteudo, aoFechar, semFundo) {
    fecharModal(true);
    const m = el('div', 'modal'); if (semFundo) m.style.background = 'transparent';
    m.appendChild(conteudo); ui.modais.appendChild(m);
    requestAnimationFrame(() => m.classList.add('on'));
    modalAtual = { m, aoFechar };
    m.addEventListener('mousedown', e => { if (e.target === m) fecharModal(); });
    if (P.jogo) P.jogo.soltarMouse();
    return m;
  }
  function fecharModal(semVoltar) {
    if (!modalAtual) return; const { m, aoFechar } = modalAtual; modalAtual = null;
    m.classList.remove('on'); setTimeout(() => m.remove(), 200);
    if (aoFechar) aoFechar();
    if (!semVoltar && P.jogo) P.jogo.prenderMouse();
  }
  U.abrirModal = abrirModal; U.fecharModal = fecharModal;

  // documento (papel, caderno, foto)
  const separa = t => { const m = /^(\d\d\/\d\d(?: — \d\dh\d\d)?) — ([\s\S]*)$/.exec(t); return m ? [m[1], m[2]] : ['', t]; };
  U.folha = d => { // a folha em si: caderno, jornal, ficha a maquina ou foto (o visual fica em interface/55_papeis.css)
    const e = d.estilo || 'datilo', p = el('div', 'papel ' + e), L = J.papeis;
    if (d.foto) { const im = L.imagem('t3_' + d.foto + '.webp', 'Foto'); im.className = 'fotoT3'; if (d.foto === 'dupla') p.classList.add('tres'); p.appendChild(im); return p; }
    if (e === 'caderno') L.letra('michael'); if (e === 'jornal') L.letra('gazeta');
    if (e === 'jornal') { const [n, dt] = d.titulo.split(' — '); p.appendChild(el('h3', '', n)); p.appendChild(el('div', 'data', dt)); } else if (d.titulo) p.appendChild(el('h3', '', d.titulo));
    const col = el('div', 'texto'); p.appendChild(col);
    (d.texto || []).forEach(t => {
      if (e === 'jornal') { const i = t.search(/[.:] /), n = el('p'); n.appendChild(el('b', '', t.slice(0, i + (t[i] === ':' ? 0 : 1)))); n.appendChild(el('span', '', t.slice(i + 2))); col.appendChild(n); return; }
      const [dt, r] = separa(t), n = el('p', /^\(.*\)$/.test(t) ? 'nota' : '');
      if (dt) n.appendChild(el('b', '', dt)); if (r === '(rasurado)') n.appendChild(el('i', 'rasura', r)); else n.appendChild(document.createTextNode(r)); col.appendChild(n);
    });
    if (d.rodape) p.appendChild(el('div', 'rodape', d.rodape));
    return p;
  };
  U.documento = (id, aoFechar) => {
    const d = (P.DOCS && P.DOCS[id]) || { titulo: id, texto: ['...'] }, cfg = J.cfg.d;
    const doc = el('div', 'doc' + (d.foto ? ' comFoto' : '')), rola = el('div', 'docRola'), lado = el('div', 'docLado'), p = U.folha(d); rola.appendChild(p); doc.appendChild(rola); doc.appendChild(lado);
    if (d.foto) { if (d.titulo) lado.appendChild(el('h3', '', d.titulo)); d.texto.forEach(t => lado.appendChild(el('p', '', t))); }
    let tecla = null;
    if (d.estilo === 'caderno') { // quem nao consegue ler a letra de mao troca por letra comum (o mesmo ajuste dos bilhetes da casa)
      const tq = P.toque && P.toque._ok, b = el('button'), por = () => { p.classList.toggle('simples', !!cfg.letraSimples); b.textContent = (cfg.letraSimples ? 'Letra de mão' : 'Letra simples') + (tq ? '' : ' (L)'); };
      b.onclick = () => { cfg.letraSimples = !cfg.letraSimples; J.cfg.salvar(); por(); }; por(); lado.appendChild(b); tecla = e => { if (e.code === 'KeyL' && !e.repeat) b.click(); }; addEventListener('keydown', tecla);
    }
    const f = el('button', '', P.toque && P.toque._ok ? 'Fechar' : 'Fechar (E)'); f.onclick = () => fecharModal(); lado.appendChild(f);
    P.audio.tocar('pagina', { vol: 0.6 });
    abrirModal(doc, () => { if (tecla) removeEventListener('keydown', tecla); if (d.aoLer) d.aoLer(); if (aoFechar) aoFechar(); });
    doc.addEventListener('mousedown', e => { if (e.target === doc) fecharModal(); });
    if (!P.estado.lidos.includes(id)) P.estado.lidos.push(id);
  };

  // ---------- inventario ----------
  P.ITENS = P.ITENS || {};
  P.inv = {
    lista: [],
    tem: id => P.inv.lista.includes(id),
    adicionar(id, mudo) { if (!P.inv.tem(id)) P.inv.lista.push(id); if (!mudo) { P.audio.tocar('pegar', { vol: 0.5 }) || P.audio.bip(900, 0.06, 0.05, 'sine'); const it = P.ITENS[id]; if (it) U.aviso(it.nome, 'Guardado', 3.5); } },
    remover(id) { P.inv.lista = P.inv.lista.filter(x => x !== id); }
  };
  const DES = { // desenho de cada coisa da mochila
    lanterna: '<path d="M8.500 6.500h7l-1.600 3.800v9a1.400 1.400 0 0 1-1.400 1.400h-1a1.400 1.400 0 0 1-1.400-1.400v-9zM10.100 10.300h3.800M12 13.200v2.200M12 1.800v1.700M7.300 2.900l1 1.300M16.700 2.900l-1 1.300"/>',
    binoculo: '<rect x="3" y="9" width="7" height="11" rx="2.500"/><rect x="14" y="9" width="7" height="11" rx="2.500"/><path d="M10 12.500h4M5 9V5.500h3V9M16 9V5.500h3V9M5 16.500h3M16 16.500h3"/>',
    caderno: '<path d="M6 3.500h11.500A1.500 1.500 0 0 1 19 5v14a1.500 1.500 0 0 1-1.500 1.500H6zM4 7h3.600M4 12h3.600M4 17h3.600M10.500 8.500h5M10.500 12h5M10.500 15.500h3"/>',
    foto: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M6.500 5.500h11v10h-11zM6.800 14.800l3.300-3.800 2.400 2.600 1.700-1.700 3 3.200"/><circle cx="14.300" cy="8.400" r="1.100"/>',
    fotos: '<path d="M8.200 6.800l11.600 1.400-1.500 12.400-11.600-1.400zM10.300 9.300l7.200.9-.9 7.200-7.200-.9z"/><path d="M6.200 16.600L4.300 5.200l11-1.900.6 3.100"/>',
    fita: '<rect x="2.500" y="5" width="19" height="14" rx="1.600"/><path d="M5.500 7.500h13v6.500h-13zM6.800 19l1.100-3h8.200l1.100 3M10.200 11h3.600"/><circle cx="8.500" cy="11" r="1.600"/><circle cx="15.500" cy="11" r="1.600"/>',
    chave: '<rect x="11.3" y="4.4" width="11.4" height="5.2" rx="2.6" transform="rotate(-45 17 7)"/><path d="M13 11l-6.6 6.6M6.9 17.1l-3.2 3.7 2-.6 2.2-2.1M15.5 6.8l1.8 1.8M17.4 4.9l1.8 1.8"/>' };
  const svgItem = id => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (DES[id] || DES[id.split('_')[0]] || '<rect x="5" y="5" width="14" height="14" rx="2"/>') + '</svg>';
  U.inventario = () => {
    const box = el('div', 'inv'); box.appendChild(el('h3', '', 'Mochila'));
    const grade = el('div', 'grade'), info = el('div', 'info'); box.append(grade, info);
    const mostrarInfo = id => {
      const it = P.ITENS[id]; info.innerHTML = ''; if (!it) return;
      const tx = el('div'); tx.append(el('b', '', it.nome), document.createTextNode(it.desc), el('em', '', 'Para que serve: ' + (P.toque && P.toque._ok ? it.uso.replace(/ (Tecla|Segure) .*$/, '') : it.uso))); info.appendChild(tx);
      if (it.usar) { const b = el('button', 'p2b', it.acao || 'Usar'); b.onclick = () => { fecharModal(true); it.usar(); }; info.appendChild(b); }
    };
    P.inv.lista.forEach((id, i) => {
      const it = P.ITENS[id]; if (!it) return;
      const d = el('div', 'item'); const ic = el('i'); ic.innerHTML = svgItem(id); d.append(ic, document.createTextNode(it.nome));
      d.onclick = () => { grade.querySelectorAll('.item').forEach(x => x.classList.remove('sel')); d.classList.add('sel'); mostrarInfo(id); };
      grade.appendChild(d); if (i === 0) { d.classList.add('sel'); mostrarInfo(id); }
    });
    if (!P.inv.lista.length) info.textContent = 'Nada por enquanto.';
    const f = el('div', 'fechar', fecharTxt('Tab')); f.onclick = () => fecharModal(); box.style.position = 'relative'; box.appendChild(f);
    abrirModal(box);
  };

  // ---------- escolhas de dialogo (1, 2, 3 ou clique) ----------
  U.escolher = (opcoes) => new Promise(res => {
    const box = el('div', 'escolhas');
    const fechar = () => { document.removeEventListener('keydown', tecla, true); box.remove(); if (U._conversa) pontos(); U._escolha = null; if (P.jogo) P.jogo.prenderMouse(); };
    // na sala a escolha de quem clicar primeiro vale para todos: o clique vai ao anfitriao e a resposta volta para cada um
    const mp = P.rede && P.rede.ativa ? P.rede.novaEscolha(opcoes, i => { fechar(); res(i); }) : null;
    const fim = i => { if (mp) { mp.enviar(i); return; } fechar(); res(i); };
    U._escolha = () => { document.removeEventListener('keydown', tecla, true); box.remove(); U._escolha = null; if (mp) mp.cancelar(); };
    const naCaixa = U._conversa, cx = naCaixa ? caixaConversa() : null, alvo = naCaixa ? cx.opcoes : box;
    if (naCaixa) { cx.opcoes.innerHTML = ''; U._escolha = () => { document.removeEventListener('keydown', tecla, true); pontos(); U._escolha = null; if (mp) mp.cancelar(); }; }
    let sel = -1; const bts = [];
    const marcar = i => { sel = i; bts.forEach((b, k) => b.classList.toggle('sel', k === i)); };
    opcoes.forEach((t, i) => { const b = el('button'); if (naCaixa) b.textContent = t; else b.append(el('b', '', String(i + 1)), document.createTextNode(t)); b.onclick = () => { if (naCaixa) J.audio && J.audio.ui && J.audio.ui('confirmar'); fim(i); }; b.onpointerenter = () => marcar(i); alvo.appendChild(b); bts.push(b); });
    const tecla = e => {
      const n = parseInt(e.key, 10); if (n >= 1 && n <= opcoes.length) { e.preventDefault(); e.stopPropagation(); fim(n - 1); return; }
      if (naCaixa && (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'ArrowUp' || e.code === 'KeyW')) { e.preventDefault(); e.stopPropagation(); const d = (e.code === 'ArrowUp' || e.code === 'KeyW') ? -1 : 1; marcar((sel + d + opcoes.length) % opcoes.length); }
      else if (naCaixa && (e.code === 'Enter' || e.code === 'KeyE') && sel >= 0) { e.preventDefault(); e.stopPropagation(); fim(sel); }
    };
    document.addEventListener('keydown', tecla, true);
    if (naCaixa) marcar(0); else ui.camada.appendChild(box);
    if (P.jogo) P.jogo.soltarMouse();
  });

  U.cancelarEscolha = () => { if (U._escolha) U._escolha(); };
  // ---------- celular (SMS de 2009) ----------
  P.cel = {
    msgs: [], respostas: {}, // { de, txt, hora, eu, falhou, lida }; respostas[contato] = ['texto', ...]
    receber(de, txt, mudo) { P.cel.msgs.push({ de, txt, hora: P.hora(), lida: false }); if (!mudo) { P.audio.tocar('sms', { vol: 0.8 }) || (P.audio.bip(1320, 0.09, 0.08, 'square'), setTimeout(() => P.audio.bip(1760, 0.12, 0.08, 'square'), 140)); U.aviso('Nova mensagem de ' + de + '  —  [Q] celular', 'Celular', 5); } },
    enviar(para, txt, falhou) { P.cel.msgs.push({ de: para, txt, hora: P.hora(), eu: true, falhou, lida: true }); },
    naoLidas: () => P.cel.msgs.filter(m => !m.lida && !m.eu).length
  };
  U.celular = (aoFechar, abrirEm) => {
    const c = el('div', 'cel'), vis = el('div', 'visor'), barra = el('div', 'barra'), corpo = el('div', 'corpo');
    const sem = P.estado.semSinal, sg = el('span'), bat = el('span'), antena = n => [0, 1, 2, 3].map(i => '<rect x="' + (i * 5) + '" y="' + (9 - i * 3) + '" width="3.500" height="' + (5 + i * 3) + '" fill="#fff" opacity="' + (i < n ? 1 : 0.32) + '"/>').join('');
    sg.innerHTML = '<svg viewBox="0 0 19 14">' + antena(sem ? 0 : 3) + '</svg>'; if (sem) sg.append('Sem sinal'); bat.innerHTML = '<svg viewBox="0 0 26 14" fill="none"><rect x="1" y="1" width="21" height="12" rx="2" stroke="#fff" stroke-width="1.500"/><rect x="23" y="4.500" width="2.500" height="5" rx="1" fill="#fff"/><rect x="3.500" y="3.500" width="4" height="7" fill="#fff"/><rect x="8.700" y="3.500" width="4" height="7" fill="#fff"/><rect x="13.900" y="3.500" width="4" height="7" fill="#fff" opacity=".35"/></svg>';
    barra.append(sg, el('span', '', P.hora()), bat);
    const tit = el('div', 'tit'); vis.append(barra, tit, corpo); c.appendChild(vis);
    const teclas = el('div', 'teclas'), tVoltar = el('span', '', 'Voltar'), tSair = el('span', '', fecharTxt('Q')); teclas.append(tVoltar, tSair); c.appendChild(teclas);
    const contatos = () => { const nomes = []; P.cel.msgs.forEach(m => { if (!nomes.includes(m.de)) nomes.push(m.de); }); return nomes.reverse(); };
    function lista() {
      corpo.innerHTML = ''; tit.textContent = 'Mensagens'; const l = el('div', 'lista');
      const cs = contatos(); if (!cs.length) l.appendChild(el('div', '', 'Nenhuma mensagem.'));
      cs.forEach(n => { const ult = P.cel.msgs.filter(m => m.de === n).slice(-1)[0], nl = P.cel.msgs.filter(m => m.de === n && !m.lida && !m.eu).length; const d = el('div'); d.append(el('b', '', n + (nl ? '  (' + nl + ')' : '')), document.createTextNode(ult.txt.slice(0, 34) + (ult.txt.length > 34 ? '…' : ''))); d.onclick = () => conversa(n); l.appendChild(d); });
      corpo.appendChild(l);
    }
    function conversa(n) {
      corpo.innerHTML = ''; tit.textContent = n;
      P.cel.msgs.filter(m => m.de === n).forEach(m => { m.lida = true; const d = el('div', 'msg' + (m.eu ? ' eu' : '') + (m.falhou ? ' falhou' : '')); d.appendChild(el('small', '', (m.eu ? 'Eu' : n) + ' · ' + m.hora + (m.falhou ? ' · NÃO ENVIADA' : ''))); d.appendChild(document.createTextNode(m.txt)); corpo.appendChild(d); });
      const resp = P.cel.respostas[n];
      if (resp && resp.length) {
        const r = el('div', 'respostas'); r.appendChild(el('small', '', 'Responder:'));
        resp.forEach((t, i) => { const b = el('button', '', t); b.onclick = () => { delete P.cel.respostas[n]; if (P.historia && P.historia.aoResponder) P.historia.aoResponder(n, i, t); conversa(n); }; r.appendChild(b); });
        corpo.appendChild(r);
      }
      corpo.scrollTop = 1e5;
      if (P.historia && P.historia.aoLerSMS) P.historia.aoLerSMS(n);
    }
    tVoltar.onclick = lista; tSair.onclick = () => fecharModal();
    if (abrirEm) conversa(abrirEm); else { const nl = P.cel.msgs.filter(m => !m.lida && !m.eu); if (nl.length) conversa(nl[nl.length - 1].de); else lista(); }
    P.audio.bip(1000, 0.03, 0.04, 'square');
    abrirModal(c, aoFechar, true); if (corpo.querySelector('.msg')) corpo.scrollTop = 1e5;
  };

  // ---------- tela de "clique para continuar" (quando o navegador nao trava o mouse sozinho) ----------
  U.clique = (txt, aoClicar) => {
    const d = el('div', 'clique'); d.append(document.createTextNode(txt || 'Clique para continuar'), el('small', '', 'Esc pausa'));
    d.onclick = () => { d.remove(); aoClicar && aoClicar(); };
    ui.modais.appendChild(d); return d;
  };
})(J.p2);
