// motor/58_ajuda.js — "Como jogar" no celular: os desenhos dos botoes da tela no lugar das teclas do computador.
(function () {
  'use strict';
  const J = window.J, g = document.querySelector('#ajuda .teclas'); if (!J || !J.mobile || !g) return;
  const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const bt = a => { const s = document.querySelector('.btoque[data-acao="' + a + '"] svg'); return s ? s.outerHTML : ''; };
  const L = [
    [svg('<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.300"/><path d="M12 5.300v1M12 17.700v1M5.300 12h1M17.700 12h1"/>'), 'Andar'],
    [svg('<path d="M2.500 12S6 5.800 12 5.800 21.500 12 21.500 12 18 18.200 12 18.200 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.900"/>'), 'Olhar (arraste o dedo)'],
    [bt('correr'), 'Correr (barulho)'], [bt('agachar'), 'Agachar (silêncio)'], [bt('lanterna'), 'Lanterna'], [bt('usar'), 'Pegar, abrir, esconder'],
    [bt('garrafa'), 'Jogar garrafa'], [bt('atirar'), 'Atirar (com a espingarda)'], [bt('gritar'), 'Gritar (sem microfone)'], [bt('pausa'), 'Pausar']];
  g.innerHTML = L.map(([i, t]) => '<div class="tecla"><i>' + i + '</i>' + t + '</div>').join('');
  document.querySelectorAll('#ajuda .dicas p').forEach(p => { if (p.textContent.indexOf('gavetas (E)') >= 0) p.textContent = p.textContent.replace('gavetas (E)', 'gavetas (botão da mão)'); });
})();
