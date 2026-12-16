// parte2/ui.js — interface minimalista da Parte 2: mira e dica de interacao, legendas, pensamentos,
// cartoes de dia/horario, documentos, inventario, celular de 2009, escolhas de dialogo, binoculo e telas pretas.
(function (P) {
  const U = P.ui = {};
  const $ = id => document.getElementById(id);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  U.el = el;
  const CSS = `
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
  #p2 .papel{position:relative;width:min(620px,92vw);max-height:84vh;overflow:auto;background:#efe7d2;color:#2a241a;padding:42px 48px;box-shadow:0 20px 60px rgba(0,0,0,.7);font-size:17px;line-height:1.6;transform:rotate(-.4deg)}
  #p2 .papel.caderno{background:#f3ecd8 repeating-linear-gradient(transparent 0 27px,#b8c8d8 27px 28px);font-family:'Segoe Print','Bradley Hand','Comic Sans MS',cursive;padding-left:70px}
  #p2 .papel.caderno::before{content:'';position:absolute;left:52px;top:0;bottom:0;width:1px;background:#d88}
  #p2 .papel.foto{background:#f8f6f0;padding:18px 18px 40px;text-align:center;font-family:'Segoe Print','Comic Sans MS',cursive}
  #p2 .papel h3{margin:0 0 14px;font-size:22px}
  #p2 .papel .rodape{margin-top:20px;font:12px system-ui;color:#7a6a50}
  #p2 .papel p{margin:0 0 12px}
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
  U.mostrar = v => raiz.classList.toggle('oculto', !v);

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
  U.legenda = (quem, txt, o) => {
    o = o || {}; clearTimeout(legT);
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
  U.aviso = (txt, titulo, dur) => {
    clearTimeout(avT); ui.aviso.innerHTML = '';
    if (titulo) ui.aviso.appendChild(el('small', '', titulo));
    ui.aviso.appendChild(document.createTextNode(txt)); ui.aviso.classList.add('on');
    avT = setTimeout(() => ui.aviso.classList.remove('on'), (dur || 5) * 1000);
  };
  U.objetivo = txt => { P.estado.objetivo = txt; if (txt) U.aviso(txt, 'Agora', 7); };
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
  U.botaoPular = v => ui.pular.classList.toggle('on', v);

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
  U.documento = (id, aoFechar) => {
    const d = (P.DOCS && P.DOCS[id]) || { titulo: id, texto: ['...'] };
    const p = el('div', 'papel' + (d.estilo ? ' ' + d.estilo : ''));
    if (d.foto) { const c = document.createElement('canvas'); c.width = 520; c.height = 380; c.style.width = '100%'; d.foto(c.getContext('2d'), 520, 380); p.appendChild(c); }
    if (d.titulo) p.appendChild(el('h3', '', d.titulo));
    (d.texto || []).forEach(t => p.appendChild(el('p', '', t)));
    if (d.rodape) p.appendChild(el('div', 'rodape', d.rodape));
    const f = el('div', 'fechar', 'FECHAR  [E]'); f.onclick = () => fecharModal(); p.appendChild(f);
    P.audio.tocar('pagina', { vol: 0.6 });
    abrirModal(p, () => { if (d.aoLer) d.aoLer(); if (aoFechar) aoFechar(); });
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
  U.inventario = () => {
    const box = el('div', 'inv'); box.appendChild(el('h3', '', 'Mochila'));
    const grade = el('div', 'grade'), info = el('div', 'info'); box.append(grade, info);
    const mostrarInfo = id => {
      const it = P.ITENS[id]; info.innerHTML = ''; if (!it) return;
      info.append(el('b', '', it.nome), document.createTextNode(it.desc), el('em', '', 'Para que serve: ' + it.uso));
      if (it.usar) { const b = el('button', 'p2b', it.acao || 'Usar'); b.onclick = () => { fecharModal(true); it.usar(); }; info.appendChild(b); }
    };
    P.inv.lista.forEach((id, i) => {
      const it = P.ITENS[id]; if (!it) return;
      const d = el('div', 'item'); d.append(el('i', '', it.icone || '▪'), document.createTextNode(it.nome));
      d.onclick = () => { grade.querySelectorAll('.item').forEach(x => x.classList.remove('sel')); d.classList.add('sel'); mostrarInfo(id); };
      grade.appendChild(d); if (i === 0) { d.classList.add('sel'); mostrarInfo(id); }
    });
    if (!P.inv.lista.length) info.textContent = 'Nada por enquanto.';
    const f = el('div', 'fechar', 'FECHAR  [TAB]'); f.style.color = '#a89a78'; f.onclick = () => fecharModal(); box.style.position = 'relative'; box.appendChild(f);
    abrirModal(box);
  };

  // ---------- escolhas de dialogo (1, 2, 3 ou clique) ----------
  U.escolher = (opcoes) => new Promise(res => {
    const box = el('div', 'escolhas');
    const fechar = () => { document.removeEventListener('keydown', tecla, true); box.remove(); U._escolha = null; if (P.jogo) P.jogo.prenderMouse(); };
    // na sala a escolha de quem clicar primeiro vale para todos: o clique vai ao anfitriao e a resposta volta para cada um
    const mp = P.rede && P.rede.ativa ? P.rede.novaEscolha(opcoes, i => { fechar(); res(i); }) : null;
    const fim = i => { if (mp) { mp.enviar(i); return; } fechar(); res(i); };
    U._escolha = () => { document.removeEventListener('keydown', tecla, true); box.remove(); U._escolha = null; if (mp) mp.cancelar(); };
    opcoes.forEach((t, i) => { const b = el('button'); b.append(el('b', '', String(i + 1)), document.createTextNode(t)); b.onclick = () => fim(i); box.appendChild(b); });
    const tecla = e => { const n = parseInt(e.key, 10); if (n >= 1 && n <= opcoes.length) { e.preventDefault(); e.stopPropagation(); fim(n - 1); } };
    document.addEventListener('keydown', tecla, true);
    ui.camada.appendChild(box);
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
    const sinal = P.estado.semSinal ? 'SEM SINAL' : 'Tll ▮▮▯';
    barra.append(el('span', '', sinal), el('span', '', P.hora()), el('span', '', '▮▮▮▯'));
    vis.append(barra, corpo); c.appendChild(vis);
    const teclas = el('div', 'teclas'), tVoltar = el('span', '', 'Voltar'), tSair = el('span', '', 'Fechar [Q]'); teclas.append(tVoltar, tSair); c.appendChild(teclas);
    const contatos = () => { const nomes = []; P.cel.msgs.forEach(m => { if (!nomes.includes(m.de)) nomes.push(m.de); }); return nomes.reverse(); };
    function lista() {
      corpo.innerHTML = ''; const l = el('div', 'lista'); corpo.appendChild(el('div', '', 'Mensagens')).style.cssText = 'font-weight:bold;margin-bottom:4px';
      const cs = contatos(); if (!cs.length) l.appendChild(el('div', '', 'Nenhuma mensagem.'));
      cs.forEach(n => { const ult = P.cel.msgs.filter(m => m.de === n).slice(-1)[0], nl = P.cel.msgs.filter(m => m.de === n && !m.lida && !m.eu).length; const d = el('div'); d.append(el('b', '', n + (nl ? '  (' + nl + ')' : '')), document.createTextNode(ult.txt.slice(0, 34) + (ult.txt.length > 34 ? '…' : ''))); d.onclick = () => conversa(n); l.appendChild(d); });
      corpo.appendChild(l);
    }
    function conversa(n) {
      corpo.innerHTML = ''; corpo.appendChild(el('div', '', n)).style.cssText = 'font-weight:bold;margin-bottom:6px';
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
    abrirModal(c, aoFechar, true);
  };

  // ---------- tela de "clique para continuar" (quando o navegador nao trava o mouse sozinho) ----------
  U.clique = (txt, aoClicar) => {
    const d = el('div', 'clique'); d.append(document.createTextNode(txt || 'Clique para continuar'), el('small', '', 'Esc pausa'));
    d.onclick = () => { d.remove(); aoClicar && aoClicar(); };
    ui.modais.appendChild(d); return d;
  };
})(J.p2);
