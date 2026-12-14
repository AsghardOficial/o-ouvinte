// parte2/pc.js — o computador da cabine: um sistema de 2009 da companhia (inicializacao, login, area de trabalho),
// com registros de observacao, ocorrencias, mensagens, clima, relatorios, fichas de funcionarios, documentos,
// arquivos antigos bloqueados e, no ultimo dia, a comparacao entre as fitas e os relatorios oficiais.
// Visual: monitor de tubo bege com vidro curvo, tema verde da companhia, papel de parede de serra ao entardecer,
// icones desenhados, janelas com barra de titulo, menu Iniciar e barra de tarefas com relogio.
(function (P) {
  const PC = P.pcOS = { aberto: false, ligado: false, logado: false };
  const el = (...a) => P.ui.el(...a);
  // ---------------------------------------------------------------- icones (svg desenhado a mao)
  const G = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const SVG = (defs, corpo) => `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${corpo}</svg>`;
  const ICONES = {
    registrar: SVG(G('rA', '#fffef6', '#e4dfc8') + G('rB', '#f6c24a', '#d0861c'), '<rect x="9" y="5" width="27" height="37" rx="2" fill="url(#rA)" stroke="#7a7460"/><rect x="9" y="5" width="27" height="6" fill="#5a8a6a"/><g stroke="#9ab0c8" stroke-width="1.4"><path d="M13 17h18M13 22h18M13 27h18M13 32h12"/></g><path d="M41 15l4 4-17 17-6 2 2-6z" fill="url(#rB)" stroke="#7a4a10"/><path d="M22 34l-2 6 6-2z" fill="#3a2a1a"/>'),
    ocorrencias: SVG(G('oA', '#c89a5a', '#8a5a2a') + G('oB', '#ffffff', '#e8e8e0'), '<rect x="8" y="6" width="32" height="38" rx="3" fill="url(#oA)" stroke="#5a3a1a"/><rect x="12" y="11" width="24" height="30" fill="url(#oB)"/><rect x="17" y="3" width="14" height="7" rx="2" fill="#9aa0a4" stroke="#4a4e52"/><g fill="#2f7a4c"><circle cx="16" cy="18" r="1.8"/><circle cx="16" cy="25" r="1.8"/><circle cx="16" cy="32" r="1.8"/></g><g stroke="#555" stroke-width="1.6"><path d="M20 18h12M20 25h12M20 32h9"/></g>'),
    mensagens: SVG(G('mA', '#fdfdf8', '#dcd8c4') + G('mB', '#f0ecd8', '#c8c2a8'), '<rect x="4" y="11" width="40" height="28" rx="2" fill="url(#mA)" stroke="#6a6450"/><path d="M4 13l20 15 20-15" fill="url(#mB)" stroke="#6a6450"/><path d="M4 39l15-13M44 39L29 26" stroke="#8a8470" fill="none"/><rect x="33" y="14" width="8" height="9" fill="#c0392b" opacity=".85"/>'),
    clima: SVG(G('cA', '#ffe27a', '#f0a020') + G('cB', '#ffffff', '#c8d4e0'), '<circle cx="18" cy="18" r="9" fill="url(#cA)" stroke="#c07810"/><g stroke="#f0b030" stroke-width="2.4" stroke-linecap="round"><path d="M18 3v4M3 18h4M7 7l3 3M29 7l-3 3M7 29l3-3"/></g><path d="M14 40c-5 0-8-3-8-7s3-7 7-7c1-5 5-8 10-8 6 0 10 4 11 9 4 0 7 3 7 6.5S38 40 34 40z" fill="url(#cB)" stroke="#7a8a9a"/>'),
    relatorios: SVG(G('lA', '#fffef6', '#e0dcc6'), '<path d="M10 4h20l8 8v32H10z" fill="url(#lA)" stroke="#7a7460"/><path d="M30 4v8h8" fill="#d8d2b8" stroke="#7a7460"/><rect x="15" y="30" width="4" height="9" fill="#2f7a4c"/><rect x="21" y="24" width="4" height="15" fill="#d08a2a"/><rect x="27" y="19" width="4" height="20" fill="#3a6aa8"/><path d="M14 16h12M14 20h8" stroke="#888" stroke-width="1.4"/>'),
    funcionarios: SVG(G('fA', '#7aa8d8', '#2a5a9a') + G('fB', '#8ac88a', '#2f7a4c') + G('fC', '#f4d0a8', '#d8a070'), '<circle cx="30" cy="15" r="7" fill="url(#fC)" stroke="#8a5a30"/><path d="M18 40c0-9 5-14 12-14s12 5 12 14z" fill="url(#fA)" stroke="#1a3a6a"/><circle cx="17" cy="19" r="7" fill="url(#fC)" stroke="#8a5a30"/><path d="M5 44c0-9 5-14 12-14s12 5 12 14z" fill="url(#fB)" stroke="#1a4a2a"/>'),
    documentos: SVG(G('dA', '#ffe08a', '#e0a830') + G('dB', '#ffd060', '#c88a18'), '<path d="M4 12h14l4 4h22v24H4z" fill="url(#dA)" stroke="#9a6a10"/><rect x="10" y="10" width="26" height="18" fill="#fff" stroke="#aaa" transform="rotate(-6 23 19)"/><path d="M4 20h40l-3 20H7z" fill="url(#dB)" stroke="#9a6a10"/>'),
    antigo: SVG(G('aA', '#b89a6a', '#7a5a34') + G('aB', '#d8c8a0', '#a88a5a'), '<rect x="6" y="16" width="36" height="26" rx="2" fill="url(#aA)" stroke="#4a3418"/><rect x="4" y="9" width="40" height="9" rx="2" fill="url(#aB)" stroke="#4a3418"/><rect x="18" y="23" width="12" height="5" rx="2" fill="#3a2a14"/><circle cx="36" cy="36" r="8" fill="#c0392b" stroke="#6a1a10"/><path d="M33 33l6 6M39 33l-6 6" stroke="#fff" stroke-width="2"/>'),
    comparar: SVG(G('pA', '#fffef6', '#e0dcc6') + G('pB', '#3a2a1a', '#1a1208'), '<rect x="3" y="8" width="20" height="28" fill="url(#pA)" stroke="#7a7460"/><path d="M7 14h12M7 18h12M7 22h9" stroke="#888" stroke-width="1.3"/><rect x="25" y="12" width="20" height="28" rx="2" fill="url(#pB)" stroke="#000"/><circle cx="31" cy="22" r="3" fill="#ddd"/><circle cx="39" cy="22" r="3" fill="#ddd"/><rect x="29" y="30" width="12" height="5" fill="#c8a060"/><path d="M14 42h20M30 38l4 4-4 4M18 38l-4 4 4 4" stroke="#c0392b" stroke-width="2.4" fill="none"/>'),
    pc: SVG(G('kA', '#e8e2cc', '#b8b096') + G('kB', '#3a8a5a', '#1a4a30'), '<rect x="5" y="6" width="38" height="28" rx="3" fill="url(#kA)" stroke="#6a6450"/><rect x="9" y="10" width="30" height="20" fill="url(#kB)"/><rect x="18" y="34" width="12" height="4" fill="#b8b096"/><rect x="12" y="38" width="24" height="4" rx="1" fill="url(#kA)" stroke="#6a6450"/>')
  };
  const PINHO = '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><path d="M24 3l9 12h-5l8 10h-6l9 11H9l9-11h-6l8-10h-5z" fill="#2f7a4c" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><rect x="21" y="36" width="6" height="8" fill="#7a4a20" stroke="#fff" stroke-width="2"/></svg>';
  const FOTO = '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="ft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ab0d0"/><stop offset=".62" stop-color="#d8b080"/><stop offset=".63" stop-color="#2a5a3a"/><stop offset="1" stop-color="#1a3a26"/></linearGradient></defs><rect width="48" height="48" fill="url(#ft)"/><path d="M0 32l8-9 6 6 9-12 10 11 6-5 9 9z" fill="#3a6a4a"/><path d="M6 32l3-8 3 8zM34 33l3-9 3 9zM40 34l2-6 2 6z" fill="#1a3a26"/></svg>';
  const REDE = '<svg viewBox="0 0 24 24"><rect x="2" y="9" width="9" height="7" fill="#cfe4f4" stroke="#24445a"/><rect x="13" y="4" width="9" height="7" fill="#cfe4f4" stroke="#24445a"/><path d="M6 16v4h12v-9" stroke="#24445a" fill="none"/><circle cx="18" cy="18" r="5" fill="#d03020" stroke="#fff"/><path d="M15.8 15.8l4.4 4.4M20.2 15.8l-4.4 4.4" stroke="#fff" stroke-width="1.6"/></svg>';
  const SOM = '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z" fill="#e8e8e0" stroke="#333"/><path d="M15 8c2 2 2 6 0 8M17.5 5.5c3.5 3.5 3.5 9.5 0 13" stroke="#e8e8e0" stroke-width="1.6" fill="none"/></svg>';
  const ic = id => ICONES[id] || ICONES.pc;

  const CSS = `
  #p2 .crt{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 42%,#1d1b17 0,#070706 72%);pointer-events:auto;user-select:none}
  #p2 .crt .moldura{position:relative;box-sizing:border-box;width:min(1100px,96vw,calc(94vh*4/3));aspect-ratio:4/3;padding:3.4% 3.8% 6%;background:linear-gradient(162deg,#e6dfca 0%,#d3cbb2 42%,#bdb49a 100%);border-radius:26px 26px 32px 32px;box-shadow:0 40px 90px rgba(0,0,0,.85),inset 0 2px 1px rgba(255,255,255,.75),inset 0 -9px 18px rgba(0,0,0,.22),inset 0 0 0 1px rgba(0,0,0,.18)}
  #p2 .crt .moldura::before{content:'';position:absolute;left:2.4%;right:2.4%;top:2.2%;bottom:4.6%;border-radius:20px;background:#191a18;box-shadow:inset 0 4px 10px rgba(0,0,0,.6),0 1px 0 rgba(255,255,255,.55)}
  #p2 .crt .tela{position:relative;width:100%;height:100%;border-radius:16px/20px;overflow:hidden;background:#000;font-family:Tahoma,Verdana,'DejaVu Sans',sans-serif;color:#111;container-type:size;font-size:clamp(12px,2.5cqh,17px);z-index:1}
  #p2 .crt .tela::after{content:'';position:absolute;inset:0;pointer-events:none;z-index:80;border-radius:inherit;
    background:radial-gradient(ellipse 60% 40% at 26% 14%,rgba(255,255,255,.11),rgba(255,255,255,0) 70%),repeating-linear-gradient(0deg,rgba(0,0,0,.07) 0 1px,rgba(0,0,0,0) 1px 3px),radial-gradient(ellipse at center,rgba(0,0,0,0) 60%,rgba(0,0,0,.5) 100%);
    box-shadow:inset 0 0 50px rgba(0,0,0,.55),inset 0 0 3px rgba(255,255,255,.25);animation:p2tremula .14s steps(2) infinite}
  @keyframes p2tremula{0%{opacity:.96}100%{opacity:1}}
  #p2 .crt .rodape{position:absolute;left:4.5%;right:4.5%;bottom:1.1%;height:3.4%;display:flex;align-items:center;justify-content:space-between;pointer-events:none}
  #p2 .crt .marca{font:700 clamp(8px,1.25vh,12px) Tahoma,sans-serif;letter-spacing:.34em;color:#776f5c;text-shadow:0 1px 0 rgba(255,255,255,.6)}
  #p2 .crt .botoesM{display:flex;gap:10px;align-items:center}
  #p2 .crt .botoesM i{width:clamp(8px,1.3vh,13px);height:clamp(5px,.8vh,8px);border-radius:3px;background:linear-gradient(#cfc7ae,#a8a088);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 1px 1px rgba(0,0,0,.3)}
  #p2 .crt .botoesM b{width:clamp(5px,.8vh,8px);height:clamp(5px,.8vh,8px);border-radius:50%;background:#3aff6a;box-shadow:0 0 6px #3aff6a,0 0 2px #fff}
  #p2 .crt .sair{position:absolute;right:14px;top:10px;font:600 12px Tahoma,sans-serif;color:#e8e0cc;letter-spacing:.06em;cursor:pointer;z-index:60;padding:7px 14px;border:1px solid rgba(232,224,204,.35);border-radius:20px;background:rgba(20,18,14,.55)}
  #p2 .crt .sair:hover{background:rgba(60,50,30,.8)}
  /* --- ligando --- */
  #p2 .crt .boot{position:absolute;inset:0;padding:4% 5%;color:#c4c4c4;font:clamp(9px,2.5cqh,16px)/1.42 'Courier New',monospace;background:#000;white-space:pre-wrap}
  #p2 .crt .boot b{color:#fff}
  #p2 .crt .splash{position:absolute;inset:0;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.6em;color:#e8e4d8}
  #p2 .crt .splash .lg{display:flex;align-items:center;gap:.6em;font:bold 2.6em Georgia,serif;letter-spacing:.05em}
  #p2 .crt .splash .lg svg{width:1.3em;height:1.3em}
  #p2 .crt .splash small{display:block;font:1em Tahoma;letter-spacing:.4em;color:#8aa890;margin-top:.2em;text-align:center}
  #p2 .crt .splash .prog{position:relative;width:12em;height:1em;border:1px solid #5a6a5a;border-radius:4px;overflow:hidden;background:#050805}
  #p2 .crt .splash .prog i{position:absolute;top:2px;bottom:2px;width:3.2em;background:repeating-linear-gradient(90deg,#3aa860 0 .7em,transparent .7em 1em);animation:p2prog 1.5s linear infinite}
  @keyframes p2prog{from{left:-3.2em}to{left:100%}}
  #p2 .crt .splash .copy{position:absolute;bottom:5%;font-size:.8em;color:#6a6a62}
  /* --- login --- */
  #p2 .crt .login{position:absolute;inset:0;display:flex;flex-direction:column;background:#1d4a39;color:#fff}
  #p2 .crt .login .lfx{flex:0 0 11%;background:linear-gradient(#123326,#18402f)}
  #p2 .crt .login .lfx.a{border-bottom:2px solid;border-image:linear-gradient(90deg,transparent,#9ed0aa 40%,transparent) 1}
  #p2 .crt .login .lfx.b{border-top:2px solid;border-image:linear-gradient(90deg,transparent,#e0a050 50%,transparent) 1;display:flex;align-items:center;padding:0 4%;font-size:.95em;gap:.6em;color:#d8e8dc}
  #p2 .crt .login .lfx.b i{width:1.5em;height:1.5em;border-radius:4px;background:linear-gradient(#e8805a,#c0401e);border:1px solid #fff;display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:.8em}
  #p2 .crt .login .meio{flex:1;display:flex;align-items:center;background:radial-gradient(ellipse at 28% 45%,#4a8a6c,#1f4d3b 72%)}
  #p2 .crt .login .esq{flex:1;text-align:right;padding-right:5%;border-right:1px solid;border-image:linear-gradient(transparent,rgba(255,255,255,.55),transparent) 1;align-self:stretch;display:flex;flex-direction:column;justify-content:center;align-items:flex-end}
  #p2 .crt .login .esq .lg{display:flex;align-items:center;gap:.4em;font:bold 2.2em Georgia,serif;text-shadow:0 2px 6px rgba(0,0,0,.4)}
  #p2 .crt .login .esq .lg svg{width:1.2em;height:1.2em}
  #p2 .crt .login .esq small{font-size:.95em;letter-spacing:.25em;color:#cfe8d6;margin:.2em 0 1.6em}
  #p2 .crt .login .esq p{margin:0;font-size:1.05em;color:#e8f4ea}
  #p2 .crt .login .dir{flex:1;padding-left:5%}
  #p2 .crt .login .user{display:flex;align-items:center;gap:1em;padding:.9em 1.1em;border-radius:10px 0 0 10px;background:linear-gradient(90deg,rgba(18,51,38,.85),rgba(18,51,38,0));max-width:24em}
  #p2 .crt .login .foto{flex:none;width:4.2em;height:4.2em;border-radius:7px;border:2px solid #fff;overflow:hidden;box-shadow:0 2px 6px rgba(0,0,0,.4)}
  #p2 .crt .login .foto svg{width:100%;height:100%;display:block}
  #p2 .crt .login .nome{font-size:1.35em;margin-bottom:.35em}
  #p2 .crt .login .senha{display:flex;gap:.4em;align-items:center}
  #p2 .crt .login .senha input{width:11em;border-radius:3px;border:1px solid #9ec8aa}
  #p2 .crt .login .seta{width:1.9em;height:1.9em;border-radius:50%;border:1px solid #fff;background:radial-gradient(circle at 35% 30%,#8ee0a0,#2f8a4c 60%,#1d5a30);display:flex;align-items:center;justify-content:center;cursor:pointer;font-weight:bold;box-shadow:0 1px 3px rgba(0,0,0,.5)}
  #p2 .crt .login .seta:hover{filter:brightness(1.15)}
  #p2 .crt .login .dicaL{font-size:.82em;color:#cfe8d6;margin-top:.5em}
  /* --- area de trabalho --- */
  #p2 .crt .mesa{position:absolute;inset:0;background:#2a4a3a center/cover no-repeat;overflow:hidden}
  #p2 .crt .logo{position:absolute;right:4%;bottom:12%;text-align:right;color:rgba(255,255,255,.5);font:bold 2.4em Georgia,serif;line-height:1;text-shadow:0 2px 8px rgba(0,0,0,.45);pointer-events:none}
  #p2 .crt .logo small{display:block;font:.36em Tahoma;letter-spacing:.32em;margin-top:.3em}
  #p2 .crt .icones{position:absolute;left:1%;top:1.4%;bottom:9%;display:grid;grid-auto-flow:column;grid-template-rows:repeat(auto-fill,6.2em);grid-auto-columns:6.4em;gap:0 .3em;align-content:start}
  #p2 .crt .ic{position:relative;width:6.6em;text-align:center;color:#fff;font-size:.9em;line-height:1.2;cursor:pointer;padding:.35em .2em .3em;text-shadow:1px 1px 1px #000,0 0 4px rgba(0,0,0,.9);border:1px solid transparent;border-radius:3px}
  #p2 .crt .ic:hover{background:rgba(70,150,100,.38);border-color:rgba(190,240,200,.6)}
  #p2 .crt .ic svg{display:block;width:3.2em;height:3.2em;margin:0 auto .25em;filter:drop-shadow(1px 2px 1.5px rgba(0,0,0,.55))}
  #p2 .crt .ic.novo::after{content:'!';position:absolute;top:.15em;right:1.2em;width:1.3em;height:1.3em;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe9a0,#f0a020);color:#5a2a00;font-weight:bold;font-size:.85em;line-height:1.3em;text-shadow:none;box-shadow:0 1px 2px rgba(0,0,0,.6);animation:p2pulsa 1.2s ease-in-out infinite}
  @keyframes p2pulsa{50%{transform:scale(1.18)}}
  #p2 .crt .barra{position:absolute;left:0;right:0;bottom:0;height:7.4%;min-height:2.1em;background:linear-gradient(#4b8a62 0,#2a6242 9%,#225638 55%,#1b4630 100%);border-top:1px solid #6ab587;display:flex;align-items:center;gap:.5em;color:#fff;z-index:30;font-size:.95em}
  #p2 .crt .barra .ini{height:100%;padding:0 1.4em 0 .7em;display:flex;align-items:center;gap:.4em;background:linear-gradient(#eaa64a 0,#d08424 45%,#b06614 100%);border-radius:0 14px 14px 0;font:italic bold 1.2em Tahoma,sans-serif;text-shadow:1px 1px 1px rgba(0,0,0,.55);box-shadow:inset 0 1px 0 rgba(255,255,255,.45),2px 0 4px rgba(0,0,0,.35);cursor:pointer}
  #p2 .crt .barra .ini svg{width:1.3em;height:1.3em}
  #p2 .crt .barra .ini.on{background:linear-gradient(#b06614,#d08424)}
  #p2 .crt .barra .tarefas{flex:1;display:flex;gap:.3em;min-width:0;height:78%}
  #p2 .crt .barra .tarefa{max-width:14em;min-width:0;padding:0 .8em;border-radius:3px;background:linear-gradient(#2f6a48,#1e4a32);border:1px solid #102a1c;box-shadow:inset 1px 1px 2px rgba(0,0,0,.5);display:flex;gap:.4em;align-items:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:.92em}
  #p2 .crt .barra .tarefa svg{flex:none;width:1.3em;height:1.3em}
  #p2 .crt .barra .bandeja{height:100%;display:flex;align-items:center;gap:.55em;padding:0 .9em;background:linear-gradient(#2a6f8f,#1b4e69);border-left:1px solid #0d2a3a;box-shadow:inset 1px 0 0 rgba(255,255,255,.2)}
  #p2 .crt .barra .bandeja svg{width:1.25em;height:1.25em}
  #p2 .crt .menuIni{position:absolute;left:0;bottom:7.4%;width:min(25em,64%);background:#fff;border:1px solid #173d28;border-radius:8px 8px 0 0;box-shadow:3px -3px 14px rgba(0,0,0,.55);z-index:40;overflow:hidden;font-size:.95em}
  #p2 .crt .menuIni .cab{display:flex;align-items:center;gap:.6em;padding:.55em .7em;background:linear-gradient(#4b8a62,#24563a);color:#fff;font-weight:bold;font-size:1.15em;text-shadow:1px 1px 1px rgba(0,0,0,.5)}
  #p2 .crt .menuIni .cab .foto{width:2.4em;height:2.4em;border:2px solid #fff;border-radius:5px;overflow:hidden}
  #p2 .crt .menuIni .cab .foto svg{width:100%;height:100%;display:block}
  #p2 .crt .menuIni .cm{display:grid;grid-template-columns:1.15fr 1fr}
  #p2 .crt .menuIni .em{padding:.3em 0}
  #p2 .crt .menuIni .it{display:flex;gap:.5em;align-items:center;padding:.3em .7em;cursor:pointer;color:#111}
  #p2 .crt .menuIni .it svg{flex:none;width:1.9em;height:1.9em}
  #p2 .crt .menuIni .it:hover{background:#2f7a4c;color:#fff}
  #p2 .crt .menuIni .it.des{color:#999;cursor:default}
  #p2 .crt .menuIni .it.des:hover{background:none;color:#999}
  #p2 .crt .menuIni .dm{background:#e3efe5;border-left:1px solid #b8d4bf;padding:.3em 0;color:#173d28}
  #p2 .crt .menuIni .dm .it{color:#173d28;font-weight:bold}
  #p2 .crt .menuIni .pe{display:flex;justify-content:flex-end;gap:1em;padding:.45em .8em;background:linear-gradient(#3c7a55,#1f4d34);color:#fff}
  #p2 .crt .menuIni .pe span{display:flex;align-items:center;gap:.35em;cursor:pointer}
  #p2 .crt .menuIni .pe i{width:1.35em;height:1.35em;border-radius:3px;border:1px solid #fff;display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:.8em;background:linear-gradient(#f0b050,#c07010)}
  #p2 .crt .menuIni .pe i.d{background:linear-gradient(#e8805a,#c0401e)}
  /* --- janelas --- */
  #p2 .crt .jan{position:absolute;left:6%;top:4%;width:88%;height:83%;background:#ece9d8;border:1px solid #173d28;border-radius:8px 8px 3px 3px;box-shadow:0 12px 34px rgba(0,0,0,.6);display:flex;flex-direction:column;z-index:20;overflow:hidden;animation:p2abre .16s ease-out}
  @keyframes p2abre{from{transform:scale(.94);opacity:.4}to{transform:none;opacity:1}}
  #p2 .crt .jan .tit{flex:none;height:2.15em;background:linear-gradient(#5aa878 0,#2f7a4c 14%,#256a40 52%,#1d5a36 88%,#164a2c 100%);color:#fff;font-weight:bold;padding:0 .3em 0 .5em;display:flex;align-items:center;gap:.45em;text-shadow:1px 1px 1px rgba(0,0,0,.6)}
  #p2 .crt .jan .tit svg{flex:none;width:1.4em;height:1.4em}
  #p2 .crt .jan .tit .nm{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  #p2 .crt .jan .tit .bt{flex:none;width:1.6em;height:1.5em;border-radius:3px;border:1px solid rgba(255,255,255,.8);background:linear-gradient(#6ab888,#2f7a4c);display:flex;align-items:center;justify-content:center;font-size:.85em;cursor:pointer;box-shadow:inset 0 1px 0 rgba(255,255,255,.4)}
  #p2 .crt .jan .tit .bt.x{background:linear-gradient(#f08a62,#c43c1a);margin-left:.15em}
  #p2 .crt .jan .tit .bt:hover{filter:brightness(1.2)}
  #p2 .crt .jan .mj{flex:none;display:flex;gap:1.2em;padding:.22em .7em;font-size:.9em;border-bottom:1px solid #d0ccb8;background:#f3f1e6;color:#222}
  #p2 .crt .jan .mj span::first-letter{text-decoration:underline}
  #p2 .crt .jan .cont{flex:1;overflow:auto;padding:.8em 1em;background:#fff;margin:.25em .3em;border:1px solid #9a9a8a;box-shadow:inset 1px 1px 2px rgba(0,0,0,.12);font-size:.95em;line-height:1.48;user-select:text}
  #p2 .crt .jan .cont p{margin:.2em 0 .7em}
  #p2 .crt .jan .st{flex:none;display:flex;justify-content:space-between;gap:1em;padding:.12em .7em .18em;font-size:.8em;color:#444;border-top:1px solid #fff;background:#ece9d8}
  #p2 .crt .jan .st span{border-left:1px solid #c8c4b0;padding-left:.7em}
  #p2 .crt .jan .st span:first-child{border:0;padding:0}
  #p2 .crt input,#p2 .crt select,#p2 .crt textarea{font:1em Tahoma,sans-serif;border:1px solid #8aa890;border-radius:2px;padding:.25em .35em;background:#fff;color:#111;width:100%;box-sizing:border-box;user-select:text}
  #p2 .crt input:focus,#p2 .crt select:focus,#p2 .crt textarea:focus{outline:none;border-color:#2f7a4c;box-shadow:0 0 0 2px rgba(47,122,76,.25)}
  #p2 .crt button.w{font:.95em Tahoma,sans-serif;background:linear-gradient(#ffffff,#f2f0e6 60%,#dcd8c8);border:1px solid #1d5a36;border-radius:4px;padding:.35em 1.2em;cursor:pointer;color:#111;box-shadow:inset 0 -1px 0 rgba(0,0,0,.08)}
  #p2 .crt button.w:hover{box-shadow:inset 0 0 0 2px #f0b050}
  #p2 .crt button.w:disabled{color:#999;border-color:#aaa}
  #p2 .crt table{border-collapse:collapse;width:100%;font-size:.93em}
  #p2 .crt th{background:linear-gradient(#fdfcf6,#e6e2d2);text-align:left;border:1px solid #cfcab8;border-width:0 1px 1px 0;padding:.3em .55em;font-weight:normal;color:#333;position:sticky;top:0}
  #p2 .crt td{border-bottom:1px solid #eceae2;padding:.3em .55em;vertical-align:top}
  #p2 .crt tr:nth-child(even) td{background:#f5f8f4}
  #p2 .crt tr:hover td{background:#dcefe0;cursor:default}
  #p2 .crt .dois{display:grid;grid-template-columns:minmax(10em,33%) 1fr;gap:.7em;height:100%;min-height:0}
  #p2 .crt .dois>div:last-child{overflow:auto;padding:.1em .3em}
  #p2 .crt .dois .lst{border:1px solid #c8c4b4;overflow:auto;background:#fbfbf8}
  #p2 .crt .dois .lst>div{padding:.45em .6em;border-bottom:1px solid #ecebe4;cursor:pointer}
  #p2 .crt .dois .lst>div:hover{background:#e6f2e8}
  #p2 .crt .dois .lst div.nl{font-weight:bold}
  #p2 .crt .dois .lst div.nl>div:first-child::before{content:'';display:inline-block;width:.55em;height:.55em;border-radius:50%;background:#2f7a4c;margin-right:.4em}
  #p2 .crt .dois .lst div.sel{background:#2f7a4c;color:#fff}
  #p2 .crt .dois b:first-child{font-size:1.12em}
  #p2 .crt .erro{display:flex;gap:1em;align-items:flex-start;padding:1em;margin:.3em 0;border:1px solid #e0c0b0;background:#fff6f2;border-radius:4px}
  #p2 .crt .erro i{flex:none;width:2.2em;height:2.2em;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff8a6a,#c0281a);color:#fff;font-style:normal;font-weight:bold;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 3px rgba(0,0,0,.4)}
  #p2 .crt .negado{position:absolute;inset:0;background:#000;color:#e02020;display:flex;align-items:center;justify-content:center;flex-direction:column;font:bold 2.8em 'Courier New',monospace;letter-spacing:.1em;z-index:70;text-shadow:0 0 12px rgba(255,30,30,.6)}
  #p2 .crt .negado small{font-size:.35em;color:#a01010;margin-top:.8em;letter-spacing:.2em}
  #p2 .crt .comp{display:grid;grid-template-columns:1fr 1fr;gap:.7em}
  #p2 .crt .comp .col{border:1px solid #c8c4b4;max-height:20em;overflow:auto}
  #p2 .crt .comp .col div{padding:.45em .6em;border-bottom:1px solid #eee;cursor:pointer}
  #p2 .crt .comp .col div:hover{background:#e6f2e8}
  #p2 .crt .comp .col div.sel{background:#2f7a4c;color:#fff}
  #p2 .crt .comp .col div.ok{background:#d8f0d0;color:#1a5a1a;cursor:default}
  @media (max-height:520px){#p2 .crt .moldura{aspect-ratio:auto;width:min(97vw,calc(97vh*1.8));height:97vh;padding:7px 9px 28px;border-radius:14px 14px 18px 18px}#p2 .crt .moldura::before{left:4px;right:4px;top:3px;bottom:24px;border-radius:10px}#p2 .crt .rodape{left:16px;right:16px;bottom:2px;height:24px}#p2 .crt .marca{font-size:8px;letter-spacing:.26em}#p2 .crt .botoesM{display:none}#p2 .crt .sair{top:auto;bottom:calc(1.5vh + 3px);right:calc((100vw - min(97vw,calc(97vh*1.8)))/2 + 12px);padding:3px 12px;font-size:11px;color:#3a3426;border-color:rgba(0,0,0,.35);background:linear-gradient(#ddd5bc,#a8a088);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 1px 2px rgba(0,0,0,.35)}#p2 .crt .tela{font-size:clamp(11px,3.7cqh,15px);border-radius:10px/12px}#p2 .crt .menuIni{max-height:calc(100% - 2.3em);overflow-y:auto}#p2 .crt .menuIni .cab{padding:.25em .7em;font-size:1em}#p2 .crt .menuIni .cab .foto{width:1.8em;height:1.8em}#p2 .crt .menuIni .it{padding:.12em .7em}#p2 .crt .menuIni .it svg{width:1.5em;height:1.5em}#p2 .crt .menuIni .pe{padding:.25em .8em}}`;
  let raiz, tela, estilo = false, janAtual = null, appAtual = null, menuAberto = null, relTimer = 0;
  PC.dados = { emails: [], ocorrencias: [], clima: [], relatorios: [], funcionarios: [], docs: [], arquivoAntigo: 'indisponivel', apps: {} };

  // ---------------------------------------------------------------- papel de parede: serra ao entardecer, camadas de morro com pinheiros e neblina
  function papel() {
    if (PC._papel) return PC._papel;
    const c = document.createElement('canvas'); c.width = 1024; c.height = 768; const g = c.getContext('2d'), R = P.rng(19);
    let gr = g.createLinearGradient(0, 0, 0, 768); gr.addColorStop(0, '#1c3a56'); gr.addColorStop(0.38, '#4a7b8c'); gr.addColorStop(0.62, '#d8a874'); gr.addColorStop(0.75, '#eeb87a'); gr.addColorStop(1, '#f0c890');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 768);
    gr = g.createRadialGradient(690, 470, 6, 690, 470, 420); gr.addColorStop(0, 'rgba(255,236,190,.95)'); gr.addColorStop(0.12, 'rgba(255,214,150,.55)'); gr.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 768);
    for (let i = 0; i < 9; i++) { const x = R() * 1024, y = 60 + R() * 260, w = 120 + R() * 260; gr = g.createRadialGradient(x, y, 4, x, y, w); gr.addColorStop(0, 'rgba(255,226,200,.26)'); gr.addColorStop(1, 'rgba(255,226,200,0)'); g.fillStyle = gr; g.save(); g.translate(x, y); g.scale(1, 0.22); g.translate(-x, -y); g.fillRect(x - w, y - w, w * 2, w * 2); g.restore(); }
    const camadas = [[420, 70, '#8aa2a6', 0], [470, 80, '#5f7c80', 0], [520, 70, '#3a5a54', 1], [585, 60, '#24423a', 1], [660, 50, '#12271f', 1]];
    camadas.forEach(([base, amp, cor, arv], L) => {
      const f1 = 0.004 + R() * 0.004, f2 = 0.013 + R() * 0.01, p1 = R() * 6, p2 = R() * 6;
      const yR = x => base - amp * (0.55 * Math.sin(x * f1 + p1) + 0.3 * Math.sin(x * f2 + p2) + 0.15 * Math.sin(x * 0.05 + L));
      g.fillStyle = cor; g.beginPath(); g.moveTo(0, 768);
      for (let x = 0; x <= 1024; x += 4) g.lineTo(x, yR(x));
      g.lineTo(1024, 768); g.closePath(); g.fill();
      if (arv) { for (let x = -4; x < 1028; x += 3 + R() * 5) { const y = yR(x) + 2, h = (10 + R() * 18) * (0.6 + L * 0.22), w = h * 0.28; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x - w, y); g.lineTo(x + w, y); g.closePath(); g.fill(); } }
      gr = g.createLinearGradient(0, base - amp * 0.2, 0, base + 60); gr.addColorStop(0, 'rgba(240,220,200,0)'); gr.addColorStop(1, `rgba(240,220,200,${0.18 - L * 0.025})`); g.fillStyle = gr; g.fillRect(0, base - amp, 1024, 140);
    });
    // a torre no morro do meio
    g.fillStyle = '#12271f'; const tx = 300, ty = 575 - 60 * 0.4; g.fillRect(tx - 7, ty - 52, 2, 52); g.fillRect(tx + 5, ty - 52, 2, 52); g.fillRect(tx - 11, ty - 64, 22, 13); g.beginPath(); g.moveTo(tx - 14, ty - 64); g.lineTo(tx, ty - 72); g.lineTo(tx + 14, ty - 64); g.fill();
    g.fillStyle = 'rgba(255,210,140,.9)'; g.fillRect(tx - 8, ty - 61, 16, 5);
    P.grao(g, 1024, 768, 6);
    PC._papelURL = c.toDataURL('image/jpeg', 0.86);
    return (PC._papel = c);
  }

  // ---------------------------------------------------------------- abrir/fechar
  PC.abrir = function () {
    if (P.historia && P.historia.aoPC && P.historia.aoPC('antes') === false) return;
    if (!estilo) { const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); estilo = true; }
    PC.aberto = true; P.jogo.soltarMouse(); P.ui.miraVisivel(false);
    raiz = el('div', 'crt'); const mold = el('div', 'moldura'); tela = el('div', 'tela');
    const rod = el('div', 'rodape'), bts = el('div', 'botoesM'); bts.append(el('i'), el('i'), el('b')); rod.append(el('div', 'marca', 'NORWOOD · ESTAÇÃO DE CAMPO'), bts);
    mold.append(tela, rod); raiz.appendChild(mold);
    const sair = el('div', 'sair', 'Sair do computador  ✕'); sair.onclick = PC.fechar; raiz.appendChild(sair);
    P.ui.ui.modais.appendChild(raiz);
    document.addEventListener('keydown', teclaPC, true);
    P.audio.tocar('pc_clique', { vol: 0.4 });
    if (!PC.ligado) inicializar(); else if (!PC.logado) login(); else mesa();
  };
  PC.fechar = function () {
    if (!PC.aberto) return; PC.aberto = false; document.removeEventListener('keydown', teclaPC, true);
    clearInterval(relTimer); if (raiz) raiz.remove(); raiz = null; janAtual = null; menuAberto = null;
    P.ui.miraVisivel(true); P.jogo.prenderMouse();
    PC.desenhar3D(PC.ligado ? (PC.logado ? 'mesa' : 'login') : 'desligado');
    if (P.historia && P.historia.aoPC) P.historia.aoPC('fechou');
  };
  function teclaPC(e) {
    if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); if (menuAberto) fecharMenu(); else if (janAtual && !e.shiftKey) { fecharJan(); } else PC.fechar(); return; }
    e.stopPropagation(); // nao deixa o jogo andar enquanto digita
  }
  // ---------------------------------------------------------------- inicializacao e login
  function inicializar() {
    tela.innerHTML = ''; const b = el('div', 'boot'); tela.appendChild(b);
    PC.desenhar3D('boot');
    P.audio.tocar('pc_liga', { pos: P.moveis.pc.pos, vol: 0.7 }) || P.audio.bip(880, 0.12, 0.06, 'square');
    if (!PC._zumbido) PC._zumbido = P.audio.laco('pc_zumbido', { pos: P.moveis.pc.pos, vol: 0.35, canal: 'sfx', ref: 1, roll: 1.4 });
    const linhas = ['Phoenix AwardBIOS v6.00PG', 'Copyright (C) 1984-2003', '', 'Intel(R) Pentium(R) 4 CPU 2.40GHz', 'Memory Test : 523264K OK', '', 'Detecting IDE drives ...', '  Primary Master : ST340014A  40GB', '', 'Iniciando NORWOOD Estação de Campo 4.2 ...', 'Carregando módulo de rádio (canal 4) ......... OK', 'Carregando módulo auxiliar (canal 2) ......... DESATIVADO', 'Sincronizando com a central ................. SEM CONEXÃO', ''];
    let i = 0; const passo = () => { if (!PC.aberto) return; if (i < linhas.length) { b.textContent += linhas[i++] + '\n'; setTimeout(passo, 90 + Math.random() * 160); } else setTimeout(abertura, 400); };
    passo();
  }
  function abertura() {
    if (!PC.aberto) return;
    tela.innerHTML = ''; const s = el('div', 'splash'); tela.appendChild(s);
    const lg = el('div'), t = el('div', 'lg'); t.innerHTML = PINHO + '<span>NORWOOD</span>'; lg.append(t, el('small', '', 'ESTAÇÃO DE CAMPO 4.2'));
    const pr = el('div', 'prog'); pr.appendChild(el('i'));
    s.append(lg, pr, el('div', 'copy', '© 2004–2008 Companhia Florestal Norwood. Uso interno.'));
    setTimeout(() => { if (!PC.aberto) return; PC.ligado = true; login(); }, 2100);
  }
  function login() {
    if (!PC.aberto) return;
    PC.desenhar3D('login'); papel();
    tela.innerHTML = ''; const l = el('div', 'login');
    const meio = el('div', 'meio'), esq = el('div', 'esq'), dir = el('div', 'dir');
    const lg = el('div', 'lg'); lg.innerHTML = PINHO + '<span>Norwood</span>'; esq.append(lg, el('small', '', 'ESTAÇÃO DE CAMPO'), el('p', '', 'Para começar, entre com a sua conta'));
    const u = el('div', 'user'), foto = el('div', 'foto'); foto.innerHTML = FOTO;
    const info = el('div'); info.appendChild(el('div', 'nome', 'Ethan Miller'));
    const sl = el('div', 'senha'), s = document.createElement('input'); s.type = 'password'; s.placeholder = 'Senha'; s.readOnly = true;
    const ok = el('div', 'seta', '➜'); sl.append(s, ok); info.append(sl, el('div', 'dicaL', 'usuário: e.miller · dica: a senha que o supervisor passou pelo rádio'));
    u.append(foto, info); dir.appendChild(u); meio.append(esq, dir);
    const fb = el('div', 'lfx b'); fb.innerHTML = '<i>⏻</i><span>Desligar o computador</span>'; fb.style.cursor = 'pointer'; fb.onclick = () => P.ui.pensar('Melhor deixar ligado. A central pode mandar alguma coisa.');
    l.append(el('div', 'lfx a'), meio, fb); tela.appendChild(l);
    let entrando = false;
    const entrar = () => { // Ethan digita a senha sozinho
      if (entrando) return;
      if (!P.estado.flags.senhaPC) { P.ui.pensar('Eu ainda não sei a senha. O supervisor deve passar pelo rádio.'); return; }
      entrando = true; let k = 0; const senha = 'kestrel09';
      const dig = () => { if (!PC.aberto) return; if (k < senha.length) { s.value += '•'; k++; P.audio.tocar('tecla', { vol: 0.3 }) || P.audio.bip(300 + Math.random() * 80, 0.012, 0.03, 'square'); setTimeout(dig, 70 + Math.random() * 60); } else setTimeout(() => { PC.logado = true; P.audio.tocar('pc_entrar', { vol: 0.5 }); mesa(); if (P.historia && P.historia.aoPC) P.historia.aoPC('login'); }, 350); };
      dig();
    };
    ok.onclick = entrar; u.onclick = e => { if (e.target !== ok) entrar(); }; u.style.cursor = 'pointer';
  }
  // ---------------------------------------------------------------- area de trabalho
  const APPS = [
    ['registrar', 'Registrar observação'], ['ocorrencias', 'Ocorrências'], ['mensagens', 'Mensagens'], ['clima', 'Clima'],
    ['relatorios', 'Relatórios'], ['funcionarios', 'Funcionários'], ['documentos', 'Documentos'], ['antigo', 'Arquivo antigo'], ['comparar', 'Comparar fitas e relatórios']
  ];
  const nomeApp = id => (APPS.find(a => a[0] === id) || [0, ''])[1];
  function mesa() {
    if (!PC.aberto) return;
    PC.desenhar3D('mesa'); papel();
    tela.innerHTML = ''; const m = el('div', 'mesa'); m.style.backgroundImage = `url(${PC._papelURL})`; tela.appendChild(m);
    m.appendChild(el('div', 'logo')).innerHTML = 'NORWOOD<small>COMPANHIA FLORESTAL</small>';
    const icn = el('div', 'icones'); m.appendChild(icn);
    APPS.forEach(([id, nome]) => {
      if (id === 'comparar' && !P.estado.flags.appComparar) return;
      const d = el('div', 'ic' + (novidade(id) ? ' novo' : '')); d.innerHTML = ic(id); d.appendChild(document.createTextNode(nome)); d.onclick = () => { fecharMenu(); abrirApp(id); }; icn.appendChild(d);
    });
    const barra = el('div', 'barra'), ini = el('div', 'ini'); ini.innerHTML = PINHO + '<span>iniciar</span>';
    ini.onclick = e => { e.stopPropagation(); menuAberto ? fecharMenu() : abrirMenu(); };
    const tar = el('div', 'tarefas'); tar.id = 'p2tarefas';
    const band = el('div', 'bandeja'), rel = el('span', '', P.hora()); band.innerHTML = REDE + SOM; band.appendChild(rel);
    band.firstChild.style.cursor = 'pointer'; band.firstChild.onclick = () => P.ui.pensar('Sem conexão com a central. De novo.');
    barra.append(ini, tar, band); m.appendChild(barra);
    clearInterval(relTimer); relTimer = setInterval(() => { if (rel.isConnected) rel.textContent = P.hora(); }, 1000);
    m.addEventListener('click', e => { if (menuAberto && !menuAberto.contains(e.target)) fecharMenu(); });
    tarefa();
  }
  function tarefa() {
    const t = tela && tela.querySelector('#p2tarefas'); if (!t) return; t.innerHTML = '';
    if (janAtual && appAtual) { const d = el('div', 'tarefa'); d.innerHTML = ic(appAtual); d.appendChild(el('span', '', nomeApp(appAtual))); t.appendChild(d); }
  }
  function abrirMenu() {
    const m = tela.querySelector('.mesa'); if (!m) return;
    const mi = el('div', 'menuIni'), cab = el('div', 'cab'), f = el('div', 'foto'); f.innerHTML = FOTO; cab.append(f, el('span', '', 'e.miller'));
    const cm = el('div', 'cm'), em = el('div', 'em'), dm = el('div', 'dm');
    APPS.forEach(([id, nome]) => { if (id === 'comparar' && !P.estado.flags.appComparar) return; const it = el('div', 'it'); it.innerHTML = ic(id); it.appendChild(el('span', '', nome)); it.onclick = () => { fecharMenu(); abrirApp(id); }; em.appendChild(it); });
    [['documentos', 'Meus documentos', 1], ['pc', 'Meu computador', 0], ['antigo', 'Rede da central', 0]].forEach(([id, nome, ok]) => { const it = el('div', 'it' + (ok ? '' : ' des')); it.innerHTML = ic(id); it.appendChild(el('span', '', nome)); it.onclick = () => { if (ok) { fecharMenu(); abrirApp(id); } else P.ui.pensar(id === 'pc' ? 'Acesso restrito ao administrador.' : 'Sem conexão com a central.'); }; dm.appendChild(it); });
    cm.append(em, dm);
    const pe = el('div', 'pe'), lo = el('span'), dl = el('span'); lo.innerHTML = '<i>↩</i>Fazer logoff'; dl.innerHTML = '<i class="d">⏻</i>Desligar';
    lo.onclick = () => P.ui.pensar('Se eu sair, vou ter que digitar a senha de novo.'); dl.onclick = () => P.ui.pensar('Melhor deixar ligado. A central pode mandar alguma coisa.');
    pe.append(lo, dl); mi.append(cab, cm, pe); m.appendChild(mi); menuAberto = mi;
    const b = m.querySelector('.ini'); if (b) b.classList.add('on');
    P.audio.bip(1400, 0.015, 0.02, 'sine');
  }
  function fecharMenu() { if (!menuAberto) return; menuAberto.remove(); menuAberto = null; const b = tela && tela.querySelector('.ini'); if (b) b.classList.remove('on'); }
  function novidade(id) {
    const D = PC.dados;
    if (id === 'mensagens') return D.emails.some(e => !e.lido);
    if (id === 'registrar') return !!P.estado.flags.pedeRegistro;
    if (id === 'comparar') return !P.estado.flags.comparou;
    return false;
  }
  function janela(titulo) {
    if (janAtual) { janAtual.remove(); janAtual = null; }
    const j = el('div', 'jan'), t = el('div', 'tit');
    t.innerHTML = ic(appAtual); t.appendChild(el('span', 'nm', titulo));
    const bm = el('span', 'bt', '▁'), bx = el('span', 'bt', '▢'), x = el('span', 'bt x', '✕'); bm.onclick = fecharJan; bx.onclick = () => j.style.cssText = j.style.cssText ? '' : 'left:0;top:0;width:100%;height:92.6%;border-radius:0'; x.onclick = fecharJan;
    t.append(bm, bx, x);
    const mj = el('div', 'mj'); ['Arquivo', 'Editar', 'Exibir', 'Ajuda'].forEach(n => mj.appendChild(el('span', '', n)));
    const c = el('div', 'cont'), st = el('div', 'st'); st.append(el('span', '', 'Pronto'), el('span', '', 'Central: sem conexão'), el('span', '', 'Torre Kestrel Ridge'));
    j.append(t, mj, c, st); tela.querySelector('.mesa').appendChild(j); janAtual = j; P.audio.bip(1200, 0.02, 0.02, 'sine');
    PC.desenhar3D('janela', titulo); tarefa();
    return c;
  }
  function fecharJan() { if (janAtual) { janAtual.remove(); janAtual = null; appAtual = null; PC.desenhar3D('mesa'); if (tela && tela.querySelector('.mesa')) mesa(); } }
  function erro(c, txt, sub) { const e = el('div', 'erro'), d = el('div'); d.append(el('b', '', txt), el('div', '', sub || '')); e.append(el('i', '', '✕'), d); c.appendChild(e); P.audio.tocar('pc_erro', { vol: 0.5 }) || P.audio.bip(220, 0.25, 0.06, 'square'); }
  PC.mesa = () => mesa();

  // ---------------------------------------------------------------- aplicativos
  function abrirApp(id) {
    const D = PC.dados;
    if (P.historia && P.historia.aoPC && P.historia.aoPC('app', id) === false) return;
    appAtual = id;
    if (id === 'registrar') {
      const c = janela('Registrar observação');
      c.appendChild(el('p', '', 'Toda observação deve ser registrada com a hora, o tipo e a direção. Registros falsos são falta grave.'));
      const f = el('div'); f.style.cssText = 'display:grid;grid-template-columns:120px 1fr;gap:8px;align-items:center;max-width:520px';
      const hora = document.createElement('input'); hora.value = P.hora(); hora.readOnly = true;
      const tipo = document.createElement('select'); ['Selecione...', 'Fumaça', 'Fogo', 'Pessoa', 'Veículo', 'Luz', 'Animal', 'Ruído', 'Clima', 'Outro'].forEach(t => { const o = document.createElement('option'); o.textContent = t; tipo.appendChild(o); });
      const dir = document.createElement('select'); ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'].forEach(t => { const o = document.createElement('option'); o.textContent = t; dir.appendChild(o); });
      const desc = document.createElement('textarea'); desc.rows = 4; desc.placeholder = 'Descreva o que viu (opcional)';
      f.append(el('span', '', 'Hora'), hora, el('span', '', 'Tipo'), tipo, el('span', '', 'Direção'), dir, el('span', '', 'Descrição'), desc);
      c.appendChild(f);
      const sugest = P.historia && P.historia.sugestaoRegistro && P.historia.sugestaoRegistro();
      if (sugest) { tipo.value = sugest.tipo; dir.value = sugest.dir; desc.value = sugest.desc; }
      const b = el('button', 'w', 'Salvar registro'); b.style.marginTop = '12px'; c.appendChild(b);
      b.onclick = () => {
        if (tipo.selectedIndex === 0) { P.audio.bip(220, 0.2, 0.05, 'square'); return; }
        const r = { dia: P.estado.dia, hora: P.hora(), tipo: tipo.value, dir: dir.value, desc: desc.value || '(sem descrição)' };
        P.estado.registros.push(r); P.estado.flags.pedeRegistro = false;
        c.innerHTML = ''; c.appendChild(el('p', '', 'Registro salvo: ' + r.hora + ' — ' + r.tipo + ' (' + r.dir + ').'));
        const resp = P.historia && P.historia.aoPC && P.historia.aoPC('registro', r);
        if (typeof resp === 'string') c.appendChild(el('p', '', resp));
      };
    } else if (id === 'ocorrencias') {
      const c = janela('Ocorrências — Torre Kestrel Ridge');
      const t = el('table'); t.innerHTML = '<tr><th>Data</th><th>Hora</th><th>Tipo</th><th>Dir.</th><th>Descrição</th><th>Operador</th></tr>';
      D.ocorrencias.forEach(o => { const tr = el('tr'); [o[0], o[1], o[2], o[3], o[4], o[5]].forEach(v => tr.appendChild(el('td', '', v))); t.appendChild(tr); });
      const meses = ['', '', '', '', '', '', '', '', '', '', '10'];
      P.estado.registros.forEach(r => { const tr = el('tr'); [String(11 + r.dia).padStart(2, '0') + '/10/2009', r.hora, r.tipo, r.dir, r.desc, 'e.miller'].forEach(v => tr.appendChild(el('td', '', v))); t.appendChild(tr); });
      c.appendChild(t);
      const b = el('button', 'w', 'Ver registros anteriores a 15/09/2009'); b.style.marginTop = '10px'; c.appendChild(b);
      b.onclick = () => abrirApp('antigo');
    } else if (id === 'mensagens') {
      const c = janela('Mensagens — e.miller@norwood-campo');
      const d = el('div', 'dois'), l = el('div', 'lst'), v = el('div'); d.append(l, v); c.appendChild(d);
      const lista = D.emails.slice().reverse();
      const mostrar = (e, div) => { l.querySelectorAll('div').forEach(x => x.classList.remove('sel')); div.classList.add('sel'); div.classList.remove('nl'); e.lido = true; v.innerHTML = ''; v.append(el('b', '', e.assunto), el('div', '', 'De: ' + e.de + ' · ' + e.data)); v.lastChild.style.cssText = 'color:#666;font-size:11.5px;margin:4px 0 12px'; e.texto.forEach(p => v.appendChild(el('p', '', p))); if (P.historia && P.historia.aoPC) P.historia.aoPC('email', e.id); };
      if (!lista.length) v.textContent = 'Nenhuma mensagem.';
      lista.forEach((e, i) => { const div = el('div', e.lido ? '' : 'nl'); div.append(el('div', '', e.de), el('div', '', e.assunto)); div.lastChild.style.fontWeight = 'normal'; div.onclick = () => mostrar(e, div); l.appendChild(div); if (i === 0) mostrar(e, div); });
    } else if (id === 'clima') {
      const c = janela('Registro meteorológico');
      const t = el('table'); t.innerHTML = '<tr><th>Data</th><th>Hora</th><th>Temp.</th><th>Umidade</th><th>Vento</th><th>Condição</th></tr>';
      D.clima.forEach(o => { const tr = el('tr'); o.forEach(v => tr.appendChild(el('td', '', v))); t.appendChild(tr); });
      c.appendChild(t);
      if (P.estado.flags.pedeClima) { const b = el('button', 'w', 'Registrar leitura de agora'); b.style.marginTop = '10px'; c.appendChild(b); b.onclick = () => { D.clima.push([P.hora() && (String(11 + P.estado.dia).padStart(2, '0') + '/10'), P.hora(), '7 °C', '91%', 'NO 22 km/h', 'Nublado, pressão caindo']); P.estado.flags.pedeClima = false; abrirApp('clima'); if (P.historia && P.historia.aoPC) P.historia.aoPC('clima'); }; }
    } else if (id === 'relatorios') {
      const c = janela('Relatórios semanais enviados à central');
      const d = el('div', 'dois'), l = el('div', 'lst'), v = el('div'); d.append(l, v); c.appendChild(d);
      D.relatorios.forEach((r, i) => { const div = el('div'); div.textContent = r.titulo; div.onclick = () => { l.querySelectorAll('div').forEach(x => x.classList.remove('sel')); div.classList.add('sel'); v.innerHTML = ''; v.appendChild(el('b', '', r.titulo)); r.texto.forEach(p => v.appendChild(el('p', '', p))); if (P.historia && P.historia.aoPC) P.historia.aoPC('relatorio', r.id); }; l.appendChild(div); if (i === 0) div.onclick(); });
    } else if (id === 'funcionarios') {
      const c = janela('Funcionários — acesso de operador');
      const d = el('div', 'dois'), l = el('div', 'lst'), v = el('div'); d.append(l, v); c.appendChild(d);
      D.funcionarios.forEach((f, i) => { const div = el('div'); div.textContent = f.nome; div.onclick = () => { l.querySelectorAll('div').forEach(x => x.classList.remove('sel')); div.classList.add('sel'); v.innerHTML = ''; v.appendChild(el('b', '', f.nome)); const t = el('table'); f.campos.forEach(([a, b]) => { const tr = el('tr'); tr.append(el('th', '', a), el('td', '', b)); t.appendChild(tr); }); v.appendChild(t); if (f.obs) v.appendChild(el('p', '', f.obs)).style.marginTop = '10px'; if (P.historia && P.historia.aoPC) P.historia.aoPC('funcionario', f.id); }; l.appendChild(div); if (i === 0) div.onclick(); });
    } else if (id === 'documentos') {
      const c = janela('Documentos');
      const d = el('div', 'dois'), l = el('div', 'lst'), v = el('div'); d.append(l, v); c.appendChild(d);
      D.docs.forEach((f, i) => { const div = el('div'); div.textContent = (f.trava ? '🔒 ' : '') + f.nome; div.onclick = () => { l.querySelectorAll('div').forEach(x => x.classList.remove('sel')); div.classList.add('sel'); v.innerHTML = ''; if (f.trava) { erro(v, 'Arquivo protegido.', f.trava); if (P.historia && P.historia.aoPC) P.historia.aoPC('protegido', f.id); return; } v.appendChild(el('b', '', f.nome)); f.texto.forEach(p => v.appendChild(el('p', '', p))); if (P.historia && P.historia.aoPC) P.historia.aoPC('doc', f.id); }; l.appendChild(div); if (i === 0) div.onclick(); });
    } else if (id === 'antigo') {
      const c = janela('Arquivo antigo (até 15/09/2009)');
      const st = D.arquivoAntigo;
      if (st === 'indisponivel') erro(c, 'Registros antigos temporariamente indisponíveis.', 'O servidor da central não respondeu. Tente mais tarde.');
      else if (st === 'negado') { erro(c, 'Acesso não autorizado.', 'Esta conta não tem permissão para ver os registros de M. Turner. Tentativa registrada.'); }
      if (P.historia && P.historia.aoPC) P.historia.aoPC('antigo', st);
    } else if (id === 'comparar') {
      const c = janela('Comparar — anotações de e.miller');
      comparar(c);
    }
  }
  // ---------------------------------------------------------------- comparacao (dia 5)
  function comparar(c) {
    const C = P.COMPARAR; if (!C) return;
    c.appendChild(el('p', '', 'Escolha um relatório oficial e o trecho de fita que diz o contrário. Ache as contradições.'));
    const g = el('div', 'comp'), A = el('div', 'col'), B = el('div', 'col'); g.append(A, B); c.appendChild(g);
    const st = el('p', '', ''); st.style.marginTop = '10px'; c.appendChild(st);
    let selA = null, selB = null; const feitos = P.estado.flags.contradicoes = P.estado.flags.contradicoes || [];
    const ouvidas = P.estado.flags.fitasOuvidas || [];
    const marca = () => { st.textContent = 'Contradições encontradas: ' + feitos.length + ' de ' + C.pares.length + '.'; };
    C.oficial.forEach(o => { const d = el('div', feitos.includes(o.id) ? 'ok' : ''); d.innerHTML = '<b>' + o.data + '</b> — ' + o.txt; d.onclick = () => { if (feitos.includes(o.id)) return; A.querySelectorAll('div').forEach(x => x.classList.remove('sel')); d.classList.add('sel'); selA = o.id; testar(); }; A.appendChild(d); });
    C.fitas.filter(f => ouvidas.includes(f.fita)).forEach(o => { const ja = C.pares.some(p => p[1] === o.id && feitos.includes(p[0])); const d = el('div', ja ? 'ok' : ''); d.innerHTML = '<b>' + o.data + '</b> — ' + o.txt; d.onclick = () => { if (ja) return; B.querySelectorAll('div').forEach(x => x.classList.remove('sel')); d.classList.add('sel'); selB = o.id; testar(); }; B.appendChild(d); });
    if (!B.children.length) B.appendChild(el('div', '', '(Ouça as fitas no toca-fitas para anotar os trechos.)'));
    function testar() {
      if (!selA || !selB) return;
      const ok = C.pares.some(p => p[0] === selA && p[1] === selB);
      if (ok) { feitos.push(selA); P.audio.bip(880, 0.08, 0.05, 'sine'); }
      else { st.textContent = 'Isso não prova nada. Uma coisa não contradiz a outra.'; P.audio.bip(220, 0.15, 0.05, 'square'); selA = selB = null; A.querySelectorAll('div').forEach(x => x.classList.remove('sel')); B.querySelectorAll('div').forEach(x => x.classList.remove('sel')); return; }
      c.innerHTML = ''; comparar(c);
      if (feitos.length >= C.pares.length && P.historia && P.historia.aoPC) { P.estado.flags.comparou = true; P.historia.aoPC('comparou'); }
    }
    marca();
  }
  // ---------------------------------------------------------------- tela no mundo 3D (o mesmo visual, simplificado)
  PC.desenhar3D = function (modo, sub) {
    const T = P.moveis && P.moveis.pc && P.moveis.pc.tela; if (!T) return; const g = T.g, w = T.c.width, h = T.c.height;
    g.save(); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    const verde = (y0, y1) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#4b8a62'); gr.addColorStop(0.12, '#2a6242'); gr.addColorStop(1, '#1b4630'); return gr; };
    if (modo === 'desligado' || P.estado.energia === false) { g.fillStyle = '#0b0d0c'; g.fillRect(0, 0, w, h); const gr = g.createRadialGradient(w * 0.35, h * 0.3, 10, w * 0.35, h * 0.3, w * 0.6); gr.addColorStop(0, 'rgba(90,100,100,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    else if (modo === 'boot') { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#bbb'; g.font = '16px monospace'; ['Phoenix AwardBIOS v6.00PG', 'Memory Test : 523264K OK', 'Iniciando NORWOOD 4.2 ...'].forEach((t, i) => g.fillText(t, 16, 30 + i * 22)); }
    else if (modo === 'login') {
      const gr = g.createRadialGradient(w * 0.3, h * 0.45, 10, w * 0.3, h * 0.45, w * 0.8); gr.addColorStop(0, '#4a8a6c'); gr.addColorStop(1, '#1f4d3b'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#143828'; g.fillRect(0, 0, w, h * 0.11); g.fillRect(0, h * 0.89, w, h * 0.11); g.fillStyle = '#e0a050'; g.fillRect(w * 0.2, h * 0.89, w * 0.6, 2);
      g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(w * 0.5, h * 0.25, 1, h * 0.5);
      g.fillStyle = '#fff'; g.font = 'bold 34px Georgia'; g.textAlign = 'right'; g.fillText('Norwood', w * 0.46, h * 0.48);
      g.fillStyle = 'rgba(18,51,38,.8)'; g.fillRect(w * 0.54, h * 0.4, w * 0.4, h * 0.18); g.fillStyle = '#7ab0d0'; g.fillRect(w * 0.56, h * 0.42, h * 0.14, h * 0.14); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(w * 0.56, h * 0.42, h * 0.14, h * 0.14);
      g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '20px Tahoma'; g.fillText('Ethan Miller', w * 0.56 + h * 0.17, h * 0.47); g.fillRect(w * 0.56 + h * 0.17, h * 0.5, w * 0.2, 16);
    }
    else if (modo === 'negado') { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#e01818'; g.font = 'bold 38px monospace'; g.textAlign = 'center'; g.fillText('ACESSO NÃO', w / 2, h / 2 - 10); g.fillText('AUTORIZADO.', w / 2, h / 2 + 34); }
    else if (modo === 'contrato') { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8d8d0'; g.font = 'bold 26px monospace'; g.textAlign = 'center'; g.fillText('NOVO FUNCIONÁRIO', w / 2, h / 2 - 14); g.fillStyle = '#5fd06a'; g.fillText('CONTRATO APROVADO', w / 2, h / 2 + 24); }
    else {
      g.drawImage(papel(), 0, 0, w, h);
      const cores = ['#f6f2e0', '#c89a5a', '#f0ecd8', '#ffd060', '#fffef6', '#7aa8d8', '#ffe08a', '#b89a6a'];
      for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(16, 14 + i * 44, 32, 28); g.fillStyle = cores[i]; g.fillRect(14, 12 + i * 44, 32, 28); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(8, 43 + i * 44, 44, 3); }
      g.fillStyle = 'rgba(255,255,255,.5)'; g.font = 'bold 30px Georgia'; g.textAlign = 'right'; g.fillText('NORWOOD', w - 22, h - 46);
      const bh = 26; g.fillStyle = verde(h - bh, h); g.fillRect(0, h - bh, w, bh); g.fillStyle = '#d08424'; g.beginPath(); g.moveTo(0, h - bh); g.lineTo(70, h - bh); g.arc(70, h - bh / 2, bh / 2, -Math.PI / 2, Math.PI / 2); g.lineTo(0, h); g.fill();
      g.fillStyle = '#fff'; g.font = 'italic bold 13px Tahoma'; g.textAlign = 'left'; g.fillText('iniciar', 18, h - 8); g.fillStyle = '#1d5a7a'; g.fillRect(w - 70, h - bh, 70, bh); g.fillStyle = '#fff'; g.font = '12px Tahoma'; g.fillText(P.hora(), w - 50, h - 9);
      if (modo === 'janela') {
        const x0 = w * 0.08, y0 = h * 0.06, jw = w * 0.84, jh = h * 0.78;
        g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x0 + 6, y0 + 8, jw, jh); g.fillStyle = '#ece9d8'; g.fillRect(x0, y0, jw, jh);
        g.fillStyle = verde(y0, y0 + 24); g.fillRect(x0, y0, jw, 24); g.fillStyle = '#c43c1a'; g.fillRect(x0 + jw - 22, y0 + 4, 17, 16);
        g.fillStyle = '#fff'; g.font = 'bold 13px Tahoma'; g.fillText(String(sub || '').slice(0, 40), x0 + 10, y0 + 17);
        g.fillStyle = '#fff'; g.fillRect(x0 + 5, y0 + 44, jw - 10, jh - 62);
        g.fillStyle = '#e6e2d2'; g.fillRect(x0 + 5, y0 + 44, jw - 10, 16); g.fillStyle = '#9a9a9a'; for (let i = 0; i < 10; i++) g.fillRect(x0 + 16, y0 + 72 + i * 20, (jw - 40) * (0.35 + ((i * 37) % 50) / 100), 6);
      }
    }
    g.restore(); T.t.needsUpdate = true;
    if (P.moveis.ledPC) P.moveis.ledPC.material.color.set(PC.ligado && P.estado.energia !== false ? 0x30ff40 : 0x0a1a0a);
  };
  PC.desligar = () => { PC.ligado = false; PC.logado = false; if (PC._zumbido) { PC._zumbido.parar(0.3); PC._zumbido = null; } PC.desenhar3D('desligado'); };
  PC.ligarDireto = () => { PC.ligado = true; PC.logado = !!P.estado.flags.senhaPC; if (!PC._zumbido) PC._zumbido = P.audio.laco('pc_zumbido', { pos: P.moveis.pc.pos, vol: 0.35, canal: 'sfx', ref: 1, roll: 1.4 }); PC.desenhar3D(PC.logado ? 'mesa' : 'login'); };
})(J.p2);
