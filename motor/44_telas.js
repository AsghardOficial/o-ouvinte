// telas.js — menu principal, lista de capitulos e as fotos usadas nelas (e no fundo da tela de vitoria).
// Tudo segue a mesma ideia: texto na esquerda, a cena inteira aparecendo na direita. O som e o assunto do jogo, entao o menu
// tem uma linha de som de verdade: cada toque e um barulho, e o que passa da linha tracejada ele ouve (motor/43_menu.js).
J.fotosTela = (() => {
  const boa = {}, pedindo = {}, MEIO = { t2c1: 98, c3: 88, t3: 86 }; // MEIO: que parte da foto aparece com o celular em pe
  const mini = id => (J.FOTOS_TELA && J.FOTOS_TELA[id]) || '', url = u => u ? 'url("' + u + '")' : '';
  const pode = () => !(J.cfg && J.cfg.d.semHD);
  function pedir(id, ok) { // a foto grande chega depois; ate la aparece a pequena, que vem dentro do jogo
    if (boa[id]) { ok && ok(boa[id]); return; } if (!pode() || !mini(id)) return; if (pedindo[id]) { ok && pedindo[id].push(ok); return; }
    const im = new Image(), u = (J.RAIZ || '') + 'assets/telas/' + id + '.webp'; pedindo[id] = ok ? [ok] : []; im.onload = () => { boa[id] = u; const l = pedindo[id]; delete pedindo[id]; l.forEach(f => f(u)); }; im.onerror = () => { delete pedindo[id]; }; im.src = u;
  }
  return { tem: id => !!mini(id), fundo(id) { pedir(id); return url(boa[id] || mini(id)); }, pedir, mini,
    // poe a foto num elemento: a pequena ja, a grande quando chegar (se ele ainda estiver com a mesma foto)
    por(el, id) { el.dataset.foto = id; el.style.setProperty('--fx', (MEIO[id] || 80) + '%'); el.style.backgroundImage = url(boa[id] || mini(id)); if (!boa[id]) pedir(id, u => { if (el.dataset.foto === id) el.style.backgroundImage = url(u); }); } };
})();

(() => {
  const st = document.createElement('style'); st.id = 'cssTelas';
  st.textContent = `
  :root{--mnX:calc(clamp(26px,5.2vw,92px) + env(safe-area-inset-left));--mnL:clamp(35px,8.7vh,50px);--mnT:clamp(21px,2.5vw,29px)}
  .mnSombra{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,rgba(2,4,8,.90) 0,rgba(2,4,8,.74) 22%,rgba(2,4,8,.34) 42%,rgba(2,4,8,0) 60%),linear-gradient(0deg,rgba(2,4,8,.62),rgba(2,4,8,0) 24%)}
  #menu.tela,#historia.tela,#lobby.tela,#clique.tela{display:block;padding:0;overflow:hidden;background:none;-webkit-backdrop-filter:none;backdrop-filter:none}#menu.tela.oculto,#historia.tela.oculto,#lobby.tela.oculto,#clique.tela.oculto{display:none}
  .mnCol{position:absolute;left:var(--mnX);top:0;bottom:0;width:min(420px,45vw);display:flex;flex-direction:column;justify-content:center;gap:clamp(6px,1.7vh,16px);padding-bottom:clamp(18px,5vh,40px)}
  #menu .mnLogo{margin:0 0 0 -.03em;font:400 clamp(46px,min(7.4vw,17vh),104px)/.92 'Special Elite','Courier New',monospace;letter-spacing:-.03em;color:#f1ece6;text-shadow:.018em .012em 0 rgba(232,0,30,.72),0 0 34px rgba(0,0,0,.8);white-space:nowrap;text-transform:none;animation:none;background:none;-webkit-text-fill-color:currentColor}
  .mnOnda{display:block;width:100%;max-width:400px;height:clamp(26px,7vh,44px);pointer-events:none}
  .mnLista{display:flex;flex-direction:column;align-items:flex-start;animation:mnEntra .34s cubic-bezier(.2,.8,.25,1) both}
  @keyframes mnEntra{from{opacity:0;transform:translateX(-14px)}to{opacity:1;transform:none}}
  #menu .mnLista .mnOp,#historia .cpOp,:is(#lobby,#clique) .mnCol .mnOp{position:relative;display:flex;align-items:center;gap:10px;width:auto;min-width:0;min-height:var(--mnL);margin:0;padding:0 18px 0 0;border:0;border-radius:0;background:none;box-shadow:none;text-align:left;font:500 var(--mnT)/1 'Barlow Condensed',Arial,sans-serif;letter-spacing:.005em;text-transform:none;color:#cdc7c0;text-shadow:0 1px 10px rgba(0,0,0,.9);cursor:pointer;transition:color .14s,transform .2s cubic-bezier(.2,.8,.25,1);transform:none}
  #menu .mnLista .mnOp::before,#historia .cpOp::before,:is(#lobby,#clique) .mnCol .mnOp::before{content:"";position:absolute;left:-17px;top:50%;width:3px;height:0;background:var(--sangue);transform:translateY(-50%);transition:height .2s cubic-bezier(.2,.8,.25,1);box-shadow:0 0 12px rgba(232,0,30,.8)}#menu .mnLista .mnOp::after,:is(#lobby,#clique) .mnCol .mnOp::after{content:none}
  #menu .mnLista .mnOp:hover,#menu .mnLista .mnOp:focus-visible,#menu .mnLista .mnOp:active,:is(#lobby,#clique) .mnCol .mnOp:hover,:is(#lobby,#clique) .mnCol .mnOp:focus-visible,:is(#lobby,#clique) .mnCol .mnOp:active{color:#fff;transform:translateX(5px)}#menu .mnLista .mnOp:hover::before,#menu .mnLista .mnOp:focus-visible::before,#menu .mnLista .mnOp:active::before,:is(#lobby,#clique) .mnCol .mnOp:hover::before,:is(#lobby,#clique) .mnCol .mnOp:focus-visible::before,:is(#lobby,#clique) .mnCol .mnOp:active::before{height:62%}
  #menu .mnLista .mnOp:focus-visible,#historia .cpOp:focus-visible,:is(#lobby,#clique) .mnCol .mnOp:focus-visible{outline:2px solid #fff;outline-offset:3px}
  #menu .mnOp small{font:400 clamp(15px,1.55vw,17px)/1 'Barlow Condensed',Arial,sans-serif;color:#9b948d}#menu .mnOp .moeda{width:18px;height:18px;margin-right:4px}
  #menu .mnLista .mnForte,#historia .cpJogar,:is(#lobby,#clique) .mnCol .mnForte{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:5px;width:min(330px,100%);min-height:clamp(52px,12.4vh,68px);margin:2px 0 clamp(4px,1.4vh,12px);padding:9px 20px 8px;border:0;border-radius:7px;background:linear-gradient(180deg,#f0203a,#bd0019);box-shadow:0 8px 28px rgba(200,0,26,.34),inset 0 1px 0 rgba(255,255,255,.22);text-align:left;color:#fff;cursor:pointer;transition:filter .15s,transform .15s;text-shadow:none}
  #menu .mnLista .mnForte b,#historia .cpJogar b,:is(#lobby,#clique) .mnCol .mnForte b{font:400 clamp(20px,2.1vw,25px)/1 'Special Elite','Courier New',monospace;color:#fff;letter-spacing:0;text-transform:none}#menu .mnLista .mnForte small,:is(#lobby,#clique) .mnCol .mnForte small{font:500 clamp(15px,1.55vw,17px)/1.05 'Barlow Condensed',Arial,sans-serif;color:#ffd9dc;white-space:normal}
  #menu .mnLista .mnForte:hover,#historia .cpJogar:hover,:is(#lobby,#clique) .mnCol .mnForte:hover{filter:brightness(1.12)}#menu .mnLista .mnForte:active,#historia .cpJogar:active,:is(#lobby,#clique) .mnCol .mnForte:active{transform:scale(.98)}#menu .mnForte::before,#menu .mnForte::after,#lobby .mnForte::before,#lobby .mnForte::after{content:none}
  .mnTopo{position:absolute;right:calc(18px + env(safe-area-inset-right));top:calc(14px + env(safe-area-inset-top));display:flex;gap:8px;align-items:center}
  #menu .mnTopo .mnPerfil,#menu .mnTopo .mnMoedas{display:flex;align-items:center;gap:9px;min-height:46px;margin:0;padding:4px 14px 4px 5px;border:1px solid rgba(210,214,226,.16);border-radius:25px;background:rgba(6,9,15,.62);color:#e9e4de;cursor:pointer;box-shadow:none;transition:border-color .15s,background .15s}
  #menu .mnTopo .mnPerfil:hover,#menu .mnTopo .mnMoedas:hover{border-color:rgba(232,0,30,.75);background:rgba(20,8,12,.7)}#menu .mnTopo .mnMoedas{padding:4px 15px 4px 11px;font:600 18px/1 'Barlow Condensed',Arial,sans-serif;font-variant-numeric:tabular-nums}
  #menu .mnPerfil .avatar{width:36px;height:36px;flex:none}#menu .mnPerfil input{display:block;width:9ch;padding:0;border:0;background:none;box-shadow:none;color:#f1ece6;font:600 17px/1.1 'Barlow Condensed',Arial,sans-serif;pointer-events:none;text-overflow:ellipsis;min-height:0;height:auto}#menu .mnPerfil em{display:block;font:400 14px/1 'Barlow Condensed',Arial,sans-serif;color:#a29b94}#menu .mnPerfil.on em{color:#8fd4a4}
  .mnPe{position:absolute;left:calc(var(--mnX) + 58px);right:calc(18px + env(safe-area-inset-right));bottom:calc(9px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:20px;font:400 15px/1 'Barlow Condensed',Arial,sans-serif;color:#8f8982}
  #menu .mnPe button{white-space:nowrap;min-height:32px;width:auto;margin:0;padding:0;border:0;background:none;box-shadow:none;font:500 16px/1 'Barlow Condensed',Arial,sans-serif;color:#a8a29b;text-transform:none;letter-spacing:0;text-shadow:0 1px 8px #000;cursor:pointer}#menu .mnPe button:hover{color:#fff}
  #menu .mnPe .mnEst{display:flex;gap:16px;margin-left:auto;text-shadow:0 1px 8px #000}#menu .mnEst .chip{display:flex;align-items:center;gap:6px;padding:0;border:0;background:none;box-shadow:none;font:400 15px/1 'Barlow Condensed',Arial,sans-serif;color:#9d968f;text-transform:none;letter-spacing:0}#menu .mnEst .chip.oculto{display:none}#menu .mnEst .chip em{font-style:normal}
  body[data-tela=menu] #amigosCanto,body[data-tela=lobby] #amigosCanto{left:var(--mnX);bottom:calc(5px + env(safe-area-inset-bottom))}body[data-tela=menu] .amigosBola,body[data-tela=lobby] .amigosBola{width:42px;height:42px;margin-left:-2px}body[data-tela=menu] .amigosBola svg,body[data-tela=lobby] .amigosBola svg{width:20px;height:20px}
  .mnCodigo{display:flex;gap:8px;margin:clamp(4px,1.6vh,12px) 0;width:min(330px,100%)}#menu .mnCodigo input{flex:1;min-width:0;min-height:50px;padding:0 14px;border:1px solid rgba(210,214,226,.24);border-radius:7px;background:rgba(6,9,15,.7);color:#fff;font:400 22px/1 'Special Elite','Courier New',monospace;letter-spacing:.14em;text-transform:uppercase}#menu .mnCodigo input::placeholder{letter-spacing:0;color:#8d867f;font-size:17px;text-transform:none}#menu .mnCodigo button{min-height:50px;width:auto;margin:0;padding:0 18px;border-radius:7px}
  #menu .mnLista h2{margin:0 0 clamp(4px,1.4vh,12px);font:400 clamp(24px,2.5vw,30px)/1.05 'Special Elite','Courier New',monospace;color:#f1ece6;text-transform:none;letter-spacing:0}
  #menu .msg{margin:0;min-height:0;font:500 16px/1.25 'Barlow Condensed',Arial,sans-serif;color:#ffb0b6;text-shadow:0 1px 8px #000}#menu .msg.ok{color:#9fe0b2}#menu .msg:empty{display:none}
  /* sala online */
  .lbCol{gap:clamp(5px,1.5vh,13px);align-items:flex-start;padding-bottom:clamp(50px,11vh,64px)}.lbCodigo>span,.lbCampo>span{display:block;margin-bottom:clamp(3px,1vh,11px);font:500 16px/1.1 'Barlow Condensed',Arial,sans-serif;color:#a29b94}.lbCodigo>div{display:flex;align-items:center;gap:14px}
  #lobby #lobbyCod{padding:0;border:0;background:none;box-shadow:none;font:400 clamp(40px,min(6vw,13.5vh),76px)/.95 'Special Elite','Courier New',monospace;letter-spacing:.06em;color:#f1ece6;text-shadow:.018em .012em 0 rgba(232,0,30,.72)}
  #lobby #bCopiar{width:auto;min-height:42px;margin:0;padding:0 16px;border:1px solid rgba(210,214,226,.26);border-radius:21px;background:rgba(6,9,15,.62);box-shadow:none;font:500 17px/1 'Barlow Condensed',Arial,sans-serif;color:#e9e4de;text-transform:none;letter-spacing:0}#lobby #bCopiar:hover{border-color:rgba(232,0,30,.8)}
  .lbAjuda{margin:0;max-width:36ch;font:400 clamp(15px,1.6vw,17px)/1.3 'Barlow Condensed',Arial,sans-serif;color:#b9b3ac;text-shadow:0 1px 8px #000}.lbAjuda.oculto{display:none}
  .lbCampo{display:block;width:min(330px,100%)}.lbCampo.oculto{display:none}#lobby .lbCampo select{width:100%;min-height:46px;margin:0;padding:0 38px 0 14px;border:1px solid rgba(210,214,226,.24);border-radius:7px;background-color:rgba(6,9,15,.72);color:#f1ece6;font:500 18px/1.2 'Barlow Condensed',Arial,sans-serif;text-overflow:ellipsis}
  .lbModo{margin:0;max-width:30ch;font:500 clamp(19px,2.1vw,24px)/1.2 'Barlow Condensed',Arial,sans-serif;color:#f1ece6}.lbEspera{margin:0;font:400 17px/1.3 'Barlow Condensed',Arial,sans-serif;color:#b9b3ac}.lbEspera.oculto,.lbModo.oculto{display:none}
  #lobby .mnForte.oculto{display:none}#lobby .msg{margin:0;font:500 16px/1.25 'Barlow Condensed',Arial,sans-serif;color:#e9e4de;text-shadow:0 1px 8px #000;max-width:36ch}#lobby .msg:empty{display:none}
  .lbPlacas{position:absolute;inset:0;margin:0;padding:0;list-style:none;pointer-events:none}#lobby .lbPlacas li{animation:none!important;position:absolute;left:0;top:0;display:block;width:150px;margin:0 0 0 -75px;padding:0;border:0;border-radius:0;background:none;box-shadow:none;text-align:center;opacity:0;transition:opacity .4s;will-change:transform;text-shadow:0 1px 3px #000,0 0 14px #000}#lobby .lbPlacas li.ve{opacity:1}
  .lbPlacas b{display:block;font:600 clamp(18px,1.9vw,22px)/1.1 'Barlow Condensed',Arial,sans-serif;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lbPlacas small{display:block;font:400 15px/1.15 'Barlow Condensed',Arial,sans-serif;color:#c2bcb5}.lbPlacas li.eu b{color:#ffd9dc}
  /* pausa: a cena parada aparece na direita */
  body[data-tela=clique] #hud{visibility:hidden}#clique .mnSombra{background:linear-gradient(90deg,rgba(2,4,8,.95) 0,rgba(2,4,8,.84) 27%,rgba(2,4,8,.44) 52%,rgba(2,4,8,.16) 78%),linear-gradient(0deg,rgba(2,4,8,.7),rgba(2,4,8,0) 26%)}
  .psCol{gap:0;width:min(450px,48vw)}.psCap{margin:0 0 9px;font:500 clamp(17px,1.8vw,20px)/1.1 'Barlow Condensed',Arial,sans-serif;color:#a29b94}#clique #cliqueTitulo{margin:0 0 0 -.03em;font:400 clamp(40px,min(5.6vw,13.5vh),74px)/.98 'Special Elite','Courier New',monospace;letter-spacing:-.02em;color:#f1ece6;text-shadow:.018em .012em 0 rgba(232,0,30,.72),0 0 34px rgba(0,0,0,.8);text-wrap:balance}
  .psAgora{position:relative;margin:clamp(12px,3.4vh,26px) 0 0;padding:2px 0 2px 16px}.psAgora.oculto{display:none}.psAgora::before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--sangue)}.psAgora p{margin:0;font:500 clamp(19px,2.05vw,24px)/1.2 'Barlow Condensed',Arial,sans-serif;color:#f1ece6;text-wrap:pretty}.psAgora p:empty{display:none}
  .psPassos{display:flex;align-items:center;gap:6px;margin-top:10px}.psAgora p:empty+.psPassos{margin-top:0}.psPassos i{width:22px;height:5px;border-radius:2px;background:rgba(210,214,226,.2)}.psPassos i.feito{background:#cfc5b2}.psPassos i.agora{background:var(--sangue)}.psPassos span{margin-left:8px;font:400 17px/1 'Barlow Condensed',Arial,sans-serif;color:#a29b94}.psPassos:empty{display:none}
  #clique .mnLista{margin-top:clamp(16px,4.6vh,36px)}#clique .atalhos{position:absolute;right:24px;bottom:18px;display:flex;flex-wrap:wrap;margin:0;gap:8px 18px;font:400 17px/1 'Barlow Condensed',Arial,sans-serif;color:#b9b3ac;text-shadow:0 1px 8px #000}#clique .atalhos span{display:flex;align-items:center;gap:7px}#clique .atalhos kbd{height:27px;min-width:30px;font:500 15px/1 'Barlow Condensed',Arial,sans-serif;background:rgba(6,9,15,.7);border-color:rgba(210,214,226,.3)}.celular #clique .atalhos{display:none}
  /* capitulos */
  body[data-tela=historia] #amigosCanto{display:none}
  .cpFoto{position:absolute;inset:0;background:#05070b 70% 50%/cover no-repeat;opacity:0;transition:opacity .55s;will-change:opacity,transform}.cpFoto.ve{opacity:1;animation:cpAnda 26s linear both}@keyframes cpAnda{from{transform:scale(1.02)}to{transform:scale(1.10) translateX(-1.2%)}}
  #historia .mnSombra{background:linear-gradient(90deg,rgba(2,4,8,.93) 0,rgba(2,4,8,.82) 26%,rgba(2,4,8,.38) 46%,rgba(2,4,8,0) 64%),linear-gradient(0deg,rgba(2,4,8,.5),rgba(2,4,8,0) 22%),linear-gradient(180deg,rgba(2,4,8,.62) 0,rgba(2,4,8,.40) 11%,rgba(2,4,8,0) 26%);transition:background-color .4s}#historia.fechado .mnSombra{background-color:rgba(2,4,8,.62)}
  .cpCol{position:absolute;left:var(--mnX);top:0;bottom:0;width:min(440px,48vw);display:flex;flex-direction:column;padding:calc(12px + env(safe-area-inset-top)) 0 calc(12px + env(safe-area-inset-bottom))}
  .cpTopo{display:flex;align-items:center;gap:clamp(12px,1.8vw,26px);flex:none;margin-bottom:clamp(8px,2.6vh,26px)}
  #historia #bHistVoltar{display:grid;place-items:center;width:44px;height:44px;min-height:44px;min-width:44px;margin:0 0 0 -10px;padding:0;border:0;border-radius:50%;background:none;box-shadow:none;color:#d8d2cb;cursor:pointer}#historia #bHistVoltar:hover{background:rgba(255,255,255,.08);color:#fff}#historia #bHistVoltar svg{width:26px;height:26px}
  #historia .cpAba{position:relative;min-height:44px;width:auto;margin:0;padding:0 1px;border:0;border-radius:0;background:none;box-shadow:none;font:500 clamp(18px,1.9vw,22px)/1 'Barlow Condensed',Arial,sans-serif;color:#918a83;text-transform:none;letter-spacing:0;white-space:nowrap;cursor:pointer;transition:color .15s}#historia .cpAba:hover{color:#ddd7d0}#historia .cpAba.on{color:#fff}
  #historia .cpAba::after{content:"";position:absolute;left:0;right:0;bottom:6px;height:2px;background:var(--sangue);transform:scaleX(0);transform-origin:0 50%;transition:transform .25s cubic-bezier(.2,.8,.25,1)}#historia .cpAba.on::after{transform:none}
  #cpAbas{display:flex;gap:clamp(16px,2vw,34px)}
  .cpCorpo{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:2px 10px 8px 18px;margin-left:-18px;scrollbar-width:none;display:flex;flex-direction:column}.cpCorpo::-webkit-scrollbar{display:none}.cpCorpo>.cpLista{margin:auto 0;animation:mnEntra .3s cubic-bezier(.2,.8,.25,1) both}
  .cpItem{border-top:1px solid rgba(210,214,226,.10)}.cpItem:first-child{border-top:0}
  #historia .cpOp{width:100%;min-height:clamp(42px,9.6vh,56px);padding:0;font-size:clamp(20px,2.2vw,26px)}#historia .cpOp i.n{flex:none;width:1.1em;font-style:normal;font-weight:400;color:#8d867f}#historia .cpOp span{flex:1;min-width:0}#historia .cpOp svg{flex:none;width:19px;height:19px;color:#8d867f}#historia .cpItem.feito .cpOp svg{color:#8fd4a4}#historia .cpItem.fechado .cpOp{color:#8a847d}
  #historia .cpItem.on .cpOp{color:#fff}#historia .cpItem.on .cpOp::before{height:56%}#historia .cpItem.on .cpOp i.n{color:#ff6a78}
  .cpMais{display:grid;grid-template-rows:0fr;transition:grid-template-rows .3s cubic-bezier(.2,.8,.25,1)}.cpItem.on .cpMais{grid-template-rows:1fr}.cpMais>div{overflow:hidden;min-height:0}.cpMais p{margin:0 0 10px;max-width:40ch;font:400 clamp(16px,1.6vw,18px)/1.32 'Barlow Condensed',Arial,sans-serif;color:#cfc9c2}
  .cpAcoes{display:flex;flex-wrap:wrap;align-items:center;gap:8px 18px;padding:0 0 clamp(10px,2.6vh,18px) 1px}
  #historia .cpAcoes .cpJogar{width:auto;min-height:48px;margin:0;padding:3px 24px 0}#historia .cpAcoes .cpLink{width:auto;min-height:44px;margin:0;padding:0;border:0;background:none;box-shadow:none;font:500 17px/1 'Barlow Condensed',Arial,sans-serif;color:#b9b3ac;text-transform:none;letter-spacing:0;text-decoration:underline;text-decoration-color:rgba(232,0,30,.7);text-underline-offset:5px;cursor:pointer}#historia .cpAcoes .cpLink:hover{color:#fff}
  .cpNota{margin:0;padding:clamp(9px,2.4vh,16px) 0 0;border-top:1px solid rgba(210,214,226,.10);font:400 16px/1.3 'Barlow Condensed',Arial,sans-serif;color:#97908a}
  .cpTrava{display:flex;align-items:center;gap:8px;font:500 17px/1.2 'Barlow Condensed',Arial,sans-serif;color:#b9b3ac}
  .cpGrupo{margin:0 0 16px}.cpGrupo h3{margin:0 0 7px;font:500 clamp(18px,1.9vw,22px)/1.1 'Barlow Condensed',Arial,sans-serif;color:#efe9e3;text-transform:none;letter-spacing:0}.cpGrupo h3 small{margin-left:8px;font-size:.8em;color:#97908a;font-weight:400}.cpGrupo>p{margin:0;font:400 16px/1.35 'Barlow Condensed',Arial,sans-serif;color:#a29b94}
  .cpFichas{display:flex;flex-wrap:wrap;gap:7px}#historia .cpFichas button{width:auto;min-height:42px;margin:0;padding:0 14px;border:1px solid rgba(210,214,226,.18);border-radius:6px;background:rgba(8,11,18,.66);box-shadow:none;font:500 17px/1 'Barlow Condensed',Arial,sans-serif;color:#ddd7d0;text-transform:none;letter-spacing:0;cursor:pointer}#historia .cpFichas button:hover{border-color:rgba(232,0,30,.8);color:#fff}#historia .cpFichas button small{color:#97908a;font-size:15px;margin-left:6px}
  @media(max-aspect-ratio:1/1){
    :root{--mnX:calc(24px + env(safe-area-inset-left));--mnL:46px;--mnT:24px}
    .mnSombra,#historia .mnSombra{background:linear-gradient(0deg,rgba(2,4,8,.96) 0,rgba(2,4,8,.86) 34%,rgba(2,4,8,.34) 54%,rgba(2,4,8,0) 70%),linear-gradient(180deg,rgba(2,4,8,.66),rgba(2,4,8,0) 30%)}
    .mnCol{right:24px;width:auto;top:calc(76px + env(safe-area-inset-top));justify-content:flex-start;padding-bottom:calc(58px + env(safe-area-inset-bottom))}#menu .mnLogo{font-size:min(19vw,96px)}.mnCol .mnLista{margin-top:auto}#menu .mnLista .mnForte{width:100%}.mnCodigo{width:100%}
    #clique .mnSombra{background:linear-gradient(0deg,rgba(2,4,8,.97) 0,rgba(2,4,8,.88) 46%,rgba(2,4,8,.30) 74%,rgba(2,4,8,.1))}.psCol{top:auto;bottom:0;justify-content:flex-end;padding-bottom:calc(96px + env(safe-area-inset-bottom))}#clique .mnCol .mnLista{margin-top:22px;width:100%}
    .lbCol{top:auto;bottom:0;justify-content:flex-end;padding-bottom:calc(66px + env(safe-area-inset-bottom))}#lobby .mnForte{width:100%}.lbCampo{width:100%}
    .mnTopo{left:18px;justify-content:space-between}.cpCol{right:24px;width:auto}.cpTopo{overflow-x:auto;scrollbar-width:none}.cpFoto{bottom:34%;background-position:var(--fx,80%) 50%}#historia .cpAba{font-size:17px}#cpAbas{flex:1;gap:9px;justify-content:space-between}.cpTopo{gap:8px}.lbPlacas.cheia small{display:none}#lobby .lbPlacas.cheia li{width:86px;margin-left:-43px}#menu .mnPe{gap:16px}#menu .mnPe .mnEst{gap:12px}#menu #hdChip{display:none}.cpCorpo>.cpLista{margin:auto 0 0}
  }
  @media(max-height:420px) and (min-aspect-ratio:1/1){#menu .mnLogo{font-size:52px}.mnOnda{height:24px}:root{--mnL:34px;--mnT:21px}#menu .mnLista .mnForte{min-height:48px}}
  @media(prefers-reduced-motion:reduce){.mnLista,.cpCorpo>.cpLista,.cpFoto.ve{animation:none!important}.cpFoto{transition:none}}`;
  document.head.appendChild(st);
})();

// ---------- menu ----------
J.telaMenu = (() => {
  const $ = id => document.getElementById(id); let api = null, cv = null, g = null, W = 0, H = 0, dpr = 1, barras = [], acum = 0, ouviu = 0, regua = null, fonte = 0;
  // o que o botao grande faz: comecar, continuar de onde parou ou abrir a lista
  function onde() {
    const c = J.cfg.d, n = J.HISTORIA.length, caps = J.T2 && J.T2.caps || [];
    if (c.capitulo <= n) { const k = Math.max(1, c.capitulo), novo = k === 1 && !(c.viuCaps || []).includes(1); return { txt: novo ? 'Começar' : 'Continuar', sub: J.HISTORIA[k - 1].titulo.replace(': ', ' · '), foto: 'c' + k, ir: () => api.capitulo(k) }; }
    const t = c.t2cap || 1, ck = (c.t2ck || {})[20 + t] | 0; if (caps[t - 1]) return { txt: 'Continuar', sub: 'Temporada 2 · ' + caps[t - 1].titulo.split(': ')[1] + (ck ? ', missão ' + ck : ''), foto: 't2c' + t, ir: () => J.T2.jogar(20 + t, ck > 0) };
    let salvo = null; try { salvo = JSON.parse(localStorage.getItem('ouvinte_parte2') || 'null'); } catch (e) {}
    if (J.p2 && J.p2.jogo) return { txt: salvo ? 'Continuar' : 'Jogar', sub: 'Temporada 3 · ' + (salvo ? 'dia ' + Math.min(salvo.dia || 1, 5) : 'A Torre de Kestrel Ridge'), foto: 't3', ir: () => api.parte2() };
    return { txt: 'Escolher capítulo', sub: 'Todos os capítulos completos', foto: 'c1', ir: () => $('bHistoria').onclick() };
  }
  const abrir = v => { $('mnPrincipal').classList.toggle('oculto', v); $('mnAmigos').classList.toggle('oculto', !v); if (v && !J.mobile) setTimeout(() => $('codigo').focus(), 60); };
  function iniciar(a) { // a: { capitulo(n), parte2(), cena }
    api = a; cv = $('mnOnda'); g = cv && cv.getContext('2d'); $('bContinuar').onclick = () => onde().ir(); $('bJogarAmigos').onclick = () => abrir(true); $('bAmigosVoltar').onclick = () => abrir(false); $('bMoedas').onclick = () => $('bLoja').onclick();
    const m = $('menu'); m.addEventListener('pointerdown', e => barulho(e, e.target.closest('button,.mnPerfil,input') ? 0.74 : 0.92)); if (!J.mobile) m.addEventListener('pointerover', e => { if (e.target.closest('.mnOp,.mnForte')) barulho(e, 0.30); });
  }
  function barulho(e, f) { if (api && api.cena) api.cena.ouvir(e.clientX / innerWidth, e.clientY / innerHeight, f * (0.92 + Math.random() * 0.16)); if (f > 0.55) ouviu = 1; }
  function atualizar() { const o = onde(); $('bContinuar').querySelector('b').textContent = o.txt; $('histInfo').textContent = o.sub; $('moedasMenu').textContent = (J.cfg.d.moedas | 0).toLocaleString('pt-BR'); if (J.fotosTela) J.fotosTela.pedir(o.foto); }
  // o mostrador do radio embaixo do letreiro: a escala de latao parada e, em cima dela, o som andando para a esquerda.
  // cada toque no menu e um barulho; passou da linha tracejada (o que ele ouve), a barra fica vermelha
  function escala() {
    const k = document.createElement('canvas'), c = k.getContext('2d'); k.width = cv.width; k.height = cv.height; c.setTransform(dpr, 0, 0, dpr, 0, 0); const y = Math.round(H * 0.52) + 0.5;
    c.strokeStyle = 'rgba(214,172,102,.80)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); for (let i = 0; i <= 100; i++) { const x = Math.min(W - 0.5, Math.round(i * W / 100) + 0.5); c.moveTo(x, y); c.lineTo(x, y + (i % 10 ? i % 5 ? 3 : 5 : 7.5)); } c.stroke();
    if (H >= 26) { c.fillStyle = 'rgba(222,186,122,.92)'; c.font = '600 11.5px "Barlow Condensed",Arial,sans-serif'; c.textBaseline = 'alphabetic'; for (let i = 0; i <= 5; i++) { c.textAlign = i ? i < 5 ? 'center' : 'right' : 'left'; c.fillText(String(88 + i * 4), i * W / 5, H - 0.5); } } return k;
  }
  function quadro(dt) {
    if (!g || !api) return; const r = cv.clientWidth, h = cv.clientHeight, d = Math.min(3, (window.devicePixelRatio || 1)); if (!r || !h) return; if (r !== W || h !== H || d !== dpr || !regua) { W = r; H = h; dpr = d; cv.width = Math.round(W * d); cv.height = Math.round(H * d); regua = escala(); if (!fonte && document.fonts) { fonte = 1; document.fonts.load('600 12px "Barlow Condensed"').then(() => { regua = null; }, () => {}); } }
    const passo = 4, n = Math.ceil(W / passo) + 2, nv = api.cena ? api.cena.nivel : 0, LIM = api.cena ? api.cena.LIMITE : 0.55; acum += dt; while (acum > 1 / 17) { acum -= 1 / 17; const v = Math.max(0.07 + 0.16 * Math.random() * Math.random() + 0.06 * Math.max(0, Math.sin(performance.now() / 730)), nv * (0.62 + 0.45 * Math.random())); barras.push(v, v > LIM && ouviu ? 1 : 0); if (v > LIM) ouviu = 0; } while (barras.length > n * 2) barras.splice(0, 2);
    const m = barras.length / 2, base = Math.round(H * 0.52) - 1, lx = (acum * 17) * passo; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.drawImage(regua, 0, 0, W, H);
    const yl = Math.round(base - base * LIM) + 0.5; g.strokeStyle = 'rgba(214,172,102,.38)'; g.lineWidth = 1; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(0, yl); g.lineTo(W, yl); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < m; i++) { const v = Math.min(1, barras[i * 2]), x = W - (m - i) * passo - lx + passo, al = Math.max(1.5, v * base), alt = v > LIM; if (x < -passo) continue; g.globalAlpha = Math.min(1, Math.max(0, x / 40)); g.fillStyle = alt ? '#ff5a3c' : '#e9c888'; g.fillRect(x, base - al, 2, al); if (barras[i * 2 + 1]) { g.fillStyle = '#ffe9c4'; g.beginPath(); g.arc(x + 1, Math.max(2.5, base - al - 4), 2, 0, 6.3); g.fill(); } }
    g.globalAlpha = 1;
  }
  return { iniciar, atualizar, quadro, onde, abrir };
})();

// ---------- capitulos ----------
J.telaCapitulos = (() => {
  const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }; let o = null, aba = 1, sel = {}, frente = 0, ultima = '';
  const primeira = t => String(t || '').split(/(?<=[.…!?])\s/)[0];
  function dados() { // tudo o que da para jogar, por temporada
    const c = J.cfg.d, n1 = J.HISTORIA.length, caps = J.T2 && J.T2.caps || [], t1ok = c.capitulo > n1, prox = c.t2cap || 1, ck = c.t2ck || {}, filme = (id, t) => ({ t, fn: () => J.filme.tocar(id, () => {}) });
    const T1 = J.HISTORIA.map((cap, i) => { const n = i + 1, livre = n <= c.capitulo, feito = n < c.capitulo, links = []; if (J.filme) { if (n === 1) links.push(filme('prologo', 'Ver o prólogo')); if (livre && n > 1) links.push(filme('cap' + n, 'Ver o filme')); if (n === n1 && t1ok) links.push({ t: 'Ver o final', fn: () => J.filme.tocar('epilogo', () => J.filme.tocar('creditos', () => {})) }); }
      return { n: String(n), titulo: cap.titulo.split(': ')[1] || cap.titulo, foto: 'c' + n, texto: cap.intro.slice(0, 2).join(' '), livre, feito, trava: 'Termine o capítulo ' + (n - 1) + ' para abrir', acoes: [{ t: feito ? 'Jogar de novo' : n === 1 && !(c.viuCaps || []).includes(1) ? 'Começar' : 'Jogar', forte: 1, fn: () => o.jogar(n) }], links }; });
    const T2 = caps.map((cap, i) => { const n = 21 + i, num = i + 1, livre = t1ok && num <= prox, feito = num < prox, s = Math.max(0, Math.min(5, ck[n] | 0)); return { n: String(num), titulo: cap.titulo.split(': ')[1] || cap.titulo, foto: 't2c' + num, texto: cap.resumo || '', livre, feito, trava: t1ok ? 'Termine o capítulo anterior para abrir' : 'Termine a Temporada 1 para abrir', acoes: s ? [{ t: 'Continuar na missão ' + s, forte: 1, fn: () => J.T2.jogar(n, true) }] : [{ t: feito ? 'Jogar de novo' : 'Jogar', forte: 1, fn: () => J.T2.jogar(n, false) }], links: s ? [{ t: 'Recomeçar', fn: () => J.T2.jogar(n, false) }] : [] }; });
    const falta = []; for (let k = caps.length + 1; k <= 4; k++) falta.push(k); if (falta.length) T2.nota = falta.length > 1 ? 'Os capítulos ' + falta.slice(0, -1).join(', ') + ' e ' + falta[falta.length - 1] + ' chegam nas próximas versões.' : 'O capítulo ' + falta[0] + ' chega nas próximas versões.';
    let salvo = null, fim = false, max = 1; try { salvo = JSON.parse(localStorage.getItem('ouvinte_parte2') || 'null'); fim = !!localStorage.getItem('ouvinte_parte2_fim'); max = Number(localStorage.getItem('ouvinte_parte2_max')) || 1; } catch (e) {}
    const T3 = J.p2 && J.p2.jogo ? [{ n: '', titulo: 'A Torre de Kestrel Ridge', foto: 't3', texto: 'Outubro de 2009. Você vigia a floresta sozinho, do alto de uma torre. São cinco dias e um epílogo.' + (fim ? '' : salvo ? ' Você parou no dia ' + Math.min(salvo.dia || 1, 5) + '.' : max > 1 ? ' Você já chegou ao dia ' + Math.min(max, 5) + '.' : ''), livre: t1ok, feito: fim, trava: 'Termine a Temporada 1 para abrir', acoes: [{ t: fim ? 'Jogar de novo' : salvo ? 'Continuar' : 'Jogar', forte: 1, fn: () => o.parte2() }], links: [] }] : [];
    return { 1: T1, 2: T2, 3: T3 };
  }
  function foto(id, fechado) { $('historia').classList.toggle('fechado', !!fechado); if (id === ultima) return; ultima = id; const a = $(frente ? 'cpFotoA' : 'cpFotoB'), b = $(frente ? 'cpFotoB' : 'cpFotoA'); frente = 1 - frente; if (J.fotosTela) J.fotosTela.por(a, id); a.classList.remove('ve'); void a.offsetWidth; a.classList.add('ve'); b.classList.remove('ve'); }
  function lista(L) {
    const box = $('capLista'); box.innerHTML = ''; const pad = Math.max(0, L.findIndex(x => x.livre && !x.feito)); if (sel[aba] === undefined || !L[sel[aba]]) sel[aba] = pad; const itens = [];
    const escolhe = i => { sel[aba] = i; itens.forEach((d, k) => { d.classList.toggle('on', k === i); d.firstChild.setAttribute('aria-expanded', k === i ? 'true' : 'false'); d.lastChild.inert = k !== i; }); foto(L[i].foto, !L[i].livre); };
    L.forEach((x, i) => {
      const d = el('div', 'cpItem' + (x.feito ? ' feito' : '') + (x.livre ? '' : ' fechado')), b = el('button', 'cpOp'); b.type = 'button'; if (x.n) b.appendChild(el('i', 'n', x.n)); b.appendChild(el('span', '', x.titulo)); if (x.feito || !x.livre) b.insertAdjacentHTML('beforeend', J.icone(x.feito ? 'check' : 'cadeado')); b.onclick = () => escolhe(i); d.appendChild(b);
      const m = el('div', 'cpMais'), q = el('div'), ac = el('div', 'cpAcoes'); q.appendChild(el('p', '', x.livre ? x.texto : primeira(x.texto))); if (x.livre) { x.acoes.forEach(a => { const y = el('button', 'cpJogar'); y.type = 'button'; y.appendChild(el('b', '', a.t)); y.onclick = a.fn; ac.appendChild(y); }); x.links.forEach(a => { const y = el('button', 'cpLink', a.t); y.type = 'button'; y.onclick = a.fn; ac.appendChild(y); }); } else if (x.trava) { const y = el('span', 'cpTrava', x.trava); ac.appendChild(y); if (x.links.length) x.links.forEach(a => { const z = el('button', 'cpLink', a.t); z.type = 'button'; z.onclick = a.fn; ac.appendChild(z); }); } if (ac.children.length) q.appendChild(ac); m.appendChild(q); d.appendChild(m); box.appendChild(d); itens.push(d);
    }); if (L.nota) box.appendChild(el('p', 'cpNota', L.nota)); if (L.length) escolhe(sel[aba]);
  }
  function colecao() {
    const box = $('capLista'), c = J.cfg.d; box.innerHTML = ''; const grupo = (t, q, vazio, itens, cl) => { const d = el('div', 'cpGrupo ' + cl), h = el('h3', '', t); h.appendChild(el('small', '', q)); d.appendChild(h); if (!itens.length) d.appendChild(el('p', '', vazio)); else { const f = el('div', 'cpFichas'); itens.forEach(([txt, fn]) => { const b = el('button', '', txt); b.type = 'button'; b.onclick = fn; f.appendChild(b); }); d.appendChild(f); } box.appendChild(d); };
    const nB = Object.keys(J.BILHETES).length, bl = (c.bilhetes || []).filter(id => J.BILHETES[id]), col = J.COLECAO_ORDEM.filter(id => (c.colecao || []).includes(id) && J.colecaoInfo(id)), fi = col.filter(id => J.FITAS[id]), fo = col.filter(id => !J.FITAS[id]), abre = id => { const inf = J.colecaoInfo(id); J.audio.som(J.FITAS[id] ? 'fita' : 'pagina'); J.ui.bilhete(inf[0], inf[1], null, id); }, curto = id => J.colecaoInfo(id)[0].replace(/^(Fita|Foto): /, '');
    grupo('Fitas gravadas', fi.length + ' de ' + Object.keys(J.FITAS).length, 'As fitas brilham pela casa. Ache uma para ouvir a gravação aqui.', fi.map(id => [curto(id), () => abre(id)]), 'fitas'); grupo('Fotos antigas', fo.length + ' de ' + Object.keys(J.FOTOS).length, 'As fotos da família Moura estão espalhadas pelos capítulos.', fo.map(id => [curto(id), () => abre(id)]), 'fotos'); grupo('Bilhetes', bl.length + ' de ' + nB, 'Quem passou pela casa deixou recados. Leia de novo por aqui.', bl.map(id => [J.BILHETES[id][0], () => J.ui.bilhete(J.BILHETES[id][0], J.BILHETES[id][1])]), 'papeis');
    if (J.colecaoCompleta && J.colecaoCompleta()) { const p = el('p', 'cpTrava', 'Coleção completa. O final da história mudou.'); box.prepend(p); } foto(J.fotosTela && J.fotosTela.tem('colecao') ? 'colecao' : 'c2', false);
  }
  function desenhar() {
    const D = dados(), ab = $('cpAbas'); ab.innerHTML = ''; [[1, 'Temporada 1'], [2, 'Temporada 2'], [3, 'Temporada 3'], [4, 'Coleção']].forEach(([k, t]) => { if (k < 4 && !D[k].length) return; const b = el('button', 'cpAba' + (k === aba ? ' on' : ''), t); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', k === aba ? 'true' : 'false'); b.onclick = () => { aba = k; desenhar(); }; ab.appendChild(b); });
    const bx = $('capLista'); bx.style.animation = 'none'; void bx.offsetWidth; bx.style.animation = ''; if (aba === 4) colecao(); else lista(D[aba]); $('cpCorpo').scrollTop = 0;
  }
  return { abrir(op) { o = op; const c = J.cfg.d; if (op.aba) aba = op.aba; else aba = c.capitulo > J.HISTORIA.length ? ((c.t2cap || 1) <= (J.T2 && J.T2.caps || []).length ? 2 : 3) : 1; sel = {}; ultima = ''; desenhar(); }, desenhar };
})();

// ---------- sala online: a placa com o nome fica no chao, na frente de cada jogador ----------
J.telaSala = (() => {
  const li = new Map(); let ul = null; const el = (t, x) => { const e = document.createElement(t); e.textContent = x; return e; };
  return {
    desenhar(L, eu, max, cena) {
      ul = document.getElementById('lobbyLista'); ul.classList.toggle('cheia', L.length > 2); ul.classList.toggle('lota', L.length > 3); const ids = new Set(L.map(p => p.id)); [...li.keys()].forEach(id => { if (!ids.has(id)) { li.get(id).remove(); li.delete(id); } });
      L.forEach((p, i) => { let d = li.get(p.id); if (!d) { d = document.createElement('li'); li.set(p.id, d); ul.appendChild(d); } d.textContent = ''; d.className = (p.id === eu ? 'eu' : '') + (d.dataset.ve ? ' ve' : ''); d.append(el('b', p.nome), el('small', p.id === eu ? (i ? 'Você' : 'Você criou a sala') : i ? 'Na sala' : 'Criou a sala')); }); cena.sala(L.length ? L : null);
    },
    quadro(cena) { const r = innerWidth, h = innerHeight; cena.placas().forEach(p => { const d = li.get(p.id); if (!d) return; d.style.transform = 'translate(' + (p.x * r).toFixed(1) + 'px,' + Math.min(h - 54, p.y * h + 4).toFixed(1) + 'px)'; if (p.pronto && !d.dataset.ve) { d.dataset.ve = '1'; d.classList.add('ve'); } }); }
  };
})();
