// parte2/toque.js — controles de toque (celular e tablet): analogico na metade esquerda, arrastar na direita
// para olhar, toque rapido para usar o que esta na mira, e botoes pequenos (mochila, celular, binoculo, lanterna).
(function (P) {
  const T = P.toque = { ativo: false, eixo: { x: 0, y: 0 } };
  let ui = null, base = null, pino = null, dedoMov = null, dedoOlhar = null, ox = 0, oy = 0, lx = 0, ly = 0, toqueT = 0, moveu = 0;
  T.iniciar = function (canvas) {
    if (T._ok) return;
    if (!(J.mobile || 'ontouchstart' in window || navigator.maxTouchPoints > 1)) return;
    T._ok = true; P.ui.raiz.classList.add('toqueOn');
    canvas.addEventListener('touchstart', ini, { passive: false });
    canvas.addEventListener('touchmove', mov, { passive: false });
    canvas.addEventListener('touchend', fim, { passive: false }); canvas.addEventListener('touchcancel', fim, { passive: false });
    ui = P.ui.el('div', 'toqueUI'); P.ui.raiz.appendChild(ui);
    // mesmo visual da primeira temporada: analogico redondo, botoes redondos com nome, USAR grande que pisca quando da para usar
    base = P.ui.el('div', 'joy'); pino = P.ui.el('i'); base.appendChild(pino); ui.appendChild(base);
    T.joyDica = P.ui.el('div', 'joyDica', 'Andar'); ui.appendChild(T.joyDica);
    const R = n => `right:calc(${n}px + env(safe-area-inset-right))`, Bm = n => `bottom:calc(${n}px + env(safe-area-inset-bottom))`;
    // icones desenhados (SVG): cada botao mostra o desenho da coisa em vez do nome
    const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
    const IC = {
      'USAR': svg('<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10.5M12 10V9a1.5 1.5 0 0 1 3 0v2M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.2a6 6 0 0 1-5-2.7L4.5 14.5a1.5 1.5 0 0 1 2.4-1.7L9 15"/>'),
      'CORRER': svg('<circle cx="15" cy="4.5" r="1.8"/><path d="M14 8l-2 6M14 8.5l3.2 2.3 2-1M13.8 9l-3 1.7-2-1M12 14l3 3-1 4M12 14l-3 3-3.5-.5"/>'),
      'AGACHAR': svg('<circle cx="11.5" cy="5" r="1.8"/><path d="M11 8.5l-1.5 6M9.5 14.5l5.5.5M15 15l-.5 5M14.5 20H17M11 9.5l3.5 3.5"/>'),
      'LUZ': svg('<path d="M7.5 4.5h9l-2 3.5h-5zM9.5 8h5v12.5a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1zM12 11v2.5M12 1.2v1.6M5.5 3l1.5 1.3M18.5 3L17 4.3"/>'),
      'BINÓC.': svg('<rect x="3" y="9" width="7" height="11" rx="2.5"/><rect x="14" y="9" width="7" height="11" rx="2.5"/><path d="M10 12.5h4M5 9V5.5h3V9M16 9V5.5h3V9"/>'),
      'MOCHILA': svg('<path d="M9.5 5.5v-1a2.5 2.5 0 0 1 5 0v1M6 9a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zM6 11.5h12M9 14.5h6v4H9z"/>'),
      'CELULAR': svg('<rect x="7" y="2.5" width="10" height="19" rx="2.3"/><path d="M10.5 5.2h3M11 18.6h2"/>'),
      'II': svg('<path d="M9 6v12M15 6v12" stroke-width="2.6"/>')
    };
    // os mesmos desenhos dos botoes da casa (Temporada 1)
    [['USAR', 'usar'], ['CORRER', 'correr'], ['AGACHAR', 'agachar'], ['LUZ', 'lanterna'], ['II', 'pausa']].forEach(([k, a]) => { const o = document.querySelector('#toque [data-acao=' + a + '] svg'); if (o) IC[k] = o.outerHTML; });
    T.icones = Object.assign({ 'JOY': svg('<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.300"/><path d="M12 5.300v1M12 17.700v1M5.300 12h1M17.700 12h1"/>'), 'OLHO': svg('<path d="M2.500 12S6 5.800 12 5.800 21.500 12 21.500 12 18 18.200 12 18.200 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.900"/>') }, IC);
    const bt = (txt, css, fn, cls, solta) => { const b = P.ui.el('div', 'bt' + (cls ? ' ' + cls : ''), IC[txt] ? '' : txt); if (IC[txt]) { b.innerHTML = IC[txt]; b.setAttribute('aria-label', txt); b.dataset.k = txt; b.classList.add('ic'); } b.style.cssText += css;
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
    bt('II', R(18) + ';top:calc(16px + env(safe-area-inset-top));width:46px;height:46px', () => P.jogo.pausar());
    // o USAR acende quando a mira esta em algo
    setInterval(() => { if (T.btUsar) T.btUsar.classList.toggle('pode', !!(P.jogo && P.jogo.miraAtual)); if (T.btLuz) T.btLuz.classList.toggle('on', !!P.jog.lanterna); if (T.btBinoc) T.btBinoc.classList.toggle('on', P.jog.binoculo > 0.5); ui.classList.toggle('cine', !!(P.cinema && P.cinema.ativa)); T.joyDica.style.visibility = P.ui._conversa ? 'hidden' : ''; }, 150);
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
