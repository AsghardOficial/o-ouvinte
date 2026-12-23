// parte2/historia2.js — dias 3, 4 e 5 e o epilogo (continua o historia.js; usa as mesmas ferramentas).
(function (P) {
  const H = P.historia, I = H._int, passarTempo = (...a) => H.passarTempo(...a), A = H.A, C = H.C;
  const { local, w, ate, seg, fl, jp, yawPara, perto, pensar, obj, fala, vigiar, fecharTudo, cine, luzes, todasLuzes, pularPara, naCarro, seguirAtor, devolver, cartaoDia, fimDia, irEmbora, sEm, dadosPC, novoEmail, V, Y1, Y2 } = I;
  const DIAS = H.DIAS;
  const leuCaderno = async () => { let ok = false; const off = vigiar(() => { if (P.ui.modalAberto() && document.querySelector('#p2 .papel.caderno')) ok = true; }); await ate(() => ok && !P.ui.modalAberto()); off(); };
  // caminho do estacionamento ate a porta (escada leste) e da porta ate a cabine (escada oeste)
  const SUBIDA = [[8.4, 7.4], [7.7, 5.7], [7.7, -1.45], [6.4, -1.45], [6.4, 4.3], [6.2, 5.1], [3.4, 4.4]];
  // a caminhonete escura da ultima noite: na beira sul do estacionamento, de frente para a torre (dali a cabine enxerga os farois)
  const ESC = [10.2, 16.2], ESC_RY = Math.atan2(-10.2, -16.2);
  // farois baixos (estrada) ou altos, mirando a cabine
  // (altos: um facho so, com sombra. A luz entra pelas janelas e desenha a moldura delas no teto, em vez de atravessar o piso)
  const miraFarois = (v, alto) => { const so1 = alto && J.cfg.d.qualidade !== 'baixa'; P.torre.rebate = alto ? v : null; v.farois.forEach((f, i) => {
    f.position.x = so1 ? 0 : (i ? 0.72 : -0.72); f.target.position.set(so1 ? 0 : (i ? 1 : -1) * (alto ? 0.5 : 1.0), alto ? 8.5 : 0, alto ? 16 : 14); f.userData.peso = so1 ? (i ? 0 : 2) : alto ? 0.5 : 1; f.castShadow = so1 && !i;
    if (f.castShadow) { const s = f.shadow; s.mapSize.set(1024, 1024); s.camera.near = 1.4; s.camera.far = 60; s.bias = -0.0008; s.normalBias = 0.03; s.radius = 2; s.autoUpdate = false; s.needsUpdate = true; }
  }); };
  const ATE_CABINE = [[2.65, 4.1], [-2.6, 4.3], [-5.0, 4.8], [-5.0, -2.2], [-4.95, -3.1], [-3.8, -3.0], [-3.6, -2.0], [-2.3, -2.0], [1.9, 0.5]];
  // ================================================================ DIA 3 — O funcionario anterior
  const D3 = [];
  D3.push({ cena: true, hora: '07:30', tempo: 'neblina', fn: async () => {
    await cine(async c => {
      const e = A.ethan; todasLuzes(false);
      c.hora('07:30', 'neblina', 0);
      await cartaoDia(c, 3);
      // a neblina engolindo a floresta
      await c.cam([42, 24, -34], [0, 8, 0], 0, { fov: 46 });
      c.preto(0, 2.5);
      c.cam([34, 20, -38], [-4, 7, 2], 9, { curva: 'linear' });
      await c.esperar(7);
      // na cozinha, sem dormir direito
      await c.preto(1, 0.8);
      luzes({ cozinha: true });
      e.mostrar(true); e.colocar(1.0, -1.15, Math.PI / 2, Y1); e.sentar(true);
      await c.cam([3.0, Y1 + 1.25, 0.2], [1.0, Y1 + 0.95, -1.15], 0, { fov: 44 });
      c.preto(0, 1);
      c.cam([2.7, Y1 + 1.2, 0.0], [1.0, Y1 + 0.95, -1.15], 6, { curva: 'linear' });
      await c.esperar(3);
      c.som('celular_vibra', { vol: 0.6, pos: V(1.4, Y1 + 0.8, -1.1) });
      e.olharPara(V(1.6, Y1 + 0.78, -1.1));
      await c.esperar(2.5);
      e.olharPara(null); e.sentar(false);
      await c.esperar(1);
      await devolver(c, 1.0, Y1, -0.6, yawPara(1.0, -0.6, 3, 0), 0);
    }, { faixas: true });
    P.cel.receber('Clara', 'Tá vivo? A mãe tá preocupada. Liga quando tiver sinal.');
    P.cel.respostas.Clara = ['Tô vivo. Sinal ruim aqui. Te ligo na sexta.', 'Tudo certo. Só não tô dormindo direito.'];
    P.definirHora('07:34', 'neblina', 0);
  } });
  D3.push({ objetivo: 'Suba até a cabine.', fn: async () => {
    H.limiteHora('07:58');
    H.fotoMesa.visible = !P.inv.tem('foto');
    await ate(() => P.jog.naCabine());
    if (H.fotoMesa.visible) {
      pensar('Tem uma foto em cima da mesa. Isso não estava aqui ontem.', 4);
      obj('Veja a foto na mesa da cabine.');
      await ate(() => fl().viuFoto || P.inv.tem('foto'));
      pensar('Michael. Então essa é a cara dele. Quem deixou isso aqui?', 4);
      await seg(4);
    }
  } });
  D3.push({ objetivo: 'Alguém esteve na porta. Desça e veja.', fn: async () => {
    if (!fl().envelopeChegou) {
      P.definirHora('08:00', null, 0); H.limiteHora('08:30');
      P.audio.tocar('passos_escada', { pos: V(7.7, 2, 1), vol: 1, ref: 3 }) || [0, 0.5, 1.0, 1.5, 2.0].forEach(t => setTimeout(() => P.audio.tocar('tabua', { pos: V(7.7, 2 - t, 1 + t * 2), vol: 0.8, ref: 3 }), t * 1000));
      const vu = A.vulto; vu.mostrar(true); vu.colocar(7.7, 4.0, Math.PI, 1.2); H.vultoComLuz = false;
      vu.andar([[7.7, 6.2], [11, 13], [17, 26], [22, 38]], 1.7).then(() => vu.mostrar(false));
      fl().envelopeChegou = true; P.moveis.envelope.visible = true;
      await seg(1.5);
      pensar('Passos na escada. Descendo. Alguém estava na porta.', 4);
    }
    await ate(() => fl().viuFotos);
    await seg(1);
    pensar('Robert e Michael. Aqui na torre. Um dia antes de ele “pedir demissão”.', 5);
    await seg(4);
  } });
  D3.push({ objetivo: 'Procure o Michael no computador (Funcionários, Relatórios, Mensagens).', fn: async () => {
    H.limiteHora('12:40');
    await ate(() => fl().func_michael);
    await ate(() => !P.pcOS.aberto);
    pensar('Oito meses aqui. Pediu demissão e deixou as coisas para trás? Até o binóculo tem o nome dele.', 5);
    await seg(4);
  } });
  D3.push({ objetivo: 'Seu celular está tocando. Atenda (Q).', hora: '13:15', tempo: 'nublado', fn: async () => {
    if (P.estado.minutos < 13 * 60) { await passarTempo('cafeteira', 'Fazer um café', 'Faça um café na cozinha e espere a tarde.'); await pularPara('13:13', 'nublado'); }
    H.limiteHora('13:30'); P.definirHora('13:15', null, 0);
    await w(P.tel.ligacao('Daniel', [
      ['daniel', 'd_d3_01'], ['ethan', 'e_d3_01'], ['daniel', 'd_d3_02'],
      ['escolha', [['Que tipo de coisas?', [['ethan', 'e_d3_02a'], ['daniel', 'd_d3_03a']]], ['Por que você está me contando isso?', [['ethan', 'e_d3_02b'], ['daniel', 'd_d3_03b']]]]],
      ['daniel', 'd_d3_04'], ['ethan', 'e_d3_03'], ['daniel', 'd_d3_05']
    ]));
    await seg(2);
    pensar('“Num lugar onde a empresa não ia olhar.” Aqui dentro.', 4);
    await seg(3);
  } });
  D3.push({ objetivo: 'Procure onde Michael poderia ter escondido alguma coisa.', fn: async () => {
    H.limiteHora('18:30'); H.podeTabua = true;
    let t = 0, dica = 0;
    await ate(dt => {
      t += dt;
      if (t > 50 && dica === 0) { dica = 1; pensar('O caderno. Ele escreveu alguma coisa sobre a cabine. Melhor reler.', 4.5); }
      if (t > 110 && dica === 1) { dica = 2; pensar('“A tábua do armário da cabine solta fácil.”', 4); obj('Abra o armário baixo da cabine.'); }
      return fl().pegouFitas;
    });
    H.podeTabua = false;
    obj('Ouça a fita “Última comunicação” no toca-fitas da cabine.');
    await ate(() => fl().ouviu_fita_ultima);
    await seg(1.5);
    pensar('Ele ia descer. Ia levar as fitas para a polícia. E no dia seguinte “pediu demissão”.', 5.5);
    await seg(5);
  } });
  D3.push({ hora: '19:30', tempo: 'nublado', fn: async () => {
    await passarTempo('sofa', 'Descansar no sofá', 'Descanse no sofá da sala até anoitecer.'); await pularPara('19:30', 'nublado', null, 'À noite');
    luzes({ cabine: P.jog.naCabine(), sala: !P.jog.naCabine(), cozinha: !P.jog.naCabine() }); H.aoLuz();
    H.limiteHora('20:50');
    await seg(3);
    P.cel.receber('Robert Hayes', 'Precisamos conversar amanhã. Não saia da propriedade até receber novas orientações.');
    await ate(() => P.cel.naoLidas() === 0);
    await seg(1.5);
    pensar('“Novas orientações.” Ele sabe que eu achei alguma coisa?', 4);
    await seg(6);
  } });
  D3.push({ objetivo: 'Tem uma luz se mexendo entre as árvores. Use o binóculo.', hora: '21:05', tempo: 'nublado', fn: async () => {
    P.definirHora('21:05', null, 0); H.limiteHora('21:40');
    const vu = A.vulto; vu.mostrar(true); vu.colocar(-21, 25, 0); H.vultoComLuz = true; H.luzVulto.g.visible = true; H.luzVulto.on(1, 1.5);
    vu.andar([[-17, 21], [-14.5, 17.5], [-12.5, 16.2]], 0.45);
    pensar('Uma luz. Lá na beira da clareira.', 3);
    let t = 0; await ate(dt => { if (H.binoc && P.jog.olhando(vu.pos.clone().setY(vu.pos.y + 1.4), 0.06)) t += dt; return t > 1.3; });
    vu.caminho = null; vu.modo = 'parado'; vu.virar(0, 0); vu.olharPara(V(0, 10.5, 0));
    await seg(1.2);
    H.luzVulto.on(3.5, 0.6); P.audio.tocar('susto', { vol: 0.5 });
    pensar('Ele está olhando para cá. Direto para mim.', 3.5);
    await seg(3.5);
    H.luzVulto.on(0, 0.3); await seg(0.6); vu.mostrar(false); H.vultoComLuz = false;
    await seg(1.5);
    obj('Registre o que você viu no computador.');
    fl().pedeRegistro = true; H.sugestao = { tipo: 'Pessoa', dir: 'SO', desc: 'Pessoa com lanterna na beira da clareira. Ficou parada apontando a luz para a torre.' };
    H.aoRegistro = r => { fl().registrou3 = true; return 'CENTRAL: Nenhuma atividade externa detectada pelos sensores da área. Registro marcado para revisão.'; };
    await ate(() => fl().registrou3);
    H.aoRegistro = null; H.sugestao = null;
    await seg(3.5);
  } });
  D3.push({ cena: true, hora: '21:40', tempo: 'nublado', fn: async () => {
    await cine(async c => {
      const e = A.ethan, vu = A.vulto;
      todasLuzes(false); P.estado.luzes = {};
      P.pcOS.ligarDireto(); P.pcOS.desenhar3D('mesa');
      const brilho = new THREE.PointLight(0x9ab8ff, 1.4, 3, 2); brilho.position.set(0.45, Y2 + 1.1, 2.25); P.cena.add(brilho);
      e.mostrar(true); e.colocar(0.45, 1.72, 0, Y2); e.sentar(true);
      const hv = P.fis.altura(3.0, 21.5, 30); vu.mostrar(true); vu.colocar(3.0, 21.5, Math.PI); vu.olharPara(V(0, 10.5, 0)); H.vultoComLuz = false;
      // o rosto iluminado pelo monitor
      await c.cam([0.52, Y2 + 1.12, 2.28], [0.45, Y2 + 1.1, 1.72], 0, { fov: 36 });
      c.som('pc_zumbido', { pos: P.moveis.pc.pos, vol: 0.4 });
      c.cam([0.5, Y2 + 1.12, 2.2], [0.45, Y2 + 1.1, 1.72], 5, { curva: 'linear' });
      await c.esperar(4.5);
      // por cima do ombro: alguem parado entre as arvores
      await c.cam([0.15, Y2 + 1.85, 1.0], [3.0, hv + 1.2, 21.5], 0, { fov: 34 });
      c.cam([0.2, Y2 + 1.85, 1.15], [3.0, hv + 1.2, 21.5], 5, { fov: 26, curva: 'linear' });
      await c.esperar(5);
      // a tela
      await c.cam([0.45, Y2 + 1.07, 2.12], [0.45, Y2 + 1.05, 2.56], 0, { fov: 40 });
      await c.esperar(1.2);
      P.pcOS.desenhar3D('negado'); c.som('pc_erro', { pos: P.moveis.pc.pos, vol: 0.8 }) || P.audio.bip(220, 0.5, 0.06, 'square');
      await c.esperar(3.2);
      await fimDia(c, 3);
      P.cena.remove(brilho); e.sentar(false); e.mostrar(false); vu.mostrar(false);
    }, { faixas: true });
    fl().negado = true; fl().d3 = true;
  } });

  // ================================================================ DIA 4 — A verdade sobre Kestrel Ridge
  const D4 = [];
  D4.push({ cena: true, hora: '06:45', tempo: 'nublado', fn: async () => {
    await cine(async c => {
      const e = A.ethan; todasLuzes(false);
      c.hora('06:45', 'nublado', 0);
      await cartaoDia(c, 4);
      await c.cam([-26, 7, 20], [0, 9, 0], 0, { fov: 46 });
      c.preto(0, 2.5);
      c.cam([-22, 9, 16], [0, 10, 0], 7, { curva: 'linear' });
      await c.esperar(5.5);
      // o radio chiando sozinho na cabine
      const ch = P.audio.tocar('radio_chiado', { pos: P.moveis.radio.pos, vol: 0.5, loop: true, ref: 2 });
      P.moveis.radio.ledRx.material.color.set(0x30ff30);
      e.mostrar(true); e.colocar(-2.2, -2.0, Math.PI / 2, Y2);
      await c.cam([-1.8, Y2 + 1.7, 2.2], [1.6, Y2 + 1.1, 0.3], 0, { fov: 48 });
      await c.esperar(0.6);
      await c.andar(e, [[0.2, -1.0], [1.85, 0.5]], 1.0);
      e.virar(3, 0.55);
      await c.cam([0.9, Y2 + 1.55, 1.6], [2.6, Y2 + 1.0, 0.55], 1.6);
      c.som('radio_knob', { pos: P.moveis.radio.pos, vol: 0.7 }) || P.audio.bip(900, 0.02, 0.05, 'square');
      await c.esperar(1.2);
      if (ch) ch.parar(0.4); P.moveis.radio.ledRx.material.color.set(0x002200);
      await c.esperar(1.5);
      await devolver(c, 1.85, Y2, 0.5, yawPara(1.85, 0.5, 3, 0.55), 0);
    }, { faixas: true });
    P.cel.receber('Robert Hayes', 'Thomas, da manutenção, sobe às 10h para ver o rádio. Não mexa no equipamento.');
    novoEmail();
  } });
  D4.push({ objetivo: 'Faça a leitura do clima da manhã no computador (Clima).', fn: async () => {
    H.limiteHora('09:50'); fl().pedeClima = true;
    await ate(() => fl().registrouClima);
    await ate(() => !P.pcOS.aberto);
    pensar('Pressão caindo. A tempestade que a TV falou vem mesmo.', 4);
    await seg(4);
  } });
  D4.push({ cena: true, hora: '10:10', tempo: 'nublado', fn: async () => {
    await passarTempo('cafeteira', 'Fazer um café', 'Faça um café na cozinha.'); await pularPara('10:08', 'nublado', [1.4, Y1, 0.9, yawPara(1.4, 0.9, 2.65, 3)]);
    H.limiteHora('11:30');
    await cine(async c => {
      const v = C.thomas, t = A.thomas;
      v.g.visible = true; v.re = undefined; v.giro = 0; v.naCurva(I.curva, I.L - 160); v.motorLigado(true); t.mostrar(true); P.atores.embarcar(t, v);
      const ch = c.dirigir(v, I.L - 14, 8.5);
      // do estacionamento, olhando a estrada: a caminhonete sobe e para na frente
      const hp = P.terreno.altura(12.2, 13.8) + 1.6;
      await c.cam([12.2, hp, 13.8], [16, hp - 2.5, 24], 0, { fov: 44 });
      c.acompanhar(() => [V(12.2, hp, 13.8), v.g.position.clone().add(V(0, 1, 0))]);
      await ch;
      v.motorLigado(false); c.som('motor_desliga', { pos: v.g.position, vol: 0.7 });
      await c.esperar(1);
      t.mostrar(true); P.atores.desembarcar(t, v);
      // do lado oeste do estacionamento: ele atravessa o cascalho ate a escada (a caminhonete do Ethan fica fora do caminho)
      const ho = P.terreno.altura(7.4, 13.6) + 1.45;
      c.acompanhar(() => [V(7.4, ho, 13.6), t.pos.clone().add(V(0, 1.5, 0))]);
      await c.esperar(v.novo ? 0.6 : 0.05); // fecha a porta e vem
      const sobe = c.andar(t, [local(v, -1.6, 1.6), local(v, -1.5, 3.4), [10.2, 11.9]].concat(SUBIDA), 1.15);
      // espera ele chegar ao pe da escada (ou 12 s) antes de cortar para a subida
      await Promise.race([c.esperar(12), ate(() => Math.hypot(t.pos.x - 8.4, t.pos.z - 7.4) < 1.3)]);
      await c.cam([9.6, 1.4, 2.6], [7.7, 2.2, 0.5], 0, { fov: 50 });
      c.acompanhar(() => [V(9.6, 1.4, 2.6), t.pos.clone().add(V(0, 1.5, 0))]);
      await c.esperar(5);
      // corta para a porta: ele bate
      t.caminho = null; t.modo = 'parado'; const r = t.resolver; t.resolver = null; if (r) r();
      t.colocar(2.75, 3.75, Math.PI, Y1);
      await c.cam([1.4, Y1 + 1.62, 0.9], [2.65, Y1 + 1.4, 3], 0, { fov: 60 });
      for (let i = 0; i < 3; i++) setTimeout(() => P.audio.tocar('batida', { pos: V(2.65, Y1 + 1.2, 3.1), vol: 0.9 }) || P.audio.tocar('batidas', { pos: V(2.65, Y1 + 1.2, 3.1), vol: 0.6 }), i * 450);
      await c.esperar(2.2);
    }, { faixas: true });
    P.jog.teleportar(1.4, Y1, 0.9, yawPara(1.4, 0.9, 2.65, 3), 0);
  } });
  D4.push({ objetivo: 'Alguém bateu na porta. Abra.', hora: '10:12', pos: [1.4, Y1, 0.9, yawPara(1.4, 0.9, 2.65, 3)], prep: () => {
    const v = C.thomas, t = A.thomas; v.g.visible = true; v.naCurva(I.curva, I.L - 14); t.mostrar(true); t.colocar(2.75, 3.75, Math.PI, Y1);
  }, fn: async () => {
    const t = A.thomas, pe = P.torre.pEntrada;
    await ate(() => pe.aberta);
    t.olharPara(P.camera.position);
    P.jog.livre = false;
    await w(P.dialogo.rodar([['thomas', 't_d4_01'], ['ethan', 'e_d4_01'], ['thomas', 't_d4_02']], { meio: 'perto', atores: { thomas: t } }));
    P.jog.livre = true;
    t.olharPara(null);
    P.torre.pCabine.abrir(true);
    t.andar(ATE_CABINE, 1.1).then(() => { t.virar(3, 0.55); });
    obj('Suba com o Thomas até a cabine.');
    await ate(() => t.modo === 'parado' && P.jog.naCabine() && jp().distanceTo(t.pos) < 4);
    t.olharPara(P.camera.position);
    await seg(0.5);
  } });
  D4.push({ objetivo: 'Converse com o Thomas.', hora: '10:20', pos: [-1.6, Y2, -1.6, yawPara(-1.6, -1.6, 1.9, 0.5)], prep: () => {
    const v = C.thomas, t = A.thomas; v.g.visible = true; v.naCurva(I.curva, I.L - 14); t.mostrar(true); t.colocar(1.9, 0.5, -Math.PI / 2, Y2);
  }, fn: async () => {
    const t = A.thomas; t.olharPara(P.camera.position);
    P.jog.livre = false;
    await w(P.dialogo.rodar([
      ['thomas', 't_d4_03'],
      ['escolha', [['Mentir: “Não encontrei nada.”', [['ethan', 'e_d4_02a'], ['thomas', 't_d4_04a'], ['acao', () => { fl().mentiuThomas = true; }]]], ['Contar: “Achei uma caixa com fitas.”', [['ethan', 'e_d4_02b'], ['thomas', 't_d4_04b'], ['acao', () => { fl().contouThomas = true; }]]]]],
      ['thomas', 't_d4_05'],
      ['escolha', [['Por quê?', [['ethan', 'e_d4_03a'], ['thomas', 't_d4_06a']]], ['Isso já aconteceu antes?', [['ethan', 'e_d4_03b'], ['thomas', 't_d4_06b']]]]],
      ['thomas', 't_d4_07'], ['thomas', 't_d4_08'], ['thomas', 't_d4_09'], ['ethan', 'e_d4_04'], ['thomas', 't_d4_10'],
      ['acao', () => { fl().ferramentas = true; P.moveis.caixaFerramentas.visible = true; P.audio.tocar('caixa_metal', { pos: V(2.0, Y2 + 0.2, 1.6), vol: 0.8 }); }],
      ['thomas', 't_d4_11']
    ], { meio: 'perto', atores: { thomas: t } }));
    P.jog.livre = true; t.olharPara(null);
    // Thomas vai embora (desce pela escada oeste, atravessa a varanda e desce a escada leste)
    const volta = ATE_CABINE.slice().reverse().concat([[3.4, 4.4]]).concat(SUBIDA.slice().reverse());
    t.andar(volta, 1.2).then(() => { const v = C.thomas; return t.andar([[10.2, 11.9]].concat(I.ateAPorta(v)), 1.2).then(() => irEmbora(v, 'thomas')); });
    await seg(3);
    obj('Examine a caixa de junção do sistema antigo, na passarela (lado nordeste).');
    H.podeJuncao = true;
    await ate(() => fl().juncaoAberta);
    await seg(1.2);
    pensar('Esse relé é novo. E esse cabo vermelho vai direto para o rádio da cabine.', 4.5);
    await seg(4.5);
    pensar('“Desativado.” Alguém religou o canal dois. E faz pouco tempo.', 4.5);
    await seg(5);
  } });
  D4.push({ objetivo: 'A tempestade está chegando. Fique dentro da torre.', hora: '19:40', tempo: 'chuva', fn: async () => {
    await passarTempo('pc', 'Sentar no computador e escrever o relatório', 'Sente no computador e escreva o relatório do dia.'); await pularPara('19:40', 'chuva', null, 'À noite');
    luzes({ sala: !P.jog.naCabine(), cozinha: !P.jog.naCabine(), cabine: P.jog.naCabine() }); H.aoLuz();
    H.limiteHora('20:58');
    P.definirHora('19:41', 'tempestade', 50);
    H.tremor = true;
    await seg(22);
    // a energia cai
    P.estado.energia = false; P.torre.aplicarLuzes(); P.pcOS.desligar(); P.moveis.tv.ligar(false, true);
    P.audio.tocar('queda_energia', { vol: 0.9 }) || P.audio.tocar('estalo', { vol: 0.9 });
    await seg(1.5);
    pensar('Acabou a luz. Ótimo. Ótimo.', 3);
    await seg(2.5);
    if (!P.inv.tem('lanterna')) pensar('Preciso de uma lanterna. Acho que vi uma no casaco da sala.', 4);
    obj('Religue o gerador no galpão, lá embaixo (alavanca vermelha). F liga a lanterna.');
    await ate(() => fl().religou);
    await seg(1.5);
    pensar('Pronto. Agora volta. Rápido.', 3);
    await ate(() => P.jog.dentro());
    await seg(4);
  } });
  D4.push({ objetivo: 'O rádio ligou sozinho.', hora: '21:00', tempo: 'tempestade', prep: () => { H.tremor = true; }, fn: async () => {
    H.tremor = true; P.definirHora('21:00', 'tempestade', 0); H.limiteHora('21:20');
    fl().vozMichael = true; dadosPC();
    await w(P.radio.sozinho('m_d4_01', { canal: 2, antes: 2, depois: 0.8 }));
    await w(P.radio.sozinho('m_d4_02', { canal: 2, antes: 0.8, depois: 1.6 }));
    await fala('e_d4_05');
    await seg(2.5);
    obj('O rádio está chamando de novo. Atenda.');
    await w(P.radio.chamar([['robert', 'r_d4_01'], ['ethan', 'e_d4_06'], ['pausa', 1.6], ['robert', 'r_d4_02']], { nome: 'Central Norwood', abertura: 'r_d4_00', lembrete: 'r_d4_00' }));
    await seg(2);
    pensar('Eu não registrei nada. Ele sabia que tinha passado uma transmissão.', 4.5);
    await seg(4);
  } });
  D4.push({ objetivo: 'Tente dormir.', prep: () => { H.tremor = true; }, fn: async () => {
    H.tremor = true; H.limiteHora('23:50'); H.podeDormir = true; H.dormiu = false;
    await ate(() => H.dormiu); H.podeDormir = false;
    await cine(async c => {
      // a tempestade de fora: a torre piscando
      await c.preto(1, 1);
      c.hora('23:20', 'tempestade', 0);
      luzes({ sala: true, cabine: true, externa: true });
      await c.cam([20, 3, 24], [0, 8, 0], 0, { fov: 48 });
      c.preto(0, 1.2);
      c.cam([17, 4, 20], [0, 8.5, 0], 9, { curva: 'linear' });
      await c.esperar(3); P.clima.raio(true); await c.esperar(3.5);
      // janela molhada por dentro
      await c.cam([1.2, Y2 + 1.6, -1.6], [6, Y2 + 0.4, -7], 0, { fov: 50 });
      await c.esperar(4);
      // a floresta de cima e uma luz la embaixo
      const ve = C.escura; ve.g.visible = true; ve.re = undefined; ve.giro = 0; ve.naCurva(I.curva, sEm(36, 104)); miraFarois(ve, false); ve.farol(true, 1.8);
      await c.cam([10, 40, -30], [36, 0, 104], 0, { fov: 40 });
      c.cam([14, 42, -20], [36, 0, 104], 8, { curva: 'linear' });
      await c.esperar(4.5); P.clima.raio(true); await c.esperar(2.5);
      ve.farol(false); ve.g.visible = false;
      await c.preto(1, 0.05);
      await c.esperar(1.2);
      await fimDia(c, 4);
      todasLuzes(false);
    }, { faixas: true });
    H.tremor = false; fl().d4 = true;
  } });

  // ================================================================ DIA 5 — A ultima noite
  const D5 = [];
  D5.push({ cena: true, hora: '08:10', tempo: 'depois', fn: async () => {
    await cine(async c => {
      const e = A.ethan; todasLuzes(false);
      c.hora('08:10', 'depois', 0);
      await cartaoDia(c, 5);
      await c.cam([30, 5, -10], [0, 9, 0], 0, { fov: 46 });
      c.preto(0, 2.5);
      c.cam([27, 6.5, -6], [0, 10, 0], 7, { curva: 'linear' });
      await c.esperar(6);
      e.mostrar(true); e.colocar(4.6, 5.3, Math.PI * 0.25, Y1);
      await c.cam([2.2, Y1 + 1.6, 4.0], [9, Y1 - 1, 9], 0, { fov: 50 });
      c.cam([2.6, Y1 + 1.6, 4.1], [9, Y1 - 1, 9], 5, { curva: 'linear' });
      await c.esperar(2.5);
      c.som('celular_vibra', { vol: 0.6 });
      await c.esperar(2.5);
      await devolver(c, 4.6, Y1, 5.0, yawPara(4.6, 5.0, 10, 10), -0.1);
    }, { faixas: true });
    P.cel.receber('Thomas', 'Caiu árvore na estrada 47, perto da ponte. Ninguém sobe nem desce hoje. Fica aí em cima.');
    novoEmail();
  } });
  D5.push({ objetivo: 'Chame a central pelo rádio.', fn: async () => {
    H.limiteHora('08:58');
    H.radioProprio = () => { fl().chamouD5 = true; return false; };
    await ate(() => fl().chamouD5);
    H.radioProprio = null;
    await seg(6);
    pensar('Nada. Nem o chiado da central. Como se do outro lado não tivesse ninguém.', 4.5);
    await seg(4);
  } });
  D5.push({ objetivo: 'Compare as fitas com os relatórios no computador (Comparar).', hora: '09:00', fn: async () => {
    P.definirHora('09:00', null, 0); H.limiteHora('12:00');
    fl().appComparar = true;
    const faltam = ['fita_22ago', 'fita_03set', 'fita_ultima'].filter(f => !(fl().fitasOuvidas || []).includes(f));
    if (faltam.length) pensar('Antes, preciso ouvir todas as fitas do Michael no toca-fitas.', 4);
    await ate(() => fl().comparou);
    await ate(() => !P.pcOS.aberto);
    pensar('“Nenhuma ocorrência.” “Sem interferência.” E a demissão saiu do computador do Robert, seis horas depois da última fita.', 6.5);
    await seg(6.5);
  } });
  D5.push({ objetivo: 'O caderno do Michael tem uma página que você ainda não leu.', fn: async () => {
    H.limiteHora('14:00');
    await leuCaderno();
    pensar('“Procure no correio. Ninguém olha o correio.”', 3.5);
    H.correioTemFita = true;
    obj('Verifique a caixa de correio, perto do estacionamento.');
    await ate(() => P.inv.tem('fita_proximo'));
    obj('Ouça a fita no toca-fitas da cabine.');
    await ate(() => fl().ouviu_fita_proximo);
    await seg(1.5);
    pensar('“Não responde o canal dois.”', 3);
    await seg(4);
  } });
  D5.push({ objetivo: 'O rádio está chamando.', hora: '22:30', tempo: 'limpo', fn: async () => {
    if (P.estado.minutos < 20 * 60) { await passarTempo('sofa', 'Descansar no sofá', 'Descanse no sofá da sala até a noite.'); await pularPara('22:28', 'limpo', [-1.6, Y2, -1.6, yawPara(-1.6, -1.6, 2.6, 0.55)], 'À noite'); luzes({ cabine: true }); H.aoLuz(); }
    H.limiteHora('22:45'); P.definirHora('22:30', null, 0);
    await w(P.radio.chamar([
      ['robert', 'r_d5_01'], ['ethan', 'e_d5_01'], ['robert', 'r_d5_02'],
      ['escolha', [['“Eu ouvi as fitas, Robert.”', [['ethan', 'e_d5_02a'], ['pausa', 2], ['robert', 'r_d5_03a'], ['acao', () => { fl().confrontou = true; }]]], ['Ficar quieto: “Tudo bem. Eu fico.”', [['ethan', 'e_d5_02b'], ['robert', 'r_d5_03b']]]]],
      ['pausa', 1.2], ['robert', 'r_d5_04'], ['robert', 'r_d5_05']
    ], { nome: 'Central Norwood', abertura: 'r_d5_00', lembrete: 'r_d5_00' }));
    await seg(3);
  } });
  D5.push({ objetivo: 'Tem um motor lá embaixo.', hora: '22:40', tempo: 'limpo', fn: async () => {
    H.limiteHora('23:30');
    const ve = C.escura; ve.g.visible = true; ve.re = undefined; ve.giro = 0; ve.colocar(ESC[0], ESC[1], ESC_RY); miraFarois(ve, true); ve.farol(true, 1.5); ve.motorLigado(true);
    P.audio.tocar('freio', { pos: ve.g.position, vol: 0.6 });
    await seg(2);
    pensar('Uma caminhonete. A mesma da primeira noite. Os faróis apontados para a torre.', 5);
    obj('Não desça. Fique longe das janelas.');
    await seg(14);
    P.cel.receber('Daniel', 'Você ainda está na torre? Preciso te contar uma coisa sobre Michael.');
    P.cel.respostas.Daniel = ['Estou. O que foi?', 'Tem uma caminhonete parada aqui embaixo.'];
    H.respostaFalha = { Daniel: true }; H.aoResp = (n) => { if (n === 'Daniel') fl().respDaniel = true; };
    obj('Responda o Daniel (Q).');
    let t = 0; await ate(dt => (t += dt) > 60 || fl().respDaniel);
    H.aoResp = null;
    P.estado.semSinal = true;
    await ate(() => !P.ui.modalAberto());
    await seg(1.5);
    pensar('Não foi. Agora não tem sinal nenhum.', 3.5);
    await seg(4);
    await w(P.radio.sozinho('m_d5_01', { canal: 2, antes: 1.2, depois: 0.2 }));
    P.audio.silenciar(true, 0.05); await w(P.ui.preto(1, 0.05)); await seg(1.2); P.audio.silenciar(false, 0.05);
  } });
  D5.push({ cena: true, hora: '23:05', tempo: 'limpo', prep: () => { const ve = C.escura; ve.g.visible = true; ve.colocar(ESC[0], ESC[1], ESC_RY); miraFarois(ve, true); ve.farol(true, 1.5); }, fn: async () => {
    await cine(async c => {
      const e = A.ethan, ve = C.escura, pe = [1.5, 1.85];
      await c.preto(1, 0.05);
      todasLuzes(false); P.estado.luzes = {};
      ve.g.visible = true; ve.colocar(ESC[0], ESC[1], ESC_RY); miraFarois(ve, true); ve.farol(true, 1.15); ve.motorLigado(true);
      e.mostrar(true); e.colocar(pe[0], pe[1], Math.atan2(ESC[0] - pe[0], ESC[1] - pe[1]), Y2);
      e.olharPara(ve.g.position.clone().setY(1));
      // 1. de baixo, ao lado da caminhonete: os farois altos batendo na cabine, ele na janela
      // (do lado da porta do motorista, rente a lataria: o para-lama e o facho apontam para a janela acesa)
      await c.cam(I.noCarro(ve, 2.05, 1.45, -1.3), [1.4, Y2 + 0.6, 2.2], 0, { fov: 44 });
      await c.esperar(0.5); c.preto(0, 1.5);
      await c.cam(I.noCarro(ve, 1.72, 1.36, 0.1), [1.4, Y2 + 1.2, 2.0], 4.5, { curva: 'suave' });
      // 2. dentro: o rosto dele na luz dos farois
      const fz = V(ESC[0] - pe[0], 0, ESC[1] - pe[1]).normalize(); // para onde ele olha; a camera fica de lado, um pouco a frente
      await c.cam([pe[0] + fz.z * 0.95 + fz.x * 0.35, Y2 + 1.6, pe[1] - fz.x * 0.95 + fz.z * 0.35], [pe[0], Y2 + 1.56, pe[1]], 0, { fov: 42 });
      await c.esperar(2.5);
      // os farois apagam; o motor para
      ve.farol(false); ve.motorLigado(false); c.som('motor_desliga', { pos: ve.g.position, vol: 0.6 });
      P.torre.luar = 0.3; // (sobra so um fio de luar: da para ver que ele se vira)
      await c.esperar(3);
      // uma voz atras dele, dentro da cabine (a porta fica a oeste)
      const voz = P.voz.tocar('x_d5_01', { pos: V(-2.6, Y2 + 1.6, -2.0) });
      await c.esperar(0.9);
      e.olharPara(V(-2.6, Y2 + 1.6, -2.0));
      await w(voz.fim);
      await c.preto(1, 0.03);
      await c.esperar(2);
      e.mostrar(false); ve.g.visible = false; P.torre.luar = 0;
      // a camera se afasta da torre, no escuro
      await c.cam([6, 13, 8], [0, 9.5, 0], 0, { fov: 50 });
      c.preto(0, 2);
      await c.cam([70, 70, 95], [0, 8, 0], 14, { curva: 'entra' });
      await fimDia(c, 5);
    }, { faixas: true, podePular: true });
    P.torre.luar = 0; fl().d5 = true; P.estado.semSinal = false;
  } });

  // ================================================================ EPILOGO
  const D6 = [];
  let telas = [];
  function painel(fn) {
    const box = P.ui.el('div'); box.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity 1s;pointer-events:none';
    fn(box); P.ui.ui.camada.appendChild(box); telas.push(box);
    requestAnimationFrame(() => requestAnimationFrame(() => { box.style.opacity = 1; }));
    return { box, async fechar() { box.style.opacity = 0; await new Promise(r => setTimeout(r, 1000)); box.remove(); telas = telas.filter(x => x !== box); } };
  }
  function celularFalso(linhas, topo) {
    return box => {
      const c = P.ui.el('div', 'cel'), vis = P.ui.el('div', 'visor'), barra = P.ui.el('div', 'barra'), corpo = P.ui.el('div', 'corpo');
      barra.append(P.ui.el('span', '', 'Tll ▮▮▮'), P.ui.el('span', '', topo || '09:41'), P.ui.el('span', '', '▮▮▮▯')); vis.append(barra, corpo); c.appendChild(vis);
      linhas.forEach(([de, txt, cls]) => { const d = P.ui.el('div', 'msg ' + (cls || '')); if (de) d.appendChild(P.ui.el('small', '', de)); d.appendChild(document.createTextNode(txt)); corpo.appendChild(d); });
      box.appendChild(c);
    };
  }
  D6.push({ cena: true, hora: '17:10', tempo: 'nublado', fn: async () => {
    await cine(async c => {
      await c.preto(1, 0.01);
      await c.cartao('Epílogo', 'Três semanas depois', 'Novembro de 2009', 3.4);
      // pagamento
      let p = painel(celularFalso([['Banco Ridge · 06/11 09:41', 'Depósito recebido: COMPANHIA FLORESTAL NORWOOD — pagamento de contrato temporário.']]));
      c.som('sms', { vol: 0.7 }) || P.audio.bip(1320, 0.09, 0.08, 'square');
      await c.esperar(4.5); await p.fechar();
      // ligacao para Robert
      p = painel(celularFalso([['', 'Chamando: Robert Hayes…']], '10:02'));
      for (let i = 0; i < 2; i++) { P.audio.bip(425, 1.0, 0.05, 'sine'); await c.esperar(2.2); }
      p.box.querySelector('.corpo').appendChild(Object.assign(P.ui.el('div', 'msg falhou'), { textContent: 'O número chamado não está disponível.' }));
      for (let i = 0; i < 3; i++) { P.audio.bip(950, 0.25, 0.05, 'sine'); await c.esperar(0.35); }
      await c.esperar(2); await p.fechar();
      // o site da companhia
      p = painel(box => {
        const j = P.ui.el('div'); j.style.cssText = 'width:min(640px,90vw);background:#ece9d8;border:1px solid #888;box-shadow:0 18px 50px #000;font:13px Tahoma,Verdana,sans-serif;color:#111';
        j.innerHTML = '<div style="background:linear-gradient(#2a5ad0,#1a3a9a);color:#fff;padding:5px 8px;font-weight:bold">Norwood — Torres de vigia — Internet Explorer</div><div style="background:#fff;margin:6px;padding:14px 18px;border:1px solid #aaa"><div style="font:bold 20px Georgia,serif;color:#2a4a2a;border-bottom:2px solid #2a4a2a;padding-bottom:6px">Companhia Florestal Norwood</div><p style="margin:12px 0 6px">Situação das torres de vigia — setor norte</p><table style="width:100%;border-collapse:collapse"><tr><td style="padding:5px;border-bottom:1px solid #ddd">Torre Pine Hollow</td><td style="color:#2a7a2a">em operação</td></tr><tr><td style="padding:5px;border-bottom:1px solid #ddd">Torre Kestrel Ridge</td><td style="color:#b01818;font-weight:bold">FECHADA PARA MANUTENÇÃO</td></tr><tr><td style="padding:5px">Torre Black Creek</td><td style="color:#2a7a2a">em operação</td></tr></table><p style="font-size:11px;color:#666;margin-top:14px">Vagas abertas: observador temporário (Kestrel Ridge). Início imediato.</p></div>';
        box.appendChild(j);
      });
      await c.esperar(6); await p.fechar();
      // a carta
      p = painel(box => {
        const d = P.DOCS.carta, pap = P.ui.el('div', 'papel foto'); pap.style.maxWidth = '520px';
        const cv = document.createElement('canvas'); cv.width = 520; cv.height = 380; cv.style.width = '100%'; d.foto(cv.getContext('2d'), 520, 380); pap.appendChild(cv);
        d.texto.forEach(t => pap.appendChild(P.ui.el('p', '', t))); box.appendChild(pap);
      });
      c.som('pagina', { vol: 0.6 });
      await c.esperar(3.5);
      await c.fala('e_ep_01');
      await c.esperar(2.5); await p.fechar();
      // a torre vazia
      todasLuzes(false); P.estado.energia = true; P.torre.aplicarLuzes();
      P.moveis.binoculo.visible = true; H.fotoMesa.visible = false; P.moveis.caixaFerramentas.visible = false;
      c.hora('17:10', 'nublado', 0);
      P.pcOS.ligarDireto(); P.pcOS.desenhar3D('mesa');
      await c.cam([-2.2, Y2 + 1.7, -2.0], [0.45, Y2 + 1.0, 2.5], 0, { fov: 50 });
      c.preto(0, 2);
      c.som('vento_torre', { vol: 0.5 });
      await c.cam([0.4, Y2 + 1.3, 1.3], [0.45, Y2 + 1.05, 2.55], 9, { curva: 'suave' });
      P.pcOS.desenhar3D('contrato'); P.audio.bip(880, 0.15, 0.05, 'sine');
      await c.esperar(3.5);
      // de fora: a luz da cabine acende
      await c.cam([24, 4, 26], [0, 9, 0], 0, { fov: 46 });
      await c.esperar(2.5);
      luzes({ cabine: true }); c.som('interruptor', { vol: 0.3 });
      await c.esperar(3.5);
      await c.preto(1, 2);
      await c.cartao('', 'A Torre de Kestrel Ridge', 'Fim', 5);
    }, { faixas: true });
  } });
  DIAS[3] = D3; DIAS[4] = D4; DIAS[5] = D5; DIAS[6] = D6;

  H.fimDoJogo = async function () {
    try { localStorage.setItem('ouvinte_parte2_max', '6'); localStorage.setItem('ouvinte_parte2_fim', '1'); } catch (e) {}
    if (P.rede && P.rede.ativa) { H.parar(); P.ui.preto(0, 1.5); P.menu.creditos(() => P.rede.sair('A história terminou. Obrigado por jogar junto!')); return; } // em grupo: creditos e volta ao menu
    P.jogo.apagar();
    H.parar();
    P.ui.preto(0, 1.5);
    P.menu.abrir();
    P.menu.creditos(P.menu.abrir);
  };
  const pararOrig = H.parar;
  H.parar = function (x) { telas.forEach(b => b.remove()); telas = []; H.podeTabua = H.podeJuncao = H.correioTemFita = H.podeDormir = false; H.radioProprio = null; H.aoResp = null; H.respostaFalha = null; H.aoRegistro = null; H.sugestao = null; pararOrig(x); };
})(J.p2);
