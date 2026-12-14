// parte2/toque.js — controles de toque (celular e tablet): analogico na metade esquerda, arrastar na direita
// para olhar, toque rapido para usar o que esta na mira, e botoes pequenos (mochila, celular, binoculo, lanterna).
(function (P) {
  const T = P.toque = { ativo: false, eixo: { x: 0, y: 0 } };
  let ui = null, base = null, pino = null, dedoMov = null, dedoOlhar = null, ox = 0, oy = 0, lx = 0, ly = 0, toqueT = 0, moveu = 0;
  T.iniciar = function (canvas) {
    if (T._ok) return;
    if (!(J.mobile || 'ontouchstart' in window || navigator.maxTouchPoints > 1)) return;
    T._ok = true;
    canvas.addEventListener('touchstart', ini, { passive: false });
    canvas.addEventListener('touchmove', mov, { passive: false });
    canvas.addEventListener('touchend', fim, { passive: false }); canvas.addEventListener('touchcancel', fim, { passive: false });
    ui = P.ui.el('div', 'toqueUI'); P.ui.raiz.appendChild(ui);
    base = P.ui.el('div'); base.style.cssText = 'transform:scale(var(--tb,1));position:absolute;width:110px;height:110px;margin:-55px 0 0 -55px;border-radius:50%;border:1px solid rgba(255,255,255,.25);display:none;pointer-events:none';
    pino = P.ui.el('div'); pino.style.cssText = 'position:absolute;left:35px;top:35px;width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,.3)'; base.appendChild(pino); ui.appendChild(base);
    const bt = (txt, css, fn) => { const b = P.ui.el('div', 'bt', txt); b.style.cssText += css; b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); T.ativo = true; fn(); }, { passive: false }); ui.appendChild(b); return b; };
    bt('USAR', 'right:22px;bottom:120px;width:76px;height:76px', () => { if (P.cinema && P.cinema.ativa) { P.cinema.segurarPular(true); setTimeout(() => P.cinema.segurarPular(false), 900); } else P.jogo.usar(); });
    bt('▦', 'right:110px;bottom:40px', () => P.ui.modalAberto() ? P.ui.fecharModal() : P.ui.inventario());
    bt('✆', 'right:22px;bottom:30px', () => { if (P.ui.modalAberto()) P.ui.fecharModal(); else if (!(P.tel && P.tel.atender())) P.jogo.abrirCelular(); });
    T.btBinoc = bt('◎', 'right:110px;bottom:120px', () => P.jog.usarBinoculo(!P.jog.binoculo));
    bt('☼', 'right:22px;bottom:210px', () => P.jog.alternarLanterna());
    bt('II', 'right:22px;top:20px;width:44px;height:44px', () => P.jogo.pausar());
    ui.style.display = 'none';
  };
  T.mostrar = v => { if (ui) ui.style.display = v ? '' : 'none'; };
  function ini(e) {
    e.preventDefault(); T.ativo = true;
    for (const t of e.changedTouches) {
      if (t.clientX < innerWidth * 0.42 && dedoMov === null) { dedoMov = t.identifier; ox = t.clientX; oy = t.clientY; base.style.left = ox + 'px'; base.style.top = oy + 'px'; base.style.display = ''; }
      else if (dedoOlhar === null) { dedoOlhar = t.identifier; lx = t.clientX; ly = t.clientY; toqueT = performance.now(); moveu = 0; }
    }
  }
  function mov(e) {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === dedoMov) {
        let dx = t.clientX - ox, dy = t.clientY - oy; const tb = J.aplicarTamToque ? J.aplicarTamToque() : 1, d = Math.hypot(dx, dy), m = 48 * tb;
        if (d > m) { dx *= m / d; dy *= m / d; }
        T.eixo.x = dx / m; T.eixo.y = -dy / m; pino.style.transform = `translate(${dx / tb}px,${dy / tb}px)`;
      } else if (t.identifier === dedoOlhar) {
        const dx = t.clientX - lx, dy = t.clientY - ly; lx = t.clientX; ly = t.clientY; moveu += Math.abs(dx) + Math.abs(dy);
        if (P.jogo.modo === 'jogo') { if (P.cinema && P.cinema.ativa) { if (P.cinema.olharLivre) P.cinema.olhar(dx * 2.2, dy * 2.2); } else P.jog.olhar(dx * 2.2, dy * 2.2); }
      }
    }
  }
  function fim(e) {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === dedoMov) { dedoMov = null; T.eixo.x = T.eixo.y = 0; base.style.display = 'none'; pino.style.transform = ''; }
      else if (t.identifier === dedoOlhar) { dedoOlhar = null; if (moveu < 12 && performance.now() - toqueT < 280 && P.jogo.modo === 'jogo') P.jogo.usar(); }
    }
  }
})(J.p2);
