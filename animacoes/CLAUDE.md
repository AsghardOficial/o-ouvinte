# Animações — esta parte é só para vídeo

Quem cuida do jogo pediu: **a conversa e esta pasta são apenas para animação**. Pedido de vídeo ou história nova se resolve
aqui. Não mexa no `index.html`, na versão do jogo nem em `assets/`, e não use a regra de "publicar no `main`" do jogo.

## O estilo combinado ("2D meio 3D", versão 2)

- Vídeo em pé, 1080x1920, 30 quadros por segundo, cerca de 2 min 40 s. Cenário e objetos em 3D; **personagens em 2D**, como recortes.
- **Personagens compridos**: altura de umas 5 cabeças, pernas e braços longos. Contorno de tinta escura em tudo, cor forte, sombra arroxeada,
  sol quente recortado no cenário. A cor do poder tinge a cena inteira.
- **Efeitos no máximo** (pedido dele: "1000000x melhor"): aura no corpo, chão que racha com lajes e poeira, brasas, cristais, buraco negro,
  **quadro de impacto** (1 a 3 quadros em 3 cores no golpe), clarão, tremida e destroços. Todo golpe tem preparação e pausa curta.
- **Câmera de anime**: chicote com borrão, giros, closes de **olho** e de **mão fechando**, soco que enche a tela, próxima cena abrindo por um
  buraco torto. Um plano novo a cada 1 a 3 segundos; câmera nunca parada.
- Narrador fala com "tu", em frases curtas, com a **voz do ElevenLabs** (pedido dele). História de escola de poderes: apresenta o herói e o
  elemento, mostra o poder num dia comum (acordar, corredor, aula, almoço) e nasce a rixa.
- **Cada episódio é diferente do outro** (pedido dele, muito importante): as batalhas no Coliseu são só da Parte 1. Cada parte nova precisa de outro
  meio e outro fim, tirados do próprio poder (na Parte 2, o apagão no hospital). Não repetir vilões, lugar do final nem jeito de ganhar.
- O final se ganha com uma ideia, não com mais força. Sempre tem uma piada recorrente (aqui: pudim e travesseiro), um fato
  de ciência de verdade em cada cena, e a pergunta final "Qual elemento tu queria ter?" com um gancho.
- Legenda grande, em maiúsculas, um pedaço por vez, com a palavra importante em amarelo; altura entre .12 e .75 da tela (abaixo disso o
  nome e a descrição do TikTok cobrem) e nunca em cima de rosto ou número. Números na tela (kg, km/h, g) e faixa do elemento.
- Nomes, roteiro, desenhos e som são **nossos**. Vídeo de referência serve para ritmo e linguagem; não copiar texto, personagem, áudio nem @,
  e não clonar a voz de ninguém: usar voz pronta da biblioteca do ElevenLabs.

## Como criar uma história nova

1. `historias/NN-nome/roteiro.json`: as falas (`/` separa os pedaços da legenda, `*palavra*` fica amarela, o número é a pausa depois;
   `/.4 fogo` pede .4 s de silêncio antes de "fogo", para o golpe cair ali e a palavra sair limpa).
2. `python3 ferramentas/narrar.py historias/NN-nome` gera a **voz-guia** (`narracao.flac` e `tempo.json`; precisa do modelo Kokoro em `KOKORO_DIR`).
3. Voz final: `ferramentas/encaixar_voz.py historias/NN-nome --texto` mostra o texto; gere no ElevenLabs (conector `Elevenlabs_MCP`, uma tomada só),
   guarde a voz-guia em outra pasta e rode `ferramentas/encaixar_voz.py historias/NN-nome --guia PASTA voz.mp3`. Ele acha cada pedaço e refaz os tempos.
   **Narrador combinado: Will** (`Will - Relaxed Optimist`, `bIHbv24MWmeRgasZH58o`, modelo `eleven_v4`): ele pediu pelo nome. Reserva: Vagner De souza
   (`IlrWo5tGgTuxNTHyGhWD`), o mais parecido na medida com o áudio que ele mandou. Fala grave, calma e seca: comece cada bloco com
   `[low-pitched voice, confident deadpan storyteller, Brazilian accent, steady quick pace]` (nas lutas, `intense`) e use poucos "!".
   Ele NÃO quer o Will muito grave: quer o **jeito** do áudio dele (calmo, cheio, poucas pausas). A etiqueta que ficou mais natural foi
   `[low-pitched voice, natural conversational storyteller, Brazilian accent, steady pace]`.
   **Nunca esticar, mudar o tom nem saturar a voz por programa: ele ouviu e achou robotizado.** `encaixar_voz.py` só corta e junta o original (48 kHz).
   Trocar só o começo sem refazer o resto: `ferramentas/trocar_comeco.py` (os quadros depois do trecho trocado continuam valendo).
   Confira a gravação com um transcritor: "tu empurra" saiu soando como palavrão e virou "tu segura". Evite "tu" antes de "em...".
   Com `excited` a voz sobe demais. Trocar só uma frase: gravar a frase inteira (uns 150 créditos por tomada) e pôr nos mesmos tempos. História de 2min40 gasta uns 2.200 créditos.
4. `historias/NN-nome/cenas.js` e `cenas/*.js`: cada plano é `[id, início, () => { monta; return { cena, quadro(t, T, D) } }]`.
   O início vem da fala: `F0('id da fala', pedaço) - .1`. Copie a história 01 como modelo.
5. Confira antes de renderizar tudo: `node ferramentas/renderizar.mjs NN-nome --saida /tmp/x --amostra plano:A1,A2:5 --folha /tmp/x.jpg --escala .3`.
   Olhe também o primeiro e o último quadro de cada plano.
6. `historias/NN-nome/som.py`: `efeitos(M, P, F)` e `musica(M, P, F)`, presos ao início de cada plano (`P['A1']`), fala (`F('id', 1)`) e **golpe**
   (`B['X1'][0]`, que o motor mede sozinho). `M.corta(a, b)` faz o silêncio curto antes do golpe.
7. `ferramentas/montar.sh NN-nome pasta` renderiza, mixa e cria o MP4 (uns 30 minutos sem placa de vídeo; se parar, rode de novo que continua).

**Gastar poucos créditos de voz** (feito na história 02, que coube em 537): em `historias/NN-nome/falas.json` cada pedaço diz de onde vem o som.
`"=n4.0"` reaproveita a fala `n4`, pedaço 0, da história 01 (mesma voz, já gravada); `"nova"` corta a gravação nova pelos tempos `ini`/`fim` (as palavras
com tempo vêm no resultado do conector). `VOZ_NOVA=voz.mp3 python3 ferramentas/montar_falas.py historias/NN-nome` monta `narracao.flac` e `tempo.json`;
com `--provisorio` dá para animar tudo antes de gravar. Conta grátis pode responder "busy": nada é cobrado, tente de novo mais tarde.

O `three` vem do npm; aponte `THREE_DIR` para a pasta `three/build`. Quadros, modelos de voz e vídeos prontos não vão para o repositório.

## Histórias prontas (série "Escola de Poderes", Parte 1, 2, 3…)

- `01-gravidade`: Parte 1. Will, o menino da gravidade (2 min 40 s). Batalhas no Coliseu.
- `02-trovao`: Parte 2. Ravi, o menino que nasceu soltando trovões roxos (1 min 38 s). Ideia: o clarão é mudo e o BUM chega atrasado. O Zeca diz que
  trovão é só barulho; uma tempestade apaga a cidade e o hospital, e o Ravi acende tudo com trinta trovões. O som dos trinta vem atrás: ele dá o próprio
  abafador ao recém-nascido e segura o estrondo com as mãos, até virar um "bum" de nada. Gancho: o bebê abre um olho verde brilhando (outro poder).
  Piada: abafador de ouvido em todo mundo. O fim emenda no começo. A primeira versão, com lutas no Coliseu, ele mandou trocar (está no git).

- `03-desenho`: Parte 3. "E se tudo que tu desenha virasse real?" (3 min). O herói é o "tu" (sem nome, moletom verde, curativo no nariz). O poder sai
  **torto** porque ele desenha mal: um tênis só, carro de roda quadrada (que anda liso na curva certa, a catenária: fato de ciência), e o **Torto**, cachorro
  de cinco patas, olho no queixo e rabo na testa. Ele cochila com o lápis no papel e nasce o **Rabisco**, que come as cores (o mundo vira desenho a
  lápis) e engole o Torto. Só sobra um toco de lápis: ele não apaga, **termina** o rabisco (dois olhos e um sorriso), e ganha tudo de volta. Piadas: nota
  quatro que vira cinco ("uma pra cada pata"), herói fortão que foge, marido da vizinha, namorada do Torto. O fim emenda no começo.
  Som: tema de cinco notas, uma por pata; o Rabisco canta o mesmo tema em menor e sem a última nota, que só entra quando o sorriso é desenhado.
  Voz: Will (uma tomada só, `eleven_v4`, 1.084 créditos). Cada frase começa no instante da voz-guia e as pausas entre frases seguem a guia, então a
  história continua com 3 min sem esticar a voz (ele fala mais rápido que a guia: sem isso, daria 2 min 49 s).

## Série "Nesta cidade" (histórias soltas, fora da Escola de Poderes)

Começa **sempre** com "Nesta cidade, todo mundo…", prende com um mistério e termina com um plot twist. Só o formato é popular: a história é nossa.

- `04-carteiro`: "O Carteiro do Amanhã" (3 min). Toda manhã chega uma carta contando o dia de cada um; a do herói (o "tu") vem em branco. O carteiro sem rosto é o próprio herói com
  sessenta anos a mais, e a pista está escondida desde o primeiro quadro: **todo R das cartas é ao contrário (Я)**, como ele escrevia quando criança. A mãe saiu
  na chuva e não voltou, então o velho passou a avisar todo mundo de tudo; o herói não escreve a carta: vai junto com ela, de guarda-chuva. Piada: o bolo azul.
  Som: a cidade é um relógio (tique exato a 120 por minuto) que para quando a carta vem em branco; o tema da mãe é o mesmo tema **de trás para a frente**,
  e os dois só tocam juntos quando os rostos aparecem lado a lado e no fim. A última nota do vídeo é resolvida pela primeira (emenda no começo).
- `05-elevador`: "O Elevador" (5 min). A casa de cada um sobe pelas coisas boas que a pessoa faz (**palmos e metros, subidas pequenas**: ele pediu), e às nove o elevador pergunta
  "Pra quem vai?". Todo mundo responde "Pra mim". O "tu" sobe rápido demais e, lá em cima, descobre no caderno da inventora que quem dava os metros era a **Bia**, da casa mais baixa.
  Segunda virada: a menina da foto, de quem a inventora esqueceu o nome, é a **velhinha do banco** que o "tu" atravessou onze vezes sem perguntar o nome (Rosa). Fim: "Metade!", a rua no céu, o bolo torto.
  Pistas: Bia sempre ajudando alguém ao fundo quando a casa sobe; **amarelo é só do laço da Rosa**; o elevador só tem o botão de subir. Casa nunca desce sozinha: só quando a pessoa dá.
- `06-arvore`: "A Árvore" (3 min, 109 planos). Cada um planta uma árvore no dia em que nasce, e a tua é só um montinho de terra… porque ela cresceu para baixo e segura a cidade inteira por cima de um
  buraco sem fim. O prefeito manda arrancar, a cidade começa a cair, e todo mundo rega um chão onde não se vê nada. No fim nasce uma folha de 3 cm. **O último quadro é igual ao primeiro** (a folhinha), para o vídeo emendar.
  Pistas: gato no montinho quente, poço que encheu, terremotos que pararam no dia do nascimento; um **coração grave** toca baixinho nessas cenas e cresce até a árvore. A música é uma melodia só, que desce (raiz) e vira no espelho (copa) quando a câmera gira.
  Som: SUBIR (sobe) e DAR (desce) só tocam juntas no "metade"; valsa de caixinha da Rosa; a pergunta é sol-si, e só resolve quando a resposta é outra pessoa. O último quadro é igual ao primeiro.

## Peças prontas (reaproveite)

- `motor/cartas.js` (`import * as K`): `carta`, `envelope`, `agenda` (a lista do dia escrita à mão), `escreve(g, texto, x, y, tam, { ... })` (letra de mão com o Я sozinho),
  `revoada` (cartas voando), `redemoinho`, `monte`, `caneta`, `vela`, `caixaCorreio`, `guardaChuva` (`userData.abre(k)`).
- `motor/cenarios-praca.js` (`import * as P`): `praca({ hora })` (prefeitura com relógio: `S.relogio(horas)`, `S.nubla(k)`, `S.hora(k)`), `entrada` (porta com
  fenda de carta: `S.fendaK(k)`), `sotao` (quarto com janela que abre), `cozinha`, `padaria`, `bolo`, `correioFora` e `correioDentro` (vela: `S.luzVela(k)`, montes de cartas), `mostrador` (relógio).
- `motor/clima.js`: `chuva`, `respingos`. Em `historias/04-carteiro/cenas/`: `elenco.js` (tu, mãe, velho, prefeito, padeiro, vizinha, guardas), `naChuva`, `capaVazia` (capa que cai sem
  ninguém dentro) e `lenco` em `6-chuva.js`. Personagem aceita `manto` + `capuz: 0 a 1` na pose, `barba`, `cachecol`, chapéu, avental e bigode.

- `motor/cenarios-elevador.js` (`import * as L`): `cidade({ hora, alturas: { i: h } })` (casas em mastros com régua; `S.alt(i, h)` sobe e desce, `S.TU`, `S.BIA`, `S.ALTA`, `S.banco`), `altos` (acima das nuvens, varal
  de zíper), `quarto({ dono })` (painel do elevador: `S.pn.userData.estado({ luz, fala, olho, aperta, tonto })`), `ruaCeu` (as varandas encostam: `S.junta(k)`, `S.acende(k)`), `mastro`, `nuvem`, `caderno`, `bolinho` (bolo torto), `gato`.
  Em `historias/05-elevador/cenas/`: `base.js` (`monta`, `cm`, `turma`, `na(casa)` = lugar que anda junto com a casa, `X` = braços prontos, `grito`, `etiqueta`), `papel.js` (`folha` escrita à mão, `foto` antiga, `plantaAzul`, `cama`), `elenco.js`.
- `motor/cenarios-arvore.js` (`import * as A`): `cidade({ hora, area, alvo })` (rua, igreja com torre, árvores com jeito de dono; `S.racha(k, brilho, t)`, `S.tomba(a, b)`, `S.afunda(m)`, `S.monte`, `S.placa`), `monteAberto`, `recreio`, `regador`,
  `esguicho` (**jato de água contínuo**, `userData.poe(T, f, p0, v0, vT)`), `queda` (cachoeira), `balde`, `machado`, `lanterna`, `velinha`, `ukulele`, `fitaMetro`, `broto`, `poco`, `neve`. O montinho usa a escala `MONTE` (.80): maior tapa os personagens.
- `motor/cenarios-raiz.js` (`import * as R`): `mundo` (a árvore de cabeça para baixo e a cidade em cima; `S.sobre(u, dx)` = ponto onde pisar na raiz, `S.cresce`, `S.acende`), `camara` (tronco cortado; `S.rasga`, `S.abraca`, `S.agua`), `tunel`, `descida`. Plano bem aberto: `pos: { tracoLonge: 190, traco: .8 }`.
- `F.enxame(..., { forma: 'folha' })`: folhas soltas de verdade. `F.pedregulho(s)`: pedra lascada (bolinha redonda parece ovo). Personagem: chapéu `palha` e `bigode: 2`.
  Personagem aceita `laco`, `lacoEm` e `lacoTam`.
- `motor/personagem.js`: **Will** (gravidade; ele escolheu o nome, igual ao do narrador; no código continua `teo`), Dante (fogo), Íris (gelo), Zeca (raio), **Ravi** (trovão, `ravi`; abafador no pescoço ou nas orelhas), professora e `aluno(semente)`; poses, rostos, andar, sentar
  (`senta: 1` = sentado de frente). `ator(S, nome, { caixa: [x0, y0, x1, y1] })` desenha só um pedaço do corpo, para closes de mão.
- `motor/cinema.js`: `golpe` (quadro de impacto), `tremor`, `chicote`, `planoOlho` (close de olho com poder, fogo ou buraco negro), `buraco`,
  `palpebras`, `apaga`, `junta` (soma vários `pos`).
- `motor/efeitos.js`: `aura`, `pancadao` (chão estoura), `brasas`, `faiscas`, `leves`, `fantasmas`, `eletrico`, `cristais`, `cacosGelo`, `lanca`,
  `pressao`, `cupula`, `grade`, `espiral`, `sol`, `chama`, `raio`, `racha`, `fumaca`, `penas`, `bolha`, `confete`, `nevoa`, `luzFx` e outros.
- `motor/trovao.js` (`import * as Q`): raio roxo, `chuvaDeRaios`, `tempestade` (teto de nuvem), `frenteDeSom` e `feixeDeSom` (o som visível),
  `janelasDaCidade` e `alarmes` (a cidade acorda), `contagem` (3, 2, 1), `pesquisa` (barra de busca) e `bum` (letreiro do estrondo).
- `motor/desenho.js` (`import * as D`): desenhos de giz de cera que se mexem. `DES` (pão, tênis, sol, carro, castelo, foguete, gato, dino…), `vivo(nome, altura)`
  (recorte em pé; `userData.anima(T, k)` desenha até k), `cachorroTorto` (`userData.posa`), `heroi`, `folha` (papel que é riscado ao vivo), `lapis` (`comp` = quanto
  sobra), `maoLapis`, `rabisco` (o bicho: `boca`, `cor`, `solto`), `tiras` (cor correndo em arco), `fio` (risco que anda pelo chão), `naTela2` e `escrito` (giz no HUD).
- `motor/cenarios-rua.js` (`import * as R`): `rua({ hora })` (0 dia, 1 fim de tarde, 2 noite; `S.hora(k)` muda ao vivo), `mesaCafe`, `pista` e contas da roda quadrada.
- `historias/03-desenho/cenas/base.js`: `noiteQuarto` (lua na janela), `chuva`, `nublado`, `carroTorto`, `lateral` (filmar a rua de lado), `estouro`, `brota`, `amassa`;
  em `4-rabisco.js` e `5-fim.js`: `suga` (cor sendo comida), `rosto` (olhos e sorriso no Rabisco), `arco` (arco-íris), `enfeita`, `festa`.
- `pos.semCor { x, y, r, f }` = o mundo vira desenho a lápis dentro do círculo (f negativo: fora dele); `pos.ilha` = pedaço que continua colorido.
- `motor/nucleo.js`: acabamento da imagem. O `pos` de cada quadro aceita foco, vinheta, brilho, tinta, calor, lentes (buraco negro), raios e linhas.
- `motor/cenarios.js`: quarto, pátio, corredor, sala, refeitório, Coliseu por dentro e por fora, e objetos.
- `historias/02-trovao/cenas/base.js`: `chuva`, `rede` (apaga e acende prédios, janelas e postes da cidade) e `bateria` (letreiro). Para usar em outra história, leve ao `motor/`.
- `motor/cenarios-cidade.js`: cidade à noite com lua gigante (`cidade`, `lua`, `hospital` que decola), `bercario`, `salaCasa` (móveis soltos para
  virar), `cachorro`, `vazio` e `medalhao`. Criança: `{ ...ELENCO.x, altura: .62, cabecao: 1.38 }`; silhueta: `ator.tinge('#0a0414', .97)`.
- `motor/legendas.js`: legenda, faixa do elemento, medida, placar, balão de pancada. `motor/som.py`: efeitos e instrumentos sintetizados
  (`golpao`, `shing`, `chupa`, `cristal`, `aura`, `entulho`, `garra`…).

## Cuidados que já deram trabalho

- Personagem de chapéu: `cab.sobe` acima de .2 esconde os olhos embaixo da aba. Quem segura regador ou balde: mãos em `y` perto de -.17, senão o punho tapa a boca.
- `F.fumaca` com `tam` menor que .3 perto da câmera vira bola branca: para terra e pedra use `F.cacos`. Folhas atrás do rosto precisam de `renderOrder = -3`.
- A tela é estreita: meia largura visível = distância × tan(fov/2) × 0,5625. Confira se ninguém ficou cortado.
- Sobrancelha: `sobr.ang` vai de **-1,2 (bravo) a 1,2 (triste)**. Nunca em graus: com 8 ou 14 a sobrancelha some ou vira risco na testa (aconteceu na história 03).
- `pos.calor` não é número: passar número quebra a cena. Papel perto de luz forte estoura de branco: baixe o `emi`. Vento forte (`vento` acima de .5) estica rabo de cavalo. Lente perto de rosto: `f` até 0,13, senão deforma.
- Chama fora da `caixa` do ator fica borrada pelo desfoque: aumente a `caixa`. Em close, faísca pequena (`g` .16 a .34) e luz fraca, senão estoura.
- Anel ou parede de som passando perto da câmera vira faixa branca: `f` baixo (.15 a .4) e câmera de cima.
- Raio com muitos galhos e `torto` alto esconde o personagem: 2 galhos e `torto` .12 a .16.
- Mão no abafador: `maoE [-.29, .14]`, `maoD [.29, .14]` (mais para dentro tapa o rosto). Queda dura: girar de lado (`em(..., giro)`), nunca para trás.
- Nuvem de `tempestade` atrás de alguém: `y` 70 e `z` -62 (mais baixa, tapa a cabeça). Braço levantado perto do rosto passa por trás da cabeça.
- Dá para montar frases novas com pedaços de voz já gravados (`falas.json` + `ferramentas/montar_falas.py`): não gasta crédito.
- MP4: use `-c:a aac -aac_coder fast -b:a 256k`. O codificador padrão criou um estalo de +3,4 dB num golpe seco. Meça o pico **no MP4 pronto**, não só no wav.
- Câmera que sobe ou desce **junto** com uma casa: `pos.borrao: 0` (senão a casa parada na tela sai borrada e a cabeça de quem está nela vira risco); a velocidade vem dos riscos (`velVert`).
- Mãos no peito ou na boca: confira em imagem, elas tapam o queixo e a boca. Olho `apertado` é "> <" fechado; para olhar desconfiado use `preguica`. Nunca escreva em `ator.c` (é a configuração do personagem).
- Antes do render final, veja o **primeiro e o último quadro de cada plano** (tempos em `planos.json`): câmera nascendo dentro de uma parede só aparece aí.
- Identificador de plano não pode repetir na história (o som procura o plano pelo nome).
- Desenho de giz em cena clara estoura de branco: use `tomL` cinza (`#a9a5a2`) e `emi` até .30. Rosto do Rabisco precisa de `z` 1.30, senão o risco fura o olho.
- `fumaca` com `raio` grande e espalhado vira bola solta: use raio .4 a .55 e umas 40 nuvens.
- Começo de história: nunca copiar a abertura de vídeo de outra pessoa (ele pediu um começo só dele).
- Fumaça de `pancadao` perto da câmera vira bola gigante: diminua `fum` e `r`.
- Voz sempre acima do fundo: `mixar.py` abre espaço sozinho na faixa da fala e deixa todas as frases com a mesma força. Confira com `--partes`.
  Palavra colada num golpe entra em `LIMPA`, no `som.py` da história.
