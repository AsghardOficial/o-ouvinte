// volume.js — a mesa de som (Configuracoes > Som): um botao deslizante para cada tipo de som (J.CANAIS), uma luz em cada
// trilho que sobe com o que esta tocando agora, amostra para ouvir so aquele som e misturas prontas. Vale nas tres temporadas.
J.mesa = (() => {
  const C = () => J.cfg.d, A = () => J.audio, PASSA = 2 / 3; // PASSA: a altura do 100%, igual em todos os trilhos
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  // [grupo, [[canal, nome na fita, nome inteiro, o que e]]]
  const GRUPOS = [
    ['Tudo', [['geral', 'Geral', 'Volume geral', 'Todos os sons juntos. Arraste os botões; toque num nome para ouvir só aquele som.']]],
    ['Durante o jogo', [
      ['monstro', 'Criatura', 'Criatura', 'Passos, respiração, rosnados e urros dela.'],
      ['passos', 'Passos', 'Passos', 'Os seus passos e os dos seus amigos.'],
      ['coracao', 'Coração', 'Coração', 'O seu coração batendo quando ela está perto.'],
      ['sustos', 'Sustos', 'Sustos', 'O grito quando ela te pega, sussurros e batidas do nada.'],
      ['objetos', 'Objetos', 'Objetos', 'Portas, gavetas, vidro, ferramentas e a lanterna.'],
      ['radio', 'Rádio', 'Rádio e aparelhos', 'Rádio, fitas, relógio, caixinha de música, TV e computador.'],
      ['pessoas', 'Pessoas', 'Davi e as pessoas', 'Choro, tosse, respiração e gritos.']]],
    ['Ao fundo', [
      ['chuva', 'Chuva', 'Chuva e vento', 'Chuva, trovão, vento e a floresta da torre.'],
      ['clima', 'Tensão', 'Tensão', 'O zumbido grave que deixa o lugar pesado.']]],
    ['Músicas', [
      ['musica', 'Menu', 'Música do menu', 'A música que toca fora da partida.'],
      ['trilha', 'Caçada', 'Música da caçada', 'Toca quando ela corre atrás de você e nos filmes.']]],
    ['Vozes', [
      ['narrador', 'Narrador', 'Narrador', 'A história, as fitas e as falas da Temporada 3.'],
      ['amigos', 'Amigos', 'Voz dos amigos', 'Quem está com você na sala ou na chamada.']]],
    ['Telas', [['telas', 'Botões', 'Botões e avisos', 'Os toques nos botões, os avisos e a loja.']]]
  ];
  const INFO = {}; GRUPOS.forEach(g => g[1].forEach(t => { INFO[t[0]] = t; })); const ORDEM = Object.keys(INFO);
  // misturas: o que nao aparece fica em 100%. Fora a Normal, nenhuma mexe na voz dos amigos
  const MISTURAS = [
    ['Normal', 'Tudo em 100%.', {}, true],
    ['Noite', 'Sustos, trovões e músicas mais baixos, para jogar tarde sem acordar ninguém.', { monstro: 0.8, passos: 0.9, coracao: 0.7, sustos: 0.35, objetos: 0.7, radio: 0.8, pessoas: 0.8, chuva: 0.55, clima: 0.7, musica: 0.6, trilha: 0.5, telas: 0.5 }],
    ['Ouvir a criatura', 'Ela fica na frente de tudo; a chuva e a música abaixam.', { monstro: 1.5, passos: 0.8, coracao: 0.8, objetos: 0.85, radio: 0.8, chuva: 0.45, clima: 0.5, musica: 0.7, trilha: 0.5, telas: 0.8 }],
    ['Celular sem fone', 'Reforça o que some no alto-falante pequeno: passos, coração e vozes.', { monstro: 1.35, passos: 1.25, coracao: 1.3, sustos: 0.9, objetos: 1.05, radio: 1.1, pessoas: 1.15, chuva: 0.7, clima: 0.6, musica: 0.8, trilha: 0.75, narrador: 1.25, telas: 0.9 }]
  ];
  const IC = {
    geral: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15 10.2a2.6 2.6 0 0 1 0 3.6M17.4 8a5.8 5.8 0 0 1 0 8M19.8 5.8a9 9 0 0 1 0 12.4"/>',
    monstro: '<g fill="currentColor" stroke="none"><path d="M8.4 2.8C9.4 9 7.6 16 2.6 21.4 5.2 15 6.6 9 8.4 2.8z"/><path d="M15 2.2C16.2 9 14.2 16.2 8.8 22 11.6 15.6 13.2 9 15 2.2z"/><path d="M21.4 2.8C22.4 9 20.600 15.800 15.600 21.200 18.200 15 19.600 9 21.400 2.800z"/></g>',
    passos: '<path d="M7.8 4c2 0 3 1.8 3 4.2 0 1.7-.6 2.6-.7 4.1H6.2C6 10.6 4.8 9.5 4.8 7.4 4.8 5.2 6 4 7.8 4zM6.4 14.5h3.6c.1 2-.4 3-1.8 3s-1.9-1.1-1.8-3zM16.4 7.2c1.7 0 2.8 1.3 2.8 3.3 0 2-1 3.1-1.2 4.8h-3.8c-.1-1.5-.7-2.4-.7-4 0-2.3 1-4.1 2.9-4.1zM14.3 17.5h3.6c.1 1.9-.5 3-1.8 3-1.4 0-1.9-1-1.8-3z"/>',
    coracao: '<path d="M12 20C6.5 16 3.5 13 3.5 9.2A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 8.5 1.6C20.5 13 17.5 16 12 20z"/><path d="M4.2 12h4.3l1.6-2.8 2.5 5.2L14.2 12h5.6" />',
    sustos: '<path d="M12 2.8l2.1 4.9 4.9-2.3-1.7 5 4 3-4.9 1.3.8 5.2-4.3-2.9-3.9 3.5-.4-5.3-5.2-.6 3.7-3.7-2.9-4.3 5.3.9z"/><path d="M12 9v4M12 15.6v.1"/>',
    objetos: '<path d="M6 21V3.5h12V21M3.5 21h17"/><circle cx="14.7" cy="12.5" r="1"/><path d="M9 7h6" opacity=".7"/>',
    radio: '<rect x="3" y="8.5" width="18" height="11.5" rx="2"/><path d="M7 8.5L17.5 3.5"/><circle cx="8.5" cy="14.3" r="2.8"/><path d="M14.5 12h3.5M14.5 15.5h3.5"/>',
    pessoas: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20.2c.6-3.9 3.4-6.1 7-6.1s6.4 2.2 7 6.1"/>',
    chuva: '<path d="M7.2 14.5A4 4 0 0 1 7 6.6a5.2 5.2 0 0 1 9.9 1.1 3.5 3.5 0 0 1 .4 6.8"/><path d="M12.8 11.5l-2.3 4h3l-2.3 4.3M7.3 17.5l-1 2.3M17 17.5l-1 2.3"/>',
    clima: '<path d="M2.5 12c1.6-6 3.2-6 4.8 0s3.2 6 4.7 0 3.2-6 4.8 0 3.1 6 4.7 0"/><path d="M2.5 19.5h19" opacity=".45"/>',
    musica: '<path d="M9.5 17.5V5l9-1.8v11.8"/><circle cx="7" cy="17.5" r="2.5"/><circle cx="16" cy="15" r="2.5"/>',
    trilha: '<circle cx="14.5" cy="4.6" r="1.8"/><path d="M6.5 10.5l3.8-2.7 3.7 1.4-2.3 4.6 3.8 2.7-1.5 4.7M11.7 13.8l-2.3 3.5-4.7.4M14 9.2l1.8 2.7 3.2.3"/>',
    narrador: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><circle cx="8.5" cy="11.2" r="1.9"/><circle cx="15.5" cy="11.2" r="1.9"/><path d="M10.4 11.2h3.2M7 18.5l1.2-2.7h7.6L17 18.5"/>',
    amigos: '<circle cx="8.8" cy="8.5" r="3.2"/><path d="M2.8 19.5c.5-3.4 2.9-5.3 6-5.3s5.5 1.9 6 5.3"/><path d="M15.3 5.6a3.2 3.2 0 0 1 0 5.9M17.3 14.7c2.3.6 3.6 2.3 3.9 4.8"/>',
    telas: '<rect x="3" y="4.5" width="18" height="9.5" rx="2.5"/><path d="M12 9.5v8.7l2.3-2 1.7 3.6M12 18.2" /><path d="M7 9.3h1.5" opacity=".7"/>',
    ouvir: '<path d="M8 5.5v13l10-6.5z" fill="currentColor" stroke="none"/>', parar: '<rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" stroke="none"/>',
    mudo: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>', som: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'
  };
  const ico = n => { const i = el('i', 'svgIc'); i.setAttribute('aria-hidden', 'true'); i.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + IC[n] + '</svg>'; return i; };

  // ---------- os valores ----------
  const chave = c => c === 'geral' ? 'volume' : J.CANAIS[c][0], vol = c => J.volumeDe(c), MAX = c => c === 'amigos' ? 2 : 1.5, lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const lugar = (c, v) => v <= 1 ? v * PASSA : PASSA + (v - 1) / (MAX(c) - 1) * (1 - PASSA), valor = (c, p) => p <= PASSA ? p / PASSA : 1 + (p - PASSA) / (1 - PASSA) * (MAX(c) - 1);
  let tiras = {}, sel = 'geral', raiz = null, fichaEl = null, misturasEl = null, tocando = null, medo = null, passo = 0, ouvindoFim = null;
  const aplicar = () => { A().volumes(); if (J.aoMudarCfg) J.aoMudarCfg(); };
  function pintar(c) {
    const t = tiras[c]; if (!t) return; const v = vol(c), n = Math.round(v * 100);
    t.e.style.setProperty('--v', lugar(c, Math.min(v, MAX(c))).toFixed(4)); t.num.textContent = n; t.e.classList.toggle('mudo', n === 0);
    t.tr.setAttribute('aria-valuenow', n); t.tr.setAttribute('aria-valuetext', n ? n + '%' : 'mudo');
  }
  function por(c, v) { C()[chave(c)] = Math.round(lim(v, 0, MAX(c)) * 100) / 100; pintar(c); aplicar(); }
  function guardar() { J.cfg.salvar(); marcarMistura(); if (sel) botaoMudo(); }
  function mudo(c) { // guarda o volume de antes para o som voltar igual
    const d = C(); if (!d.volAntes || typeof d.volAntes !== 'object') d.volAntes = {}; const v = vol(c);
    if (v > 0) { d.volAntes[c] = v; por(c, 0); calar(); } else por(c, d.volAntes[c] || 1); guardar();
  }
  const alvoMistura = (m, c) => c === 'geral' || (c === 'amigos' && !m[3]) ? null : m[2][c] === undefined ? 1 : m[2][c];
  function misturar(m) { if (raiz) raiz.classList.add('anda'); ORDEM.forEach(c => { const v = alvoMistura(m, c); if (v !== null) { C()[chave(c)] = v; pintar(c); } }); aplicar(); guardar(); setTimeout(() => raiz && raiz.classList.remove('anda'), 480); }
  function marcarMistura() { if (misturasEl) [...misturasEl.children].forEach((b, i) => { const m = MISTURAS[i], sim = ORDEM.every(c => { const v = alvoMistura(m, c); return v === null || Math.abs(v - vol(c)) < 0.011; }); b.classList.toggle('ativa', sim); b.setAttribute('aria-pressed', sim); }); }

  // ---------- ouvir so um som (os outros abaixam enquanto a amostra toca) ----------
  let agendados = [], soltos = [];
  function calar() { agendados.forEach(clearTimeout); agendados = []; soltos.forEach(h => { try { h.parar(0.25); } catch (e) {} }); soltos = []; if (tocando) { tocando = null; A().foco(null); botaoOuvir(); } }
  function ouvir(c, curto) {
    calar(); const a = A(); a.iniciar(); a.volumes(); if (vol(c) <= 0 || vol('geral') <= 0) return; if (!curto && c !== 'geral') a.foco(c); tocando = c; botaoOuvir();
    const em = (t, f) => agendados.push(setTimeout(() => { a.espiar(soltos); try { f(); } catch (e) {} a.espiar(null); }, t * 1000)), som = (t, tipo, f) => em(t, () => a.som(tipo, null, f || 1, c === 'geral' ? undefined : c)), dv = (J.cenaDavi && J.cenaDavi.sons) || null;
    const laco = (t, nome, v, dur, tipo) => em(t, () => { const h = a.sint.tocar(nome, a.canais[c], v, { loop: dur > 2 }); if (h) em(dur, () => h.parar(0.7)); else if (tipo) a.som(tipo, null, 0.8, c); });
    const fala = (id, o) => { const h = a.falar(id, o); if (h) soltos.push(h); else aviso(c === 'narrador' && C().narrador === 'off' ? 'O narrador está desligado.' : 'As vozes gravadas ainda estão baixando.'); };
    let dur = 1.6; switch (c) {
      case 'geral': som(0, 'batida'); som(0.55, 'passo'); som(0.95, 'passo'); if (!curto) { som(1.5, 'garrafa'); dur = 3; } break;
      case 'monstro': som(0, 'passoMonstro'); som(0.62, 'passoMonstro'); if (!curto) { som(1.24, 'passoMonstro'); laco(1.8, 'rosnado', 0.9, 2, 'gemido'); laco(3.4, 'urro1', 0.7, 2); dur = 6; } break;
      case 'passos': for (let i = 0; i < (curto ? 3 : 6); i++) som(i * 0.42, 'passo', i % 2 ? 0.85 : 1); if (!curto) { som(2.7, 'tabua'); dur = 3.8; } break;
      case 'coracao': for (let i = 0; i < (curto ? 2 : 5); i++) em(i * 0.72, () => { a.batimento(0, 0); a.batimento(0.9, 1); }); if (!curto) dur = 3.9; break;
      case 'sustos': if (curto) som(0, 'batidas'); else { som(0, 'sussurro'); em(1.9, () => a.grito()); dur = 4.6; } break;
      case 'objetos': som(0, 'gaveta'); if (!curto) { som(0.9, 'batida'); som(1.8, 'garrafa'); dur = 3.4; } break;
      case 'radio': som(0, 'botaoRadio'); som(0.25, 'estatica'); if (!curto) { laco(1.5, 'caixinha', 0.6, 3.4, 'fita'); dur = 5.4; } break;
      case 'pessoas': if (dv) { dv.tosse(null, 1); if (!curto) { em(1.1, () => dv.choro(null, {})); em(3.0, () => dv.fungada(null, 1)); dur = 4; } } break;
      case 'chuva': som(0, 'trovao'); if (!curto) { laco(0, 'chuva', 0.5, 4); laco(0.6, 'vento', 0.4, 3.4); dur = 5; } break;
      case 'clima': laco(0, 'tensao', 0.6, curto ? 2.4 : 5); dur = curto ? 2.6 : 5.4; break;
      case 'musica': laco(0, 'menu', 0.6, curto ? 2.4 : 5); dur = curto ? 2.6 : 5.4; break;
      case 'trilha': laco(0, 'perseguicao', 0.6, curto ? 2.4 : 5); dur = curto ? 2.6 : 5.4; break;
      case 'narrador': fala('p01'); dur = curto ? 3 : 7; break;
      case 'amigos': fala('f1', { canal: 'amigos' }); dur = curto ? 3 : 7; break;
      default: ['aba', 'toque', 'confirmar', 'voltar'].slice(0, curto ? 2 : 4).forEach((t, i) => em(i * 0.42, () => a.ui(t))); if (!curto) dur = 2.2;
    }
    em(dur, calar);
  }

  // ---------- a ficha de baixo: o som escolhido, com o que ele e e as opcoes dele ----------
  function aviso(t) { const p = fichaEl && fichaEl.querySelector('p'); if (p) p.textContent = t; }
  const liga = (b, nome, icone) => { b.textContent = ''; b.append(ico(icone), el('span', '', nome)); };
  function botaoOuvir() { const b = fichaEl && fichaEl.querySelector('.msOuvir'); if (!b) return; const on = tocando === sel; liga(b, on ? 'Parar' : 'Ouvir', on ? 'parar' : 'ouvir'); b.classList.toggle('on', on); }
  function botaoMudo() { const b = fichaEl && fichaEl.querySelector('.msMudo'); if (b) { const m = vol(sel) <= 0; liga(b, m ? 'Ligar som' : 'Silenciar', m ? 'som' : 'mudo'); b.classList.toggle('on', m); } }
  function opcoes(c) {
    const o = el('div', 'msOp');
    if (c === 'sustos') { const l = el('label', 'msChave'), i = el('input'); i.type = 'checkbox'; i.checked = !!C().sustoSuave; i.onchange = () => { C().sustoSuave = i.checked; J.cfg.salvar(); }; l.append(el('span', '', 'Susto suave'), i); l.title = 'Grito mais baixo e sem clarão vermelho'; o.append(l); }
    if (c === 'narrador') { const s = el('div', 'msSeg'), at = C().narrador || 'alex'; s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Voz do narrador'); [['alex', 'Masculina'], ['dora', 'Feminina'], ['off', 'Sem narrador']].forEach(([v, t]) => { const b = el('button', v === at ? 'ativa' : '', t); b.type = 'button'; b.onclick = () => { C().narrador = v; J.cfg.salvar(); ficha(); if (v === 'off') calar(); else ouvir('narrador'); }; s.append(b); }); o.append(s); }
    if (c === 'amigos') {
      const nomes = A().amigosFalando || []; if (!nomes.length) aviso('Quem está com você na sala ou na chamada. Quando alguém entrar, cada amigo ganha um botão próprio aqui.'); else aviso('Um botão para cada amigo.');
      nomes.slice(0, 3).forEach(n => { const l = el('label', 'msAmigo'), i = el('input'), b = el('b'); i.type = 'range'; i.min = 0; i.max = 2; i.step = 0.05; i.value = A().volAmigo(n); const m = () => { b.textContent = Math.round(i.value * 100) + '%'; i.style.setProperty('--p', i.value / 2 * 100 + '%'); }; m(); i.oninput = () => { A().volAmigo(n, +i.value); m(); }; i.onchange = () => J.cfg.salvar(); l.append(el('span', '', n), b, i); o.append(l); });
    }
    return o;
  }
  function ficha() {
    const [c, , nome, txt] = INFO[sel]; fichaEl.textContent = ''; const t = el('div', 'msTexto'), acoes = el('div', 'msAcoes'), bm = el('button', 'msMudo'), bo = el('button', 'msOuvir'); bm.type = bo.type = 'button';
    t.append(el('h3', '', nome), el('p', '', txt)); fichaEl.append(ico(c), t); const o = opcoes(c); if (o.children.length) fichaEl.append(o); acoes.append(bm, bo); fichaEl.append(acoes);
    bm.onclick = () => mudo(sel); bo.onclick = () => { if (tocando === sel) calar(); else if (vol(sel) <= 0 || vol('geral') <= 0) aviso(vol(sel) <= 0 ? 'Este som está silenciado. Suba o botão dele para ouvir.' : 'O volume geral está no zero.'); else ouvir(sel); }; botaoMudo(); botaoOuvir();
  }
  function escolher(c) { if (sel === c && tiras[c].e.classList.contains('sel')) return; sel = c; for (const k in tiras) { const s = k === c; tiras[k].e.classList.toggle('sel', s); tiras[k].nm.classList.toggle('sel', s); tiras[k].tr.tabIndex = s ? 0 : -1; } ficha(); }

  // ---------- um trilho ----------
  function trilho(c) {
    const [, curto, nome] = INFO[c], e = el('div', 'msTira' + (c === 'geral' ? ' geral' : '')), ic = ico(c), tr = el('div', 'msTrilho'), luz = el('i', 'msLuz'), cap = el('b', 'msBotao'), num = el('span'); e.dataset.c = c;
    cap.append(num); tr.append(el('i', 'msFenda'), luz, cap); tr.setAttribute('role', 'slider'); tr.setAttribute('aria-orientation', 'vertical'); tr.setAttribute('aria-label', nome); tr.setAttribute('aria-valuemin', 0); tr.setAttribute('aria-valuemax', MAX(c) * 100); tr.tabIndex = -1;
    const nm = el('span', 'msNome', curto); e.append(ic, tr); if (c === 'geral') [[1, '150'], [PASSA, '100'], [PASSA / 2, '50'], [0, '0']].forEach(([p, t]) => { const q = el('small', 'msMarca', t); q.style.setProperty('--v', p); tr.append(q); });
    const toque = () => { escolher(c); ouvir(c); }; ic.onclick = nm.onclick = toque;
    // mouse: o botao pula para onde clicou. dedo: arrasta de qualquer lugar do trilho sem pular (o dedo nao precisa cobrir o botao)
    tr.addEventListener('pointerdown', ev => {
      if (ev.button) return; ev.preventDefault(); tr.focus({ preventScroll: true }); escolher(c); calar(); try { tr.setPointerCapture(ev.pointerId); } catch (x) {}
      const r = tr.getBoundingClientRect(), bt = cap.getBoundingClientRect(), H = r.height - bt.height, rato = ev.pointerType === 'mouse', noBotao = ev.clientY > bt.top - 8 && ev.clientY < bt.bottom + 8, em = y => lim((r.bottom - bt.height / 2 - y) / H, 0, 1), y0 = ev.clientY;
      const ima = p => Math.abs(p - PASSA) < 0.02 ? PASSA : p < 0.012 ? 0 : p; let p0 = lugar(c, vol(c)), mexeu = false; const muda = p => { const antes = vol(c), v = valor(c, ima(lim(p, 0, 1))); if (Math.abs(v - antes) < 0.004) return; por(c, v); if (vol(c) === 1 && A().ctx) A().ui('deslizar'); };
      if (rato && !noBotao) { p0 = em(y0); muda(p0); mexeu = true; } e.classList.add('arrasta'); if (!rato) e.classList.add('dedo');
      const anda = m => { if (m.pointerId !== ev.pointerId) return; const dy = y0 - m.clientY; if (!mexeu && Math.abs(dy) < 4) return; mexeu = true; muda(p0 + dy / H); };
      const solta = m => { if (m.pointerId !== ev.pointerId) return; tr.removeEventListener('pointermove', anda); tr.removeEventListener('pointerup', solta); tr.removeEventListener('pointercancel', solta); e.classList.remove('arrasta', 'dedo');
        if (m.type === 'pointercancel') { guardar(); return; } if (!mexeu && !noBotao) { muda(em(y0)); mexeu = true; } guardar(); if (!mexeu) ouvir(c); else if (nivel(c) < 0.18) ouvir(c, true); }; // (se o som ja esta tocando, voce ja ouviu a diferenca)
      tr.addEventListener('pointermove', anda); tr.addEventListener('pointerup', solta); tr.addEventListener('pointercancel', solta);
    });
    tr.addEventListener('keydown', ev => {
      const k = ev.key, n = ORDEM.indexOf(c), v = vol(c); let nv = null;
      if (k === 'ArrowLeft' || k === 'ArrowRight') { const q = ORDEM[(n + (k === 'ArrowRight' ? 1 : ORDEM.length - 1)) % ORDEM.length]; escolher(q); tiras[q].tr.focus({ preventScroll: true }); }
      else if (k === 'ArrowUp') nv = v + 0.05; else if (k === 'ArrowDown') nv = v - 0.05; else if (k === 'PageUp') nv = v + 0.2; else if (k === 'PageDown') nv = v - 0.2; else if (k === 'Home') nv = 0; else if (k === 'End') nv = 1;
      else if (k === 'Enter' || k === ' ') ouvir(c); else if (k === 'm' || k === 'M') mudo(c); else return;
      ev.preventDefault(); ev.stopPropagation(); if (nv !== null) { por(c, nv); guardar(); clearTimeout(ouvindoFim); ouvindoFim = setTimeout(() => { if (raiz && nivel(c) < 0.18) ouvir(c, true); }, 350); }
    });
    tiras[c] = { e, tr, num, luz, n: 0, nm }; pintar(c); return tiras[c];
  }

  // ---------- as luzes: o som que esta saindo agora em cada canal ----------
  function ligarLuzes() {
    const a = A(); if (medo || !a.ctx || !a.canais.objetos) return; try { medo = { an: {}, buf: new Float32Array(1024), t: 0 }; if (!a.ctx.createAnalyser().getFloatTimeDomainData) { medo = null; return; } for (const k in a.canais) { const n = a.ctx.createAnalyser(); n.fftSize = 1024; a.canais[k].connect(n); medo.an[k] = n; } } catch (e) { medo = null; }
  }
  function apagarLuzes() { if (medo) for (const k in medo.an) try { A().canais[k].disconnect(medo.an[k]); } catch (e) {} medo = null; }
  const nivel = c => tiras[c] ? tiras[c].n : 0;
  function quadro(agora) {
    if (!raiz) return; if (!raiz.isConnected || !raiz.offsetParent) { parar(); return; } passo = requestAnimationFrame(quadro); if (!medo) { ligarLuzes(); return; }
    const dt = agora - medo.t; if (dt < 30) return; medo.t = agora; const cai = Math.min(0.2, dt / 1000) * 1.7, g = Math.min(1, vol('geral')); let soma = 0;
    for (const k in medo.an) { medo.an[k].getFloatTimeDomainData(medo.buf); let s = 0; for (let i = 0; i < 1024; i += 2) s += medo.buf[i] * medo.buf[i]; s = Math.sqrt(s / 512) * g; soma += s * s; acende(k, s, cai); } acende('geral', Math.sqrt(soma), cai);
  }
  function acende(c, rms, cai) { const t = tiras[c]; if (!t) return; const n = rms > 1e-5 ? lim((20 * Math.log10(rms) + 56) / 50, 0, 1) : 0, v = Math.max(n, t.n - cai); if (v === t.n) return; t.n = v; t.luz.style.clipPath = t.luz.style.webkitClipPath = 'inset(' + ((1 - v) * 100).toFixed(1) + '% 0 0 0)'; }

  function parar() { calar(); cancelAnimationFrame(passo); clearTimeout(ouvindoFim); apagarLuzes(); if (raiz) { raiz = null; tiras = {}; fichaEl = misturasEl = null; } }
  function montar(corpo) {
    parar(); raiz = el('div', 'mesa'); misturasEl = el('div', 'msMisturas'); misturasEl.setAttribute('role', 'group'); misturasEl.setAttribute('aria-label', 'Misturas prontas');
    MISTURAS.forEach(m => { const b = el('button', '', m[0]); b.type = 'button'; b.onclick = () => { misturar(m); escolher('geral'); aviso(m[1]); }; misturasEl.append(b); });
    const topo = el('div', 'msTopo'); topo.append(el('span', '', 'Misturas prontas'), misturasEl); const mesa = el('div', 'msMesa');
    GRUPOS.forEach(([nome, lista]) => { const g = el('div', 'msGrupo'), l = el('div', 'msTiras'), f = el('div', 'msFita'); g.style.setProperty('--n', lista[0][0] === 'geral' ? 1.7 : lista.length); lista.forEach(t => { const q = trilho(t[0]); l.append(q.e); f.append(q.nm); }); g.append(el('h4', '', nome), l, f); mesa.append(g); });
    fichaEl = el('div', 'msFicha'); raiz.append(topo, mesa, fichaEl); corpo.append(raiz); escolher(INFO[sel] ? sel : 'geral'); marcarMistura(); A().iniciar(); passo = requestAnimationFrame(quadro);
  }

  const st = document.createElement('style'); st.id = 'cssMesa'; st.textContent = `
.mesa{--cap:28px;display:flex;flex-direction:column;gap:12px;height:100%;min-height:372px;font-family:"Barlow Condensed","Arial Narrow",sans-serif;user-select:none;-webkit-user-select:none}
.msTopo{display:flex;align-items:center;gap:14px;flex-wrap:wrap}.msTopo>span{font-size:17px;color:#a29b94}
.msMisturas{display:flex;gap:8px;flex-wrap:wrap}.mesa button{font:500 17px/1 "Barlow Condensed","Arial Narrow",sans-serif;min-height:42px;padding:0 16px;border:1px solid rgba(210,214,226,.22);border-radius:21px;background:none;box-shadow:none;color:#d9d3cb;text-shadow:none;white-space:nowrap}
.mesa button:hover{border-color:rgba(241,236,230,.55);color:#fff}.mesa button:focus-visible,.msTrilho:focus-visible{outline:2px solid #fff;outline-offset:2px}.msMisturas .ativa,.msSeg .ativa{background:#ece5d8;border-color:#ece5d8;color:#17140f}.mesa .msMisturas .ativa:hover,.mesa .msSeg .ativa:hover{color:#17140f}
.msMesa{flex:1;min-height:0;display:flex;background:linear-gradient(180deg,#181c22,#12151a);border-radius:10px;box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 10px 30px rgba(0,0,0,.35)}
.msGrupo{flex:var(--n) 1 0;min-width:0;display:flex;flex-direction:column;padding:10px 5px 12px;position:relative}.msGrupo+.msGrupo{box-shadow:-1px 0 0 #07090c,-2px 0 0 rgba(255,255,255,.035)}
.msGrupo h4{margin:0 0 6px;padding-left:7px;font:500 15px/1.1 "Barlow Condensed","Arial Narrow",sans-serif;color:#8f8982;letter-spacing:0;text-transform:none;white-space:nowrap}
.msTiras{flex:1;min-height:0;display:flex}.msTira{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;border-radius:8px 8px 0 0;transition:background .16s}.msTira.sel{background:linear-gradient(180deg,rgba(255,255,255,.075),rgba(255,255,255,.03))}
.msTira>.svgIc{width:100%;height:36px;color:#a8a199;cursor:pointer;transition:color .16s}.msTira>.svgIc svg{width:23px;height:23px}.msTira.sel>.svgIc,.msTira>.svgIc:hover{color:#fff}.msTira.mudo>.svgIc{color:#565b63}
.msTrilho{position:relative;flex:1;min-height:104px;width:100%;margin:4px 0 8px;cursor:pointer;touch-action:none;border-radius:8px;outline:none}
.msTrilho::before{content:"";position:absolute;left:0;right:0;bottom:calc(${(PASSA * 100).toFixed(3)}% - ${PASSA.toFixed(4)}*var(--cap) + var(--cap)/2);height:1px;background:rgba(241,236,230,.24)}
.geral .msTrilho::before{right:33px}
.msFenda,.msLuz{position:absolute;left:50%;top:calc(var(--cap)/2);bottom:calc(var(--cap)/2);width:7px;margin-left:-3.5px;border-radius:4px}.msFenda{background:#040507;box-shadow:inset 0 1px 3px #000,0 1px 0 rgba(255,255,255,.07)}
.msLuz{width:3px;margin-left:-1.5px;background:linear-gradient(0deg,#8d8472 0,#cfc09b 58%,#ff2b41 84%);clip-path:inset(100% 0 0 0);-webkit-clip-path:inset(100% 0 0 0)}
.msBotao{position:absolute;left:50%;bottom:calc(var(--v)*(100% - var(--cap)));width:min(46px,calc(100% - 8px));height:var(--cap);transform:translateX(-50%);display:grid;place-items:center;border-radius:5px;background:linear-gradient(180deg,#f6f0e5,#d3cab9);color:#17140f;font:600 17px/1 "Barlow Condensed","Arial Narrow",sans-serif;font-variant-numeric:tabular-nums;box-shadow:inset 0 1px 0 #fff,inset 0 -3px 0 rgba(60,45,20,.28),0 7px 12px rgba(0,0,0,.6)}
.msBotao::before,.msBotao::after{content:"";position:absolute;top:50%;width:4px;height:2px;margin-top:-2px;background:rgba(200,0,26,.9)}.msBotao::before{left:0}.msBotao::after{right:0}
.anda .msBotao{transition:bottom .42s cubic-bezier(.3,.9,.3,1)}.msTrilho:hover .msBotao{background:linear-gradient(180deg,#fffaf0,#ddd5c5)}.arrasta .msTrilho{cursor:grabbing;outline:0}.arrasta .msBotao{box-shadow:inset 0 1px 0 #fff,inset 0 -3px 0 rgba(60,45,20,.28),0 3px 6px rgba(0,0,0,.7)}
.msTira.mudo .msBotao{background:linear-gradient(180deg,#353b44,#262b32);color:#a29b94;box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 5px 10px rgba(0,0,0,.6)}.msTira.mudo .msBotao::before,.msTira.mudo .msBotao::after{background:#565b63}
.geral .msBotao{width:min(58px,calc(100% - 26px));background:linear-gradient(180deg,#f0273d,#b10019);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),inset 0 -3px 0 rgba(60,0,8,.45),0 7px 12px rgba(0,0,0,.6)}.geral .msTrilho:hover .msBotao{background:linear-gradient(180deg,#ff3a50,#c0001c)}.geral .msBotao::before,.geral .msBotao::after{background:rgba(255,255,255,.75)}
.dedo .msBotao span{position:absolute;bottom:calc(100% + 34px);min-width:58px;padding:8px 6px;border-radius:8px;background:#ece5d8;color:#17140f;font-size:27px;text-align:center;box-shadow:0 8px 22px rgba(0,0,0,.6);z-index:5}.dedo{z-index:4}
.msMarca{position:absolute;right:3px;bottom:calc(var(--v)*(100% - var(--cap)) + var(--cap)/2);transform:translateY(50%);font:500 14px/1 "Barlow Condensed","Arial Narrow",sans-serif;color:#7d7871;pointer-events:none;font-variant-numeric:tabular-nums}
.msFita{position:relative;display:flex;height:29px;margin:0 -2px;transform:rotate(-.35deg)}.msGrupo:nth-child(2n) .msFita{transform:rotate(.28deg)}
.msFita::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.28),rgba(255,255,255,0) 30% 74%,rgba(70,50,10,.16)),repeating-linear-gradient(93deg,rgba(110,86,40,.07) 0 1px,rgba(255,255,255,0) 1px 5px),#d9cda9;clip-path:polygon(0 0,100% 0,calc(100% - 3px) 14%,100% 27%,calc(100% - 4px) 41%,calc(100% - 1px) 56%,calc(100% - 4px) 70%,100% 84%,calc(100% - 2px) 100%,2px 100%,0 88%,4px 73%,1px 60%,3px 45%,0 31%,4px 16%);box-shadow:0 2px 4px #000}
.msNome{position:relative;flex:1 1 0;min-width:0;display:grid;place-items:center;font:600 17px/1 "Barlow Condensed","Arial Narrow",sans-serif;color:#1d1912;cursor:pointer;white-space:nowrap;letter-spacing:-.005em}.msNome::after{content:"";position:absolute;left:14%;right:12%;bottom:3px;height:2px;border-radius:2px;background:#c4001b;transform:scaleX(0) rotate(-.6deg);transform-origin:0 50%;transition:transform .2s}
.msNome.sel::after{transform:scaleX(1) rotate(-.6deg)}
.msFicha{display:flex;align-items:center;gap:14px;min-height:62px;flex-wrap:wrap}.msFicha>.svgIc{color:#ece5d8}.msFicha>.svgIc svg{width:34px;height:34px}.msTexto{flex:1 1 230px;min-width:0}.msTexto h3{margin:0 0 3px;font:400 21px/1.1 "Special Elite","Courier New",monospace;color:#f1ece6;letter-spacing:0;text-transform:none}.msTexto p{margin:0;font-size:17px;line-height:1.22;color:#b9b3ac;text-wrap:pretty}
.msAcoes,.msOp{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.msAcoes button,.msTopo button{display:inline-flex;align-items:center;justify-content:center;gap:8px}.msAcoes button{min-width:112px;border-radius:8px}.msAcoes .svgIc svg{width:20px;height:20px}.mesa .msOuvir{background:#ece5d8;border-color:#ece5d8;color:#17140f}.mesa .msOuvir:hover{background:#fff;color:#17140f}.mesa .msMudo.on{border-color:#e8001e;color:#ff9aa4}
.msSeg{display:flex}.mesa .msSeg button{border-radius:0;margin-left:-1px;padding:0 13px}.mesa .msSeg button:first-child{border-radius:8px 0 0 8px}.mesa .msSeg button:last-child{border-radius:0 8px 8px 0}
#config .msChave{display:flex;align-items:center;gap:12px;min-height:42px;font-size:17px;color:#d9d3cb;cursor:pointer}.msChave input{-webkit-appearance:none;appearance:none;width:46px;height:26px;margin:0;border-radius:13px;background:#0c0e12;border:1px solid rgba(210,214,226,.3);position:relative;cursor:pointer;transition:background .2s}.msChave input::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#8f8982;transition:transform .2s,background .2s}.msChave input:checked{background:#c4001b;border-color:#c4001b}.msChave input:checked::after{transform:translateX(20px);background:#fff}
#config .msAmigo{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 8px;width:150px;font-size:16px;color:#d9d3cb}.msAmigo span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.msAmigo b{font-weight:600}.msAmigo input{grid-column:1/-1}
.telaPC .mesa{--cap:27px;gap:9px;min-height:0}.telaPC .msGrupo{padding:7px 3px 9px}.telaPC .msGrupo h4{margin-bottom:0}.telaPC .msTira>.svgIc{height:31px}.telaPC .msTrilho{margin:2px 0 6px;min-height:80px}.telaPC .msFicha{min-height:54px;flex-wrap:nowrap}.telaPC .msTexto{flex-basis:0}.telaPC .msTexto p{font-size:16px;line-height:1.15}.telaPC .msNome{font-size:16px}
@media(max-width:760px){.mesa{height:auto;gap:14px}.msMesa{flex-wrap:wrap;padding-bottom:4px}.msGrupo{flex:var(--n) 1 calc(var(--n)*54px);height:236px}.msGrupo:nth-child(2){order:-1;flex-basis:100%}.msTopo>span{display:none}.msNome{font-size:15px}.msFicha{position:sticky;bottom:0;padding:10px 0;background:#0b0e13}}
@media(prefers-reduced-motion:reduce){.anda .msBotao{transition:none}}`; document.head.appendChild(st);
  return { montar, parar, ouvir, calar, MISTURAS, misturar, get sel() { return sel; }, get aberta() { return !!raiz; }, _t: () => tiras };
})();
