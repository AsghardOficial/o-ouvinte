// entrada.js — tela de "entrando no capitulo": a foto do capitulo, o nome, uma dica e a onda de som enchendo de vermelho com o
// carregamento de verdade. Tudo que se mexe aqui e transform/opacity em CSS: continua andando mesmo quando o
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
    #entrando .enTexto{position:absolute;left:calc(clamp(26px,5.2vw,92px) + env(safe-area-inset-left));top:50%;width:min(560px,58vw);transform:translateY(-62%);animation:enSobe .8s cubic-bezier(.2,.8,.25,1) both}
    @keyframes enSobe{from{opacity:0;transform:translateY(calc(-62% + 14px))}to{opacity:1;transform:translateY(-62%)}}
    #entrando .enTemp{margin:0;font:500 clamp(16px,1.55vw,20px)/1 'Barlow Condensed',Arial,sans-serif;letter-spacing:.01em;text-transform:none;color:#a39c95;text-shadow:0 1px 8px #000}
    #entrando h1{margin:.2em 0 .22em -.03em;font:400 clamp(34px,min(5.6vw,13vh),80px)/1.0 'Special Elite','Courier New',monospace;letter-spacing:-.03em;color:#f1ece6;text-shadow:.018em .012em 0 rgba(232,0,30,.72),0 2px 26px rgba(0,0,0,.75);text-wrap:balance}
    #entrando .enDica{margin:0;max-width:40ch;font:400 clamp(18px,1.9vw,24px)/1.28 'Barlow Condensed',Arial,sans-serif;letter-spacing:.005em;color:#d2ccc5;text-shadow:0 1px 12px #000}
    #entrando .enPe{position:absolute;left:calc(clamp(26px,5.2vw,92px) + env(safe-area-inset-left));right:calc(clamp(26px,5.2vw,92px) + env(safe-area-inset-right));bottom:calc(clamp(18px,6vh,54px) + env(safe-area-inset-bottom));display:flex;align-items:center;gap:clamp(16px,2.2vw,30px)}
    #entrando .enEst{margin:0;font:500 clamp(16px,1.55vw,19px)/1.15 'Barlow Condensed',Arial,sans-serif;letter-spacing:.01em;color:#a39c95;text-shadow:0 1px 8px #000}
    #entrando .enEst b{display:inline-block;min-width:2.3em;font-weight:600;color:#f1ece6;font-variant-numeric:tabular-nums}
    #entrando .enOnda{position:relative;flex:none;overflow:hidden;width:min(400px,45vw);height:clamp(24px,6.4vh,40px)}
    #entrando .enOnda svg{position:absolute;inset:0;width:100%;height:100%;display:block}#entrando .enOnda path{fill:none;stroke:rgba(222,215,207,.34);stroke-width:1.7}
    #entrando .enOnda>i,#entrando .enOnda>i>i{position:absolute;inset:0;display:block;will-change:transform}#entrando .enOnda>i{overflow:hidden;transform:translateX(-100%)}#entrando .enOnda>i>i{transform:translateX(100%)}#entrando .enOnda>i path{stroke:#ff2e46}
    @media (max-width:640px) and (orientation:portrait){#entrando .enTexto{width:84vw}#entrando .enPe{flex-direction:column;align-items:flex-start;gap:8px}#entrando .enOnda{width:100%}}
    @media (prefers-reduced-motion:reduce){#entrando .enFoto,#entrando .enTexto{animation:none}}`;
    document.head.appendChild(st); el = document.createElement('div'); el.id = 'entrando'; el.className = 'oculto'; el.setAttribute('role', 'status');
    el.innerHTML = '<div class="enFoto"></div><div class="enSombra"></div><div class="enTexto"><p class="enTemp"></p><h1></h1><p class="enDica"></p></div><div class="enPe"><div class="enOnda"></div><p class="enEst"><b></b><span></span></p></div>';
    document.body.appendChild(el); if (window.cg && cg.onda) q('.enOnda').innerHTML = cg.onda(96, 23);
  }
  const enche = (v, ms, curva) => { const o = q('.enOnda'); if (o.firstChild) cg.encher(o, v, ms, curva); };
  const dica = c => { const l = (J.DICAS_ENTRADA[c] || []).concat(J.DICAS_ENTRADA.geral); let t; do t = l[Math.random() * l.length | 0]; while (t === ultima && l.length > 1); return ultima = t; };
  // o: { foto, linha, titulo, dicas }
  function abre(o) {
    if (!el) cria(); clearTimeout(fechando); aberta = true; atual = 0; el.classList.remove('sai', 'oculto'); const f = q('.enFoto'); if (J.fotosTela && o.foto) J.fotosTela.por(f, o.foto); else f.style.backgroundImage = 'none';
    for (const s of ['.enFoto', '.enTexto']) { const e = q(s); e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; }
    q('.enTemp').textContent = o.linha || ''; q('h1').textContent = o.titulo || ''; q('.enDica').textContent = dica(o.dicas); enche(0, 0); void el.offsetWidth; texto('Abrindo…'); q('.enEst b').textContent = '';
  }
  const texto = t => { q('.enEst span').textContent = t; };
  // v: 0 a 1; ms: tempo que o ponteiro leva para chegar la (quando o celular vai ficar ocupado, ele anda sozinho)
  function passo(v, t, ms) { if (!aberta) return; v = Math.max(atual, Math.min(1, v)); atual = v; enche(v, ms || 700, ms ? 'cubic-bezier(.12,.62,.35,1)' : 'cubic-bezier(.25,.7,.3,1)'); if (t) texto(t); if (!ms) q('.enEst b').textContent = Math.round(v * 100) + '%'; } // (com o celular ocupado o numero espera a onda)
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
