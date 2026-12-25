// parte2/historia.js — os cinco dias e o epilogo. Cada dia e uma lista de passos; o jogo salva no comeco de
// cada passo (Continuar volta ali). Os passos esperam o jogador fazer as coisas (H.ate), rodam cenas no
// proprio motor (P.cinema) e trocam o texto e a acao dos objetos da torre conforme o momento.
(function (P) {
  const H = P.historia = { dia: 0, passo: 0 };
  const CANCEL = { cancelado: true };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const Y1 = 6, Y2 = 9.2;
  let sessao = 0, esperas = [], pend = new Set(), vigias = [];
  let curva = null, L = 0;
  const A = {}, C = {}; // atores e carros
  H.A = A; H.C = C;

  // ================================================================ esperas que cancelam ao voltar ao menu
  function w(pr) {
    return new Promise((res, rej) => { const e = { rej }; pend.add(e); Promise.resolve(pr).then(v => { if (!pend.has(e)) return; pend.delete(e); res(v); }, err => { pend.delete(e); rej(err); }); });
  }
  const ate = cond => w(new Promise(res => { const e = { cond, res }; if (H.mp) H.mp.gate(e); esperas.push(e); }));
  const ateLocal = cond => w(new Promise(res => esperas.push({ cond, res }))); // espera sem sincronizar com a sala
  H.ateLocal = ateLocal;
  const seg = s => { let t = 0; return ate(dt => (t += dt) >= s); };
  H.ate = ate; H.seg = seg;
  const fl = () => P.estado.flags;
  const jp = () => P.jog.pos;
  const yawPara = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
  const perto = (x, y, z, r) => jp().distanceTo(V(x, y, z)) < r;
  const pensar = (t, d) => P.ui.pensar(t, d);
  const obj = t => P.ui.objetivo(t);
  const fala = (id, o) => w(P.voz.falar(id, o));
  const vigiar = fn => { vigias.push(fn); return () => { vigias = vigias.filter(f => f !== fn); }; };
  function fecharTudo() { P.jog.usarBinoculo(false); if (P.pcOS && P.pcOS.aberto) P.pcOS.fechar(); if (P.ui.modalAberto()) P.ui.fecharModal(true); if (P.fitas) P.fitas.parar(); }
  async function cine(fn, o) { fecharTudo(); P.jog.livre = false; try { await w(P.cinema.rodar(fn, o)); } finally { P.jog.livre = true; } }
  function luzes(mapa) { for (const k in mapa) if (P.torre.luzes[k]) P.torre.luzes[k].ligar(mapa[k], true); }
  function todasLuzes(v) { for (const k in P.torre.luzes) P.torre.luzes[k].ligar(v, true); }
  const comodo = () => {
    const p = jp(); if (p.y < 4) return p.y > 0.6 ? 'escadas' : 'chao';
    if (p.y > 8.9) return P.jog.naCabine() ? 'cabine' : 'passarela';
    if (!P.jog.dentro()) return p.x > 5.5 && p.z < 4.4 ? 'escadas' : 'varanda';
    if (p.x > -0.6) return p.z < -0.5 ? 'cozinha' : 'sala';
    return p.z < 0.6 ? 'quarto' : 'banheiro';
  };
  H.comodo = comodo;

  // ================================================================ hora com limite (o relogio para na hora da proxima cena)
  let limite = null;
  H.limiteHora = hhmm => { if (!hhmm) { limite = null; return; } const [h, m] = hhmm.split(':').map(Number); limite = h * 60 + m; };
  // o tempo so passa depois que o jogador faz alguma coisa (sentar no computador, descansar no sofa, fazer cafe...)
  async function passarTempo(id, dica, texto) {
    const it = P.mundo.porId[id]; if (!it) return;
    const velha = { dica: it.dica, usar: it.usar }, missao = P.estado.objetivo; let feito = false;
    obj(texto); P.mundo.definir(id, dica, () => { feito = true; });
    try { await ate(() => feito); } finally { it.dica = velha.dica; it.usar = velha.usar; }
    P.estado.objetivo = missao || ''; /* depois do pulo volta a missao do passo */
  }
  H.passarTempo = passarTempo;
  async function pularPara(hhmm, tempo, pos, sub) {
    fecharTudo(); P.jog.livre = false;
    await w(P.ui.preto(1, 1.3));
    P.definirHora(hhmm, tempo || P.estado.tempo, 0); H.limiteHora(null);
    if (pos) P.jog.teleportar(pos[0], pos[1], pos[2], pos[3], pos[4] || 0);
    P.ui.legenda(null);
    await w(P.ui.cartao(sub || 'Mais tarde', hhmm.replace(':', 'h'), '', 2.2));
    P.jog.livre = true;
    await w(P.ui.preto(0, 1.4));
  }

  // ================================================================ montagem (pessoas, carros, luzes moveis, objetos extras)
  H.construir = function (cena) {
    curva = P.terreno.curvaEstrada(); L = curva.getLength(); H.L = L;
    ['ethan', 'daniel', 'thomas', 'vulto'].forEach(id => { A[id] = P.atores.criar(id, cena); A[id].mostrar(false); });
    C.ethan = P.atores.caminhonete({ cor: 0x2e3a48, dupla: true, placa: 'KRN 4172' }); // cabine dupla: no multiplayer cabem os 4
    C.daniel = P.atores.caminhonete({ cor: 0x4a5236, placa: 'NFC 0382' });
    C.thomas = P.atores.caminhonete({ cor: 0xd8d4c8, placa: 'NFC 0519' });
    C.escura = P.atores.caminhonete({ cor: 0x0c0e10 });
    for (const k in C) { brilhoFarol(C[k]); C[k].g.visible = false; }
    // colisao da caminhonete do Ethan estacionada
    H.colCarro = [];
    // luzes que andam na floresta (lanterna do vulto, luz distante)
    H.luzVulto = luzMovel(0xfff0c8, 1.0); H.luzSegunda = luzMovel(0xffe8b0, 0.8);
    // foto de Michael na mesa da cabine (dia 3)
    const ft = new THREE.Group(); ft.position.set(1.55, Y2 + 0.765, 2.55); ft.rotation.y = Math.PI + 0.35; P.torre.raiz.add(ft);
    P.caixa(ft, 0.16, 0.2, 0.015, P.mat(0x3a2a1a), 0, 0.1, 0);
    const fotoTela = P.placaTexto(0.13, 0.17, 256, (g, wd, ht) => P.pintarFoto(g, wd, ht, 'michael', () => { fotoTela.userData.tex.needsUpdate = true; })); fotoTela.position.set(0, 0.1, -0.009); fotoTela.rotation.y = Math.PI; ft.add(fotoTela);
    ft.rotation.x = -0.2; ft.visible = false; H.fotoMesa = ft;
    P.mundo.reg('foto_michael', ft, () => ft.visible ? 'Pegar a foto' : null, () => aoFotoMesa());
    // gerador: a porta do galpao
    const gp = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.9, 0.3), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    gp.position.set(-10 + Math.sin(0.3) * 1.2, 0.95, 3 + Math.cos(0.3) * 1.2); gp.rotation.y = 0.3; cena.add(gp);
    P.mundo.reg('gerador', gp, () => dicaGerador(), () => aoGerador(), { dist: 2.4 });
    // o correio e o casaco mudam de acao
    P.mundo.definir('correio', () => 'Caixa de correio', () => aoCorreio());
    P.mundo.definir('casaco', () => 'Casaco pendurado', () => aoCasaco());
    P.mundo.definir('cafeteira', () => 'Cafeteira', () => aoCafe());
    P.jogo.carregarMaxDia = () => { try { return Number(localStorage.getItem('ouvinte_parte2_max')) || 1; } catch (e) { return 1; } };
  };
  function brilhoFarol(v) {
    const tex = texBrilho(), mat = new THREE.SpriteMaterial({ map: tex, color: 0xfff2d0, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
    const lf = v.lugarFarol || [0.72, 0.98, 2.75]; v.brilhos = [-1, 1].map(l => { const s = new THREE.Sprite(mat); s.position.set(l * lf[0], lf[1], lf[2]); s.scale.set(2.2, 2.2, 1); v.corpo.add(s); return s; });
    const orig = v.farol; v.farol = (on, k) => { orig(on, k); mat.opacity = on ? Math.min(1, (k || 1)) * 0.9 : 0; };
    v._matBrilho = mat;
  }
  let _texB = null;
  function texBrilho() {
    if (_texB) return _texB; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.2, 'rgba(255,240,200,.6)'); r.addColorStop(1, 'rgba(255,220,160,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); _texB = new THREE.CanvasTexture(c); return _texB;
  }
  function luzMovel(cor, tam) {
    const g = new THREE.Group(); P.cena.add(g); g.visible = false;
    const luz = new THREE.PointLight(cor, 0, 9, 2); luz.position.y = 1.3; g.add(luz);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrilho(), color: cor, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); sp.position.y = 1.3; sp.scale.set(tam, tam, 1); g.add(sp);
    const o = { g, luz, sp, k: 0, alvo: 0, vel: 99, tremer: 0.15 };
    o.por = (x, z, y) => { g.position.set(x, y === undefined ? P.fis.altura(x, z, 30) : y, z); g.visible = true; return o; };
    o.on = (k, s) => { o.alvo = k; o.vel = s ? 1 / s : 99; g.visible = true; };
    o.atualizar = (dt, t) => { o.k += P.clamp(o.alvo - o.k, -dt * o.vel, dt * o.vel); const f = 1 - o.tremer * (0.5 + 0.5 * Math.sin(t * 23 + Math.sin(t * 7) * 3)); luz.intensity = o.k * 1.8 * f; sp.material.opacity = o.k * f; if (o.k <= 0.001 && o.alvo === 0) g.visible = false; };
    return o;
  }
  // ponto da estrada mais perto de (x, z), em metros ao longo da curva
  function sEm(x, z) { let m = 1e9, sm = 0; for (let i = 0; i <= 600; i++) { const p = curva.getPointAt(i / 600), d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) { m = d; sm = i / 600 * L; } } return sm; }
  H.sEm = sEm;
  function estacionarEthan() {
    const v = C.ethan; v.g.visible = true; v.re = undefined; v.giro = 0; v.naCurva(curva, L - 3.2); v.farol(false); v.motorLigado(false);
    if (!H.colCarro.length) {
      v.g.updateMatrixWorld();
      [-1.6, 0, 1.6].forEach(z => { const p = V(0, 0, z).applyMatrix4(v.g.matrixWorld); H.colCarro.push(P.fis.parede(p.x - 0.95, 0, p.z - 0.95, p.x + 0.95, 1.9, p.z + 0.95)); });
    }
  }
  function esconderPessoas() { for (const k in A) { const a = A[k]; if (a.dirigindo || a.At) P.atores.sairDoCarro(a); a.caminho = null; a.modo = 'parado'; a.olhar = null; a.falando = false; a.mostrar(false); } }
  function esconderCarros() { for (const k in C) { if (k === 'ethan') continue; const v = C[k]; v.g.visible = false; v.farol(false); v.motorLigado(false); v.alvoS = undefined; v.re = undefined; v.giro = 0; v.fila = null; } }
  // carro sai de re, manobra e desce a estrada; some quando estiver longe
  function irEmbora(v, a) {
    const sai = () => {
      v.motorLigado(true); v.re = true; v.farol(P.clima.ehNoite);
      v.dirigir(Math.max(0, v.s - 230), 9).then(() => { v.motorLigado(false); v.g.visible = false; v.re = undefined; v.giro = 0; if (a) { P.atores.sairDoCarro(A[a]); A[a].mostrar(false); } });
    };
    if (a) A[a].mostrar(true);
    if (a && P.pk && P.pk.abrirPorta(v)) { // abre a porta, entra, bate a porta, liga o motor e so entao sai
      const p = A[a];
      v.depois(0.45, () => { p.andar([local(v, -1.24, 0.12)], 1.0); });
      v.depois(1.35, () => { p.caminho = null; p.modo = 'parado'; P.atores.embarcar(p, v); P.pk.fecharPorta(v); });
      v.depois(3.3, () => { v.motorLigado(true); }); v.depois(4.5, sai);
    } else { if (a) P.atores.embarcar(A[a], v); sai(); }
  }
  // ate a porta do motorista, vindo da frente do carro (com a porta que abre ele para um passo atras dela)
  const ateAPorta = v => [local(v, -1.55, 3.4), local(v, v.novo ? -1.55 : -1.6, v.novo ? -0.72 : 0.6)];
  // um ponto no espaco do proprio carro (x para a esquerda do motorista, z para a frente) em coordenadas do mundo
  const noCarro = (v, x, y, z) => { v.g.updateMatrixWorld(); return V(x, y, z).applyMatrix4(v.g.matrixWorld).toArray(); };

  // ================================================================ estado do mundo a partir das flags (ao continuar)
  function sincronizar() {
    const e = P.estado, f = e.flags, M = P.moveis;
    esconderPessoas(); esconderCarros(); estacionarEthan();
    H.luzVulto.on(0); H.luzSegunda.on(0); H.tremor = false; H.limiteHora(null);
    M.binoculo.visible = !P.inv.tem('binoculo');
    M.cadernoMesh.visible = !P.inv.tem('caderno');
    M.caixaFitas.visible = !!f.tabuaLevantada && !f.pegouFitas;
    M.tabuaSolta.position.y = f.tabuaLevantada ? 0.12 : 0.03; M.tabuaSolta.rotation.x = f.tabuaLevantada ? 0.5 : 0;
    M.envelope.visible = e.dia === 3 && !!f.envelopeChegou && !P.inv.tem('fotos');
    M.caixaFerramentas.visible = e.dia >= 4 && !!f.ferramentas;
    H.fotoMesa.visible = e.dia >= 3 && !P.inv.tem('foto');
    M.caixaJuncao.aberta = !!f.juncaoAberta; M.caixaJuncao.ledRele.visible = !!f.juncaoAberta;
    M.tv.ligar(false, true);
    if (M.geladeira) M.geladeira.abrir(false);
    for (const k in P.torre.luzes) P.torre.luzes[k].ligar(!!(e.luzes && e.luzes[k]), true);
    P.torre.aplicarLuzes();
    P.torre.portas.forEach(p => p.abrir(false, true));
    if (P.radio) P.radio.cancelar();
    if (f.logou) P.pcOS.ligarDireto(); else P.pcOS.desligar();
    dadosPC();
    P.cel.respostas = {};
  }
  H.sincronizar = sincronizar;
  // so a parte visual de sincronizar(): o que outro jogador pegou/abriu aparece para todos
  H.atualizarVisuais = function () {
    const e = P.estado, f = e.flags, M = P.moveis; if (!M || !M.binoculo) return;
    M.binoculo.visible = !P.inv.tem('binoculo');
    M.cadernoMesh.visible = !P.inv.tem('caderno');
    M.caixaFitas.visible = !!f.tabuaLevantada && !f.pegouFitas;
    M.tabuaSolta.position.y = f.tabuaLevantada ? 0.12 : 0.03; M.tabuaSolta.rotation.x = f.tabuaLevantada ? 0.5 : 0;
    M.envelope.visible = e.dia === 3 && !!f.envelopeChegou && !P.inv.tem('fotos');
    M.caixaFerramentas.visible = e.dia >= 4 && !!f.ferramentas;
    if (H.fotoMesa) H.fotoMesa.visible = e.dia >= 3 && !P.inv.tem('foto');
    M.caixaJuncao.aberta = !!f.juncaoAberta; M.caixaJuncao.ledRele.visible = !!f.juncaoAberta;
    if (!(P.pcOS && P.pcOS.aberto)) dadosPC();
  };
  // computador: o que aparece em cada dia
  function dadosPC() {
    const D = P.pcOS.dados, e = P.estado, lidos = e.flags.emLidos || [];
    D.emails = P.EMAILS.filter(m => m.cond(e)).map(m => Object.assign({}, m, { lido: lidos.includes(m.id) }));
    D.ocorrencias = P.PCBASE.ocorrencias.slice();
    if (e.dia >= 2) D.ocorrencias.push(['13/10/2009', '07:05', 'Rádio', '—', 'Comunicação não identificada no canal 2. Arquivo protegido.', 'sistema']);
    if (e.dia >= 2 && e.flags.vozRadio2) D.ocorrencias.push(['13/10/2009', '20:58', 'Rádio', '—', 'Atividade no canal 2 (sistema desativado).', 'sistema']);
    if (e.dia >= 4 && e.flags.vozMichael) D.ocorrencias.push(['15/10/2009', '21:00', 'Rádio', '—', 'Atividade no canal 2 (sistema desativado).', 'sistema']);
    D.clima = P.PCBASE.clima.slice(); for (let d = 1; d < e.dia; d++) D.clima.push([String(11 + d) + '/10', '06:00', (9 - d) + ' °C', (70 + d * 5) + '%', ['O 8', 'NO 12', 'NO 10', 'O 40', 'N 6'][d - 1] + ' km/h', ['Céu limpo', 'Neblina', 'Neblina', 'Tempestade', 'Céu limpo'][d - 1]]);
    D.relatorios = P.PCBASE.relatorios; D.funcionarios = P.PCBASE.funcionarios;
    D.docs = P.DOCSPC.filter(d => d.cond(e));
    D.arquivoAntigo = e.dia >= 3 && e.flags.negado ? 'negado' : 'indisponivel';
  }
  H.dadosPC = dadosPC;
  function novoEmail() { dadosPC(); P.ui.aviso('Nova mensagem no computador da cabine.', 'Computador', 5); P.audio.tocar('pc_email', { pos: P.moveis.pc.pos, vol: 0.6 }) || P.audio.bip(1046, 0.12, 0.05, 'sine'); }

  // flags de quem comeca direto num dia (Escolher dia): como se os dias anteriores tivessem acontecido
  function flagsPadrao(dia) {
    const f = P.estado.flags, inv = [];
    if (dia >= 2) { Object.assign(f, { senhaPC: true, logou: true, binoculoPego: true, cadernoPego: true, d1: true }); inv.push('lanterna', 'binoculo', 'caderno'); }
    if (dia >= 3) Object.assign(f, { d2: true, vozRadio2: true });
    if (dia >= 4) { Object.assign(f, { d3: true, tabuaLevantada: true, pegouFitas: true, envelopeChegou: true, negado: true, fitasOuvidas: ['fita_ultima'] }); inv.push('foto', 'fotos', 'fita_ultima', 'fita_22ago', 'fita_03set'); }
    if (dia >= 5) { Object.assign(f, { d4: true, ferramentas: true, juncaoAberta: true, vozMichael: true }); inv.push('chave_fenda'); }
    inv.forEach(i => { if (!P.inv.tem(i)) P.inv.lista.push(i); });
    if (dia >= 2) P.cel.msgs.push({ de: 'Clara', txt: 'Chegou? Manda notícia.', hora: '10:02', lida: true }, { de: 'Clara', txt: 'Cheguei. Tô bem. Sinal fraco aqui.', hora: '10:05', eu: true, lida: true });
  }

  // ================================================================ iniciar, parar, salvar
  H.iniciar = async function (salvo) {
    H.parar(true); const s = sessao;
    P.dialogo.cancelar = false;
    if (salvo && !salvo.novoDia) P.jogo.restaurar(salvo);
    else {
      P.estado = P.estadoNovo(); P.inv.lista = []; P.cel.msgs = [];
      const d = salvo ? salvo.dia : 1; P.estado.dia = d; P.estado.passo = (salvo && salvo.passo) || 0; flagsPadrao(d);
    }
    const e = P.estado;
    if (e.dia > 5) { e.dia = 6; e.passo = 0; }
    marcarMaxDia(e.dia);
    sincronizar();
    // posicao e hora do passo
    const passo = (DIAS[e.dia] || [])[e.passo] || {};
    if (passo.hora) P.definirHora(passo.hora, passo.tempo || e.tempo, 0); else P.definirHora(P.hora(), e.tempo, 0);
    if (passo.pos) P.jog.teleportar(...passo.pos);
    else if (e.jog) P.jog.teleportar(e.jog[0], e.jog[1], e.jog[2], e.jog[3], 0);
    if (passo.prep) passo.prep();
    if (passo.objetivo) P.estado.objetivo = passo.objetivo;
    P.ui.preto(1, 0); P.ui.miraVisivel(true);
    P.jogo.jogar();
    if (!passo.cena) { P.ui.preto(0, 1.6); if (P.estado.objetivo) setTimeout(() => s === sessao && P.ui.aviso(P.estado.objetivo, 'Agora', 6), 1800); }
    rodar(s);
  };
  // baixa antes as falas do dia (as sem dia tambem), para nenhuma sair sem som na primeira vez
  function precarregarVozes(dia) {
    const tag = dia > 5 ? '_ep' : '_d' + dia + '_';
    Object.keys(P.FALAS).forEach(id => { if (id.indexOf(tag) >= 0 || !/_(d\d|ep)/.test(id)) P.audio.carregar('voz/' + id); });
  }
  async function rodar(s) {
    try {
      while (s === sessao) {
        const e = P.estado, lista = DIAS[e.dia];
        if (!lista) break;
        if (e.passo >= lista.length) {
          if (e.dia >= 6) { await fimDoJogo(); return; }
          e.dia++; e.passo = 0; e.objetivo = ''; marcarMaxDia(e.dia); sincronizar();
          continue;
        }
        if (H.mp && await H.mp.antesDoPasso()) { if (s !== sessao) return; continue; } // na sala: espera o anfitriao (ou pula para onde ele esta)
        if (s !== sessao) return;
        const p = lista[e.passo]; H.dia = e.dia; H.passo = e.passo;
        if (H._vozDia !== e.dia) { H._vozDia = e.dia; precarregarVozes(e.dia); }
        if (e.passo > 0 || e.dia > 1) P.jogo.salvar(true);
        if (p.objetivo) obj(p.objetivo); else if (p.cena) P.estado.objetivo = '';
        await p.fn();
        if (s !== sessao) return;
        P.estado.objetivo = ''; // missao cumprida: sai do canto
        vigias = [];
        if (H.mp) { await H.mp.fimDoPasso(p); if (s !== sessao) return; }
        e.passo++;
      }
    } catch (err) { if (err !== CANCEL) console.error('historia', err); }
  }
  H.irPara = function (dia, passo) {
    H.parar();
    const e = P.estado, mudou = e.dia !== dia;
    e.dia = dia; e.passo = passo;
    if (mudou) { e.objetivo = ''; marcarMaxDia(dia); sincronizar(); }
    P.jog.livre = true; P.ui.preto(0, 0.5);
    rodar(sessao);
  };
  H.parar = function () {
    sessao++; pend.forEach(e => e.rej(CANCEL)); pend.clear(); esperas = []; vigias = [];
    P.dialogo.cancelar = true; setTimeout(() => { P.dialogo.cancelar = false; }, 0);
    if (P.cinema && P.cinema.ativa) P.cinema.parar();
    if (P.radio) P.radio.cancelar(); if (P.tel) P.tel.cancelar(); if (P.fitas) P.fitas.parar(); P.ui.cancelarEscolha();
    if (P.pcOS && P.pcOS.aberto) P.pcOS.fechar();
    if (P.ui.modalAberto()) P.ui.fecharModal(true);
    P.ui.legenda(null); P.ui.faixas(false); P.jog.livre = true; H.tremor = false;
    if (P.torre && P.torre.aplicarLuzes) { P.estado.energia = P.estado.energia !== false; P.torre.aplicarLuzes(); }
    if (H.luzVulto) { H.luzVulto.on(0); H.luzSegunda.on(0); }
    if (A.ethan) esconderPessoas(); if (C.ethan) esconderCarros();
    if (P.atores) P.atores.veiculos.forEach(v => v.motorLigado(false));
  };
  function marcarMaxDia(d) { try { if (d > (Number(localStorage.getItem('ouvinte_parte2_max')) || 1)) localStorage.setItem('ouvinte_parte2_max', String(d)); } catch (e) {} }

  // ================================================================ laco (esperas, vigias, comodos, tremor de luz)
  H.atualizar = function (dt, t) {
    if (limite !== null && P.estado.minutos > limite) P.estado.minutos = limite;
    for (let i = esperas.length - 1; i >= 0; i--) { const e = esperas[i]; let ok = false; try { ok = e.cond(dt, t); } catch (err) { console.error(err); } if (H.mp && e.mpKey) ok = H.mp.libera(e, ok); if (ok) { esperas.splice(i, 1); e.res(); } }
    for (const v of vigias.slice()) v(dt, t);
    if (H.luzVulto) { H.luzVulto.atualizar(dt, t); H.luzSegunda.atualizar(dt, t); }
    // a lanterna do vulto segue o grupo dele
    if (A.vulto && A.vulto.visivel && H.luzVulto.g.visible && H.vultoComLuz) { H.luzVulto.g.position.set(A.vulto.pos.x + Math.sin(A.vulto.ry) * 0.35, A.vulto.pos.y - 0.1, A.vulto.pos.z + Math.cos(A.vulto.ry) * 0.35); }
  };
  // luzes piscando na tempestade (chamado pelo laco do jogo)
  P.luzTremor = (dt, t) => {
    if (!H.tremor || P.estado.energia === false) { if (H._tremia) { H._tremia = false; P.torre.aplicarLuzes(); } return; }
    H._tremia = true; const n = Math.sin(t * 31) * Math.sin(t * 7.3 + 1) * Math.sin(t * 2.1);
    P.torre.aplicarLuzes(n > 0.55 ? 0.15 : n > 0.35 ? 0.6 : 1);
  };

  // ================================================================ ganchos dos objetos
  H.dicaPC = () => 'Usar o computador';
  H.dicaRadio = () => P.radio && P.radio.pendente ? 'Atender o rádio' : 'Rádio — chamar a central';
  H.dicaFitas = () => 'Toca-fitas';
  H.dicaCama = () => H.podeDormir ? 'Dormir' : 'Cama';
  H.aoCama = () => {
    if (!H.podeDormir) { pensar(P.clima.ehNoite ? 'Ainda não. Tem coisa para fazer.' : 'Ainda é dia. Não vou conseguir dormir agora.'); return; }
    if (P.torre.luzes.externa.ligada && P.inv.tem('caderno') && P.estado.dia <= 3) { pensar('A luz externa ainda está acesa. O caderno dizia para não deixar.'); return; }
    H.dormiu = true;
  };
  H.aoLuz = (id, v) => { P.estado.luzes = P.estado.luzes || {}; for (const k in P.torre.luzes) P.estado.luzes[k] = P.torre.luzes[k].ligada; };
  H.aoTV = v => { H.tvLigada = v; };
  H.aoBinoculo = v => { H.binoc = v; };
  H.aoPegar = id => { if (id === 'binoculo') { fl().binoculoPego = true; P.inv.adicionar('binoculo', true); } };
  H.aoRaio = perto => { if (perto && P.estado.energia !== false && H.tremor) P.torre.aplicarLuzes(0.05); };
  H.aoGaveta = () => { if (P.moveis.cadernoMesh.visible && !fl().viuCaderno) { fl().viuCaderno = true; pensar('Tem um caderno azul no fundo da gaveta.'); } };
  H.aoCaderno = () => {
    if (!P.moveis.cadernoMesh.visible) return;
    P.moveis.cadernoMesh.visible = false; P.inv.adicionar('caderno'); fl().cadernoPego = true;
    P.ui.documento('caderno', () => { fl().leuCaderno = true; pensar('M. Turner. O cara que trabalhava aqui antes de mim.'); });
  };
  H.letreiroTV = 'Frente fria chega à serra nesta semana · Estrada 47 em obras perto da ponte · Previsão: tempestade na quinta-feira';
  H.frasesEspelho = () => ['Olheiras. Primeiro dia e já pareço cansado.', 'Dormi mal. A torre faz barulho a noite inteira.', 'Eu deveria ligar para a Clara.', 'Quanto tempo o Michael ficou olhando esse mesmo espelho?', 'Mais um dia. Só mais um dia.', 'Quem é você?'][Math.min(5, P.estado.dia - 1)];
  H.sugestaoRegistro = () => H.sugestao || null;
  H.aoLerSMS = n => {};
  H.aoResponder = (n, i, txt) => {
    const falha = P.estado.semSinal || (H.respostaFalha && H.respostaFalha[n]);
    P.cel.enviar(n, txt, !!falha);
    if (falha) { P.audio.bip(330, 0.25, 0.05, 'square'); P.ui.aviso('Mensagem não enviada. Sem sinal.', 'Celular', 4); }
    if (H.aoResp) H.aoResp(n, i, falha);
  };
  function aoCasaco() {
    if (!P.inv.tem('lanterna')) { P.inv.adicionar('lanterna'); pensar('Um casaco verde da companhia. No bolso: uma lanterna e um recibo de posto de gasolina, 14 de fevereiro de 2009.'); }
    else pensar('O casaco tem cheiro de fumaça de lenha. Não é meu.');
  }
  function aoCafe() {
    if (P.estado.energia === false) { pensar('Sem energia, sem café.'); return; }
    P.audio.tocar('cafeteira', { pos: V(0.42, Y1 + 1, -2.6), vol: 0.7 });
    P.moveis.ledCafe.material.color.set(0xff2a10); P.moveis.cafe.scale.y = 1;
    pensar(['Café forte. É o que tem.', 'Pelo menos o café funciona.', 'Terceira xícara. Não vai adiantar.'][Math.floor(Math.random() * 3)]);
  }
  H.frasesCorreio = () => 'Vazia. Ninguém manda carta para cá.';
  function aoCorreio() {
    if (H.correioTemFita && !P.inv.tem('fita_proximo')) {
      P.audio.tocar('correio', { pos: V(15.7, 1.2, 13.4), vol: 0.8 }) || P.audio.tocar('gaveta', { pos: V(15.7, 1.2, 13.4), vol: 0.6 });
      P.inv.adicionar('fita_proximo'); pensar('Um saco plástico enrolado no fundo da caixa. Dentro, uma fita: “Para o próximo funcionário”.', 5);
      fl().fitaCorreio = true; return;
    }
    pensar(H.frasesCorreio());
  }
  function aoFotoMesa() {
    if (!H.fotoMesa.visible) return; H.fotoMesa.visible = false; P.inv.adicionar('foto');
    P.ui.documento('foto_michael', () => { fl().viuFoto = true; });
  }
  H.dicaArmario = () => H.podeTabua && !fl().tabuaLevantada ? 'Levantar a tábua solta' : 'Fechar o armário';
  H.aoArmario = () => { if (H.podeTabua && !fl().tabuaLevantada) pensar('O fundo do armário range. Uma das tábuas está solta.'); };
  H.aoArmarioAberto = () => {
    if (!(H.podeTabua && !fl().tabuaLevantada)) return false;
    fl().tabuaLevantada = true; const t = P.moveis.tabuaSolta; t.position.y = 0.12; t.rotation.x = 0.5;
    P.moveis.caixaFitas.visible = true; P.audio.tocar('tabua', { pos: V(-1, Y2 + 0.3, -2.6), vol: 0.9 });
    pensar('Tem uma caixa embaixo da tábua. “M.T.”'); return true;
  };
  H.aoCaixaFitas = () => {
    if (!P.moveis.caixaFitas.visible) return; P.moveis.caixaFitas.visible = false; fl().pegouFitas = true;
    ['fita_22ago', 'fita_03set', 'fita_ultima'].forEach(id => P.inv.adicionar(id, true));
    P.audio.tocar('pegar', { vol: 0.6 }); P.ui.aviso('3 fitas cassete', 'Guardado', 4);
    pensar('Três fitas, com datas. A letra é a mesma do caderno.');
  };
  H.aoEnvelope = () => {
    if (!P.moveis.envelope.visible) return; P.moveis.envelope.visible = false; P.inv.adicionar('fotos');
    P.ui.documento('envelope_fotos', () => { fl().viuFotos = true; });
  };
  H.aoFerramentas = () => {
    if (!P.inv.tem('chave_fenda')) { P.inv.adicionar('chave_fenda'); pensar('Chaves de boca, fita isolante, um alicate. Vou levar a chave de fenda.'); }
    else pensar('O resto não vai me servir.');
  };
  H.dicaJuncao = () => fl().juncaoAberta ? 'Caixa de junção (aberta)' : 'Caixa de junção — “Sist. aux. 2”';
  H.aoJuncao = () => {
    if (fl().juncaoAberta) { pensar('Relé novo, cabo vermelho emendado. Alguém religou o canal dois.'); return; }
    if (!H.podeJuncao) { pensar('“Sistema auxiliar 2 — desativado.” A tampa está parafusada.'); return; }
    if (!P.inv.tem('chave_fenda')) { pensar('Os parafusos da tampa estão enferrujados. Preciso de uma chave de fenda.'); return; }
    fl().juncaoAberta = true; P.moveis.caixaJuncao.aberta = true; P.moveis.caixaJuncao.ledRele.visible = true;
    P.audio.tocar('parafuso', { pos: V(3.9, Y2 + 0.9, -4.25), vol: 0.8 }) || P.audio.tocar('gaveta', { pos: V(3.9, Y2 + 0.9, -4.25), vol: 0.6 });
  };
  function dicaGerador() { return P.estado.energia === false ? 'Ligar o gerador (alavanca vermelha)' : 'Galpão do gerador'; }
  function aoGerador() {
    if (P.estado.energia !== false) { pensar('O gerador ronca baixinho lá dentro. Tem cheiro de diesel.'); return; }
    P.audio.tocar('gerador_liga', { pos: V(-10, 1, 3), vol: 1 }) || P.audio.tocar('arrasto', { pos: V(-10, 1, 3), vol: 0.8 });
    setTimeout(() => { P.estado.energia = true; P.torre.aplicarLuzes(); P.pcOS.desenhar3D('desligado'); fl().religou = true; }, 1400);
  }
  H.aoPC = (ev, x) => {
    const f = fl();
    if (ev === 'antes') { if (P.estado.energia === false) { pensar('Sem energia. O computador está morto.'); return false; } dadosPC(); return; }
    if (ev === 'login') { f.logou = true; return; }
    if (ev === 'email') { f.emLidos = f.emLidos || []; if (!f.emLidos.includes(x)) f.emLidos.push(x); return; }
    if (ev === 'protegido') { f['prot_' + x] = true; return; }
    if (ev === 'doc') { f['doc_' + x] = true; return; }
    if (ev === 'funcionario') { f['func_' + x] = true; return; }
    if (ev === 'relatorio') { f['rel_' + x] = true; return; }
    if (ev === 'antigo') { f.viuAntigo = true; if (x === 'negado') f.viuNegado = true; return; }
    if (ev === 'clima') { f.registrouClima = true; return; }
    if (ev === 'comparou') { f.comparou = true; return; }
    if (ev === 'registro') { if (H.aoRegistro) return H.aoRegistro(x); return 'Registro enviado à central.'; }
    if (ev === 'fechou') { f.fechouPC = (f.fechouPC || 0) + 1; }
  };
  H.aoFita = id => { fl()['ouviu_' + id] = true; };
  H.aoRadio = () => { if (H.radioProprio) return H.radioProprio(); return false; };

  // ================================================================ pecas de cena reaproveitadas
  // camera dentro da caminhonete, de carona, olhando o motorista
  const tmpV = V(0, 0, 0);
  // ponto (x, z) do mundo a partir de um ponto local do carro (x para a esquerda do motorista e negativo, z para frente)
  function local(v, lx, lz) { v.g.updateMatrixWorld(); const p = V(-lx, 0, lz).applyMatrix4(v.g.matrixWorld); return [p.x, p.z]; }
  function naCarro(v, off, alvo) { return () => { v.g.updateMatrixWorld(); return [V(...off).applyMatrix4(v.g.matrixWorld), V(...alvo).applyMatrix4(v.g.matrixWorld)]; }; }
  function seguirAtor(a, off, alvo) { return () => [V(a.pos.x + off[0], a.pos.y + off[1], a.pos.z + off[2]), V(a.pos.x + alvo[0], a.pos.y + alvo[1], a.pos.z + alvo[2])]; }
  // termina a cena com a camera nos olhos do Ethan e devolve o controle
  async function devolver(c, x, y, z, yaw, pitch) {
    A.ethan.mostrar(false); P.jog.teleportar(x, y, z, yaw, pitch || 0);
    await c.cam([x, y + 1.62, z], [x - Math.sin(yaw) * 5, y + 1.62 + Math.tan(pitch || 0) * 5, z - Math.cos(yaw) * 5], 1.2);
  }
  async function cartaoDia(c, n) {
    const nomes = P.menu.DIAS, datas = ['Segunda-feira, 12 de outubro de 2009', 'Terça-feira, 13 de outubro de 2009', 'Quarta-feira, 14 de outubro de 2009', 'Quinta-feira, 15 de outubro de 2009', 'Sexta-feira, 16 de outubro de 2009'];
    await c.preto(1, 0.01);
    await c.cartao('Dia ' + n, nomes[n - 1], datas[n - 1], 3.4);
  }
  async function fimDia(c, n) {
    await c.preto(1, 1.6);
    await c.cartao('', 'Fim do dia ' + n, '', 2.4);
  }

  // ================================================================ DIA 1 — A chegada
  const D1 = [];
  D1.push({ cena: true, hora: '08:55', tempo: 'limpo', fn: async () => {
    await cine(async c => {
      const v = C.ethan, e = A.ethan;
      for (const h of H.colCarro) h.ativo = false;
      v.g.visible = true; v.re = undefined; v.giro = 0; v.naCurva(curva, L - 330); e.mostrar(true); P.atores.embarcar(e, v);
      todasLuzes(false); P.estado.luzes = {};
      c.hora('08:55', 'limpo', 0);
      await cartaoDia(c, 1);
      v.motorLigado(true);
      const chegada = c.dirigir(v, L - 95, 12);
      // 1-3. tudo em primeira pessoa: a camera fica nos olhos do Ethan, no banco do motorista, olhando a estrada
      // (a cabeca dele some para nao tampar a visao; as maos continuam no volante)
      // no multiplayer cada um senta num lugar: 1o motorista, 2o no carona, 3o e 4o no banco de tras; os amigos aparecem sentados
      const mp = P.rede && P.rede.ativa, meu = mp ? P.rede.meuAssento() : 0, ass = v.assentos[Math.min(meu, v.assentos.length - 1)], ox = ass.olhos[0], oy = ass.olhos[1] - 1.82, oz = ass.olhos[2];
      if (mp) P.rede.sentarNoCarro(v);
      e.g.visible = false; v.maosVolante(meu === 0);
      const olhos = () => { v.g.updateMatrixWorld(); const M = v.corpo.matrixWorld, cv = (v.est || 0) * 7; const tt = P.cinema.tempo || 0, bal = Math.sin(tt * 1.7) * 0.006 + Math.sin(tt * 3.1) * 0.003, olha = Math.sin(tt * 0.23) * 0.18 + (meu === 1 ? 0.05 : 0);
        return [V(ox, 1.82 + oy + bal * 0.6, oz).applyMatrix4(M), V(ox * 0.8 + olha * 6 + cv, 1.42 + bal * 4, 9).applyMatrix4(M)]; };
      const [po, ao] = olhos();
      await c.cam(po.toArray(), ao.toArray(), 0, { fov: 70 });
      c.acompanhar(olhos);
      c.preto(0, 2.5);
      P.cinema.olharLivre = true; // da para virar a cabeca: para os lados, para tras (ver quem esta no banco de tras)
      setTimeout(() => { if (P.cinema.ativa && !c.pulando) P.ui.aviso(P.toque && P.toque._ok ? 'Arraste o dedo na tela para olhar em volta.' : 'Mexa o mouse para olhar em volta.', 'Dica', 5); }, 3200);
      await c.esperar(5);
      c.som('celular_vibra', { vol: 0.6 });
      await c.esperar(1.2);
      await c.fala('c_d1_01', { tel: true }); await c.fala('e_d1_01', { ator: e });
      await c.fala('c_d1_02', { tel: true }); await c.fala('e_d1_02', { ator: e });
      await c.fala('c_d1_03', { tel: true }); await c.fala('e_d1_03', { ator: e });
      c.som('estatica', { vol: 0.35 });
      await c.fala('c_d1_04', { tel: true });
      c.som('celular_cai', { vol: 0.6 }) || P.audio.bip(440, 0.3, 0.05, 'square');
      if (!c.pulando) P.ui.aviso('SINAL DE GPS PERDIDO  ·  recalculando…', 'GPS', 4);
      await c.esperar(1.0);
      await c.fala('e_d1_04', { ator: e });
      await chegada;
      // 4. ainda em primeira pessoa: passa pela placa e sobe ate a clareira; no fim ele levanta o olhar para a torre
      c.dirigir(v, L - 3.2, 6.5).then(() => { H._estacionou = true; });
      if (!H._estacionou) await ate(() => H._estacionou || c.pulando);
      P.cinema.olharLivre = false; // no fim ele olha para a torre (a cabeca volta sozinha para frente)
      // (quem esta na frente se debruca sobre o volante para ver a torre inteira pelo para-brisa; atras, olha entre os bancos)
      const torreAlvo = meu < 2 ? V(0, 10.2, 0) : V(0, 5.6, 0); v.g.updateMatrixWorld(); if (v.novo) A.ethan.debrucar = 1;
      const frente = v.novo && meu < 2 ? V(ox * 0.9, 1.605, 0.47) : V(ox, 1.82 + oy - 0.05, oz + (v.novo ? 0.25 : 0.1));
      await c.cam(frente.applyMatrix4(v.corpo.matrixWorld).toArray(), torreAlvo.toArray(), 2.6, { curva: 'suave' });
      await c.esperar(1.6); A.ethan.debrucar = 0;
      v.naCurva(curva, L - 3.2); v.alvoS = undefined; H._estacionou = false;
      v.motorLigado(false); c.som('motor_desliga', { pos: v.g.position, vol: 0.7 });
      await c.esperar(1.2);
      // 6. Ethan desce e olha a torre
      e.g.visible = true; v.maosVolante(false); if (mp) P.rede.descerDoCarro();
      const pd = P.atores.desembarcar(e, v);
      e.mostrar(true);
      c.acompanhar(seguirAtor(e, [-2.5, 1.35, 1.7], [0.15, 1.12, -0.35]));
      const fimE = local(v, 0.2, 4.4);
      await c.esperar(v.novo ? 0.6 : 0.05);
      const ida = c.andar(e, [local(v, -1.62, 1.8), local(v, -1.3, 3.6), fimE], 1.1);
      await ida;
      e.olharPara(V(0, 9, 0)); e.virar(0, 0);
      // de baixo, por tras dele: o tamanho da torre
      await c.cam([fimE[0] + 2.40, 0.80, fimE[1] + 0.72], [0.6, 7.6, 0.2], 0, { fov: 64 });
      c.cam([fimE[0] + 2.05, 0.92, fimE[1] + 0.62], [0.4, 8.6, 0.1], 7, { fov: 60, curva: 'suave' });
      await c.fala('e_d1_05', { ator: e });
      await c.esperar(0.6);
      estacionarEthan();
      for (const h of H.colCarro) h.ativo = true;
      await devolver(c, fimE[0], 0, fimE[1], yawPara(fimE[0], fimE[1], 0, 0), 0.25);
    }, { faixas: true });
    P.cel.receber('Clara', 'Chegou? Manda notícia quando der.');
    P.cel.respostas.Clara = ['Cheguei. Tô bem. Sinal fraco aqui.', 'Cheguei. Lugar estranho, mas tudo certo.'];
  } });
  D1.push({ objetivo: 'Conheça a torre. Suba as escadas e veja todos os cômodos.', hora: '09:40', tempo: 'limpo', fn: async () => {
    H.limiteHora('10:28');
    const fala = { escadas: 'Muitos degraus. Vou cansar disso.', varanda: 'O ar aqui em cima é outro.', sala: 'Uma TV de tubo e um sofá que já viu dias melhores.', cozinha: 'Cozinha pequena. Alguém deixou café na lata.', quarto: 'A cama está feita. Feita demais. Como se ninguém tivesse dormido aqui.', banheiro: 'Água fria, imagino.', cabine: 'A cabine de observação. Dá para ver o vale inteiro daqui.' };
    const todos = Object.keys(fala), vistos = fl().comodos = fl().comodos || [];
    let ult = '';
    vigiar(() => {
      const c = comodo(); if (c === ult || !fala[c]) return; ult = c;
      if (!vistos.includes(c)) { vistos.push(c); pensar(fala[c]); const faltam = todos.filter(x => !vistos.includes(x)); if (faltam.length && vistos.length > 1) P.estado.objetivo = 'Conheça a torre (' + vistos.length + '/' + todos.length + ').'; }
    });
    await ate(() => todos.every(x => vistos.includes(x)) || P.estado.minutos >= 10 * 60 + 28);
    await seg(3);
  } });
  D1.push({ objetivo: 'O rádio da cabine está chamando. Atenda.', hora: '10:30', fn: async () => {
    H.limiteHora('10:32'); P.definirHora('10:30', null, 0);
    await w(P.radio.chamar([
      ['robert', 'r_d1_01'], ['ethan', 'e_d1_06'], ['robert', 'r_d1_02'], ['robert', 'r_d1_03'], ['robert', 'r_d1_04'],
      ['escolha', [['Quem ficava aqui antes de mim?', [['ethan', 'e_d1_07a'], ['robert', 'r_d1_05a'], ['ethan', 'e_d1_07b']]], ['E o computador? Pede senha.', [['ethan', 'e_d1_07b']]]]],
      ['robert', 'r_d1_06'], ['acao', () => { fl().senhaPC = true; }], ['robert', 'r_d1_07']
    ], { nome: 'Central Norwood', abertura: 'r_d1_00', lembrete: 'r_d1_00' }));
    fl().senhaPC = true;
  } });
  D1.push({ objetivo: 'Entre no computador da cabine e leia as mensagens.', fn: async () => {
    H.limiteHora('11:40');
    await ate(() => fl().logou);
    await ate(() => (fl().emLidos || []).length >= 2 || (fl().fechouPC || 0) >= 1 && (fl().emLidos || []).length >= 1);
    await ate(() => !P.pcOS.aberto);
    await seg(1.5);
    pensar('Registrar tudo. Rádio duas vezes por dia. Não receber ninguém. Parece fácil.');
    await seg(4);
  } });
  D1.push({ objetivo: 'Pegue o binóculo na mesa da cabine e observe a floresta (segure B ou o botão direito).', hora: '14:20', tempo: 'limpo', pos: [1.6, Y2, 0.2, -Math.PI / 2], fn: async () => {
    if (P.estado.minutos < 14 * 60) { await passarTempo('pc', 'Sentar no computador e organizar os registros', 'Sente no computador e organize os registros até a tarde.'); await pularPara('14:20', 'limpo', [1.6, Y2, 0.2, Math.PI * 0.75]); }
    H.limiteHora('15:30');
    await ate(() => P.inv.tem('binoculo'));
    // o vulto parado na beira da estrada, perto da placa
    const vu = A.vulto; vu.mostrar(true); vu.colocar(15.2, 27.4, yawPara(15.2, 27.4, 0, 0) + Math.PI); vu.olharPara(V(0, 10, 0)); H.vultoComLuz = false;
    let visto = 0;
    await ate(dt => { if (H.binoc && P.jog.olhando(vu.pos.clone().setY(vu.pos.y + 1.2), 0.05)) visto += dt; return visto > 1.4; });
    pensar('Tem alguém lá embaixo. Perto da placa. Parado, olhando para cá.', 4.5);
    await seg(2.5);
    vu.andar([[17.5, 31], [21, 38]], 0.9).then(() => vu.mostrar(false));
    await seg(2);
    obj('Registre o que você viu no computador (tipo, direção).');
    fl().pedeRegistro = true; H.sugestao = { tipo: 'Pessoa', dir: 'SE', desc: 'Pessoa parada na beira da estrada, perto da placa. Não se mexia. Olhava para a torre.' };
    H.aoRegistro = r => { if (r.tipo === 'Pessoa' || r.tipo === 'Outro') { fl().registrouPessoa = true; return 'Registro enviado à central.'; } return 'Registro enviado. (Não era bem isso que você viu.)'; };
    await ate(() => fl().registrouPessoa);
    H.aoRegistro = null; H.sugestao = null;
    await ate(() => !P.pcOS.aberto);
    await seg(2);
    await w(P.radio.chamar([['robert', 'r_d1_08'], ['robert', 'r_d1_09'], ['ethan', 'e_d1_08'], ['robert', 'r_d1_10']], { nome: 'Central Norwood', abertura: 'r_d1_00', lembrete: 'r_d1_00' }));
  } });
  D1.push({ objetivo: 'Arrume a cabine. Veja o que tem nas gavetas da mesa.', fn: async () => {
    H.limiteHora('17:50');
    await ate(() => fl().cadernoPego);
    await ate(() => fl().leuCaderno);
    await seg(4);
  } });
  D1.push({ objetivo: 'Feche a torre para a noite.', hora: '20:40', tempo: 'limpo', pos: [1.2, Y1, 1.6, Math.PI / 2], prep: () => luzes({ sala: true, cozinha: true }), fn: async () => {
    if (P.estado.minutos < 20 * 60) { await passarTempo('sofa', 'Descansar no sofá', 'Descanse no sofá da sala até anoitecer.'); await pularPara('20:40', 'limpo', [1.2, Y1, 1.6, Math.PI / 2], 'À noite'); luzes({ sala: true, cozinha: true }); H.aoLuz(); }
    H.limiteHora('21:10');
    pensar('Está ficando frio. E escuro de verdade. Não tem nenhuma luz no vale.');
    await seg(14);
    // barulho na entrada: se a porta estava aberta, ela bate
    const pe = P.torre.pEntrada, posP = V(2.65, Y1 + 1.1, 3.05);
    if (pe.aberta || pe.alvo !== 0) { pe.abrir(false); P.audio.tocar('porta_bate', { pos: posP, vol: 1 }); }
    else { P.audio.tocar('porta_range', { pos: posP, vol: 0.9 }); }
    setTimeout(() => P.audio.tocar('batidas', { pos: posP, vol: 0.5, taxa: 0.8 }), 900);
    await seg(1.5);
    pensar('O que foi isso? Veio da porta.');
    obj('Verifique a porta de entrada.');
    await ate(() => perto(2.65, Y1, 2.4, 1.6) || perto(2.65, Y1, 3.8, 1.6));
    pensar(pe.aberta ? 'Ninguém. Só o vento.' : 'A porta está fechada. Eu tinha deixado aberta? Não lembro.', 4);
    await seg(5);
    pensar('O Michael deve ter registrado coisas assim. Deve ter algo no computador.');
    obj('Procure nos registros antigos do computador se isso já aconteceu antes.');
    await ate(() => fl().viuAntigo);
    await ate(() => !P.pcOS.aberto);
    pensar('“Temporariamente indisponíveis.” Claro.', 3);
    await seg(3);
    // a luz distante na estrada (a caminhonete escura, longe)
    const ve = C.escura; ve.g.visible = true; ve.re = undefined; ve.giro = 0; ve.naCurva(curva, sEm(36, 104)); ve.farois.forEach((f, i) => f.target.position.set(i ? 1 : -1, 0, 14)); ve.farol(true, 1.6);
    pensar('Tem uma luz lá embaixo. Na estrada.', 3.5);
    obj('Observe a luz na estrada, pela janela.');
    let t = 0; await ate(dt => { if (P.jog.olhando(ve.g.position.clone().setY(ve.g.position.y + 1), 0.12)) t += dt; return t > 1.2; });
    let k = 1.6; await ate(dt => { k -= dt * 0.45; ve.farol(k > 0.02, Math.max(0, k)); return k <= 0; });
    ve.farol(false); ve.g.visible = false;
    pensar('Apagou. Como se soubesse que eu estava olhando.', 4);
    await seg(3);
  } });
  D1.push({ objetivo: 'Apague as luzes e vá dormir.', hora: '21:40', tempo: 'limpo', fn: async () => {
    H.limiteHora('23:50');
    H.podeDormir = true; H.dormiu = false;
    await ate(() => H.dormiu);
    H.podeDormir = false;
    await cine(async c => {
      todasLuzes(false); P.estado.luzes = {};
      await c.preto(1, 1.2);
      c.hora('23:30', 'limpo', 0);
      // deitado: o teto e a janela
      await c.cam([-2.7, Y1 + 0.75, -0.9], [-3.8, Y1 + 1.4, -1.6], 0, { fov: 60 });
      c.som('relogio', { pos: V(-3.7, Y1 + 0.6, -1.2), vol: 0.4 });
      c.preto(0, 2);
      await c.esperar(5);
      // a torre de fora, tudo apagado; a segunda luz entre as arvores
      await c.preto(1, 1.2);
      await c.cam([22, 3.2, 30], [0, 8, 0], 0, { fov: 50 });
      c.preto(0, 1.6);
      c.cam([19, 3.6, 26], [0, 8.4, 0], 11, { curva: 'linear' });
      await c.esperar(4.5);
      H.luzSegunda.por(-15, 12).on(1, 2.5);
      c.som('galho', { pos: V(-15, 1, 12), vol: 0.5 });
      await c.esperar(5);
      H.luzSegunda.on(0, 1.2);
      await c.esperar(1.6);
      await fimDia(c, 1);
    }, { faixas: true });
    fl().d1 = true;
  } });

  // ================================================================ DIA 2 — Movimentações na floresta
  const D2 = [];
  D2.push({ cena: true, hora: '06:40', tempo: 'neblina', fn: async () => {
    await cine(async c => {
      const e = A.ethan; todasLuzes(false);
      c.hora('06:40', 'neblina', 0);
      await cartaoDia(c, 2);
      // amanhecer: a torre na neblina
      await c.cam([26, 6, 24], [0, 9, 0], 0, { fov: 48 });
      c.preto(0, 2.5);
      c.cam([21, 7.5, 20], [0, 9.5, 0], 8, { curva: 'linear' });
      await c.esperar(6);
      // acorda: a camera levanta do travesseiro
      await c.preto(1, 0.8);
      await c.cam([-2.8, Y1 + 0.62, -0.5], [-2.8, Y1 + 2.6, -0.3], 0, { fov: 62 });
      c.som('despertador', { pos: V(-3.7, Y1 + 0.6, -1.2), vol: 0.5 });
      c.preto(0, 1.2);
      await c.esperar(1.5);
      await c.cam([-2.6, Y1 + 1.55, -0.2], [0, Y1 + 1.3, 1.5], 2.6);
      // cafe na cozinha
      await c.preto(1, 0.6);
      luzes({ cozinha: true });
      e.mostrar(true); e.colocar(0.42, -1.95, Math.PI, Y1);
      await c.cam([1.9, Y1 + 1.5, -0.6], [0.4, Y1 + 1.1, -2.4], 0, { fov: 50 });
      c.preto(0, 0.8);
      c.som('cafeteira', { pos: V(0.42, Y1 + 1, -2.6), vol: 0.7 });
      P.moveis.ledCafe.material.color.set(0xff2a10);
      let k = 0; c.acompanhar((dt) => { k = Math.min(1, k + dt / 5); P.moveis.cafe.scale.y = Math.max(0.01, k); return [V(1.9 - k * 0.3, Y1 + 1.5, -0.6 + k * 0.2), V(0.4, Y1 + 1.1, -2.4)]; });
      await c.esperar(5.5);
      e.virar(1.6, 0.5);
      await c.esperar(1.2);
      await devolver(c, 0.42, Y1, -1.95, yawPara(0.42, -1.95, 1.6, 0.8), 0);
    }, { faixas: true });
    P.definirHora('06:52', 'neblina', 0); P.definirHora('06:52', 'limpo', 90);
    novoEmail();
  } });
  D2.push({ objetivo: 'Veja as novidades no computador da cabine.', fn: async () => {
    H.limiteHora('09:30');
    await ate(() => (fl().emLidos || []).includes('pertences'));
    await seg(1);
    if (!fl().prot_com_0705) { P.ui.aviso('Um arquivo novo apareceu em Documentos.', 'Computador', 5); obj('Abra o arquivo novo em Documentos.'); }
    await ate(() => fl().prot_com_0705);
    await ate(() => !P.pcOS.aberto);
    pensar('Uma transmissão às sete e cinco. Eu estava acordado. Não ouvi nada.', 4);
    await seg(4);
  } });
  const DANIEL_PT = [9.0, 10.4]; // onde o Daniel para: no estacionamento, ao lado da caminhonete do Ethan, a vista do deque
  D2.push({ cena: true, hora: '11:20', tempo: 'limpo', fn: async () => {
    await passarTempo('cafeteira', 'Fazer um café', 'Faça um café na cozinha.'); await pularPara('11:18', 'limpo', [4.6, Y1, 5.0, yawPara(4.6, 5.0, 12, 12)]);
    H.limiteHora('11:50');
    P.audio.tocar('motor_longe', { vol: 0.5 });
    await seg(1.5);
    await cine(async c => {
      const v = C.daniel, d = A.daniel;
      v.g.visible = true; v.re = undefined; v.giro = 0; v.naCurva(curva, L - 150); v.motorLigado(true); d.mostrar(true); P.atores.embarcar(d, v); // (da para ver quem dirige pelo vidro)
      const ch = c.dirigir(v, L - 14, 8);
      // 1. da beira sul do deque, por cima da grade: a caminhonete subindo a estrada
      await c.cam([2.6, Y1 + 1.7, 5.45], [14, 0, 19], 0, { fov: 44 });
      c.acompanhar(() => [V(2.6, Y1 + 1.7, 5.45), v.g.position.clone().add(V(0, 0.8, 0))]);
      await ch;
      v.motorLigado(false); c.som('motor_desliga', { pos: v.g.position, vol: 0.6 }); await c.esperar(1);
      d.mostrar(true); const pd = P.atores.desembarcar(d, v);
      // 2. no chao: ele desce, olha para cima e vem andando ate o estacionamento
      const hc = P.terreno.altura(8.7, 14.6);
      c.acompanhar(() => [V(8.7, hc + 1.40, 14.6), d.pos.clone().add(V(0, 1.45, 0))]);
      d.olharPara(V(4.2, Y1 + 1.6, 5.6));
      await c.esperar(v.novo ? 0.6 : 0.05);
      await c.andar(d, [local(v, -1.6, 1.6), local(v, -1.5, 3.4), [10.2, 11.9], DANIEL_PT], 1.0);
      d.virar(4.2, 5.6);
      await c.esperar(1.2);
      // 3. de volta aos olhos do Ethan, na beira do deque
      await c.cam([4.2, Y1 + 1.62, 5.55], [DANIEL_PT[0], 1.6, DANIEL_PT[1]], 1.1);
    }, { faixas: true });
    A.daniel.olharPara(P.camera.position);
    P.jog.teleportar(4.2, Y1, 5.55, yawPara(4.2, 5.55, DANIEL_PT[0], DANIEL_PT[1]), -0.62);
  } });
  D2.push({ objetivo: 'Fale com o homem lá embaixo.', hora: '11:22', pos: [4.2, Y1, 5.55, yawPara(4.2, 5.55, DANIEL_PT[0], DANIEL_PT[1]), -0.6], prep: () => {
    const v = C.daniel, d = A.daniel; v.g.visible = true; v.naCurva(curva, L - 14); d.mostrar(true); d.colocar(DANIEL_PT[0], DANIEL_PT[1], 0); d.virar(4.2, 5.6); d.olharPara(P.camera.position);
  }, fn: async () => {
    const d = A.daniel;
    await ate(() => jp().distanceTo(d.pos) < 6.5);
    P.jog.livre = false;
    await w(P.dialogo.rodar([
      ['daniel', 'd_d2_01'], ['ethan', 'e_d2_01'], ['daniel', 'd_d2_02'],
      ['escolha', [['Você conhecia quem trabalhava aqui?', [['ethan', 'e_d2_02a'], ['daniel', 'd_d2_03a']]], ['A empresa mandou você aqui?', [['ethan', 'e_d2_02b'], ['daniel', 'd_d2_03b']]]]],
      ['ethan', 'e_d2_03'], ['daniel', 'd_d2_04'], ['pausa', 1.2], ['daniel', 'd_d2_05'], ['daniel', 'd_d2_06']
    ], { meio: 'perto', atores: { daniel: d } }));
    P.jog.livre = true;
    d.olharPara(null);
    d.andar([[10.2, 11.9]].concat(ateAPorta(C.daniel)), 1.15).then(() => { irEmbora(C.daniel, 'daniel'); });
    await seg(5);
    pensar('“Melhor que a dele.” O que isso quer dizer?', 4);
    await seg(5);
  } });
  D2.push({ objetivo: 'O rádio está chamando. Atenda na cabine.', hora: '15:38', tempo: 'limpo', pos: [0.9, Y1, 1.0, -Math.PI / 2], fn: async () => {
    if (P.estado.minutos < 15 * 60) { await passarTempo('pc', 'Sentar no computador e organizar os registros', 'Sente no computador e escreva o relatório da manhã.'); await pularPara('15:38', 'limpo', [-0.2, Y1, 1.2, Math.PI / 2]); }
    H.limiteHora('15:45');
    P.definirHora('15:40', null, 0);
    await w(P.radio.chamar([
      ['robert', 'r_d2_01'], ['ethan', 'e_d2_04'], ['robert', 'r_d2_02'],
      ['escolha', [['Um tal de Daniel passou aqui hoje.', [['ethan', 'e_d2_05a'], ['robert', 'r_d2_03a']]], ['O que aconteceu com o Michael?', [['ethan', 'e_d2_05b'], ['robert', 'r_d2_03b']]]]],
      ['pausa', 0.8], ['robert', 'r_d2_04'], ['robert', 'r_d2_05']
    ], { nome: 'Central Norwood', abertura: 'r_d2_00', lembrete: 'r_d2_00' }));
    await seg(2);
    pensar('Problemas administrativos. Um homem some, e isso é um problema administrativo.', 4.5);
    await seg(4);
  } });
  D2.push({ objetivo: 'Descanse um pouco. Ligue a TV na sala.', hora: '20:50', tempo: 'limpo', pos: [0.6, Y1, 1.3, -Math.PI / 2], prep: () => luzes({ sala: true, cozinha: true }), fn: async () => {
    if (P.estado.minutos < 20 * 60) { await passarTempo('sofa', 'Descansar no sofá', 'Descanse no sofá da sala até anoitecer.'); await pularPara('20:50', 'limpo', [0.6, Y1, 1.3, yawPara(0.6, 1.3, 3.7, 1.3)], 'À noite'); luzes({ sala: true, cozinha: true }); H.aoLuz(); }
    H.limiteHora('21:30');
    await ate(() => P.moveis.tv.ligada);
    await seg(9);
    const baixo = V(2.4, 3.2, 1.6);
    for (let i = 0; i < 3; i++) setTimeout(() => P.audio.tocar('batida', { pos: baixo, vol: 1, ref: 3 }) || P.audio.tocar('batidas', { pos: baixo, vol: 0.9, ref: 3 }), i * 650);
    await seg(2.4);
    pensar('Isso veio de baixo. Debaixo do piso.', 3.5);
    await seg(3);
    P.moveis.tv.ligar(false); P.audio.tocar('tv_desliga', { pos: V(3.6, Y1 + 1, 1.3), vol: 0.8 }); H.tvLigada = false;
    await seg(2.5);
    for (let i = 0; i < 2; i++) setTimeout(() => P.audio.tocar('batida', { pos: baixo, vol: 1, ref: 3 }) || P.audio.tocar('batidas', { pos: baixo, vol: 0.9, ref: 3 }), i * 800);
    await seg(2);
    obj('Olhe pelas janelas. Tem alguém lá embaixo?');
    let t = 0; await ate(dt => { const p = jp(); const naBorda = (!P.jog.dentro() && p.y > 5) || P.jog.naCabine(); if (naBorda && P.jog.pitch < -0.45) t += dt; return t > 1.6; });
    pensar('Nada. Só escuro e as árvores.', 3);
    await seg(4);
    // a voz no radio
    fl().vozRadio2 = true;
    await w(P.radio.sozinho('x_d2_01', { canal: 2, antes: 1.6, depois: 2 }));
    pensar('O rádio? Lá em cima.', 2.5);
    obj('Suba até a cabine.');
    await ate(() => P.jog.naCabine());
    await seg(1);
    pensar('O computador grava tudo o que passa pelo rádio. Vou ver.');
    dadosPC();
    obj('Confira no computador se houve alguma transmissão (Documentos).');
    await ate(() => fl().doc_log_radio_13);
    await ate(() => !P.pcOS.aberto);
    pensar('Nenhuma transmissão oficial. Então quem era?', 3.5);
    await seg(4);
  } });
  D2.push({ objetivo: 'Releia o caderno do Michael (Tab, mochila).', fn: async () => {
    H.limiteHora('22:20');
    let ok = false;
    const off = vigiar(() => { if (P.ui.modalAberto() && document.querySelector('#p2 .papel.caderno')) ok = true; });
    await ate(() => ok && !P.ui.modalAberto());
    off();
    pensar('“Se ouvir alguém chamando pelo seu nome, não responda imediatamente.” Ótimo.', 4.5);
    await seg(3);
  } });
  D2.push({ objetivo: 'Vá dormir.', fn: async () => {
    H.podeDormir = true; H.dormiu = false;
    await ate(() => H.dormiu); H.podeDormir = false;
    await cine(async c => {
      const e = A.ethan;
      // o radio sozinho na cabine escura
      await c.preto(1, 1);
      todasLuzes(false); P.estado.luzes = {};
      c.hora('23:40', 'limpo', 0);
      await c.cam([-1.6, Y2 + 1.5, -1.4], [2.6, Y2 + 1.0, 0.55], 0, { fov: 44 });
      const ch = P.audio.tocar('radio_chiado', { pos: P.moveis.radio.pos, vol: 0.5, loop: true, ref: 2 });
      P.moveis.radio.ledRx.material.color.set(0x30ff30);
      c.preto(0, 1.2);
      c.cam([-0.6, Y2 + 1.4, -0.6], [2.6, Y2 + 1.0, 0.55], 6, { curva: 'linear' });
      await c.esperar(5.5);
      // a floresta
      await c.cam([-30, 14, -26], [-60, 2, -70], 0, { fov: 55 });
      c.cam([-34, 15, -32], [-66, 1, -78], 7, { curva: 'linear' });
      await c.esperar(6);
      if (ch) ch.parar(1);
      P.moveis.radio.ledRx.material.color.set(0x002200);
      // Ethan fecha a cortina do quarto
      e.mostrar(true); e.colocar(-3.25, -1.1, -Math.PI / 2, Y1);
      await c.cam([-1.4, Y1 + 1.6, -0.1], [-3.6, Y1 + 1.5, -1.5], 0, { fov: 50 });
      await c.esperar(1.2);
      P.moveis.cortinaQuarto.fechar(true); c.som('cortina', { pos: V(-3.8, Y1 + 1.6, -1.5), vol: 0.7 });
      await c.esperar(2.2);
      e.virar(-1, 0);
      await c.esperar(1.5);
      await fimDia(c, 2);
      e.mostrar(false);
    }, { faixas: true });
    fl().d2 = true;
  } });

  const DIAS = H.DIAS = { 1: D1, 2: D2 };
  H._int = { local, w, ate, seg, fl, jp, yawPara, perto, pensar, obj, fala, vigiar, fecharTudo, cine, luzes, todasLuzes, pularPara, naCarro, seguirAtor, devolver, cartaoDia, fimDia, estacionarEthan, irEmbora, ateAPorta, noCarro, sEm, dadosPC, novoEmail, esconderPessoas, V, Y1, Y2, get curva() { return curva; }, get L() { return L; } };
  async function fimDoJogo() { if (H.fimDoJogo) await H.fimDoJogo(); }
})(J.p2);
