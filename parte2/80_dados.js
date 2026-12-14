// parte2/dados.js — o texto da Parte 2: falas (com voz), documentos, itens da mochila, fitas de Michael,
// e-mails e registros do computador de 2009, e os pares da comparacao do dia 5.
// Datas: dia 1 = segunda, 12/10/2009 ... dia 5 = sexta, 16/10/2009.
(function (P) {
  // ================================================================ falas
  // id: [quem aparece na legenda, texto]. Prefixo do id = quem fala (e_ Ethan, r_ Robert, d_ Daniel, t_ Thomas,
  // c_ Clara, a irma, m_ Michael, x_ voz desconhecida). O gerador de vozes usa o prefixo para escolher a voz.
  const F = {
    // ---------- dia 1: estrada ----------
    c_d1_01: ['Clara', 'E aí, já chegou?'],
    e_d1_01: ['Ethan', 'Quase. Essa estrada não acaba nunca. Faz uma hora que eu não vejo outro carro.'],
    c_d1_02: ['Clara', 'A mãe perguntou de novo por que você aceitou isso.'],
    e_d1_02: ['Ethan', 'Porque paga bem, Clara. E porque eu não tinha outra coisa.'],
    c_d1_03: ['Clara', 'Cinco dias sozinho numa torre no meio do mato. Me manda mensagem quando chegar, tá?'],
    e_d1_03: ['Ethan', 'Mando. Se tiver sinal lá em cima.'],
    c_d1_04: ['Clara', 'Ethan? Você tá me ouvindo? A ligação tá…'],
    e_d1_04: ['Ethan', 'Clara? … Ótimo.'],
    e_d1_05: ['Ethan', 'Então é aqui.'],
    // ---------- dia 1: radio das 10h30 ----------
    r_d1_00: ['Rádio', 'Torre Kestrel, aqui é a central. Responda.'],
    r_d1_01: ['Robert', 'Torre Kestrel, aqui é a central. Ethan Miller, está na escuta?'],
    e_d1_06: ['Ethan', 'Na escuta. Aqui é o Ethan. Cheguei faz pouco.'],
    r_d1_02: ['Robert', 'Ótimo. Robert Hayes, seu supervisor. Bem-vindo a Kestrel Ridge. Vou ser breve.'],
    r_d1_03: ['Robert', 'Seu trabalho é simples: observar. Fumaça, fogo, gente onde não deveria ter gente. Tudo o que vir, você registra no computador, com hora e direção.'],
    r_d1_04: ['Robert', 'Às dez e meia e às quatro da tarde você me dá notícias pelo rádio. Canal quatro. O resto do tempo, a torre é sua.'],
    e_d1_07a: ['Ethan', 'Quem ficava aqui antes de mim?'],
    r_d1_05a: ['Robert', 'Um rapaz. Ficou uns meses e foi embora. Acontece. Esse trabalho não é para todo mundo.'],
    e_d1_07b: ['Ethan', 'E o computador? Ele pede uma senha.'],
    r_d1_06: ['Robert', 'A senha é kestrel zero nove. Tudo minúsculo. Não anote em lugar nenhum.'],
    r_d1_07: ['Robert', 'Mais uma coisa. Tem um binóculo na mesa da cabine. Use. É para isso que a gente te paga. Central desligando.'],
    // ---------- dia 1: depois do registro ----------
    r_d1_08: ['Robert', 'Kestrel, central. Recebi seu registro.'],
    r_d1_09: ['Robert', 'Deve ser caçador. Eles sobem a estrada velha nessa época. Não precisa sair da torre por causa disso.'],
    e_d1_08: ['Ethan', 'Ele não tinha arma. Só ficou parado olhando pra cá.'],
    r_d1_10: ['Robert', 'Então era um caçador sem sorte. Central desligando.'],
    e_chama_central: ['Ethan', 'Central, aqui é a torre Kestrel. Alguém na escuta?'],
    // ---------- dia 2 ----------
    d_d2_01: ['Daniel', 'Você é o novo da torre?'],
    e_d2_01: ['Ethan', 'Sou. Ethan. E você?'],
    d_d2_02: ['Daniel', 'Daniel. Moro lá embaixo, depois da ponte. Passei para ver se tinha alguém aqui mesmo.'],
    e_d2_02a: ['Ethan', 'Você conhecia o cara que trabalhava aqui antes? Michael?'],
    d_d2_03a: ['Daniel', 'Michael. Conhecia. A gente tomava cerveja na venda do Hal às sextas. Bom sujeito. No fim, só falava dessa torre.'],
    e_d2_02b: ['Ethan', 'Foi a empresa que te mandou aqui?'],
    d_d2_03b: ['Daniel', 'A empresa? Não. A empresa não manda ninguém aqui em cima faz tempo. Só manda gente para ficar.'],
    e_d2_03: ['Ethan', 'Me disseram que ele pediu demissão.'],
    d_d2_04: ['Daniel', 'Disseram, é?'],
    d_d2_05: ['Daniel', 'Bom. Não vou te atrapalhar.'],
    d_d2_06: ['Daniel', 'Espero que sua estadia seja melhor que a dele.'],
    r_d2_00: ['Rádio', 'Kestrel, central. Responda.'],
    r_d2_01: ['Robert', 'Kestrel, central. O sistema me avisou que você tentou abrir um arquivo restrito hoje cedo.'],
    e_d2_04: ['Ethan', 'Apareceu um arquivo de uma transmissão às sete e cinco. Eu estava acordado. Não ouvi nada.'],
    r_d2_02: ['Robert', 'Interferência. Acontece com o tempo frio. O sistema grava qualquer ruído no canal.'],
    e_d2_05a: ['Ethan', 'Um homem passou aqui hoje. Daniel. Disse que conhecia o Michael.'],
    r_d2_03a: ['Robert', 'Daniel não trabalha para a Norwood. Você não precisa receber ninguém na torre.'],
    e_d2_05b: ['Ethan', 'O que aconteceu com o Michael, afinal?'],
    r_d2_03b: ['Robert', 'Ele pediu as contas. Está no sistema.'],
    r_d2_04: ['Robert', 'Ethan, seu trabalho é observar a floresta. Não precisa investigar os problemas administrativos da empresa.'],
    r_d2_05: ['Robert', 'Central desligando.'],
    x_d2_01: ['Rádio', 'Você ainda está aí?'],
    e_d2_06: ['Ethan', 'Quem está falando? Aqui é a torre Kestrel. Quem é?'],
    // ---------- dia 3 ----------
    d_d3_01: ['Daniel', 'Ethan? É o Daniel. Desculpa ligar. Peguei seu número no quadro da venda.'],
    e_d3_01: ['Ethan', 'Tudo bem. Aconteceu alguma coisa?'],
    d_d3_02: ['Daniel', 'O Michael me ligou na semana em que sumiu. Disse que tinha guardado umas coisas na torre. Num lugar onde a empresa não ia olhar.'],
    e_d3_02a: ['Ethan', 'Que tipo de coisas?'],
    d_d3_03a: ['Daniel', 'Ele não disse. Gravações, eu acho. Ele gravava tudo naquele rádio.'],
    e_d3_02b: ['Ethan', 'Por que você está me contando isso?'],
    d_d3_03b: ['Daniel', 'Porque ninguém mais vai contar.'],
    d_d3_04: ['Daniel', 'Se você encontrar alguma coisa que não pertence à torre, não entregue imediatamente para Robert.'],
    e_d3_03: ['Ethan', 'Daniel, o que aconteceu com ele?'],
    d_d3_05: ['Daniel', 'Não por telefone. Toma cuidado aí em cima.'],
    // ---------- dia 4 ----------
    t_d4_01: ['Thomas', 'Bom dia. Thomas, da manutenção. O Robert disse que o rádio anda fazendo barulho sozinho.'],
    e_d4_01: ['Ethan', 'À noite, principalmente. Ele liga sozinho.'],
    t_d4_02: ['Thomas', 'Sozinho, é? Esse aparelho é velho, mas não é assombrado.'],
    t_d4_03: ['Thomas', 'Escuta. O Michael deixou alguma fita por aqui? Uma fita com etiqueta de setembro?'],
    e_d4_02a: ['Ethan', 'Não. Não encontrei nada.'],
    t_d4_04a: ['Thomas', 'Melhor assim. Melhor assim.'],
    e_d4_02b: ['Ethan', 'Achei uma caixa com fitas no armário.'],
    t_d4_04b: ['Thomas', 'Não me mostra. Eu não quero saber o que tem nelas.'],
    t_d4_05: ['Thomas', 'A empresa proibiu mexer nas coisas do Michael. Documentos, caderno, tudo. Ordem do escritório.'],
    e_d4_03a: ['Ethan', 'Por quê?'],
    t_d4_06a: ['Thomas', 'Não me disseram. Nunca dizem.'],
    e_d4_03b: ['Ethan', 'Isso já aconteceu antes?'],
    t_d4_06b: ['Thomas', 'Coisa estranha aqui em cima? Sempre teve.'],
    t_d4_07: ['Thomas', 'Uns anos atrás fecharam a torre por causa de visitantes não autorizados. Gente subindo a estrada de madrugada. Depois abriram de novo, sem explicação nenhuma.'],
    t_d4_08: ['Thomas', 'E o rádio. O problema não está aqui dentro. Tinha um segundo sistema de comunicação, o auxiliar dois. Desligaram porque dava interferência no canal da central.'],
    t_d4_09: ['Thomas', 'As peças ainda estão lá fora, na passarela. A caixa de junção. Ninguém nunca tirou.'],
    e_d4_04: ['Ethan', 'Dá para olhar?'],
    t_d4_10: ['Thomas', 'Pode olhar, se quiser. Eu preciso descer antes da chuva. Deixo a caixa de ferramentas aqui e pego na semana que vem.'],
    t_d4_11: ['Thomas', 'E Ethan. Não liga esse rádio de madrugada. Só isso.'],
    m_d4_01: ['Rádio', 'Se você encontrou as gravações, precisa entender que não foi um acidente.'],
    m_d4_02: ['Rádio', 'Não confie em quem diz que eu fui embora.'],
    e_d4_05: ['Ethan', 'Michael?'],
    r_d4_00: ['Rádio', 'Kestrel, central.'],
    r_d4_01: ['Robert', 'Kestrel, central. Desconsidere qualquer transmissão não autorizada. Estamos verificando possíveis problemas técnicos.'],
    e_d4_06: ['Ethan', 'Como você sabe que teve uma transmissão? Eu não registrei nada.'],
    r_d4_02: ['Robert', 'Boa noite, Ethan.'],
    // ---------- dia 5 ----------
    r_d5_00: ['Rádio', 'Kestrel. Responda.'],
    r_d5_01: ['Robert', 'Kestrel. Ethan. Você não respondeu o dia todo.'],
    e_d5_01: ['Ethan', 'Eu chamei a central três vezes. Ninguém atendeu.'],
    r_d5_02: ['Robert', 'Problemas na linha. A estrada está fechada, você sabe. Fique na torre.'],
    e_d5_02a: ['Ethan', 'Eu ouvi as fitas, Robert. Eu sei que ele não pediu demissão.'],
    r_d5_03a: ['Robert', 'Você está cansado. Cinco dias sozinho fazem isso com as pessoas.'],
    e_d5_02b: ['Ethan', 'Tudo bem. Eu fico.'],
    r_d5_03b: ['Robert', 'Bom.'],
    r_d5_04: ['Robert', 'Algumas coisas são melhores quando permanecem no passado.'],
    r_d5_05: ['Robert', 'Boa noite, Ethan.'],
    m_d5_01: ['Rádio', 'Finalmente alguém encontrou as gravações.'],
    x_d5_01: ['Voz', 'Você não deveria ter encontrado aquilo.'],
    // ---------- epilogo ----------
    e_ep_01: ['Ethan', 'Você não foi o primeiro.']
  };
  Object.assign(P.FALAS, F);

  // ================================================================ fitas (Michael)
  // trechos: [segundo aproximado, quem, texto]. Os tempos certos vem do gerador de vozes (P.p2info.fitas).
  P.FITAS = {
    fita_22ago: { nome: 'Fita “22/08”', etiqueta: 'Etiqueta à mão: “22/08 — estrada”.', trechos: [
      [1.0, 'Michael', 'Vinte e dois de agosto. Duas e quinze da manhã. Aqui é Michael Turner, torre Kestrel Ridge.'],
      [7.0, 'Michael', 'Três caminhonetes subindo a estrada velha. Sem farol. Nenhuma.'],
      [12.0, 'Michael', 'Pararam perto da antena antiga, a uns dois quilômetros. Ficaram lá até quase quatro horas.'],
      [18.5, 'Michael', 'Eu registrei no sistema. Com hora e direção. Do jeito que eles mandam.']
    ] },
    fita_03set: { nome: 'Fita “03/09”', etiqueta: 'Etiqueta à mão: “03/09 — canal 2”.', trechos: [
      [1.0, 'Michael', 'Três de setembro. Teste de rádio com a central, dez e meia. Robert do outro lado.'],
      [7.0, 'Michael', 'No meio do teste entrou outra voz. No canal dois. O canal que está desligado desde o ano passado.'],
      [14.0, 'Michael', 'Ela disse o meu nome. Duas vezes.'],
      [18.0, 'Michael', 'O Robert disse que não ouviu nada. Mas ele parou de falar no mesmo segundo.']
    ] },
    fita_ultima: { nome: 'Fita “Última comunicação — Michael”', etiqueta: 'Etiqueta à mão: “Última comunicação — Michael”. A letra está tremida.', trechos: [
      [1.0, 'Michael', 'Dezesseis de setembro. Três e dez da manhã. Aqui é Michael Turner, torre Kestrel Ridge.'],
      [7.0, 'Michael', 'Eles voltaram. A caminhonete escura, sem farol, parada lá embaixo, virada para a torre.'],
      [13.0, 'Michael', 'Alguém respondeu de novo no canal dois. Eu liguei para o Robert. Ele mandou eu não registrar nada.'],
      [20.0, 'Michael', 'Amanhã cedo eu desço. Vou levar as fitas para a polícia, em Ashford.'],
      [25.0, 'Michael', 'Se eu não descer, alguém vai dizer que eu fui embora.']
    ] },
    fita_proximo: { nome: 'Fita “Para o próximo funcionário”', etiqueta: 'Etiqueta à mão: “Para o próximo funcionário”.', trechos: [
      [1.0, 'Michael', 'Se você está ouvindo isso, provavelmente está passando pelas mesmas coisas que eu passei.'],
      [7.0, 'Michael', 'Não sei quem está fazendo isso. Só sei que alguém quer que essa torre continue funcionando como se nada tivesse acontecido.'],
      [15.0, 'Michael', 'Não conta para o Robert que achou as fitas. E não responde o canal dois.'],
      [20.0, 'Michael', 'Boa sorte. De verdade.']
    ] }
  };

  // ================================================================ itens da mochila
  Object.assign(P.ITENS, {
    lanterna: { nome: 'Lanterna', icone: '▮', desc: 'Lanterna de metal com pilhas quase novas. Estava no bolso do casaco da companhia.', uso: 'Iluminar lugares escuros. Tecla F liga e desliga.', acao: 'Ligar / desligar', usar: () => P.jog.alternarLanterna() },
    binoculo: { nome: 'Binóculo', icone: '◎', desc: 'Binóculo 10x50 da companhia. Na alça, alguém riscou um nome: M. TURNER.', uso: 'Ver longe. Segure B ou o botão direito do mouse.' },
    caderno: { nome: 'Caderno de Michael', icone: '▤', desc: 'Caderno de capa azul, achado na gaveta da mesa da cabine. Algumas páginas estão coladas pela umidade.', uso: 'Ler as anotações do funcionário anterior.', acao: 'Ler', usar: () => P.ui.documento('caderno') },
    foto: { nome: 'Foto de Michael', icone: '▣', desc: 'Um homem de boné na frente da torre. Atrás: “M.T. — março”.', uso: 'Saber quem trabalhava aqui antes.', acao: 'Ver', usar: () => P.ui.documento('foto_michael') },
    fotos: { nome: 'Fotos do envelope', icone: '▣', desc: 'Três fotos deixadas na porta, num envelope sem remetente.', uso: 'Michael e Robert juntos, na torre.', acao: 'Ver', usar: () => P.ui.documento('envelope_fotos') },
    fita_ultima: { nome: 'Fita: Última comunicação', icone: '▭', desc: 'Fita cassete da caixa “M.T.”. A etiqueta está escrita com letra tremida.', uso: 'Ouvir no toca-fitas da cabine.' },
    fita_22ago: { nome: 'Fita: 22/08', icone: '▭', desc: 'Fita cassete da caixa “M.T.”: “22/08 — estrada”.', uso: 'Ouvir no toca-fitas da cabine.' },
    fita_03set: { nome: 'Fita: 03/09', icone: '▭', desc: 'Fita cassete da caixa “M.T.”: “03/09 — canal 2”.', uso: 'Ouvir no toca-fitas da cabine.' },
    fita_proximo: { nome: 'Fita: Para o próximo funcionário', icone: '▭', desc: 'Estava enrolada num saco plástico, no fundo da caixa de correio.', uso: 'Ouvir no toca-fitas da cabine.' },
    chave_fenda: { nome: 'Chave de fenda', icone: '⟋', desc: 'Da caixa de ferramentas do Thomas. Cabo vermelho, ponta gasta.', uso: 'Abrir tampas parafusadas.' }
  });

  // ================================================================ documentos
  const caderno = {
    titulo: 'Caderno — M. Turner', estilo: 'caderno',
    get texto() {
      const d = P.estado.dia, t = [
        '12/03 — Primeira semana. A vista compensa tudo. Robert passa as instruções pelo rádio e não fala mais nada.',
        '02/05 — Aprendi os barulhos da torre. A madeira estala quando esfria. O gerador tosse às 6h.',
        'Não deixe a luz externa acesa durante a madrugada. Ela atrai visitantes.'
      ];
      if (d >= 2) t.push('(duas páginas coladas, que se soltam com cuidado)', '19/08 — Alguém subiu a estrada velha de novo. Sem farol. Registrei. Ninguém respondeu.', 'Se ouvir alguém chamando pelo seu nome durante a noite, não responda imediatamente.');
      if (d >= 3) t.push('04/09 — Comecei a gravar tudo. Fitas novas, guardadas onde ninguém olha. A tábua do armário da cabine solta fácil.');
      if (d >= 5) t.push('(última página, escrita a lápis, quase apagada)', 'Se eles mentirem nos relatórios, procure no correio. Ninguém olha o correio.');
      return t;
    },
    rodape: 'Páginas novas se soltam quando o papel seca.'
  };
  P.DOCS = Object.assign(P.DOCS || {}, {
    caderno,
    jornal: { titulo: 'Gazeta de Ashford — sábado, 10 de outubro de 2009', texto: [
      'FRENTE FRIA DEVE TRAZER TEMPESTADE À SERRA NA QUINTA-FEIRA. Defesa Civil pede que moradores evitem a Estrada 47 durante a chuva.',
      'NORWOOD REABRE TORRES DE VIGIA APÓS CORTE DE VERBAS. A companhia florestal diz que as torres “nunca deixaram de ser monitoradas”.',
      'Classificados: vende-se caminhonete 1994, motor revisado. Tratar com Hal, na venda da ponte.'
    ] },
    livro_ocorrencias: { titulo: 'Livro de ocorrências — torre Kestrel Ridge', estilo: 'caderno', texto: [
      '14/09 — 06h00 — céu limpo, vento fraco. Nada a registrar. M.T.',
      '14/09 — 23h40 — luz na estrada velha, sentido norte. Registrado no sistema. M.T.',
      '15/09 — 06h00 — neblina. Nada a registrar. M.T.',
      '15/09 — 22h15 — (rasurado)',
      'As páginas seguintes foram arrancadas. Sobrou só a beirada do papel.'
    ] },
    fichario: { titulo: 'Fichário — Procedimentos do operador', texto: [
      '1. Toda observação (fumaça, fogo, pessoas, veículos, luzes) deve ser registrada no computador com hora, tipo e direção.',
      '2. Contato com a central pelo rádio, canal 4, às 10h30 e às 16h00.',
      '3. Não é permitido receber visitantes na torre.',
      '4. O Sistema Auxiliar 2 (canal 2) está DESATIVADO desde 11/2008 por interferência. Qualquer sinal nesse canal deve ser ignorado.',
      '5. Pertences e documentos de outros funcionários são de responsabilidade do supervisor.'
    ], rodape: 'Companhia Florestal Norwood · revisão 04/2009' },
    pasta_arquivo: { titulo: 'Arquivo de aço — pasta “Pessoal”', texto: [
      'Ficha de admissão: Michael Turner, 29 anos. Início: 12/01/2009. Função: observador de incêndio.',
      'Formulário de pertences: “aguardando retirada”. Ninguém assinou.',
      'Um recibo de compra: 10 fitas cassete virgens, loja da ponte, 02/09/2009.'
    ] },
    foto_michael: { titulo: '', estilo: 'foto', foto: (g, w, h) => desenharFoto(g, w, h, 'michael'), texto: ['Atrás da foto, a lápis: “M.T. — março. Primeira semana.”'] },
    envelope_fotos: { titulo: 'Envelope sem remetente', estilo: 'foto', foto: (g, w, h) => desenharFoto(g, w, h, 'dupla'), texto: [
      'Três fotos. Em todas, Michael e Robert Hayes juntos na varanda da torre. Na última, Robert segura uma caixa de fitas.',
      'Atrás, com caneta azul: “Michael Turner e Robert Hayes — 15/09/2009”.',
      'Um dia antes do pedido de demissão.'
    ] },
    carta: { titulo: 'Carta sem remetente', estilo: 'foto', foto: (g, w, h) => desenharFoto(g, w, h, 'torre'), texto: [
      'Uma foto da torre, de noite. Tem alguém na passarela, olhando para baixo.',
      'Atrás, à máquina: “Você não foi o primeiro a encontrar as gravações.”'
    ] }
  });
  // fotos desenhadas no canvas (granuladas, cor de revelacao de farmacia)
  function desenharFoto(g, w, h, tipo) {
    const ceu = g.createLinearGradient(0, 0, 0, h); ceu.addColorStop(0, tipo === 'torre' ? '#0a0e14' : '#9ab0c0'); ceu.addColorStop(1, tipo === 'torre' ? '#1a1e22' : '#d8d0b8'); g.fillStyle = ceu; g.fillRect(0, 0, w, h);
    // pinheiros
    g.fillStyle = tipo === 'torre' ? '#06080a' : '#24321e';
    for (let i = 0; i < 26; i++) { const x = i * w / 25 + Math.sin(i * 7) * 8, a = 90 + (i * 37 % 60); g.beginPath(); g.moveTo(x, h * 0.75 - a); g.lineTo(x - 18, h * 0.75); g.lineTo(x + 18, h * 0.75); g.fill(); }
    g.fillRect(0, h * 0.75, w, h * 0.25);
    // torre
    g.fillStyle = tipo === 'torre' ? '#101418' : '#5a4632';
    g.fillRect(w * 0.62, h * 0.12, w * 0.2, h * 0.16); g.fillRect(w * 0.6, h * 0.28, w * 0.24, h * 0.03);
    g.strokeStyle = g.fillStyle; g.lineWidth = 4; [[0.64, 0.58], [0.8, 0.84]].forEach(([a, b]) => { g.beginPath(); g.moveTo(w * a, h * 0.3); g.lineTo(w * b, h * 0.8); g.stroke(); });
    if (tipo === 'torre') {
      g.fillStyle = '#e8c878'; g.fillRect(w * 0.65, h * 0.15, w * 0.14, h * 0.07);
      g.fillStyle = '#000'; g.fillRect(w * 0.705, h * 0.2, w * 0.022, h * 0.085); g.beginPath(); g.arc(w * 0.716, h * 0.195, 6, 0, 7); g.fill();
    } else {
      const pessoa = (x, alt, cor, bone) => {
        g.fillStyle = cor; g.fillRect(x - 22, h * 0.98 - alt, 44, alt * 0.55); g.fillStyle = '#2a2a30'; g.fillRect(x - 18, h * 0.98 - alt * 0.45, 36, alt * 0.45);
        g.fillStyle = '#d8b090'; g.beginPath(); g.arc(x, h * 0.98 - alt - 14, 17, 0, 7); g.fill();
        if (bone) { g.fillStyle = bone; g.fillRect(x - 19, h * 0.98 - alt - 34, 38, 12); g.fillRect(x - 4, h * 0.98 - alt - 26, 28, 5); }
      };
      if (tipo === 'michael') pessoa(w * 0.36, h * 0.5, '#3a5a3a', '#7a2a1a');
      else { pessoa(w * 0.3, h * 0.5, '#3a5a3a', '#7a2a1a'); pessoa(w * 0.48, h * 0.56, '#4a4a5a', null); g.fillStyle = '#8a6a44'; g.fillRect(w * 0.44, h * 0.62, 50, 30); }
    }
    // grao, vinheta e data laranja no canto
    const img = g.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 28; d[i] += n + 8; d[i + 1] += n + 2; d[i + 2] += n - 6; }
    g.putImageData(img, 0, 0);
    const v = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ff9a3a'; g.font = 'bold 20px monospace'; g.fillText(tipo === 'michael' ? "'09 3 14" : tipo === 'dupla' ? "'09 9 15" : "'09 11 02", w - 140, h - 18);
  }
  P.desenharFoto = desenharFoto;

  // ================================================================ computador: e-mails por dia
  // cond(e): aparece quando; e = P.estado
  P.EMAILS = [
    { id: 'boasvindas', de: 'RH Norwood <rh@norwood-florestal.com>', assunto: 'Bem-vindo à Torre Kestrel Ridge', data: '09/10/2009 16:02', cond: () => true, texto: [
      'Ethan,', 'Seja bem-vindo à Companhia Florestal Norwood. Seu contrato temporário vai de 12 a 16 de outubro de 2009, na torre de vigia de Kestrel Ridge.',
      'O pagamento será depositado ao fim do período, depois da entrega dos registros.', 'O supervisor regional, Robert Hayes, fará contato pelo rádio.', 'Atenciosamente, Recursos Humanos.'] },
    { id: 'procedimentos', de: 'Robert Hayes <r.hayes@norwood-florestal.com>', assunto: 'Procedimentos — leia', data: '11/10/2009 21:40', cond: () => true, texto: [
      'Registre tudo o que vir. Rádio às 10h30 e às 16h00.', 'Não receba visitas. Não saia da propriedade.',
      'O Sistema Auxiliar 2 está desativado. Qualquer ruído nele é interferência. Não responda.', 'R.H.'] },
    { id: 'pertences', de: 'RH Norwood <rh@norwood-florestal.com>', assunto: 'Pertences do funcionário anterior', data: '13/10/2009 06:58', cond: e => e.dia >= 2, texto: [
      'Prezado operador,', 'Caso encontre objetos pessoais, fitas ou documentos deixados pelo ex-funcionário M. Turner, não os leia nem os descarte.',
      'Guarde tudo e entregue diretamente ao supervisor Robert Hayes.', 'Recursos Humanos.'] },
    { id: 'demissao', de: 'Sistema <nao-responda@norwood-florestal.com>', assunto: 'Cópia arquivada: pedido de desligamento — M. Turner', data: '16/09/2009 09:12', cond: e => e.dia >= 3, texto: [
      '“Eu, Michael Turner, peço meu desligamento voluntário da Companhia Florestal Norwood a partir de hoje. Não preciso de aviso prévio. Michael.”',
      '—', 'Enviado de: estação CENTRAL-03 (usuário: r.hayes)'] },
    { id: 'thomas', de: 'Robert Hayes <r.hayes@norwood-florestal.com>', assunto: 'Manutenção', data: '15/10/2009 06:31', cond: e => e.dia >= 4, texto: [
      'Thomas Reed, da manutenção, vai até a torre hoje às 10h para olhar o rádio.', 'Não mexa no equipamento.', 'R.H.'] },
    { id: 'estrada', de: 'Defesa Civil <aviso@defesacivil-ashford.gov>', assunto: 'AVISO: Estrada 47 interditada', data: '16/10/2009 05:50', cond: e => e.dia >= 5, texto: [
      'Queda de árvores na Estrada 47, entre a ponte e o km 12, depois da tempestade.', 'Sem previsão de liberação. Evite deslocamentos.'] }
  ];

  // ================================================================ computador: dados fixos
  const oc = (d, h, t, dir, desc, op) => [d, h, t, dir, desc, op];
  P.PCBASE = {
    ocorrencias: [
      oc('16/09/2009', '—', 'Sistema', '—', 'Operador desligado. Torre sem operador.', 'sistema'),
      oc('17/09/2009', '06:00', 'Clima', '—', 'Leitura automática.', 'sistema'),
      oc('24/09/2009', '06:00', 'Clima', '—', 'Leitura automática.', 'sistema'),
      oc('01/10/2009', '06:00', 'Clima', '—', 'Leitura automática.', 'sistema'),
      oc('11/10/2009', '18:20', 'Outro', '—', 'Torre preparada para novo operador.', 'r.hayes')
    ],
    clima: [['09/10', '06:00', '9 °C', '72%', 'O 8 km/h', 'Céu limpo'], ['10/10', '06:00', '8 °C', '80%', 'NO 12 km/h', 'Nuvens altas'], ['11/10', '06:00', '7 °C', '77%', 'O 6 km/h', 'Céu limpo']],
    relatorios: [
      { id: 'rel_2208', titulo: 'Semana de 17 a 23/08 — M. Turner', texto: ['Nenhuma ocorrência na semana.', 'Visibilidade boa. Sem focos de fumaça.', '(Assinado: M. Turner. Aprovado: R. Hayes)'] },
      { id: 'rel_0309', titulo: 'Teste de rádio 03/09 — R. Hayes', texto: ['Teste de comunicação com a torre Kestrel concluído sem interferência no canal 4.', 'O Sistema Auxiliar 2 permanece desativado.'] },
      { id: 'rel_1009', titulo: 'Semana de 07 a 13/09 — M. Turner  [INCOMPLETO]', texto: ['Na madrugada de 10/09 observei', '[relatório incompleto — enviado sem conclusão]'] },
      { id: 'rel_1609', titulo: 'Desligamento — M. Turner', texto: ['Pedido de demissão recebido por e-mail em 16/09/2009, às 09h12.', 'Pertences: aguardando retirada.', 'Relatórios pendentes: 1 incompleto.'] }
    ],
    funcionarios: [
      { id: 'ethan', nome: 'Ethan Miller', campos: [['Função', 'Observador temporário'], ['Contrato', '12/10/2009 a 16/10/2009'], ['Torre', 'Kestrel Ridge'], ['Situação', 'Ativo']] },
      { id: 'michael', nome: 'Michael Turner', campos: [['Função', 'Observador de incêndio'], ['Admissão', '12/01/2009'], ['Desligamento', '16/09/2009'], ['Tempo de serviço', '8 meses'], ['Motivo', 'Pediu demissão voluntariamente'], ['Relatórios', '3 incompletos'], ['Pertences', 'Não retirados']], obs: 'Observação do supervisor: “Não reativar acesso.”' },
      { id: 'robert', nome: 'Robert Hayes', campos: [['Função', 'Supervisor regional'], ['Admissão', '03/1996'], ['Estação', 'CENTRAL-03']] },
      { id: 'thomas', nome: 'Thomas Reed', campos: [['Função', 'Manutenção'], ['Admissão', '08/2001'], ['Área', 'Torres do setor norte']] }
    ]
  };
  // documentos do computador (mudam com os dias)
  P.DOCSPC = [
    { id: 'manual', nome: 'manual_operador.doc', cond: () => true, texto: ['Manual do operador — torres de vigia.', 'Em caso de fumaça: registre, avise a central, não saia da torre.', 'Em caso de pane elétrica: o gerador fica no galpão ao lado do estacionamento. Alavanca vermelha.'] },
    { id: 'contrato', nome: 'contrato_e_miller.doc', cond: () => true, texto: ['Contrato temporário: Ethan Miller.', 'Período: 12 a 16/10/2009.', 'Cláusula 7: o operador não divulgará informações internas da companhia.'] },
    { id: 'com_0705', nome: 'COM_13-10_0705_nao_identificada.wav', cond: e => e.dia >= 2, trava: 'Gravação automática do canal 2, 13/10/2009 07:05. Acesso restrito à central.' },
    { id: 'log_radio_13', nome: 'log_radio_13-10.txt', cond: e => e.dia >= 2 && e.flags.vozRadio2, texto: ['13/10/2009', '10:31 — TX/RX canal 4 — central — 3 min', '15:40 — TX/RX canal 4 — central — 6 min', '20:58 — Nenhuma transmissão oficial registrada.', '20:58 — canal 2: atividade detectada (sistema desativado).'] },
    { id: 'log_radio_15', nome: 'log_radio_15-10.txt', cond: e => e.dia >= 4 && e.flags.vozMichael, texto: ['15/10/2009', '10:10 — manutenção (T. Reed)', '21:00 — canal 2: atividade detectada (sistema desativado).', '21:02 — canal 4: central.'] }
  ];

  // ================================================================ comparacao (dia 5)
  P.COMPARAR = {
    oficial: [
      { id: 'o1', data: '17–23/08', txt: 'Relatório semanal: “Nenhuma ocorrência na semana.”' },
      { id: 'o4', data: '10/09', txt: 'Leitura de clima: chuva fraca, vento oeste.' },
      { id: 'o2', data: '03/09', txt: 'Teste de rádio: “concluído sem interferência”.' },
      { id: 'o3', data: '16/09 09h12', txt: 'Michael “pediu demissão” por e-mail, enviado da estação de Robert.' }
    ],
    fitas: [
      { id: 'f1', fita: 'fita_22ago', data: '22/08 02h15', txt: '“Três caminhonetes subindo a estrada velha. Sem farol.”' },
      { id: 'f4', fita: 'fita_22ago', data: '22/08', txt: '“Eu registrei no sistema. Com hora e direção.”' },
      { id: 'f2', fita: 'fita_03set', data: '03/09 10h30', txt: '“Outra voz entrou no canal dois. Disse o meu nome.”' },
      { id: 'f3', fita: 'fita_ultima', data: '16/09 03h10', txt: '“Amanhã cedo eu desço. Vou levar as fitas para a polícia.”' }
    ],
    pares: [['o1', 'f1'], ['o2', 'f2'], ['o3', 'f3']]
  };
})(J.p2);
