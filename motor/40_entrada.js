// entrada.js — tela de "entrando no capitulo": a foto do capitulo, o nome, uma dica e o mostrador do radio andando com o
// carregamento de verdade (o ponteiro). Tudo que se mexe aqui e transform/opacity em CSS: continua andando mesmo quando o
// celular esta ocupado montando a casa.
window.J = window.J || {};
J.DICAS_ENTRADA = {
  geral: ((window.cg && window.cg.dicas) || ['Ele não enxerga. Ele escuta.']).concat('Armário aberto é esconderijo. Entre antes de ele chegar perto.'),
  21: ['No shopping ele se disfarça de quem faz mais barulho.', 'Seu irmão sussurra. Se ele falar alto, desconfie.', 'Escadas rolantes paradas também fazem barulho.', 'Grades de aço rangem. Abra devagar.'],
  t3: ['O rádio da torre é a sua companhia. E a dele também.', 'Se alguém bater na porta, olhe pela janela antes.', 'A energia pode cair. Decore onde fica o gerador.', 'Do alto da torre dá para ver longe. E ser visto.']
};
J.telaEntrada = (() => {
  let el = null, p = null, aberta = false, atual = 0, ultima = '', fechando = 0; const q = s => el.querySelector(s);
  function cria() {
    const st = document.createElement('style'); st.textContent = `
    #entrando{position:fixed;inset:0;z-index:60;overflow:hidden;background:#050608;color:#e9e1d0;opacity:1;transition:opacity .55s ease}#entrando.oculto{display:none}#entrando.sai{opacity:0;pointer-events:none}
    #entrando .enFoto{position:absolute;inset:-4%;background-size:cover;background-position:var(--fx,80%) 42%;animation:enZoom 26s ease-out both;will-change:transform}
    @keyframes enZoom{from{transform:scale(1.0)}to{transform:scale(1.10) translateX(-1.2%)}}
    #entrando .enSombra{position:absolute;inset:0;background:linear-gradient(90deg,rgba(5,6,8,.93) 0,rgba(5,6,8,.72) 30%,rgba(5,6,8,.12) 66%,rgba(5,6,8,.36) 100%),linear-gradient(0deg,rgba(5,6,8,.96) 0,rgba(5,6,8,.62) 24%,rgba(5,6,8,0) 52%)}
    #entrando .enTexto{position:absolute;left:calc(clamp(26px,6vw,104px) + env(safe-area-inset-left));top:50%;width:min(560px,58vw);transform:translateY(-62%);animation:enSobe .8s cubic-bezier(.2,.8,.25,1) both}
    @keyframes enSobe{from{opacity:0;transform:translateY(calc(-62% + 14px))}to{opacity:1;transform:translateY(-62%)}}
    #entrando .enTemp{display:flex;align-items:center;gap:12px;margin:0;font:600 clamp(14px,1.5vw,18px)/1 'Barlow Condensed',Arial,sans-serif;letter-spacing:.24em;text-transform:uppercase;color:#c39a55}
    #entrando .enTemp::after{content:"";flex:none;width:clamp(48px,8vw,120px);height:1px;background:linear-gradient(90deg,#c39a55,rgba(195,154,85,0))}
    #entrando h1{margin:.16em 0 .1em -.03em;font:700 clamp(38px,min(6.4vw,15vh),92px)/.98 'Cormorant SC','Cormorant Garamond',Georgia,serif;letter-spacing:.01em;color:#f3ecdc;text-shadow:0 2px 26px rgba(0,0,0,.75);text-wrap:balance}
    #entrando .enDica{margin:0;max-width:38ch;font:italic 600 clamp(18px,2.05vw,25px)/1.24 'Cormorant Garamond',Georgia,serif;color:#cfc5b2;text-shadow:0 1px 12px #000}
    #entrando .enPe{position:absolute;left:calc(clamp(26px,6vw,104px) + env(safe-area-inset-left));right:calc(clamp(26px,6vw,104px) + env(safe-area-inset-right));bottom:calc(clamp(14px,5vh,48px) + env(safe-area-inset-bottom));display:flex;align-items:center;gap:clamp(16px,2.4vw,34px)}
    #entrando .enEst{margin:0;font:500 clamp(16px,1.6vw,19px)/1.15 'Barlow Condensed',Arial,sans-serif;letter-spacing:.03em;color:#bcae94;text-shadow:0 1px 8px #000}
    #entrando .enEst b{display:block;margin-bottom:3px;font:600 clamp(26px,2.9vw,38px)/1 'Barlow Condensed',Arial,sans-serif;color:#e8c889;font-variant-numeric:tabular-nums}
    #entrando .enDial{position:relative;flex:none;width:clamp(270px,43vw,560px);aspect-ratio:4.62;border-radius:3.2%/14%;background:#1a1208 center/100% 100% no-repeat;box-shadow:0 0 0 1px rgba(0,0,0,.85),0 0 60px rgba(255,178,84,.17),0 14px 34px rgba(0,0,0,.7);overflow:hidden}
    #entrando .enLuz{position:absolute;inset:0;background:#080400;opacity:.08;animation:enTreme 5.2s steps(1) infinite}
    @keyframes enTreme{0%,100%{opacity:.08}7%{opacity:.34}8.5%{opacity:.04}11%{opacity:.5}12%{opacity:.08}58%{opacity:.16}59%{opacity:.4}60.5%{opacity:.08}}
    #entrando .enTrilho{position:absolute;left:7.95%;width:63.7%;top:7.5%;bottom:7%}
    #entrando .enAgulha{position:absolute;left:0;top:0;width:100%;height:100%;transform:translateX(0);transition:transform .7s cubic-bezier(.25,.7,.3,1);will-change:transform}
    #entrando .enAgulha::before{content:"";position:absolute;left:-1.5px;top:2%;bottom:2%;width:3px;background:linear-gradient(90deg,#4d0705,#c5201a 40%,#e2473c 52%,#7a0e0b);box-shadow:0 0 6px rgba(255,70,40,.5),4px 0 5px rgba(60,30,0,.4)}
    @media (max-width:640px) and (orientation:portrait){#entrando .enTexto{width:84vw}#entrando .enPe{flex-direction:column;align-items:flex-start}#entrando .enDial{width:100%}}
    @media (prefers-reduced-motion:reduce){#entrando .enFoto,#entrando .enTexto,#entrando .enLuz{animation:none}}`;
    document.head.appendChild(st); el = document.createElement('div'); el.id = 'entrando'; el.className = 'oculto'; el.setAttribute('role', 'status');
    el.innerHTML = '<div class="enFoto"></div><div class="enSombra"></div><div class="enTexto"><p class="enTemp"></p><h1></h1><p class="enDica"></p></div><div class="enPe"><div class="enDial"><div class="enTrilho"><i class="enAgulha"></i></div><div class="enLuz"></div></div><p class="enEst"><b></b><span></span></p></div>';
    document.body.appendChild(el);
  }
  const dica = c => { const l = (J.DICAS_ENTRADA[c] || []).concat(J.DICAS_ENTRADA.geral); let t; do t = l[Math.random() * l.length | 0]; while (t === ultima && l.length > 1); return ultima = t; };
  // o: { foto, linha, titulo, dicas }
  function abre(o) {
    if (!el) cria(); clearTimeout(fechando); aberta = true; atual = 0; el.classList.remove('sai', 'oculto'); const f = q('.enFoto'); if (J.fotosTela && o.foto) J.fotosTela.por(f, o.foto); else f.style.backgroundImage = 'none';
    for (const s of ['.enFoto', '.enTexto']) { const e = q(s); e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; }
    q('.enTemp').textContent = o.linha || ''; q('h1').textContent = o.titulo || ''; q('.enDica').textContent = dica(o.dicas); const a = q('.enAgulha'); a.style.transition = 'none'; a.style.transform = 'translateX(0)'; void a.offsetWidth; a.style.transition = ''; texto('Sintonizando…'); q('.enEst b').textContent = '';
  }
  const texto = t => { q('.enEst span').textContent = t; };
  // v: 0 a 1; ms: tempo que o ponteiro leva para chegar la (quando o celular vai ficar ocupado, ele anda sozinho)
  function passo(v, t, ms) { if (!aberta) return; v = Math.max(atual, Math.min(1, v)); atual = v; const a = q('.enAgulha'); a.style.transitionDuration = ms ? (ms / 1000).toFixed(2) + 's' : ''; a.style.transitionTimingFunction = ms ? 'cubic-bezier(.12,.62,.35,1)' : ''; a.style.transform = 'translateX(' + (v * 100).toFixed(2) + '%)'; if (t) texto(t); if (!ms) q('.enEst b').textContent = Math.round(v * 100) + '%'; } // (com o celular ocupado o numero espera o ponteiro)
  function fecha() { if (!aberta) return; aberta = false; el.classList.add('sai'); clearTimeout(fechando); fechando = setTimeout(() => { if (!aberta) { el.classList.add('oculto'); q('.enFoto').style.backgroundImage = 'none'; } }, 600); }
  return { abre, passo, texto: t => { if (aberta) texto(t); }, fecha, get aberta() { return aberta; }, dica };
})();
// Modo desempenho: prepara os desenhos (shaders) da cena aos poucos, com a tela de carregar andando. Sem isto o celular travava
// varios segundos no primeiro quadro e de novo a cada comodo.
J.prepararCena = async (renderer, cena, camera, vivo, aviso) => {
  const lote = [], ja = new Set(), tx = new Set(); if (J.leve && J.leve.podarTudo) J.leve.podarTudo(cena); cena.updateMatrixWorld();
  cena.traverse(o => { if (!o.material) return; for (const m of [].concat(o.material)) { const k = m.uuid + (o.isSkinnedMesh ? 's' + (o.skeleton ? o.skeleton.bones.length : 0) : '') + (o.isInstancedMesh ? 'i' + (o.instanceColor ? 'c' : '') : '') + (o.isPoints ? 'p' : '') + (o.isLine ? 'l' : '') + (o.receiveShadow ? 'r' : ''); if (ja.has(k)) continue; ja.add(k); lote.push(Array.isArray(o.material) ? { isMesh: true, material: m, geometry: o.geometry, receiveShadow: o.receiveShadow, __proto__: o } : o); for (const t of [m.map, m.alphaMap, m.emissiveMap]) if (t && t.isTexture && t.image && !t.isVideoTexture) tx.add(t); } });
  const px = { isScene: true, fog: cena.fog, environment: cena.environment, traverseVisible: f => cena.traverseVisible(f), traverse: null }, resp = () => new Promise(r => { let f = 0; const g = () => { if (!f) { f = 1; r(); } }; requestAnimationFrame(() => setTimeout(g, 0)); setTimeout(g, 90); }), total = lote.length + tx.size * 0.25; let feito = 0, t0 = performance.now();
  for (let i = 0; i < lote.length; i++) { px.traverse = f => f(lote[i]); try { renderer.compile(px, camera); } catch (e) { console.warn('preparar', e.message); } feito++; if (performance.now() - t0 > 40) { aviso(feito / total); await resp(); if (!vivo()) return false; t0 = performance.now(); } }
  if (renderer.initTexture) for (const t of tx) { try { renderer.initTexture(t); } catch (e) { /* imagem que ainda nao chegou */ } feito += 0.25; if (performance.now() - t0 > 40) { aviso(feito / total); await resp(); if (!vivo()) return false; t0 = performance.now(); } }
  aviso(1); return true;
};
