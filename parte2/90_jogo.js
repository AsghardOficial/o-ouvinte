// parte2/jogo.js — liga tudo: renderizador proprio (canvas separado do jogo principal), cena, camera, laco,
// controles (teclado, mouse travado, toque), som ambiente por hora/tempo, salvar e continuar, menu da Parte 2.
(function (P) {
  const G = P.jogo = { ativo: false, modo: 'fora', pronto: false };
  let renderer, cena, camera, canvas, ultimo = 0, rafId = 0, travado = false, construido = false;
  const CHAVE = 'ouvinte_parte2';
  P.estadoNovo = () => ({ dia: 1, passo: 0, minutos: 9 * 60 + 40, tempo: 'limpo', energia: true, inv: [], flags: {}, registros: [], lidos: [], msgs: [], objetivo: '', semSinal: false, luzes: {}, versao: 1 });
  P.estado = Object.assign(P.estado || {}, P.estadoNovo());
  P.hora = () => { const m = Math.floor(P.estado.minutos) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  P.definirHora = (hhmm, tempo, seg) => {
    const [h, m] = String(hhmm).split(':').map(Number); P.estado.minutos = h * 60 + (m || 0);
    if (tempo) P.estado.tempo = tempo;
    P.clima.definir(P.estado.minutos / 60, P.estado.tempo, seg || 0);
  };
  G.relogioCorre = true;

  // ---------------------------------------------------------------- construcao
  function construir() {
    if (construido) return; construido = true;
    const q = J.cfg.d.qualidade || 'alta', baixa = q === 'baixa' || J.mobile;
    canvas = document.createElement('canvas'); canvas.className = 'p2tela';
    P.ui.raiz.insertBefore(canvas, P.ui.raiz.firstChild);
    const querVideo = !!J._video; // o mesmo video novo das outras temporadas (motor/10_video.js)
    renderer = new THREE.WebGLRenderer({ canvas, antialias: J.desemp ? J.cfg.d.leveAA !== 0 : !querVideo && !(q === 'baixa' && !J.mobile), /* no iPhone o antisserrilhado e barato e tira o 'pixelado' das bordas */ powerPreference: 'high-performance' });
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
    if (querVideo) { try { G.video = J.video.criar(renderer, { cel: J.mobile, forcar: J._forcarVideo }); } catch (e) { console.error('video p2', e); G.video = null; } if (G.video && G.video.HDR) renderer.toneMapping = THREE.NoToneMapping; }
    if (J.leve) J.leve.ligar(renderer);
    renderer.shadowMap.enabled = !J.desemp; renderer.shadowMap.type = baixa ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = !J.mobile; /* no celular a sombra do sol e redesenhada a cada 2 quadros (metade do custo; nao da pra notar) */
    if (J.criarAmbiente && !baixa) J.criarAmbiente(renderer); // (reflexos deste renderizador; ao voltar para o menu o jogo pega o dele de novo)
    G.ajustarResolucao();
    G.renderer = renderer;
    cena = new THREE.Scene(); P.cena = cena;
    camera = new THREE.PerspectiveCamera(J.cfg.d.fov || 72, 1, 0.05, 4000); camera.rotation.order = 'YXZ'; P.camera = camera; cena.add(camera);
    P.clima.criar(cena, baixa ? 'baixa' : q);
    P.terreno.criar(cena, baixa ? 'baixa' : q);
    P.torre.criar(cena);
    if (P.atmos) P.atmos.criar(cena, baixa ? 'baixa' : q, canvas);
    P.moveis.criar(cena);
    P.jog.criar(camera, cena);
    if (P.historia && P.historia.construir) P.historia.construir(cena);
    if (P.m3) P.m3.instalar(); // moveis modelados (se o pacote ja chegou; senao, troca quando chegar)
    J.corrigirCores(cena);
    if (J.hd) { J.hd.aplicar(cena); J.hd.quando('tex', () => { J.hd.aplicar(cena); cozer(); }); }
    if (P.m3) P.m3.preparar();
    G.fusao = P.fundir(P.torre.raiz, 5);
    if (P.m3) { P.m3.fundir(); if (J.hd && !P.m3.pronto) J.hd.quando('torre', () => P.m3.tarde()); }
    fundiu = true; cozer();
    // junta a geometria parada da torre (menos chamadas de desenho)
    redimensionar(); addEventListener('resize', redimensionar);
    G.pronto = true;
  }
  // resolucao: no celular a imagem era desenhada em 1/3 da tela (ficava pixelado). Agora usa mais pixels
  // e, se o aparelho nao aguentar (menos de ~28 quadros por segundo), baixa sozinho um pouco; se sobrar folga, sobe de novo.
  // Modo desempenho: o que esta parado em cada andar da torre vira um desenho so (motor/02_leve.js)
  let fundiu = false, cozeu = false;
  function cozer() { if (!J.leve || !fundiu || cozeu || !(J.hd && J.hd.estado && J.hd.estado.texPronto)) return; cozeu = true; try { const c = new THREE.Vector3(); J.leve.cozinhar(renderer, P.torre.raiz, { chave: o => { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); return Math.floor(c.y / 3) + '|' + (c.y > 5 ? 0 : Math.round(c.x / 9) + '|' + Math.round(c.z / 9)); } }); } catch (e) { console.error('leve', e); } }
  G.escalaDin = 1;
  G.ajustarResolucao = () => {
    if (!renderer) return; const q = J.cfg.d.qualidade || 'alta', dpr = devicePixelRatio || 1;
    if (J.desemp) { const e = J.escalaCel || 1, r = Math.min(dpr, 1) * e * e * Math.max(0.5, G.escalaDin * 0.8); /* (o mesmo tamanho de imagem da casa) */ if (Math.abs(renderer.getPixelRatio() - r) > 0.01) { renderer.setPixelRatio(r); if (camera) redimensionar(); } return; }
    const alvo = J.mobile ? (q === 'baixa' ? 1.7 : q === 'alta' ? 2.1 : 2.6) : (q === 'baixa' ? 1 : (q === 'ultra' || q === 'maximo' ? 2 : 1.5));
    const r = Math.max(0.6, Math.min(dpr, alvo) * (J.escalaCel || 1) * G.escalaDin);
    if (Math.abs(renderer.getPixelRatio() - r) > 0.01) { renderer.setPixelRatio(r); if (camera) redimensionar(); }
  };
  let dinT = 0, dinN = 0;
  function resolucaoDinamica(dtReal) {
    if (dtReal <= 0 || dtReal > 0.5) return; dinT += dtReal; dinN++;
    if (dinT < 2.5) return; const fps = dinN / dinT; dinT = 0; dinN = 0;
    const antes = G.escalaDin;
    if (J.desemp) G.escalaDin = fps < 25 ? Math.max(0.62, G.escalaDin - 0.12) : fps > 28.6 ? Math.min(1.25, G.escalaDin + 0.04) : G.escalaDin;
    else if (fps < 27) G.escalaDin = Math.max(0.55, G.escalaDin - 0.1); else if (fps > 50 && !(J.cfg.d.fpsAlvo > 0 && J.cfg.d.fpsAlvo <= 30)) G.escalaDin = Math.min(1, G.escalaDin + 0.05);
    if (antes !== G.escalaDin) G.ajustarResolucao();
  }
  function redimensionar() { if (!renderer) return; renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  G.aplicarQualidade = () => {
    if (!renderer) return; const q = J.cfg.d.qualidade, baixa = q === 'baixa';
    G.ajustarResolucao();
    renderer.shadowMap.enabled = !J.desemp; P.clima.sol().castShadow = !baixa || !J.mobile; redimensionar();
  };

  // ---------------------------------------------------------------- som ambiente
  const amb = { dia: null, noite: null, vento: null, chuva: null, geladeira: null, pc: null };
  function ambiente(dt) {
    const W = P.clima.misturaAtual || {}, noite = P.clima.ehNoite, dentro = P.jog.dentro(), cin = P.cinema && P.cinema.ativa;
    const alvoDia = !noite && W.chuva < 0.1 ? (dentro ? 0.25 : 0.6) : 0, alvoNoite = noite && W.chuva < 0.1 ? (dentro ? 0.22 : 0.55) : 0;
    const alvoVento = Math.min(1, 0.15 + (W.vento || 0) * 0.6) * (dentro ? 0.45 : 1) * (P.jog.pos.y > 8 ? 1.2 : 1);
    const alvoChuva = (W.chuva || 0) * (dentro ? 0.55 : 1);
    if (!amb.dia) { amb.dia = P.audio.laco('floresta_dia', { vol: 0 }); amb.noite = P.audio.laco('floresta_noite', { vol: 0 }); amb.vento = P.audio.laco('vento', { vol: 0 }); amb.chuva = P.audio.laco('chuva', { vol: 0 }); amb.geladeira = P.audio.laco('geladeira_zumbido', { pos: P.V3(3.37, 7, -2.5), vol: 0.35, canal: 'sfx', ref: 1, roll: 1.6 }); }
    amb.dia.vol(alvoDia, 1.5); amb.noite.vol(alvoNoite, 1.5); amb.vento.vol(alvoVento, 1.2); amb.chuva.vol(alvoChuva, 1.2);
    amb.geladeira.vol(P.estado.energia === false ? 0.0001 : 0.35, 0.3);
    P.audio.abafar(dentro && !cin);
  }
  function pararAmbiente() { for (const k in amb) { if (amb[k]) amb[k].parar(0.6); amb[k] = null; } }

  // ---------------------------------------------------------------- laco
  let acumRel = 0, quadroN = 0;
  function quadro(agora) {
    rafId = requestAnimationFrame(quadro);
    if (J.fpsPula && J.fpsPula(agora, ultimo)) return; // limite de quadros escolhido em Ajustes > Graficos
    if (J.cfg.d.autoDesempenho !== false && G.ativo && G.modo === 'jogo') resolucaoDinamica((agora - ultimo) / 1000);
    const dt = Math.min(0.05, Math.max(0, (agora - ultimo) / 1000)) * (G.acelera || 1); ultimo = agora; const t = agora / 1000;
    if (!G.ativo) return;
    const pausado = G.modo === 'pausa' || G.modo === 'menu';
    const cin = P.cinema && P.cinema.ativa;
    if (!pausado) {
      if (G.relogioCorre && !cin && G.modo === 'jogo' && !(P.rede && P.rede.ativa && !P.rede.host)) { acumRel += dt; if (acumRel > 2) { acumRel = 0; P.estado.minutos += 1; if (Math.floor(P.estado.minutos) % 5 === 0) P.clima.definir(P.estado.minutos / 60, P.estado.tempo, 4); } }
      // carros e pessoas andam antes da camera: a camera de cinema presa num carro nao fica um quadro atrasada
      P.torre.atualizarPortas(dt); P.moveis.atualizar(dt, t); P.atores.atualizar(dt, t); if (P.radio) P.radio.atualizar(dt, t);
      if (cin) P.cinema.atualizar(dt, t);
      else if (G.modo === 'jogo') P.jog.atualizar(dt, t, P.ui.modalAberto() || !travado && !G.semTrava && !(P.toque && P.toque._ok)); // no celular nao existe mouse travado: o toque sempre anda
      if (P.historia && P.historia.atualizar) P.historia.atualizar(dt, t);
      if (P.rede && P.rede.ativa) P.rede.atualizar(dt, t);
      if (G.modo === 'jogo' && !cin && !P.ui.modalAberto()) { const m = P.mundo.mira(camera); P.ui.dica(m ? m.txt : null); G.miraAtual = m; } else { P.ui.dica(null); G.miraAtual = null; }
      ambiente(dt);
    } else if (G.modo === 'menu') menuCamera(dt, t);
    P.clima.atualizar(pausado ? dt * 0.2 : dt, t, camera, renderer);
    if (P.atmos) P.atmos.atualizar(dt, t, camera);
    P.audio.ouvinte(camera);
    if (P.luzTremor) P.luzTremor(dt, t);
    if (P.terreno.atualizar) P.terreno.atualizar(camera);
    gerirLuzes(t);
    if (J.mobile && !J.desemp) renderer.shadowMap.needsUpdate = (++quadroN & 1) === 0;
    if (G.video) {
      const V = G.video, simples = J.cfg.d.qualidade === 'baixa'; V.simples = simples; V.contato = !simples && G.escalaDin > 0.75; V.feixe = !simples && P.jog.lanterna && G.escalaDin > 0.65; V.msaa = !(simples && !J.mobile); V.gama = P.cfgBrilho || !J._video ? 1 : J._video.gama;
      V.quadro({ cena, camera, exposicao: renderer.toneMappingExposure, clima: 'torre', luzes: P.jog.lanterna && !cin ? [P.jog.luz] : null, dt, t, olho: 0, grao: 0.8 });
    } else renderer.render(cena, camera);
  }
  // desempenho: cada luz acesa na cena entra na conta de TODOS os pixels da tela (o celular sofre muito).
  // Luzes apagadas (forca 0) ou longe demais para iluminar algo perto da camera saem da conta.
  // So apaga depois de alguns segundos sem uso, para nao recompilar os materiais toda hora (pisca-pisca, lanterna).
  let luzesLista = [], luzesT = -99, luzesChk = 0; const _lp = new THREE.Vector3();
  function gerirLuzes(t) {
    if (t - luzesChk < 0.25) return; luzesChk = t;
    if (t - luzesT > 6) { luzesT = t; luzesLista = []; cena.traverse(o => { if ((o.isPointLight || o.isSpotLight) && !o.userData.semprePronta) { if (o.userData._vis === undefined) o.userData._vis = t; luzesLista.push(o); } }); }
    for (const l of luzesLista) {
      let quer = l.intensity > 0.002 && l.intensity === l.intensity;
      if (quer && l.distance > 0) { l.getWorldPosition(_lp); quer = _lp.distanceTo(camera.position) < l.distance + 38; }
      if (quer) { l.userData._vis = t; if (!l.visible) l.visible = true; }
      else if (l.visible && t - l.userData._vis > 2.5) l.visible = false;
    }
  }
  // camera do menu: volta lenta em volta da torre ao entardecer
  function menuCamera(dt, t) {
    const a = Math.sin(t * 0.035) * 0.55 + 0.9, r = 16.5;
    camera.position.set(Math.cos(a) * r, 3.2 + Math.sin(t * 0.1) * 0.3, Math.sin(a) * r + 2);
    camera.lookAt(-1.5 + Math.sin(a) * 2, 8.4, 0); camera.fov = 50; camera.updateProjectionMatrix();
  }

  // ---------------------------------------------------------------- entrada
  function tecla(e, baixo) {
    if (!G.ativo) return;
    const k = e.code;
    if (G.modo === 'menu') return;
    P.jog.teclas[k] = baixo;
    if (!baixo) { if ((k === 'KeyB') && P.jog.binoculo) P.jog.usarBinoculo(false); if (k === 'Space' && P.cinema) P.cinema.segurarPular(false); return; }
    if (e.repeat) { if (['Tab', 'Space'].includes(k)) e.preventDefault(); return; }
    if (P.cinema && P.cinema.ativa) { if (k === 'Space' || k === 'Enter') { e.preventDefault(); P.cinema.segurarPular(true); } return; }
    if (P.pcOS && P.pcOS.aberto) return; // o computador cuida do teclado
    if (P.ui.modalAberto()) {
      if (k === 'Escape' || k === 'KeyE' || k === 'Tab' || (k === 'KeyQ' && P.ui._celAberto)) { e.preventDefault(); P.ui.fecharModal(); }
      return;
    }
    if (G.modo !== 'jogo') return;
    if (k === 'KeyE') { e.preventDefault(); usar(); }
    else if (k === 'Tab' || k === 'KeyI') { e.preventDefault(); P.ui.inventario(); }
    else if (k === 'KeyQ') { e.preventDefault(); if (!(P.tel && P.tel.atender())) abrirCelular(); }
    else if (k === 'KeyF') P.jog.alternarLanterna();
    else if (k === 'KeyB') P.jog.usarBinoculo(true);
    else if (k === 'KeyJ') P.ui.aviso(P.estado.objetivo || 'Nada urgente agora.', 'Agora', 5);
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(k)) e.preventDefault();
  }
  function abrirCelular() { P.ui._celAberto = true; P.ui.celular(() => { P.ui._celAberto = false; }); }
  G.abrirCelular = abrirCelular;
  function usar() {
    const m = G.miraAtual; if (!m) return;
    try { m.it.usar(); } catch (err) { console.error(err); }
  }
  G.usar = usar;
  function mouseMove(e) {
    if (!G.ativo || G.modo !== 'jogo' || (P.cinema && P.cinema.ativa && !P.cinema.olharLivre)) return;
    if (document.pointerLockElement === canvas) { const dx = e.movementX || 0, dy = e.movementY || 0; if (Math.abs(dx) > 200 || Math.abs(dy) > 200) return; if (P.cinema && P.cinema.ativa) P.cinema.olhar(dx, dy); else P.jog.olhar(dx, dy); }
    else if (G.semTrava && G.arrastando) { const dx = (e.clientX - G.ux) * 1.4, dy = (e.clientY - G.uy) * 1.4; if (P.cinema && P.cinema.ativa) P.cinema.olhar(dx, dy); else P.jog.olhar(dx, dy); G.ux = e.clientX; G.uy = e.clientY; }
  }
  function mouseDown(e) {
    if (!G.ativo || G.modo !== 'jogo') return;
    if (e.target !== canvas) return;
    if (!travado && !G.semTrava && !P.ui.modalAberto()) { G.prenderMouse(); return; }
    if (G.semTrava) { G.arrastando = true; G.ux = e.clientX; G.uy = e.clientY; }
    if (e.button === 2) P.jog.usarBinoculo(true);
    else if (e.button === 0 && travado && G.miraAtual) usar();
  }
  function mouseUp(e) { G.arrastando = false; if (e.button === 2 && P.jog.binoculo) P.jog.usarBinoculo(false); }
  G.prenderMouse = () => {
    if (!canvas || P.ui.modalAberto() || (P.toque && P.toque.ativo)) return;
    if (G.semTrava) return;
    if (!canvas.requestPointerLock) { G.semTrava = true; return; } // (iPhone e iPad nao tem)
    try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {}
  };
  G.soltarMouse = () => { if (document.pointerLockElement === canvas) { G._soltandoDeProposito = true; document.exitPointerLock(); } };
  function mudouTrava() {
    if (!G.ativo) return;
    travado = document.pointerLockElement === canvas;
    if (travado) { G._soltandoDeProposito = false; if (G._cliqueTela) { G._cliqueTela.remove(); G._cliqueTela = null; } return; }
    if (G._soltandoDeProposito) { G._soltandoDeProposito = false; return; }
    if (G.modo === 'jogo' && !P.ui.modalAberto()) G.pausar();
  }
  function erroTrava() { if (!G.ativo || G.modo !== 'jogo') return; G.semTrava = true; P.ui.aviso('Arraste com o mouse para olhar.', 'Controles', 4); }

  // ---------------------------------------------------------------- entrar, sair, pausar
  G.entrar = async function (emGrupo) {
    if (emGrupo && J.rede.ocupado) J.rede.ocupado(120000); // (os outros esperam por este aparelho enquanto a torre e montada)
    P.ui.criar(); P.ui.mostrar(true); if (J.hd) J.hd.estado.quer = 'torre'; // (baixa primeiro os moveis desta temporada)
    P.audio.iniciar(); P.audio.silenciar(false, 0.1); P.audio.volumes(); if (J.audio.fundo) J.audio.fundo(false); // (a chuva da casa nao entra na torre)
    const E = J.telaEntrada, primeira = !construido, esp = ms => new Promise(r => setTimeout(r, ms)); if (primeira && E) { const s = G.carregar && G.carregar(); E.abre({ foto: 't3', linha: 'Temporada 3' + (s && s.dia ? ' · Dia ' + s.dia : ''), titulo: 'A Torre de Kestrel Ridge', dicas: 't3' }); await esp(160); E.passo(0.72, 'Subindo a torre…', J.mobile ? 6000 : 2400); await esp(60); }
    if (primeira) construir();
    else if (J.criarAmbiente && J.ambiente3D && renderer) J.criarAmbiente(renderer); // (voltando para a torre: usa os reflexos deste renderizador)
    G.emSala = !!emGrupo; G.ativo = true; ultimo = performance.now(); cancelAnimationFrame(rafId); rafId = requestAnimationFrame(quadro);
    if (!G._eventos) {
      G._eventos = true;
      addEventListener('keydown', e => tecla(e, true)); addEventListener('keyup', e => tecla(e, false));
      document.addEventListener('mousemove', mouseMove); canvas.addEventListener('mousedown', mouseDown); addEventListener('mouseup', mouseUp);
      canvas.addEventListener('contextmenu', e => e.preventDefault());
      document.addEventListener('pointerlockchange', mudouTrava); document.addEventListener('pointerlockerror', erroTrava);
      addEventListener('blur', () => { for (const k in P.jog.teclas) P.jog.teclas[k] = false; });
    }
    if (P.toque) P.toque.iniciar(canvas);
    if (primeira && E) (async () => { const t0 = performance.now(); E.passo(0.94, 'Ligando o rádio…', 1500); while (performance.now() - t0 < (J.leve ? 14000 : 900) && (!J.leve || !cozeu)) await esp(100); E.passo(1); await esp(300); E.fecha(); })(); // (no Modo desempenho espera a torre ficar leve)
    ['floresta_dia', 'floresta_noite', 'passo_madeira', 'passo_cascalho', 'passo_terra', 'vento', 'chuva', 'trovao1', 'trovao2', 'trovao3', 'tema_p2'].forEach(n => P.audio.carregar(n));
    if (emGrupo) { G.modo = 'menu'; P.ui.miraVisivel(false); P.ui.preto(0, 1.2); P.audio.silenciar(false, 1); P.clima.definir(18.35, 'limpo', 0); ['cabine', 'externa', 'sala'].forEach(k => P.torre.luzes[k] && P.torre.luzes[k].ligar(true, true)); return; } // na sala a historia comeca quando todos entram
    P.menu.abrir();
  };
  G.sair = function () {
    if (P.rede && P.rede.ativa) P.rede.parar();
    G.ativo = false; G.emSala = false; G.modo = 'fora'; cancelAnimationFrame(rafId);
    if (P.cinema) P.cinema.parar(); P.audio.pararTudo(); pararAmbiente(); P.audio.silenciar(true, 0.3); if (J.audio.fundo) J.audio.fundo(true);
    G.soltarMouse(); P.ui.mostrar(false); if (P.ui.modalAberto()) P.ui.fecharModal(true);
    if (P.historia && P.historia.parar) P.historia.parar();
    if (J.criarAmbiente && J.ambiente3D && J._renderJogo) J.criarAmbiente(J._renderJogo); // (o menu e a loja voltam a usar os reflexos deles)
    if (G.aoSair) G.aoSair();
  };
  G.jogar = function () { G.modo = 'jogo'; if (P.toque) P.toque.mostrar(true); P.ui.miraVisivel(true); P.audio.silenciar(false, 0.6); G.prenderMouse(); };
  G.pausar = function () { if (G.modo !== 'jogo') return; if (P.rede && P.rede.ativa) { if (P.toque) P.toque.mostrar(false); P.menu.pausa(); return; } /* na sala o mundo nao para */ G.modo = 'pausa'; if (P.toque) P.toque.mostrar(false); P.audio.silenciar(true, 0.4); P.menu.pausa(); };
  G.voltar = function () { G.modo = 'jogo'; if (P.toque) P.toque.mostrar(true); P.audio.silenciar(false, 0.4); G.prenderMouse(); };

  // ---------------------------------------------------------------- salvar
  G.salvar = function (mudo) {
    if (P.rede && P.rede.ativa) return; // na sala nao mexe no progresso salvo do modo sozinho
    try {
      const luzes = {}; for (const k in P.torre.luzes) luzes[k] = P.torre.luzes[k].ligada;
      const j = P.jog.pos, e = Object.assign({}, P.estado, { inv: P.inv.lista.slice(), msgs: P.cel.msgs.slice(), luzes, jog: [j.x, j.y, j.z, P.jog.yaw], salvoEm: Date.now() });
      localStorage.setItem(CHAVE, JSON.stringify(e));
      if (!mudo) P.ui.aviso('Progresso salvo.', null, 2);
    } catch (err) {}
  };
  G.carregar = function () { try { const s = localStorage.getItem(CHAVE); return s ? JSON.parse(s) : null; } catch (e) { return null; } };
  G.apagar = () => { try { localStorage.removeItem(CHAVE); } catch (e) {} };
  G.restaurar = function (s) {
    P.estado = Object.assign(P.estadoNovo(), s);
    P.inv.lista = (s.inv || []).slice(); P.cel.msgs = (s.msgs || []).slice();
  };
  G.renderer = null;
})(J.p2);
