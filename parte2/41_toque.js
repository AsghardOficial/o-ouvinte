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
    // mesmo visual da primeira temporada: analogico redondo, botoes redondos com nome, USAR grande que pisca quando da para usar
    base = P.ui.el('div', 'joy'); pino = P.ui.el('i'); base.appendChild(pino); ui.appendChild(base);
    T.joyDica = P.ui.el('div', 'joyDica', 'ANDAR'); ui.appendChild(T.joyDica);
    const R = n => `right:calc(${n}px + env(safe-area-inset-right))`, Bm = n => `bottom:calc(${n}px + env(safe-area-inset-bottom))`;
    const bt = (txt, css, fn, cls, solta) => { const b = P.ui.el('div', 'bt' + (cls ? ' ' + cls : ''), txt); b.style.cssText += css;
      b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); T.ativo = true; b.classList.add('ap'); fn(true); }, { passive: false });
      const sol = e => { e.preventDefault(); e.stopPropagation(); b.classList.remove('ap'); if (solta) solta(); };
      b.addEventListener('touchend', sol, { passive: false }); b.addEventListener('touchcancel', sol, { passive: false });
      ui.appendChild(b); return b; };
    const tc = () => P.jog.teclas || {};
    T.btUsar = bt('USAR', R(104) + ';' + Bm(34), () => { if (P.cinema && P.cinema.ativa) { P.cinema.segurarPular(true); setTimeout(() => P.cinema.segurarPular(false), 900); } else P.jogo.usar(); }, 'usar');
    T.btCorrer = bt('CORRER', R(22) + ';' + Bm(30), () => { tc().ShiftLeft = true; }, '', () => { tc().ShiftLeft = false; });
    T.btAgachar = bt('AGACHAR', R(22) + ';' + Bm(112), () => { const t = tc(); t.KeyC = !t.KeyC; T.btAgachar.classList.toggle('on', !!t.KeyC); });
    T.btLuz = bt('LUZ', R(22) + ';' + Bm(194), () => P.jog.alternarLanterna());
    T.btBinoc = bt('BINÓC.', R(112) + ';' + Bm(132), () => P.jog.usarBinoculo(!P.jog.binoculo));
    bt('MOCHILA', R(194) + ';' + Bm(30), () => P.ui.modalAberto() ? P.ui.fecharModal() : P.ui.inventario());
    bt('CELULAR', R(194) + ';' + Bm(112), () => { if (P.ui.modalAberto()) P.ui.fecharModal(); else if (!(P.tel && P.tel.atender())) P.jogo.abrirCelular(); });
    bt('II', R(18) + ';top:calc(16px + env(safe-area-inset-top));width:46px;height:46px;font-size:15px', () => P.jogo.pausar());
    // o USAR acende quando a mira esta em algo
    setInterval(() => { if (T.btUsar) T.btUsar.classList.toggle('pode', !!(P.jogo && P.jogo.miraAtual)); }, 150);
    ui.style.display = 'none';
  };
  T.mostrar = v => { if (ui) ui.style.display = v ? '' : 'none'; };
  function ini(e) {
    e.preventDefault(); T.ativo = true;
    for (const t of e.changedTouches) {
      if (t.clientX < innerWidth * 0.45 && dedoMov === null) { dedoMov = t.identifier; ox = t.clientX; oy = t.clientY; base.style.left = ox + 'px'; base.style.top = oy + 'px'; base.style.display = 'block'; if (T.joyDica) T.joyDica.style.display = 'none'; }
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
