// Temporada 2 — o cartao no menu de capitulos (Modo historia): fica entre a Temporada 1 e a Temporada 3.
// Libera depois de terminar a Temporada 1. Sozinho salva a missao em que voce parou ("Continuar").
window.J = window.J || {};
J.T2 = J.T2 || {};
(() => {
  // arte: o shopping abandonado de noite, a porta de vidro trincada e alguem parado la dentro
  const ARTE = '<svg viewBox="0 0 110 72"><defs><linearGradient id="t2ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1020"/><stop offset="1" stop-color="#1c1b22"/></linearGradient>' +
    '<radialGradient id="t2luz"><stop offset="0" stop-color="#a8dcff" stop-opacity=".55"/><stop offset="1" stop-color="#a8dcff" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="110" height="72" fill="url(#t2ceu)"/><g fill="#c8d2e4">' + Array.from({ length: 12 }, (_, i) => `<circle cx="${(i * 37 + 5) % 110}" cy="${(i * 13 + 2) % 18}" r="${i % 3 ? 0.4 : 0.7}"/>`).join('') + '</g>' +
    '<rect x="4" y="22" width="102" height="41" fill="#0c0d11"/><rect x="4" y="20" width="102" height="3" fill="#17181e"/>' +
    '<rect x="28" y="11.5" width="54" height="8" rx="1" fill="#09090b" stroke="#2c2b30" stroke-width=".6"/><text x="55" y="17.6" font-size="4.6" text-anchor="middle" fill="#e2c264" font-family="Arial,sans-serif" letter-spacing=".25">SOLAR DAS ACÁCIAS</text>' +
    '<rect x="37" y="33" width="36" height="30" fill="#08151c"/><circle cx="56" cy="44" r="17" fill="url(#t2luz)"/>' +
    '<path d="M43 63L63 37h4L47 63z" fill="#1a272d"/><path d="M45 63L65 37" stroke="#2f454d" stroke-width=".6"/>' +
    '<path d="M60 63q0-9 2-12q-2-2.2 0-4.2q3-1.2 3.2 2q0 2-1.2 3q3 3 2 11.4z" fill="#020304"/>' +
    '<path d="M37 33h36M46 33v30M55 33v30M64 33v30" stroke="#2b3337" stroke-width=".9"/>' +
    '<path d="M50 50l-4-5M50 50l3-6M50 50l5 2M50 50l-2 6M50 50l-6 3M50 50l4 5" stroke="#d6ecff" stroke-width=".45" opacity=".85"/>' +
    '<path d="M50.5 47.5q2 2 0 4.5" stroke="#9a8a70" stroke-width=".8" fill="none"/>' +
    '<g fill="#111216">' + [8, 16, 82, 92].map(x => `<rect x="${x}" y="27" width="6" height="9"/>`).join('') + '</g>' +
    '<rect y="63" width="110" height="9" fill="#070809"/><path d="M0 67h110" stroke="#18191d" stroke-width=".6"/>' +
    '<path d="M12 71q0-5 1.5-7q-1-1.5 0-3q2-.8 2.4 1.4q0 1.2-.8 1.8q2 2 1.4 6.8zM18 71q0-4 1.2-5.6q-.8-1.2 0-2.4q1.6-.6 1.9 1.1q0 1-.6 1.4q1.6 1.6 1.1 5.5z" fill="#020203"/></svg>';
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  function estilo() {
    if (document.getElementById('t2menuCss')) return;
    const st = el('style'); st.id = 't2menuCss';
    st.textContent = '.cap.t2{border-color:#24404a;background:linear-gradient(90deg,rgba(12,30,38,.82),rgba(16,15,15,.7));box-shadow:0 0 18px rgba(120,200,255,.05) inset}' +
      '.cap.t2 .arte{grid-row:1/4;border-color:#2e5260}.cap.t2 small{line-height:1.35}.cap.t2 small.estado{color:#8fd0f0}' +
      '.cap.t2 .botoes{grid-row:1/4;grid-column:3;display:flex;flex-direction:column;gap:6px}' +
      '.cap.t2.atual{border-color:#3a7a90;background:linear-gradient(90deg,rgba(14,48,62,.8),rgba(16,15,15,.7));box-shadow:0 0 0 1px rgba(120,200,255,.18),0 10px 30px rgba(20,90,120,.2)}' +
      '.cap.t2.atual::before{background:#5dc8ff;box-shadow:0 0 12px #5dc8ff}.cap.t2.atual small{color:#e8f6ff}' +
      '@media(max-width:720px){.cap.t2 .arte{grid-row:1/3}.cap.t2 small{grid-column:1/3}.cap.t2 .botoes{grid-column:1/3;grid-row:auto;flex-direction:row}.cap.t2 .botoes button{flex:1}}';
    document.head.appendChild(st);
  }
  // box: a lista de capitulos (#capLista)
  J.T2.cartao = function (box) {
    estilo();
    const c = J.cfg.d, n1 = J.HISTORIA.length, livre = c.capitulo > n1, caps = J.T2.caps || [];
    box.appendChild(el('h3', 'capSecao', 'Temporada 2'));
    if (!livre) {
      const d = el('div', 'cap t2 bloqueado'), arte = el('span', 'arte'); arte.innerHTML = ARTE;
      d.append(arte, el('b', '', 'Solar das Acácias'), el('small', '', 'A continuação da casa dos Moura. Termine os ' + n1 + ' capítulos da Temporada 1 para liberar.'));
      const bs = el('span', 'botoes'), b = el('button', '', 'Bloqueado'); b.type = 'button'; b.disabled = true; bs.appendChild(b); d.appendChild(bs); box.appendChild(d);
      return;
    }
    const prox = c.t2cap || 1, salvos = c.t2ck || {};
    caps.forEach((cap, i) => {
      const n = 21 + i, num = i + 1, aberto = num <= prox, feito = num < prox, salvo = Math.max(0, Math.min(5, salvos[n] | 0));
      const d = el('div', 'cap t2' + (aberto ? '' : ' bloqueado') + (feito ? ' feito' : '') + (aberto && !feito ? ' atual' : ''));
      const arte = el('span', 'arte'); arte.innerHTML = ARTE;
      d.append(arte, el('b', '', cap.titulo), el('small', '', cap.resumo || ''),
        el('small', 'estado', !aberto ? 'Termine o capítulo anterior' : salvo ? 'Salvo na missão ' + salvo + ' de 5' : feito ? 'Completo' : 'Novo · sozinho ou em dupla online'));
      const bs = el('span', 'botoes');
      const botao = (txt, forte, fn) => { const b = el('button', forte ? 'forte' : '', txt); b.type = 'button'; b.disabled = !aberto; b.onclick = fn; bs.appendChild(b); };
      if (!aberto) botao('Bloqueado', false, () => {});
      else if (salvo) { botao('Continuar (missão ' + salvo + ')', true, () => J.T2.jogar && J.T2.jogar(n, true)); botao('Recomeçar', false, () => J.T2.jogar && J.T2.jogar(n, false)); }
      else botao(feito ? 'Jogar de novo' : 'Jogar', !feito, () => J.T2.jogar && J.T2.jogar(n, false));
      d.appendChild(bs); box.appendChild(d);
    });
    if (caps.length < 4) {
      const d = el('div', 'cap t2 bloqueado'), arte = el('span', 'arte'); arte.innerHTML = ARTE;
      d.append(arte, el('b', '', 'Capítulos ' + (caps.length + 1) + ' a 4'), el('small', '', 'Em breve.'));
      const bs = el('span', 'botoes'), b = el('button', '', 'Em breve'); b.type = 'button'; b.disabled = true; bs.appendChild(b); d.appendChild(bs); box.appendChild(d);
    }
  };
})();
