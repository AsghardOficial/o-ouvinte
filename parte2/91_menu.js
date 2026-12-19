// parte2/menu.js — tela de titulo da Parte 2 (a torre ao entardecer ao fundo), pausa, configuracoes e creditos.
(function (P) {
  const Mn = P.menu = {};
  const el = (...a) => P.ui.el(...a);
  let atual = null;
  function limpar() { if (atual) { atual.remove(); atual = null; } }
  function montar(no) { limpar(); atual = no; P.ui.ui.modais.appendChild(no); return no; }
  const DIAS = ['A chegada', 'Movimentações na floresta', 'O funcionário anterior', 'A verdade sobre Kestrel Ridge', 'A última noite', 'Epílogo'];
  Mn.DIAS = DIAS;

  Mn.abrir = function () {
    const G = P.jogo; G.modo = 'menu'; G.soltarMouse();
    P.ui.miraVisivel(false); P.ui.legenda(null); P.ui.faixas(false); P.ui.preto(0, 1.5);
    P.audio.silenciar(false, 1);
    // cenario do menu: fim de tarde, luz da cabine e a de fora acesas
    P.clima.definir(18.35, 'limpo', 0); P.estado.energia = true;
    ['cabine', 'externa', 'sala'].forEach(k => P.torre.luzes[k] && P.torre.luzes[k].ligar(true, true));
    if (!Mn._musica) Mn._musica = P.audio.laco('tema_p2', { canal: 'mus', vol: 0.55, subida: 3 });
    const salvo = G.carregar();
    const m = el('div', 'menu'), col = el('div', 'col');
    col.append(el('div', 'sup', 'Modo história · Temporada 3'), el('h1', '', 'A Torre de Kestrel Ridge'),
      el('p', 'nota', 'Um capítulo extra, criado a partir de uma história original do autor do jogo. Acontece depois que a Temporada 1 terminou: outro lugar, outra pessoa, o mesmo silêncio.'));
    const nav = el('nav');
    const bt = (txt, f, des) => { const b = el('button', '', txt); b.disabled = !!des; b.onclick = () => { P.audio.bip(700, 0.03, 0.03, 'sine'); f(); }; nav.appendChild(b); return b; };
    bt(salvo ? 'Continuar  ·  Dia ' + Math.min(salvo.dia, 5) + (salvo.dia > 5 ? ' (epílogo)' : '') : 'Continuar', () => comecar(salvo), !salvo);
    bt('Novo jogo', () => { if (salvo && !confirm('Começar de novo? O progresso salvo da Temporada 3 será apagado.')) return; G.apagar(); comecar(null); });
    const maxDia = Math.max((salvo && salvo.dia) || 1, P.jogo.carregarMaxDia ? P.jogo.carregarMaxDia() : 1);
    if (maxDia > 1) bt('Escolher dia', () => escolherDia(maxDia));
    bt('Configurações', () => Mn.config(Mn.abrir));
    bt('Créditos', () => Mn.creditos(Mn.abrir));
    bt('Voltar ao jogo principal', () => { pararMusica(); limpar(); P.jogo.sair(); });
    col.appendChild(nav); m.appendChild(col);
    m.appendChild(el('div', 'rod', 'Use fone de ouvido.  ·  WASD andar · Mouse olhar · E usar · Tab mochila · Q celular · F lanterna · B binóculo · Esc pausa'));
    montar(m);
  };
  function pararMusica() { if (Mn._musica) { Mn._musica.parar(2); Mn._musica = null; } }
  function escolherDia(max) {
    const m = el('div', 'menu'), col = el('div', 'col'); col.append(el('div', 'sup', 'Escolher dia'), el('h1', '', 'Diário'));
    const nav = el('nav');
    DIAS.forEach((d, i) => { const n = i + 1, b = el('button', '', (n <= 5 ? 'Dia ' + n + ' — ' : '') + d); b.disabled = n > max; b.onclick = () => comecar({ dia: n, passo: 0, novoDia: true }); nav.appendChild(b); });
    const v = el('button', '', 'Voltar'); v.onclick = Mn.abrir; nav.appendChild(v);
    col.appendChild(nav); m.appendChild(col); montar(m);
  }
  async function comecar(salvo) {
    pararMusica(); limpar();
    await P.ui.preto(1, 1.2);
    P.historia.iniciar(salvo);
  }
  // ---------------------------------------------------------------- pausa
  Mn.pausa = function () {
    const m = el('div', 'menu'), col = el('div', 'col');
    col.append(el('div', 'sup', 'Dia ' + Math.min(P.estado.dia, 5) + ' · ' + P.hora()), el('h1', '', 'Pausado'));
    if (P.estado.objetivo) col.appendChild(el('p', 'nota', 'Agora: ' + P.estado.objetivo));
    const nav = el('nav');
    const bt = (txt, f) => { const b = el('button', '', txt); b.onclick = f; nav.appendChild(b); };
    bt('Continuar', () => { limpar(); P.jogo.voltar(); });
    bt('Configurações', () => Mn.config(Mn.pausa));
    bt('Controles', () => Mn.controles(Mn.pausa));
    if (P.rede && P.rede.ativa) { col.appendChild(el('p', 'nota', 'Na sala o jogo continua para todos enquanto você está no menu.')); bt('Sair da sala', () => { limpar(); P.rede.sair(); }); }
    else bt('Salvar e voltar ao menu', () => { P.jogo.salvar(); limpar(); P.historia.parar(); Mn.abrir(); });
    col.appendChild(nav); m.appendChild(col); montar(m);
  };
  Mn.fechar = limpar;
  // ---------------------------------------------------------------- configuracoes
  Mn.config = function (voltar) {
    const d = J.cfg.d, box = el('div', 'cfg'), wrap = el('div', 'modal on'); wrap.style.background = 'rgba(0,0,0,.4)'; wrap.appendChild(box);
    box.appendChild(el('h3', '', 'Configurações'));
    const faixa = (rot, chave, min, max, passo, fmt, aplicar) => {
      const l = el('label'), r = document.createElement('input'), v = el('span', '', ''); r.type = 'range'; r.min = min; r.max = max; r.step = passo; r.value = d[chave];
      const mostra = () => { v.textContent = fmt(Number(r.value)); }; mostra();
      r.oninput = () => { d[chave] = Number(r.value); mostra(); if (aplicar) aplicar(); J.cfg.salvar(); };
      l.append(el('span', '', rot), r, v); box.appendChild(l);
    };
    const pct = x => Math.round(x * 100) + '%';
    faixa('Sensibilidade', 'mouseSens', 0.2, 3, 0.05, x => x.toFixed(2));
    faixa('Volume geral', 'volume', 0, 1, 0.01, pct, () => P.audio.volumes());
    faixa('Efeitos', 'volEfeitos', 0, 1, 0.01, pct, () => P.audio.volumes());
    faixa('Ambiente', 'volAmbiente', 0, 1, 0.01, pct, () => P.audio.volumes());
    faixa('Vozes', 'volNarrador', 0, 1, 0.01, pct, () => P.audio.volumes());
    faixa('Campo de visão', 'fov', 55, 95, 1, x => x + '°');
    faixa('Brilho', 'brilho', 0.6, 1.6, 0.02, x => x.toFixed(2), () => { P.cfgBrilho = d.brilho; });
    const lq = el('label'), sel = document.createElement('select');
    [['baixa', 'Baixa (PC fraco)'], ['alta', 'Alta'], ['ultra', 'Ultra']].forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; if ((d.qualidade === 'maximo' ? 'ultra' : d.qualidade) === v) o.selected = true; sel.appendChild(o); });
    sel.onchange = () => { d.qualidade = sel.value; J.cfg.salvar(); P.jogo.aplicarQualidade(); };
    lq.append(el('span', '', 'Qualidade'), sel, el('span', '', '')); box.appendChild(lq);
    const ll = el('label'), cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = d.legendas !== false; cb.onchange = () => { d.legendas = cb.checked; J.cfg.salvar(); };
    ll.append(el('span', '', 'Legendas'), cb, el('span', '', '')); box.appendChild(ll);
    const linha = el('div', 'linha'), ok = el('button', 'p2b', 'Voltar'); ok.onclick = () => { wrap.remove(); voltar(); }; linha.appendChild(ok); box.appendChild(linha);
    montar(wrap);
  };
  Mn.controles = function (voltar) {
    const box = el('div', 'cfg'), wrap = el('div', 'modal on'); wrap.appendChild(box);
    box.appendChild(el('h3', '', 'Controles'));
    (P.toque && P.toque._ok ? [['Bolinha (esquerda)', 'andar'], ['Arrastar o dedo', 'olhar'], ['USAR', 'usar, abrir, pegar'], ['CORRER (segure)', 'andar mais rápido'], ['AGACHAR', 'agachar'], ['LUZ', 'lanterna'], ['BINÓC.', 'binóculo'], ['MOCHILA', 'mochila'], ['CELULAR', 'celular'], ['II', 'pausa']] :
    [['W A S D / setas', 'andar'], ['Shift', 'andar mais rápido'], ['C', 'agachar'], ['Mouse', 'olhar'], ['E / clique', 'usar, abrir, pegar'], ['Tab', 'mochila'], ['Q', 'celular'], ['F', 'lanterna'], ['B / botão direito', 'binóculo (segure)'], ['J', 'lembrar o que fazer agora'], ['Espaço (segure)', 'pular cena'], ['Esc', 'pausa']]).forEach(([a, b]) => { const l = el('label'); l.style.gridTemplateColumns = '170px 1fr'; l.append(el('b', '', a), el('span', '', b)); box.appendChild(l); });
    const linha = el('div', 'linha'), ok = el('button', 'p2b', 'Voltar'); ok.onclick = () => { wrap.remove(); voltar(); }; linha.appendChild(ok); box.appendChild(linha);
    montar(wrap);
  };
  // ---------------------------------------------------------------- creditos
  Mn.creditos = function (voltar) {
    const wrap = el('div', 'modal on'), c = el('div', 'creditos');
    c.innerHTML = '';
    c.append(el('small', '', 'Temporada 3'), el('h2', '', 'A Torre de Kestrel Ridge'),
      el('p', '', 'História original criada pelo autor do jogo.'),
      el('p', '', 'Personagens: Ethan Miller, Robert Hayes, Daniel, Thomas Reed e Michael Turner.'),
      el('small', '', 'Programação, mundo 3D, sons e vozes'), el('p', '', 'Feitos para este jogo, no navegador, com three.js e vozes neurais geradas no computador (Kokoro-82M).'),
      el('small', '', 'Aviso'), el('p', '', 'Todos os nomes, lugares e acontecimentos são fictícios.'));
    const v = el('button', 'p2b', 'Voltar'); v.style.marginTop = '24px'; v.onclick = () => { wrap.remove(); voltar(); }; c.appendChild(v);
    wrap.appendChild(c); montar(wrap);
  };
})(J.p2);
