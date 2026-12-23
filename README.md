# O Ouvinte

Jogo de terror em primeira pessoa que roda no navegador. A casa dos Moura está abandonada desde 1987, e alguma coisa mora lá dentro. Ela não enxerga: caça pelo som. O microfone, os passos, as portas e as tábuas que rangem chamam o monstro.

## Modos

- **Modo história**: 4 capítulos (A casa dos Moura, O rádio, Silêncio e O quintal).
  - Um prólogo animado de 1987 passa antes do primeiro capítulo.
  - Um **narrador com voz neural** conta o prólogo, o epílogo, o título e a abertura de cada capítulo. A legenda acende palavra por palavra no ritmo da voz, e a música abaixa enquanto ele fala.
    - Há uma voz masculina e uma feminina. Nas configurações (aba Som) dá para escolher, ouvir uma amostra ou desligar o narrador.
  - Cada capítulo tem cenas de cinema na abertura, no meio e no fim.
  - Pela casa há bilhetes, **8 fitas cassete** e **4 fotografias** espalhados. Juntando as 12, o final secreto aparece.
    - As fitas tocam as gravações com as vozes dos personagens (Artur, Helena, Clara e Davi), com chiado de fita.
  - O último capítulo termina com o epílogo animado e os créditos.
  - Na tela de capítulos você pode reler a coleção, rever o prólogo e, depois de zerar, o final e os créditos.
- **Modo história · Parte 2: A Torre de Kestrel Ridge.** É um capítulo extra, criado a partir de uma história original do autor do jogo, e se passa depois que a Parte 1 termina. Entra pelo cartão "Parte 2" na tela de capítulos.
  - Outubro de 2009. Ethan Miller, 24 anos, assume a torre de vigia de incêndio da Companhia Florestal Norwood. O funcionário anterior, Michael Turner, "pediu demissão".
  - São 5 dias e um epílogo, com cenas de cinema em 3D na chegada e no fim de cada dia.
  - Personagens: Robert Hayes (o supervisor, pelo rádio), Daniel (morador da região), Thomas Reed (da manutenção) e Clara (a irmã, pelo celular). Michael aparece só em fotos, fitas e documentos.
  - Tudo é em primeira pessoa e sem barras na tela.
    - A torre tem 3 níveis: escadas, varanda, sala, cozinha, quarto, banheiro, cabine e passarela.
    - Ao redor ficam a floresta, a estrada de terra, o estacionamento, o gerador e a caixa de correio.
    - Há luzes que acendem e apagam, portas, a hora do dia e o clima: sol, neblina, chuva e tempestade com queda de energia.
  - Os objetos funcionam:
    - um computador de 2009 com e-mails, registros, arquivos protegidos e a ficha dos funcionários;
    - o rádio com a central;
    - o celular, com mensagens e respostas;
    - o toca-fitas com as gravações do Michael;
    - também o binóculo, a TV, a cafeteira, as gavetas, o caderno, a mochila e a lanterna.
  - Todas as falas têm voz neural e legenda. Há 61 sons próprios, com som 3D.
  - O jogo salva sozinho a cada passo. Depois de chegar a um dia, dá para escolher qualquer dia já liberado. Os controles de toque aparecem no celular.
- **Sobreviver sozinho**: ache 5 chaves e fuja pela porta da frente.
- **Multiplayer online** (PeerJS): sala para até 5 pessoas, com voz. Vocês podem jogar a sobrevivência ou um capítulo da história em grupo.
- **Personagem e loja**: roupas, chapéus, acessórios, lanternas, peles e visuais do monstro.
  - Há uma coleção de homenagens a séries, animes, filmes e jogos (fan art, sem marcas registradas).
  - Os itens são comprados com as moedas que você ganha jogando.
- **Configurações**: gráfico (baixa, alta, ultra ou máximo), pacote HD, volumes, narrador, microfone, sensibilidade e acessibilidade (legendas, sustos suaves, alto contraste, brilho…).

## Como rodar

O jogo é um único `index.html` acompanhado da pasta `assets/`, com cerca de 225 MB de conteúdo de alta qualidade.

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

- Por um servidor HTTP (ou publicado num site, como o GitHub Pages), o jogo baixa o **pacote HD**:
  - texturas PBR,
  - o monstro e o personagem esculpidos,
  - os sons gravados,
  - a narração e as fitas.
- Aberto direto do arquivo (`file://`), o jogo também funciona, mas sem o pacote HD. Nesse caso ele usa as texturas e os sons gerados na hora.
- O microfone só funciona em `https://` ou em `localhost`.

## Pacote HD (`assets/`)

| Pasta | Conteúdo |
| --- | --- |
| `assets/tex/{512,1k,2k,4k}` | 39 materiais PBR (cor, normal e rugosidade): madeiras, gesso, tijolo, azulejo, tecidos, pele do monstro, pele humana, roupas (lona, jeans, couro, malha), cabelo e os dos móveis (nogueira envernizada, carvalho, veludo, esmalte com ferrugem, metal velho, papelão, linho e mármore). A resolução segue a qualidade escolhida. O 4K (gráfico Máximo) existe nas superfícies mais vistas: tábuas do chão, pele do monstro, pele humana e couro. |
| `assets/monstro` | O Ouvinte esculpido (campos de distância, malha adaptativa) e preso ao esqueleto animado, com veias, tendões, costelas e rugas. São três versões: baixa, alta e ultra (cerca de 460 mil triângulos). |
| `assets/pessoa` | O corpo novo dos personagens: malha com esqueleto, rosto que mexe, mãos com dedos articulados, 13 cabelos e as roupas da loja. O corpo parte da malha base do [MakeHuman](http://www.makehumancommunity.org/) (CC0). |
| `assets/moveis` | Os objetos da casa modelados peça por peça: lençóis, relógio, quadros pintados, cabideiro, manequim, cavalinho, boneca de porcelana, máquinas, baú, caldeira, barris, plantas, sofá, poltronas, cadeiras, guarda-roupas com portas de veneziana, estantes de livros, cristaleiras, prateleiras cheias, caixas, brinquedos e espelhos. A boneca e os retratos partem da malha do MakeHuman (CC0). |
| `assets/loja`, `assets/telas` | Fotos usadas na loja e nas telas do menu. |
| `assets/personagem` | O explorador esculpido, com esqueleto, dedos articulados e olhos. Veste as roupas da loja. Duas versões: baixa e alta. |
| `assets/voz` | Narração em duas vozes (`alex` e `dora`) e as 8 fitas cassete. Baixa só na hora de tocar. |
| `assets/som` | 56 sons sintetizados, entre eles: chuva, vento, trovões, passos, tábuas, portas, respiração, rosnados e urros do monstro, sussurros e a trilha completa (menu, tensão, perseguição, caixinha de música, prólogo e epílogo). |
| `assets/p2` | A Parte 2. Em `voz/`, as falas dos personagens e as 4 fitas do Michael. Em `som/`, os sons e a música da torre. `info.json` guarda a duração das falas e os tempos das legendas das fitas. |
| `assets/manifesto.json` | Lista de tudo o que o carregador baixa. |

## Ferramentas (`tools/`)

Os assets são gerados por estes scripts Python, que usam `numpy`, `scipy`, `scikit-image`, `Pillow` e `ffmpeg`:

- `gerar_texturas.py`: texturas PBR. Com `TEX_N=4096` gera também o nível 4K dos materiais pedidos.
- `escultura.py`: o kit de escultura em campos de distância usado pelo monstro e pelo personagem.
- `gerar_monstro.py`: o monstro esculpido.
- `gerar_personagem.py`: o personagem esculpido.
- `pessoa/gerar.py`: o corpo novo dos personagens (`assets/pessoa`). Precisa dos dados do MakeHuman: `MH_DADOS=/pasta/data python3 gerar.py`.
- `moveis/`: os objetos da casa (Blender 4). `gerar.py` modela, `monta.py` junta em `assets/moveis`, `pinta.py` e `pinta2.py` pintam rótulos, livros, jogos e rostos e `oleo.py` os quadros.
- `carro/` e `parede/`: o carro velho do quintal e a parede de tijolos do porão (a queda dos tijolos é simulada no Blender e gravada).
- `gerar_narracao.py` e `g2p_ptbr.py`: a narração e as fitas.
  - A voz é o modelo neural [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache-2.0), rodando no `onnxruntime`.
  - O modelo não vai no repositório. Indique a pasta com `kokoro-v1.0.int8.onnx` e `voices-v1.0.bin`: `KOKORO_DIR=/pasta python3 tools/gerar_narracao.py`.
  - A fonética do português (`g2p_ptbr.py`) foi portada das regras do [vozz](https://github.com/Pedro21062014/vozz) (Apache-2.0).
- `gerar_sons.py`: sons e música. Para refazer só alguns, passe os nomes: `python3 tools/gerar_sons.py chuva urro1`.
- `manifesto.py`: rode sempre que mudar algum asset.
- Motor: o código novo (imagem, personagens, mãos, cenas) fica em `motor/*.js`. `montar_motor.py` junta tudo dentro do `index.html`. A Temporada 2 fica em `temporada2/*.js`, com o `montar_temporada2.py`.
- Parte 2:
  - O código fica em `parte2/*.js`, separado por sistema: mundo, torre, móveis, atores, clima, jogador, interface, PC, rádio, cinema, história e menu.
  - `montar_parte2.py` junta esses arquivos dentro do `index.html`. Rode depois de mudar qualquer um deles.
  - `gerar_vozes_p2.py` gera as falas e as fitas com o mesmo Kokoro: `KOKORO_DIR=/pasta python3 tools/gerar_vozes_p2.py`.
  - `gerar_sons_p2.py` gera os sons.

## Controles

| Tecla | Ação |
| --- | --- |
| WASD / mouse | andar e olhar |
| Shift | correr (faz barulho) |
| C | agachar |
| F | lanterna |
| E | pegar, abrir gavetas e esconder-se |
| G | jogar garrafa |
| Clique | atirar (com a espingarda) |
| V | gritar (sem microfone) |
| Esc | pausar |

No celular, aparecem um joystick e botões na tela. Use fone de ouvido: o som é 3D.
